import { TWELVE_DIGITS_REGEX } from '../import.constants';
import { UpcValidationResult } from '../import.types';

export function computeUpcACheckDigit(upcDigits: string): number {
  let weightedSum = 0;

  for (let index = 0; index < 11; index += 1) {
    const weight = index % 2 === 0 ? 3 : 1;
    weightedSum += Number(upcDigits[index]) * weight;
  }

  return (10 - (weightedSum % 10)) % 10;
}

export function validateUpcA(upc: string): UpcValidationResult {
  if (!TWELVE_DIGITS_REGEX.test(upc)) {
    return { isTwelveDigits: false, isCheckDigitValid: false };
  }

  const expectedCheckDigit = computeUpcACheckDigit(upc);
  return {
    isTwelveDigits: true,
    isCheckDigitValid: Number(upc[11]) === expectedCheckDigit,
  };
}

export function validateUpcRule(
  rawUpc: string,
  acceptedUpcToLine: ReadonlyMap<string, number>,
): { cleanUpc: string | null; errors: string[] } {
  if (rawUpc.length === 0) {
    return { cleanUpc: null, errors: ['El campo UpcCode es obligatorio.'] };
  }

  const upcValidation = validateUpcA(rawUpc);
  if (!upcValidation.isTwelveDigits) {
    return {
      cleanUpc: null,
      errors: [
        `UpcCode debe tener exactamente 12 dígitos numéricos (valor recibido: "${rawUpc}").`,
      ],
    };
  }

  const errors: string[] = [];
  if (!upcValidation.isCheckDigitValid) {
    errors.push(
      `UpcCode "${rawUpc}" tiene un dígito verificador UPC-A inválido.`,
    );
  }

  const collidingLine = acceptedUpcToLine.get(rawUpc);
  if (collidingLine !== undefined) {
    errors.push(
      `UpcCode "${rawUpc}" repetido: choca con la línea ${collidingLine} previamente cargada.`,
    );
  }

  return { cleanUpc: rawUpc, errors };
}

