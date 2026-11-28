function padTwoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatUtcDateTime(isoUtcString: string): string {
  const date = new Date(isoUtcString);
  if (Number.isNaN(date.getTime())) {
    return isoUtcString;
  }

  const year = date.getUTCFullYear();
  const month = padTwoDigits(date.getUTCMonth() + 1);
  const day = padTwoDigits(date.getUTCDate());
  const hours = padTwoDigits(date.getUTCHours());
  const minutes = padTwoDigits(date.getUTCMinutes());
  const seconds = padTwoDigits(date.getUTCSeconds());

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

