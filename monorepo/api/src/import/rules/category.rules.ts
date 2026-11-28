import {
  MAX_CATEGORY_CODE_LENGTH,
  MAX_SUB_CATEGORY_CODE_LENGTH,
} from '../import.constants';
import { SubCategoryResolution } from '../import.types';
import { validateRequiredMaxLengthField } from './required-fields.rules';

export function validateSubCategoryCategoryRule(
  categoryCode: string,
  subCategoryCode: string,
  resolutions: ReadonlyMap<string, SubCategoryResolution>,
): string | null {
  if (categoryCode.length === 0 || subCategoryCode.length === 0) {
    return null;
  }

  const resolution = resolutions.get(subCategoryCode);
  if (!resolution) {
    return null;
  }

  if (resolution.kind === 'TIE') {
    return `La subcategoría ${subCategoryCode} tiene empate de categorías en el archivo (${resolution.tiedCategories.join(', ')}).`;
  }

  if (resolution.categoryCode !== categoryCode) {
    return `La subcategoría ${subCategoryCode} pertenece a la categoría ${resolution.categoryCode}, pero la fila indica ${categoryCode}.`;
  }

  return null;
}

export function validateCategoryFieldsRule(
  categoryCode: string,
  subCategoryCode: string,
  resolutions: ReadonlyMap<string, SubCategoryResolution>,
): string[] {
  const candidates = [
    validateRequiredMaxLengthField(
      categoryCode,
      'CategoryCode',
      MAX_CATEGORY_CODE_LENGTH,
    ),
    validateRequiredMaxLengthField(
      subCategoryCode,
      'SubCategoryCode',
      MAX_SUB_CATEGORY_CODE_LENGTH,
    ),
    validateSubCategoryCategoryRule(categoryCode, subCategoryCode, resolutions),
  ];

  return candidates.filter((message): message is string => message !== null);
}

