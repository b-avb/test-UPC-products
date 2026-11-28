import { CsvLineState, ParsedCsvLine } from './import.types';

function normalizeLineEndings(content: string): string {
  return content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

function stripTrailingNewline(content: string): string {
  if (content.endsWith('\n')) {
    return content.slice(0, -1);
  }
  return content;
}

export function splitCsvPhysicalLines(content: string): string[] {
  const normalized = stripTrailingNewline(normalizeLineEndings(content));
  if (normalized.length === 0) {
    return [];
  }
  return normalized.split('\n');
}

function isHorizontalWhitespace(char: string): boolean {
  return char === ' ' || char === '\t';
}

function flushCurrentColumn(state: CsvLineState): void {
  state.columns.push(state.current);
  state.current = '';
  state.mode = 'UNQUOTED';
}

export function consumeInQuotesStep(
  state: CsvLineState,
  line: string,
  index: number,
): number {
  const char = line[index];
  if (char !== '"') {
    state.current += char;
    return 1;
  }

  const isEscapedQuote = index + 1 < line.length && line[index + 1] === '"';
  if (isEscapedQuote) {
    state.current += '"';
    return 2;
  }

  state.mode = 'AFTER_CLOSING_QUOTE';
  return 1;
}

export function consumeAfterClosingQuoteStep(
  state: CsvLineState,
  char: string,
): void {
  if (char === ',') {
    flushCurrentColumn(state);
    return;
  }

  if (isHorizontalWhitespace(char)) {
    return;
  }

  state.malformedQuotes = true;
  state.current += char;
}

export function consumeUnquotedStep(state: CsvLineState, char: string): void {
  if (char === '"' && state.current.length === 0) {
    state.mode = 'IN_QUOTES';
    return;
  }

  if (char === ',') {
    flushCurrentColumn(state);
    return;
  }

  state.current += char;
}

function dispatchParserStep(
  state: CsvLineState,
  line: string,
  index: number,
): number {
  if (state.mode === 'IN_QUOTES') {
    return consumeInQuotesStep(state, line, index);
  }

  if (state.mode === 'AFTER_CLOSING_QUOTE') {
    consumeAfterClosingQuoteStep(state, line[index]);
    return 1;
  }

  consumeUnquotedStep(state, line[index]);
  return 1;
}

export function parseCsvLine(line: string): ParsedCsvLine {
  const state: CsvLineState = {
    mode: 'UNQUOTED',
    current: '',
    columns: [],
    malformedQuotes: false,
  };

  let index = 0;
  while (index < line.length) {
    index += dispatchParserStep(state, line, index);
  }

  if (state.mode === 'IN_QUOTES') {
    state.malformedQuotes = true;
  }

  state.columns.push(state.current);

  return {
    columns: state.columns,
    malformedQuotes: state.malformedQuotes,
  };
}
