import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../auth/auth.types';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertProductDto } from './dto/upsert-product.dto';
import { toProductResponse } from './products.mapper';
import { ProductResponse, ProductWithSubCategory } from './products.types';
import {
  assertSubCategoryBelongsToCategory,
  assertValidUpcCode,
  rethrowUniqueUpcConflict,
} from './products.validator';

const PRODUCT_INCLUDE = {
  subCategory: {
    select: {
      categoryCode: true,
    },
  },
} as const;

export function normalizeOptionalDescription(
  description: string | null | undefined,
): string | null {
  if (!description) {
    return null;
  }
  const trimmed = description.trim();
  return trimmed.length > 0 ? trimmed : null;
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categoriesService: CategoriesService,
  ) { }

  async findAll(): Promise<ProductResponse[]> {
    const products = await this.prisma.product.findMany({
      include: PRODUCT_INCLUDE,
      orderBy: { id: 'asc' },
    });

    return products.map(toProductResponse);
  }

  async findOne(id: number): Promise<ProductResponse> {
    const product = await this.findProductOrThrow(id);
    return toProductResponse(product);
  }

  async create(
    dto: UpsertProductDto,
    currentUser: AuthenticatedUser,
  ): Promise<ProductResponse> {
    await this.validateProductPayload(dto);
    await this.assertUpcAvailable(dto.upcCode);

    const now = new Date();

    try {
      const created = await this.prisma.product.create({
        data: {
          upcCode: dto.upcCode,
          upcDescription: normalizeOptionalDescription(dto.upcDescription),
          subCategoryCode: dto.subCategoryCode,
          dateAdded: now,
          updatedDate: now,
          addedBy: currentUser.email,
          modifiedBy: currentUser.email,
        },
        include: PRODUCT_INCLUDE,
      });

      return toProductResponse(created);
    } catch (error: unknown) {
      rethrowUniqueUpcConflict(error, dto.upcCode);
    }
  }

  async update(
    id: number,
    dto: UpsertProductDto,
    currentUser: AuthenticatedUser,
  ): Promise<ProductResponse> {
    await this.findProductOrThrow(id);
    await this.validateProductPayload(dto);
    await this.assertUpcAvailable(dto.upcCode, id);

    const now = new Date();

    try {
      const updated = await this.prisma.product.update({
        where: { id },
        data: {
          upcCode: dto.upcCode,
          upcDescription: normalizeOptionalDescription(dto.upcDescription),
          subCategoryCode: dto.subCategoryCode,
          updatedDate: now,
          modifiedBy: currentUser.email,
        },
        include: PRODUCT_INCLUDE,
      });

      return toProductResponse(updated);
    } catch (error: unknown) {
      rethrowUniqueUpcConflict(error, dto.upcCode);
    }
  }

  async remove(id: number): Promise<void> {
    await this.findProductOrThrow(id);
    await this.prisma.product.delete({ where: { id } });
  }

  private async validateProductPayload(dto: UpsertProductDto): Promise<void> {
    assertValidUpcCode(dto.upcCode);
    await assertSubCategoryBelongsToCategory(
      this.categoriesService,
      dto.categoryCode,
      dto.subCategoryCode,
    );
  }

  private async findProductOrThrow(
    id: number,
  ): Promise<ProductWithSubCategory> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: PRODUCT_INCLUDE,
    });

    if (!product) {
      throw new NotFoundException(`Product with id ${id} was not found.`);
    }

    return product;
  }

  private async assertUpcAvailable(
    upcCode: string,
    excludeProductId?: number,
  ): Promise<void> {
    const existing = await this.prisma.product.findUnique({
      where: { upcCode },
      select: { id: true },
    });

    if (!existing) {
      return;
    }

    if (excludeProductId !== undefined && existing.id === excludeProductId) {
      return;
    }

    throw new ConflictException(
      `Product with upcCode "${upcCode}" already exists.`,
    );
  }
}

