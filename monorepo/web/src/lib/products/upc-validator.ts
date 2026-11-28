import { TWELVE_DIGITS_REGEX } from './products.constants';

export function computeUpcACheckDigit(upcDigits: string): number {
  let weightedSum = 0;

  for (let index = 0; index < 11; index += 1) {
    const weight = index % 2 === 0 ? 3 : 1;
    weightedSum += Number(upcDigits[index]) * weight;
  }

  return (10 - (weightedSum % 10)) % 10;
}

export function validateUpcCodeClient(rawUpcCode: string): string | null {
  const trimmed = rawUpcCode.trim();

  if (trimmed.length === 0) {
    return 'El código UPC es obligatorio.';
  }

  if (!TWELVE_DIGITS_REGEX.test(trimmed)) {
    return 'El código UPC debe tener exactamente 12 dígitos numéricos.';
  }

  const expectedCheckDigit = computeUpcACheckDigit(trimmed);
  if (Number(trimmed[11]) !== expectedCheckDigit) {
    return 'El código UPC tiene un dígito verificador UPC-A inválido.';
  }

  return null;
}

