/**
 * Input validation helpers.
 * Each function throws a ValidationError with a specific code and status.
 */

export class ValidationError extends Error {
  public statusCode: number;
  public code: string;

  constructor(message: string, code: string, statusCode = 400) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/** Ensure a value is present (not null/undefined/empty string) */
export function required(value: unknown, name: string): asserts value is NonNullable<unknown> {
  if (value === undefined || value === null) {
    throw new ValidationError(`${name} is required`, 'REQUIRED');
  }
  if (typeof value === 'string' && value.trim() === '') {
    throw new ValidationError(`${name} is required`, 'REQUIRED');
  }
}

/** Ensure a value is a valid number (or numeric string) */
export function isNumber(value: unknown, name: string): asserts value is number {
  const num = Number(value);
  if (Number.isNaN(num)) {
    throw new ValidationError(`${name} must be a number`, 'INVALID_NUMBER');
  }
}

/** Ensure a value is a positive integer */
export function isPositiveInt(value: unknown, name: string): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ValidationError(`${name} must be a positive integer`, 'INVALID_INTEGER');
  }
  return num;
}

/** Ensure a value is a positive number (can be decimal) */
export function isPositiveNumber(value: unknown, name: string): number {
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) {
    throw new ValidationError(`${name} must be a positive number`, 'INVALID_NUMBER');
  }
  return num;
}

/** Ensure a string is a valid email format */
export function isEmail(value: unknown): string {
  const str = String(value || '');
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(str)) {
    throw new ValidationError('Invalid email format', 'INVALID_EMAIL');
  }
  return str.trim().toLowerCase();
}

/** Ensure a value is one of the allowed values */
export function isIn<T>(value: T, allowed: T[], name: string): T {
  if (!allowed.includes(value)) {
    throw new ValidationError(
      `${name} must be one of: ${allowed.join(', ')}`,
      'INVALID_VALUE'
    );
  }
  return value;
}

/** Ensure a string length is within range */
export function isLength(value: unknown, min: number, max: number, name: string): string {
  const str = String(value || '');
  if (str.length < min || str.length > max) {
    throw new ValidationError(
      `${name} must be between ${min} and ${max} characters`,
      'INVALID_LENGTH'
    );
  }
  return str;
}

/** Sanitize a string: trim whitespace, strip basic HTML tags */
export function sanitize(value: unknown): string {
  return String(value || '')
    .trim()
    .replace(/<[^>]*>/g, '');
}

/**
 * Ensure a password meets strength requirements:
 * - Min 8 characters
 * - Max 128 characters
 * - At least 1 uppercase letter
 * - At least 1 lowercase letter
 * - At least 1 digit
 * - At least 1 special character
 */
export function isStrongPassword(value: unknown, name: string): string {
  const str = String(value || '');
  if (str.length < 8 || str.length > 128) {
    throw new ValidationError(
      `${name} must be between 8 and 128 characters`,
      'WEAK_PASSWORD'
    );
  }
  if (!/[A-Z]/.test(str)) {
    throw new ValidationError(
      `${name} must contain at least 1 uppercase letter`,
      'WEAK_PASSWORD'
    );
  }
  if (!/[a-z]/.test(str)) {
    throw new ValidationError(
      `${name} must contain at least 1 lowercase letter`,
      'WEAK_PASSWORD'
    );
  }
  if (!/[0-9]/.test(str)) {
    throw new ValidationError(
      `${name} must contain at least 1 digit`,
      'WEAK_PASSWORD'
    );
  }
  if (!/[!@#$%^&*()_+\-=\[\]{}|;':",./<>?~`\\]/.test(str)) {
    throw new ValidationError(
      `${name} must contain at least 1 special character`,
      'WEAK_PASSWORD'
    );
  }
  return str;
}
