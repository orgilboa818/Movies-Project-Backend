import { z } from 'zod';

export function nonEmptyString(label: string, max: number) {
  return z
    .string({
      required_error: `${label} is required and must be a non-empty string`,
      invalid_type_error: `${label} must be a non-empty string`,
    })
    .trim()
    .min(1, `${label} must be a non-empty string`)
    .max(max, `${label} must be at most ${max} characters`);
}

export function nonEmptyStringArray(label: string, maxItemLength: number) {
  const itemError = `${label} must contain at least 1 non-empty string(s) (max ${maxItemLength} characters each)`;
  return z
    .array(
      z
        .string({ invalid_type_error: itemError })
        .trim()
        .min(1, itemError)
        .max(maxItemLength, itemError),
      {
        required_error: `${label} is required and must be a non-empty array of strings`,
        invalid_type_error: itemError,
      },
    )
    .min(1, itemError);
}