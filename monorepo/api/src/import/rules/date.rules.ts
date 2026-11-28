import { STRICT_ISO_UTC_REGEX } from '../import.constants';
import { IsoDateValidationResult, UtcDateParts } from '../import.types';

function extractUtcDateParts(match: RegExpExecArray): UtcDateParts {
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6]),
  };
}

export function isWithinCalendarBounds(parts: UtcDateParts): boolean {
  return (
    parts.month >= 1 &&
    parts.month <= 12 &&
    parts.day >= 1 &&
    parts.day <= 31 &&
    parts.hour <= 23 &&
    parts.minute <= 59 &&
    parts.second <= 59
  );
}

export function matchesUtcCalendarDate(
  date: Date,
  parts: UtcDateParts,
): boolean {
  return (
    !Number.isNaN(date.getTime()) &&
    date.getUTCFullYear() === parts.year &&
    date.getUTCMonth() + 1 === parts.month &&
    date.getUTCDate() === parts.day &&
    date.getUTCHours() === parts.hour &&
    date.getUTCMinutes() === parts.minute &&
    date.getUTCSeconds() === parts.second
  );
}

export function parseStrictIsoUtcDate(value: string): IsoDateValidationResult {
  const match = STRICT_ISO_UTC_REGEX.exec(value);
  if (!match) {
    return { valid: false, reason: 'FORMAT' };
  }

  const parts = extractUtcDateParts(match);
  if (!isWithinCalendarBounds(parts)) {
    return { valid: false, reason: 'CALENDAR' };
  }

  const date = new Date(
    Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    ),
  );

  if (!matchesUtcCalendarDate(date, parts)) {
    return { valid: false, reason: 'CALENDAR' };
  }

  return { valid: true, date };
}

export function validateIsoDateFieldRule(
  rawValue: string,
  fieldName: 'DateAdded' | 'UpdatedDate',
): { date: Date | null; error: string | null } {
  if (rawValue.length === 0) {
    return { date: null, error: `El campo ${fieldName} es obligatorio.` };
  }

  const parsed = parseStrictIsoUtcDate(rawValue);
  if (parsed.valid) {
    return { date: parsed.date, error: null };
  }

  if (parsed.reason === 'FORMAT') {
    return {
      date: null,
      error: `${fieldName} debe tener el formato YYYY-MM-DDTHH:mm:ssZ (valor recibido: "${rawValue}").`,
    };
  }

  return {
    date: null,
    error: `${fieldName} no corresponde a una fecha real del calendario (valor recibido: "${rawValue}").`,
  };
}

export function checkDateOrderWarningRule(
  dateAdded: Date | null,
  updatedDate: Date | null,
  rawDateAdded: string,
  rawUpdatedDate: string,
): string | null {
  if (!dateAdded || !updatedDate) {
    return null;
  }

  if (updatedDate.getTime() >= dateAdded.getTime()) {
    return null;
  }

  return `UpdatedDate (${rawUpdatedDate}) es anterior a DateAdded (${rawDateAdded}); se guarda tal cual.`;
}

