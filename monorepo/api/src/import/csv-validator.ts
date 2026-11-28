import { ImportStatus } from '@prisma/client';
import { parseCsvLine, splitCsvPhysicalLines } from './csv-parser';
import {
CsvEvaluationResult,
  EvaluatedImportRow,
  RawCsvDataLine,
  RowEvaluationContext,
  RowEvaluationOutcome,
  ValidatedProductCandidate,
} from './import.types';
import { validateCategoryFieldsRule } from './rules/category.rules';
import {
  checkDateOrderWarningRule,
  validateIsoDateFieldRule,
} from './rules/date.rules';
import {
  validateAuditFieldsRule,
  validateDescriptionRule,
  validateSourceIdRule,
} from './rules/required-fields.rules';
import {
  assertValidHeader,
  checkColumnCountRule,
  checkDuplicateLineRule,
  normalizeRowFields,
  toBoundedSourceId,
} from './rules/row-structure.rules';
import { validateUpcRule } from './rules/upc.rules';
import { resolveSubCategoryCategories } from './subcategory-resolver';

function collectNonNullMessages(items: ReadonlyArray<string | null>): string[] {
  return items.filter((item): item is string => item !== null);
}

function evaluateDataRow(
  row: RawCsvDataLine,
  context: RowEvaluationContext,
): RowEvaluationOutcome {
  const { lineNumber, rawLine } = row;
  const parsed = parseCsvLine(rawLine);

  const duplicateRow = checkDuplicateLineRule(
    lineNumber,
    rawLine,
    parsed,
    context.firstSeenLineByRawLine,
  );
  if (duplicateRow) {
    return { importRow: duplicateRow, validProduct: null };
  }

  const columnErrorRow = checkColumnCountRule(lineNumber, rawLine, parsed);
  if (columnErrorRow) {
    return { importRow: columnErrorRow, validProduct: null };
  }

  const fields = normalizeRowFields(parsed.columns);
  const sourceIdResult = validateSourceIdRule(fields.rawId);
  const descriptionResult = validateDescriptionRule(fields.rawDescription);
  const upcResult = validateUpcRule(fields.rawUpc, context.acceptedUpcToLine);
  const categoryErrors = validateCategoryFieldsRule(
    fields.categoryCode,
    fields.subCategoryCode,
    context.subCategoryResolutions,
  );
  const dateAddedResult = validateIsoDateFieldRule(
    fields.rawDateAdded,
    'DateAdded',
  );
  const updatedDateResult = validateIsoDateFieldRule(
    fields.rawUpdatedDate,
    'UpdatedDate',
  );
  const auditErrors = validateAuditFieldsRule(
    fields.rawAddedBy,
    fields.rawModifiedBy,
  );
  const dateOrderWarning = checkDateOrderWarningRule(
    dateAddedResult.date,
    updatedDateResult.date,
    fields.rawDateAdded,
    fields.rawUpdatedDate,
  );

  const errors = [
    ...sourceIdResult.errors,
    ...collectNonNullMessages([descriptionResult.error]),
    ...upcResult.errors,
    ...categoryErrors,
    ...collectNonNullMessages([dateAddedResult.error, updatedDateResult.error]),
    ...auditErrors,
  ];

  const warnings = collectNonNullMessages([
    descriptionResult.warning,
    dateOrderWarning,
  ]);

  const importRowSourceId = toBoundedSourceId(fields.rawId);

  if (errors.length > 0 || !dateAddedResult.date || !updatedDateResult.date) {
    return {
      importRow: {
        lineNumber,
        rawLine,
        sourceId: importRowSourceId,
        upcCode: upcResult.cleanUpc,
        status: ImportStatus.REJECTED,
        messages: [...errors, ...warnings],
      },
      validProduct: null,
    };
  }

  context.acceptedUpcToLine.set(fields.rawUpc, lineNumber);

  const status =
    warnings.length > 0
      ? ImportStatus.LOADED_WITH_WARNING
      : ImportStatus.LOADED;

  return {
    importRow: {
      lineNumber,
      rawLine,
      sourceId: importRowSourceId,
      upcCode: upcResult.cleanUpc,
      status,
      messages: warnings,
    },
    validProduct: {
      lineNumber,
      sourceId: sourceIdResult.sourceId,
      upcCode: fields.rawUpc,
      upcDescription: descriptionResult.description,
      categoryCode: fields.categoryCode,
      subCategoryCode: fields.subCategoryCode,
      dateAdded: dateAddedResult.date,
      updatedDate: updatedDateResult.date,
      addedBy: fields.rawAddedBy,
      modifiedBy: fields.rawModifiedBy,
    },
  };
}

export function evaluateCsvContent(csvContent: string): CsvEvaluationResult {
  const lines = splitCsvPhysicalLines(csvContent);
  if (lines.length === 0) {
    throw new Error('CSV file is empty.');
  }

  assertValidHeader(lines[0]);

  const dataLines: RawCsvDataLine[] = lines.slice(1).map((rawLine, idx) => ({
    lineNumber: idx + 2,
    rawLine,
  }));

  const subCategoryResolutions = resolveSubCategoryCategories(dataLines);
  const context: RowEvaluationContext = {
    firstSeenLineByRawLine: new Map<string, number>(),
    acceptedUpcToLine: new Map<string, number>(),
    subCategoryResolutions,
  };

  const importRows: EvaluatedImportRow[] = [];
  const validProducts: ValidatedProductCandidate[] = [];

  for (const row of dataLines) {
    const outcome = evaluateDataRow(row, context);
    importRows.push(outcome.importRow);
    if (outcome.validProduct) {
      validProducts.push(outcome.validProduct);
    }
  }

  return {
    totalRowsRead: dataLines.length,
    importRows,
    validProducts,
    subCategoryResolutions,
  };
}
