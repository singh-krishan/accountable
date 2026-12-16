import type { FieldErrors, FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '../api/client';
import { missingSummary } from './forms';

/** The summary line for a form that failed its own checks (spec F-2). */
export function invalidSummary<T extends FieldValues>(
  errors: FieldErrors<T>,
  required: Partial<Record<keyof T, string>>,
  record: string,
): string {
  const missing = (Object.keys(required) as (keyof T)[])
    .filter((key) => errors[key]?.type === 'required' || /is required\.$/.test(String(errors[key]?.message ?? '')))
    .map((key) => required[key]!);
  return missing.length ? missingSummary(missing, record) : 'Some fields need attention.';
}

/** Show the backend's 422 messages on their fields. Returns the summary to show. */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: (keyof T)[],
): string {
  if (error instanceof ApiError) {
    for (const [field, message] of Object.entries(error.fieldErrors)) {
      if ((fields as string[]).includes(field)) setError(field as Path<T>, { type: 'server', message });
    }
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}
