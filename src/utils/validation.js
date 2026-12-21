/**
 * Shared form validation helpers for customer names and 10-digit mobile numbers.
 */

const VALID_NAME_REGEX = /^[\p{L}][\p{L}\s.'-]{1,}$/u;
const TEN_DIGIT_NUMBER_REGEX = /^\d{10}$/;

export function isValidPersonName(value) {
  const trimmed = String(value || '').trim();
  if (trimmed.length < 2) return false;
  return VALID_NAME_REGEX.test(trimmed);
}

export function isValidTenDigitNumber(value) {
  const trimmed = String(value || '').trim();
  return TEN_DIGIT_NUMBER_REGEX.test(trimmed);
}
