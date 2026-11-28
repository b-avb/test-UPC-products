import { EvaluatedImportRow, LoadExecutionSummary } from './import.types';

export function formatIssueRowLine(row: EvaluatedImportRow): string {
  const idLabel = row.sourceId ? `Id=${row.sourceId}` : 'Id=N/A';
  const upcLabel = row.upcCode ? `UPC=${row.upcCode}` : 'UPC=null';
  return `  - Line ${row.lineNumber} [${row.status}] (${idLabel}, ${upcLabel}): ${row.messages.join(' | ')}`;
}

export function formatIssueLines(
  issueRows: ReadonlyArray<EvaluatedImportRow>,
): string[] {
  if (issueRows.length === 0) {
    return ['  None.'];
  }
  return issueRows.map(formatIssueRowLine);
}

export function formatLoadSummary(summary: LoadExecutionSummary): string {
  return [
    '============================================================',
    'CSV Initial Load Summary',
    '============================================================',
    `Rows read:              ${summary.totalRowsRead}`,
    `Rows added (inserted):  ${summary.productsInserted} (valid in CSV: ${summary.validRowsInCsv}, already in DB: ${summary.productsAlreadyExisted})`,
    `Categories in DB:       ${summary.categoriesInDb}`,
    `Subcategories in DB:    ${summary.subCategoriesInDb}`,
    `Products in DB:         ${summary.productsInDb}`,
    '------------------------------------------------------------',
    `Rows with issues or warnings (${summary.issueRows.length}):`,
    ...formatIssueLines(summary.issueRows),
    '============================================================',
  ].join('\n');
}

