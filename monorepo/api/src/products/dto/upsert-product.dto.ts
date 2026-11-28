import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  PRODUCT_MAX_CATEGORY_CODE_LENGTH,
  PRODUCT_MAX_DESCRIPTION_LENGTH,
  PRODUCT_MAX_SUB_CATEGORY_CODE_LENGTH,
} from '../products.constants';

function trimString(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }
  return value.trim();
}

function trimAndUppercaseCode(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }
  return value.trim().toUpperCase();
}

export class UpsertProductDto {
  @Transform(({ value }: { value: unknown }): unknown => trimString(value))
  @IsString({ message: 'upcCode is required and must be a string.' })
  @IsNotEmpty({ message: 'upcCode is required.' })
  upcCode!: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }): unknown => trimString(value))
  @IsString({ message: 'upcDescription must be a string.' })
  @MaxLength(PRODUCT_MAX_DESCRIPTION_LENGTH, {
    message: `upcDescription must not exceed ${PRODUCT_MAX_DESCRIPTION_LENGTH} characters.`,
  })
  upcDescription?: string | null;

  @Transform(({ value }: { value: unknown }): unknown =>
    trimAndUppercaseCode(value),
  )
  @IsString({ message: 'categoryCode is required and must be a string.' })
  @IsNotEmpty({ message: 'categoryCode is required.' })
  @MaxLength(PRODUCT_MAX_CATEGORY_CODE_LENGTH, {
    message: `categoryCode must not exceed ${PRODUCT_MAX_CATEGORY_CODE_LENGTH} characters.`,
  })
  categoryCode!: string;

  @Transform(({ value }: { value: unknown }): unknown =>
    trimAndUppercaseCode(value),
  )
  @IsString({ message: 'subCategoryCode is required and must be a string.' })
  @IsNotEmpty({ message: 'subCategoryCode is required.' })
  @MaxLength(PRODUCT_MAX_SUB_CATEGORY_CODE_LENGTH, {
    message: `subCategoryCode must not exceed ${PRODUCT_MAX_SUB_CATEGORY_CODE_LENGTH} characters.`,
  })
  subCategoryCode!: string;
}

