/**
 * HTML sanitization and string safety utilities.
 */

/**
 * Strip all HTML tags from a string.
 * Simple regex-based approach — adequate for basic XSS prevention.
 */
export function stripHtml(str: string): string {
  return str.replace(/<[^>]*>/g, '');
}

/**
 * Sanitize a string: strip HTML, trim whitespace, optionally truncate.
 */
export function sanitizeString(str: unknown, maxLen?: number): string {
  let sanitized = String(str || '')
    .trim()
    .replace(/<[^>]*>/g, '');

  if (maxLen !== undefined && sanitized.length > maxLen) {
    sanitized = sanitized.slice(0, maxLen);
  }
  return sanitized;
}

/**
 * Sanitize multiple fields of an object based on a schema.
 *
 * Schema format:
 * ```
 * { fieldName: { maxLen?: number, stripHtml?: boolean, pattern?: RegExp } }
 * ```
 */
export function sanitizeObject<T extends Record<string, unknown>>(
  obj: T,
  schema: Record<string, { maxLen?: number; stripHtml?: boolean; pattern?: RegExp }>
): T {
  const result = { ...obj };
  for (const [key, rules] of Object.entries(schema)) {
    if (key in result) {
      let value = String(result[key] ?? '');
      if (rules.stripHtml !== false) {
        value = stripHtml(value);
      }
      if (rules.maxLen !== undefined && value.length > rules.maxLen) {
        value = value.slice(0, rules.maxLen);
      }
      if (rules.pattern) {
        value = value.replace(rules.pattern, '');
      }
      (result as any)[key] = value;
    }
  }
  return result;
}
