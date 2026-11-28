import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CategoryResponse, SubCategoryResponse } from './categories.types';

export function normalizeCategoryCode(rawCategoryCode: string): string {
  return rawCategoryCode.trim().toUpperCase();
}

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) { }

  async findAllCategories(): Promise<CategoryResponse[]> {
    return this.prisma.category.findMany({
      select: { code: true },
      orderBy: { code: 'asc' },
    });
  }

  async findSubCategoriesByCategoryCode(
    rawCategoryCode: string,
  ): Promise<SubCategoryResponse[]> {
    const categoryCode = normalizeCategoryCode(rawCategoryCode);
    await this.assertCategoryExists(categoryCode);

    return this.prisma.subCategory.findMany({
      where: { categoryCode },
      select: {
        code: true,
        categoryCode: true,
      },
      orderBy: { code: 'asc' },
    });
  }

  private async assertCategoryExists(categoryCode: string): Promise<void> {
    if (categoryCode.length === 0) {
      throw new NotFoundException('Category not found.');
    }

    const category = await this.prisma.category.findUnique({
      where: { code: categoryCode },
      select: { code: true },
    });

    if (!category) {
      throw new NotFoundException(`Category "${categoryCode}" was not found.`);
    }
  }
}