import { ImportStatus } from '@prisma/client';
import { parseCsvLine } from '../csv-parser';
import { EXPECTED_HEADERS, MAX_SOURCE_ID_LENGTH } from '../import.constants';
import {
  EvaluatedImportRow,
  NormalizedCsvFields,
  ParsedCsvLine,
} from '../import.types';
import { validateUpcA } from './upc.rules';

export function toBoundedSourceId(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_SOURCE_ID_LENGTH) {
    return null;
  }
  return trimmed;
}

function extractPreviewIdentifiers(parsed: ParsedCsvLine): {
  sourceId: string | null;
  upcCode: string | null;
} {
  if (
    parsed.malformedQuotes ||
    parsed.columns.length !== EXPECTED_HEADERS.length
  ) {
    return {
      sourceId: toBoundedSourceId(parsed.columns[0] ?? ''),
      upcCode: null,
    };
  }

  const trimmedUpc = parsed.columns[2].trim();
  const cleanUpc = validateUpcA(trimmedUpc).isTwelveDigits ? trimmedUpc : null;

  return {
    sourceId: toBoundedSourceId(parsed.columns[0]),
    upcCode: cleanUpc,
  };
}

export function assertValidHeader(headerLine: string): void {
  const parsed = parseCsvLine(headerLine);
  const normalized = parsed.columns.map((col) => col.trim());
  const headersMatch =
    !parsed.malformedQuotes &&
    normalized.length === EXPECTED_HEADERS.length &&
    EXPECTED_HEADERS.every((expected, idx) => normalized[idx] === expected);

  if (headersMatch) {
    return;
  }

  throw new Error(
    `Invalid CSV header on line 1: expected "${EXPECTED_HEADERS.join(',')}", received "${headerLine}".`,
  );
}

export function checkDuplicateLineRule(
  lineNumber: number,
  rawLine: string,
  parsed: ParsedCsvLine,
  firstSeenLineByRawLine: Map<string, number>,
): EvaluatedImportRow | null {
  const previousLine = firstSeenLineByRawLine.get(rawLine);
  if (previousLine === undefined) {
    firstSeenLineByRawLine.set(rawLine, lineNumber);
    return null;
  }

  const preview = extractPreviewIdentifiers(parsed);
  return {
    lineNumber,
    rawLine,
    sourceId: preview.sourceId,
    upcCode: preview.upcCode,
    status: ImportStatus.DUPLICATE_LINE,
    messages: [
      `Línea duplicada idéntica a la línea ${previousLine}; no se carga.`,
    ],
  };
}

export function checkColumnCountRule(
  lineNumber: number,
  rawLine: string,
  parsed: ParsedCsvLine,
): EvaluatedImportRow | null {
  if (
    !parsed.malformedQuotes &&
    parsed.columns.length === EXPECTED_HEADERS.length
  ) {
    return null;
  }

  const messages: string[] = [];
  if (parsed.malformedQuotes) {
    messages.push(
      'Formato CSV inválido: comillas dobles mal formadas o sin cerrar.',
    );
  }
  if (parsed.columns.length !== EXPECTED_HEADERS.length) {
    messages.push(
      `La fila debe tener exactamente 9 columnas y tiene ${parsed.columns.length}.`,
    );
  }

  return {
    lineNumber,
    rawLine,
    sourceId: toBoundedSourceId(parsed.columns[0] ?? ''),
    upcCode: null,
    status: ImportStatus.REJECTED,
    messages,
  };
}

export function normalizeRowFields(
  columns: ReadonlyArray<string>,
): NormalizedCsvFields {
  const [
    rawId,
    rawDescription,
    rawUpc,
    rawCategory,
    rawSubCategory,
    rawDateAdded,
    rawUpdatedDate,
    rawAddedBy,
    rawModifiedBy,
  ] = columns.map((col) => col.trim());

  return {
    rawId,
    rawDescription,
    rawUpc,
    categoryCode: rawCategory.toUpperCase(),
    subCategoryCode: rawSubCategory.toUpperCase(),
    rawDateAdded,
    rawUpdatedDate,
    rawAddedBy,
    rawModifiedBy,
  };
}

