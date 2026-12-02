/**
 * Field rules from the task spec, kept in one place so DTOs, Swagger docs and
 * error messages never drift apart. The front end mirrors these values in
 * `frontend/src/lib/auth-rules.ts`.
 */
export const NAME_MIN_LENGTH = 3;
export const NAME_MAX_LENGTH = 50;

export const EMAIL_MAX_LENGTH = 254; // RFC 5321 limit for a full address

export const PASSWORD_MIN_LENGTH = 8;
// Upper bound keeps hashing cost predictable and blocks very large payloads.
export const PASSWORD_MAX_LENGTH = 128;

export const PASSWORD_LETTER_REGEX = /[A-Za-z]/;
export const PASSWORD_NUMBER_REGEX = /\d/;
// Any printable character that is not a letter, digit or whitespace.
export const PASSWORD_SPECIAL_REGEX = /[^A-Za-z0-9\s]/;
