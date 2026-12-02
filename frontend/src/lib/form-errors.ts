import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '../api/client';

/**
 * Puts server-side field errors (e.g. a 400 from the API's validation pipe) onto
 * the matching inputs. Returns the message to show in the form-level alert, if any.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  fields: readonly Path<T>[],
  setError: UseFormSetError<T>,
): string {
  if (!(error instanceof ApiError)) return 'Something went wrong. Please try again.';

  let matchedField = false;
  for (const field of fields) {
    const messages = error.fieldErrors[field];
    if (messages?.length) {
      setError(field, { type: 'server', message: messages[0] });
      matchedField = true;
    }
  }

  if (error.status === 429) return 'Too many attempts. Please wait a minute and try again.';
  return matchedField ? '' : error.message;
}
