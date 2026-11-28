export const EXPECTED_HEADERS = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

export const TWELVE_DIGITS_REGEX = /^[0-9]{12}$/;
export const INTEGER_REGEX = /^-?\d+$/;
export const STRICT_ISO_UTC_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;

export const INT32_MIN = -2147483648;
export const INT32_MAX = 2147483647;

export const MAX_SOURCE_ID_LENGTH = 20;
export const MAX_CATEGORY_CODE_LENGTH = 20;
export const MAX_SUB_CATEGORY_CODE_LENGTH = 30;
export const MAX_DESCRIPTION_LENGTH = 200;
export const MAX_USER_IDENTIFIER_LENGTH = 100;

export const BCRYPT_COST = 10;
export const ADMIN_EMAIL = 'admin@prueba.local';
export const MANAGER_EMAIL = 'manager@prueba.local';

