import { parseCsvLine } from './csv-parser';
import { EXPECTED_HEADERS } from './import.constants';
import { RawCsvDataLine, SubCategoryResolution } from './import.types';

function incrementSubCategoryCount(
  countsBySubCategory: Map<string, Map<string, number>>,
  subCategoryCode: string,
  categoryCode: string,
): void {
  const existing = countsBySubCategory.get(subCategoryCode);
  if (existing) {
    existing.set(categoryCode, (existing.get(categoryCode) ?? 0) + 1);
    return;
  }

  countsBySubCategory.set(subCategoryCode, new Map([[categoryCode, 1]]));
}

export function decideCategoryWinner(
  categoryCounts: ReadonlyMap<string, number>,
): SubCategoryResolution {
  const maxCount = Math.max(...categoryCounts.values());
  const topCategories = Array.from(categoryCounts.entries())
    .filter(([, count]) => count === maxCount)
    .map(([categoryCode]) => categoryCode);

  if (topCategories.length === 1) {
    return { kind: 'RESOLVED', categoryCode: topCategories[0] };
  }

  return { kind: 'TIE', tiedCategories: topCategories.sort() };
}

export function resolveSubCategoryCategories(
  dataLines: ReadonlyArray<RawCsvDataLine>,
): Map<string, SubCategoryResolution> {
  const seenLines = new Set<string>();
  const countsBySubCategory = new Map<string, Map<string, number>>();

  for (const { rawLine } of dataLines) {
    if (seenLines.has(rawLine)) {
      continue;
    }
    seenLines.add(rawLine);

    const parsed = parseCsvLine(rawLine);
    if (
      parsed.malformedQuotes ||
      parsed.columns.length !== EXPECTED_HEADERS.length
    ) {
      continue;
    }

    const categoryCode = parsed.columns[3].trim().toUpperCase();
    const subCategoryCode = parsed.columns[4].trim().toUpperCase();
    if (categoryCode.length === 0 || subCategoryCode.length === 0) {
      continue;
    }

    incrementSubCategoryCount(
      countsBySubCategory,
      subCategoryCode,
      categoryCode,
    );
  }

  const resolutions = new Map<string, SubCategoryResolution>();
  for (const [subCategoryCode, categoryCounts] of countsBySubCategory) {
    resolutions.set(subCategoryCode, decideCategoryWinner(categoryCounts));
  }

  return resolutions;
}
