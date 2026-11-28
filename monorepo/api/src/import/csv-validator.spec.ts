import { ImportStatus } from '@prisma/client';
import {
  extractUniqueCategories,
  extractUniqueSubCategories,
} from './csv-loader';
import { parseCsvLine } from './csv-parser';
import { evaluateCsvContent } from './csv-validator';
import { EXPECTED_HEADERS } from './import.constants';
import { formatIssueLines, formatLoadSummary } from './load-summary.formatter';
import { validateSubCategoryCategoryRule } from './rules/category.rules';
import {
  checkDateOrderWarningRule,
  parseStrictIsoUtcDate,
validateIsoDateFieldRule,
} from './rules/date.rules';
import {
  validateDescriptionRule,
  validateRequiredMaxLengthField,
  validateSourceIdRule,
} from './rules/required-fields.rules';
import {
  checkColumnCountRule,
  checkDuplicateLineRule,
  normalizeRowFields,
} from './rules/row-structure.rules';
import {
  computeUpcACheckDigit,
  validateUpcA,
  validateUpcRule,
} from './rules/upc.rules';
import { decideCategoryWinner } from './subcategory-resolver';

const HEADER = EXPECTED_HEADERS.join(',');

  describe('CSV Import Modular Architecture', () => {
    describe('parseCsvLine', () => {
      it('parses quoted fields with commas, escaped quotes, and detects unclosed quotes', () => {
        const quotedComma = parseCsvLine(
          '109,"Galletas de Avena, Pasas y Miel 300g",310341316471,SNK,SNK-GAL,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
        );
        expect(quotedComma.malformedQuotes).toBe(false);
        expect(quotedComma.columns).toHaveLength(9);
        expect(quotedComma.columns[1]).toBe(
          'Galletas de Avena, Pasas y Miel 300g',
        );

        const escapedQuotes = parseCsvLine(
          '110,"Agua ""Premium"" Alcalina 600ml",525534192835,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,acastro,acastro',
        );
        expect(escapedQuotes.malformedQuotes).toBe(false);
        expect(escapedQuotes.columns).toHaveLength(9);
        expect(escapedQuotes.columns[1]).toBe('Agua "Premium" Alcalina 600ml');

        const unclosed = parseCsvLine('1,"Unclosed quote,010433218194');
        expect(unclosed.malformedQuotes).toBe(true);
      });
    });

        describe('rules/upc.rules', () => {
          it('computes UPC-A check digits, validates 12-digit UPCs, and detects collisions', () => {
            expect(computeUpcACheckDigit('01043321819')).toBe(4);
            expect(validateUpcA('010433218194')).toEqual({
              isTwelveDigits: true,
              isCheckDigitValid: true,
            });
            expect(validateUpcA('600133890832')).toEqual({
              isTwelveDigits: true,
              isCheckDigitValid: false,
            });
            expect(validateUpcA('10433218194')).toEqual({
              isTwelveDigits: false,
              isCheckDigitValid: false,
            });
            expect(validateUpcA('32871O122691')).toEqual({
              isTwelveDigits: false,
              isCheckDigitValid: false,
            });

            const acceptedUpcs = new Map<string, number>([['010433218194', 10]]);
            const upcCollision = validateUpcRule('010433218194', acceptedUpcs);
            expect(upcCollision.cleanUpc).toBe('010433218194');
            expect(upcCollision.errors[0]).toContain('línea 10');
          });
        });

            describe('rules/date.rules', () => {
              it('rejects non-ISO dates, rejects impossible calendar dates, and warns on UpdatedDate < DateAdded', () => {
                expect(parseStrictIsoUtcDate('2026-03-10T15:20:00Z').valid).toBe(true);
                expect(parseStrictIsoUtcDate('2026-02-30T10:00:00Z')).toEqual({
                  valid: false,
                  reason: 'CALENDAR',
                });
                expect(parseStrictIsoUtcDate('15/03/2026 10:00')).toEqual({
                  valid: false,
                  reason: 'FORMAT',
                });

                const d1 = validateIsoDateFieldRule('2026-06-20T10:00:00Z', 'DateAdded');
                const d2 = validateIsoDateFieldRule(
                  '2026-01-05T09:00:00Z',
                  'UpdatedDate',
                );
                expect(
                  checkDateOrderWarningRule(
                    d1.date,
                    d2.date,
                    '2026-06-20T10:00:00Z',
                    '2026-01-05T09:00:00Z',
                  ),
                ).toContain('anterior');
              });
            });

                describe('rules/row-structure, required-fields, category & subcategory-resolver', () => {
                  it('evaluates structure, required fields, and subcategory majority/tie rules atomically', () => {
                    const seen = new Map<string, number>();
                    const validLine =
                      '1,Agua,010433218194,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera';
                    const parsedValid = parseCsvLine(validLine);

                    expect(
                      checkDuplicateLineRule(2, validLine, parsedValid, seen),
                    ).toBeNull();
                    expect(
                      checkDuplicateLineRule(5, validLine, parsedValid, seen)?.status,
                    ).toBe(ImportStatus.DUPLICATE_LINE);
                    expect(checkColumnCountRule(2, validLine, parsedValid)).toBeNull();
                  expect(
                    checkColumnCountRule(3, '1,2,3', parseCsvLine('1,2,3'))?.status,
                  ).toBe(ImportStatus.REJECTED);

                    const normalized = normalizeRowFields([
                      ' 50 ',
                      ' Desc ',
                      ' 010433218194 ',
                      ' beb ',
                      ' beb-agu ',
                      ' 2026-03-10T15:20:00Z ',
                      ' 2026-04-02T18:45:00Z ',
                      ' mrivera ',
                      ' jlopez ',
                    ]);
                    expect(normalized.categoryCode).toBe('BEB');
                    expect(normalized.subCategoryCode).toBe('BEB-AGU');

                    expect(validateSourceIdRule('')).toEqual({ sourceId: null, errors: [] });
                    expect(validateSourceIdRule('50')).toEqual({ sourceId: 50, errors: [] });
                    expect(validateSourceIdRule('abc').errors).toHaveLength(1);

                    expect(validateDescriptionRule('')).toEqual({
                      description: null,
                      error: null,
                      warning: 'UpcDescription está vacío; se guarda como null.',
                    });

                    expect(validateRequiredMaxLengthField('', 'CategoryCode', 20)).toContain(
                      'obligatorio',
                    );

                    expect(
                      decideCategoryWinner(
                        new Map([
                          ['BEB', 2],
                          ['LAC', 2],
                        ]),
                      ),
                    ).toEqual({ kind: 'TIE', tiedCategories: ['BEB', 'LAC'] });

                    const resolutions = new Map([
                      ['LAC-LEC', { kind: 'RESOLVED' as const, categoryCode: 'LAC' }],
                    ]);
                    expect(
                      validateSubCategoryCategoryRule('BEB', 'LAC-LEC', resolutions),
                    ).toContain('LAC');
                  });
                });

                    describe('loader mappers, formatter & evaluateCsvContent orchestrator', () => {
                      it('orchestrates full CSV evaluation and formats summary cleanly', () => {
                        const csv = [
                          HEADER,
                          '50, Agua Mineral , 010433218194 , beb , beb-agu ,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
                          '50, Agua Mineral , 010433218194 , beb , beb-agu ,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
                          '50,,795106933306,BEB,BEB-AGU,2026-06-20T10:00:00Z,2026-01-05T09:00:00Z,dhernandez,acastro',
                          '51,Agua Duplicada,010433218194,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
                          '52,Incorrect Cat,778100434956,LAC,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
                          '53,Tie A,762389568662,SNK,TIE-SUB,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
                          '54,Tie B,791510590692,PAN,TIE-SUB,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
                          '55,Unquoted, comma,759238827452,LAC,LAC-LEC,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,kmartinez,acastro',
                        ].join('\n');

                        const result = evaluateCsvContent(csv);

                        expect(result.totalRowsRead).toBe(8);
                        expect(result.validProducts).toHaveLength(2);
                        expect(extractUniqueCategories(result.validProducts)).toEqual([
                          { code: 'BEB' },
                        ]);
                        expect(extractUniqueSubCategories(result.validProducts)).toEqual([
                          { code: 'BEB-AGU', categoryCode: 'BEB' },
                        ]);

                        expect(formatIssueLines([])).toEqual(['  None.']);
                        expect(
                          formatLoadSummary({
                            totalRowsRead: 8,
                            validRowsInCsv: 2,
                            productsInserted: 2,
                            productsAlreadyExisted: 0,
                            categoriesInDb: 1,
                            subCategoriesInDb: 1,
                            productsInDb: 2,
                            issueRows: [],
                          }),
                        ).toContain('Rows read:              8');
                      });
                    });
                  });
