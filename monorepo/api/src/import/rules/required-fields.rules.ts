import {
  INT32_MAX,
  INT32_MIN,
  INTEGER_REGEX,
  MAX_DESCRIPTION_LENGTH,
  MAX_SOURCE_ID_LENGTH,
  MAX_USER_IDENTIFIER_LENGTH,
} from '../import.constants';

export function validateRequiredMaxLengthField(
  value: string,
  fieldName: string,
  maxLength: number,
): string | null {
  if (value.length === 0) {
    return `El campo ${fieldName} es obligatorio.`;
  }

  if (value.length > maxLength) {
    return `El campo ${fieldName} supera el máximo de ${maxLength} caracteres.`;
  }

  return null;
}

export function validateSourceIdRule(rawId: string): {
  sourceId: number | null;
  errors: string[];
} {
  if (rawId.length === 0) {
    return { sourceId: null, errors: [] };
  }

  const errors: string[] = [];
  if (rawId.length > MAX_SOURCE_ID_LENGTH) {
    errors.push(
      `El campo Id supera el máximo de ${MAX_SOURCE_ID_LENGTH} caracteres.`,
    );
  }

  if (!INTEGER_REGEX.test(rawId)) {
    errors.push(`El campo Id ("${rawId}") debe ser un número entero.`);
    return { sourceId: null, errors };
  }

  const numericId = Number(rawId);
  const isWithinInt32Range =
    Number.isSafeInteger(numericId) &&
    numericId >= INT32_MIN &&
    numericId <= INT32_MAX;

  if (!isWithinInt32Range) {
    errors.push(
      `El campo Id ("${rawId}") está fuera del rango entero permitido.`,
    );
    return { sourceId: null, errors };
  }

  return { sourceId: numericId, errors };
}

export function validateDescriptionRule(rawDescription: string): {
  description: string | null;
  error: string | null;
  warning: string | null;
} {
  if (rawDescription.length > MAX_DESCRIPTION_LENGTH) {
    return {
      description: null,
      error: `El campo UpcDescription supera el máximo de ${MAX_DESCRIPTION_LENGTH} caracteres.`,
      warning: null,
    };
  }

  if (rawDescription.length === 0) {
    return {
      description: null,
      error: null,
      warning: 'UpcDescription está vacío; se guarda como null.',
    };
  }

  return {
    description: rawDescription,
    error: null,
    warning: null,
  };
}

export function validateAuditFieldsRule(
  addedBy: string,
  modifiedBy: string,
): string[] {
  const errors: string[] = [];
  const addedByError = validateRequiredMaxLengthField(
    addedBy,
    'AddedBy',
    MAX_USER_IDENTIFIER_LENGTH,
  );
  const modifiedByError = validateRequiredMaxLengthField(
    modifiedBy,
    'ModifiedBy',
    MAX_USER_IDENTIFIER_LENGTH,
  );

  if (addedByError) {
    errors.push(addedByError);
  }
  if (modifiedByError) {
    errors.push(modifiedByError);
  }

  return errors;
}

