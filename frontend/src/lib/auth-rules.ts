/**
 * Field rules from the task spec. Mirrors `backend/src/common/validation/auth-rules.ts`;
 * the back end stays the source of truth and re-validates every request.
 */
export const NAME_MIN_LENGTH = 3;
export const NAME_MAX_LENGTH = 50;
export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export interface PasswordRule {
  id: 'length' | 'letter' | 'number' | 'special';
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: PasswordRule[] = [
  {
    id: 'length',
    label: `At least ${PASSWORD_MIN_LENGTH} characters`,
    test: (p) => p.length >= PASSWORD_MIN_LENGTH,
  },
  {
    id: 'letter',
    label: 'At least one letter',
    test: (p) => /[A-Za-z]/.test(p),
  },
  { id: 'number', label: 'At least one number', test: (p) => /\d/.test(p) },
  {
    id: 'special',
    label: 'At least one special character',
    test: (p) => /[^A-Za-z0-9\s]/.test(p),
  },
];
