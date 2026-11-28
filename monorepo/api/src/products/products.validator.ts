import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CategoriesService } from '../categories/categories.service';
import { validateUpcA } from '../import/rules/upc.rules';
import { PRISMA_UNIQUE_VIOLATION_CODE } from './products.constants';

export function assertValidUpcCode(upcCode: string): void {
  const result = validateUpcA(upcCode);

  if (!result.isTwelveDigits) {
    throw new BadRequestException(
      'upcCode must contain exactly 12 numeric digits.',
    );
  }

  if (!result.isCheckDigitValid) {
    throw new BadRequestException('upcCode has an invalid UPC-A check digit.');
  }
}

export async function assertSubCategoryBelongsToCategory(
  categoriesService: CategoriesService,
  categoryCode: string,
  subCategoryCode: string,
): Promise<void> {
  let subCategories;
  try {
    subCategories =
      await categoriesService.findSubCategoriesByCategoryCode(categoryCode);
  } catch (error: unknown) {
    if (error instanceof NotFoundException) {
      throw new BadRequestException(
        `Category "${categoryCode}" does not exist.`,
      );
    }
    throw error;
  }

  const belongsToCategory = subCategories.some(
    (subCategory) => subCategory.code === subCategoryCode,
  );

  if (!belongsToCategory) {
    throw new BadRequestException(
      `SubCategory "${subCategoryCode}" does not belong to category "${categoryCode}".`,
    );
  }
}

export function rethrowUniqueUpcConflict(
  error: unknown,
  upcCode: string,
): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === PRISMA_UNIQUE_VIOLATION_CODE
  ) {
    throw new ConflictException(
      `Product with upcCode "${upcCode}" already exists.`,
    );
  }

  throw error;
}

