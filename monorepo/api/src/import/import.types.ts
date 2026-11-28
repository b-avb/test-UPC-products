import { ImportStatus, PrismaClient } from '@prisma/client';

export type CsvParserMode = 'UNQUOTED' | 'IN_QUOTES' | 'AFTER_CLOSING_QUOTE';

export interface CsvLineState {
  mode: CsvParserMode;
  current: string;
  columns: string[];
  malformedQuotes: boolean;
}

export interface ParsedCsvLine {
  columns: string[];
  malformedQuotes: boolean;
}

export interface UpcValidationResult {
  isTwelveDigits: boolean;
  isCheckDigitValid: boolean;
}

export interface UtcDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export type IsoDateValidationResult =
  { valid: true; date: Date } | { valid: false; reason: 'FORMAT' | 'CALENDAR' };

export type SubCategoryResolution =
  | { kind: 'RESOLVED'; categoryCode: string }
  | { kind: 'TIE'; tiedCategories: string[] };

export interface RawCsvDataLine {
  lineNumber: number;
  rawLine: string;
}

export interface NormalizedCsvFields {
  rawId: string;
  rawDescription: string;
  rawUpc: string;
  categoryCode: string;
  subCategoryCode: string;
  rawDateAdded: string;
  rawUpdatedDate: string;
  rawAddedBy: string;
  rawModifiedBy: string;
}

export interface ValidatedProductCandidate {
  lineNumber: number;
  sourceId: number | null;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

export interface EvaluatedImportRow {
  lineNumber: number;
  rawLine: string;
  sourceId: string | null;
  upcCode: string | null;
  status: ImportStatus;
  messages: string[];
}

export interface CsvEvaluationResult {
  totalRowsRead: number;
  importRows: EvaluatedImportRow[];
  validProducts: ValidatedProductCandidate[];
  subCategoryResolutions: Map<string, SubCategoryResolution>;
}

export interface RowEvaluationContext {
  firstSeenLineByRawLine: Map<string, number>;
  acceptedUpcToLine: Map<string, number>;
  subCategoryResolutions: ReadonlyMap<string, SubCategoryResolution>;
}

export interface RowEvaluationOutcome {
  importRow: EvaluatedImportRow;
  validProduct: ValidatedProductCandidate | null;
}

export interface LoadOptions {
  csvPath: string;
  adminPassword: string;
  managerPassword: string;
  prisma: PrismaClient;
}

export interface LoadExecutionSummary {
  totalRowsRead: number;
  validRowsInCsv: number;
  productsInserted: number;
  productsAlreadyExisted: number;
  categoriesInDb: number;
  subCategoriesInDb: number;
  productsInDb: number;
  issueRows: EvaluatedImportRow[];
}

export interface SeedPasswordHashes {
  adminPasswordHash: string;
  managerPasswordHash: string;
}

export interface CatalogCounts {
  categoriesInDb: number;
  subCategoriesInDb: number;
  productsInDb: number;
}
