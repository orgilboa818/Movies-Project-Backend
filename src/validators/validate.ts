import { NextFunction, Request, RequestHandler, Response } from 'express';
import { StatusCodes } from 'http-status-codes';

export type FieldValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export type FieldValidator<T = unknown> = (value: unknown) => FieldValidationResult<T>;

export interface StringFieldOptions {
  label: string;
  required: boolean;
  trim?: boolean;
  min?: number;
  max?: number;
  requiredMessage?: string;
  typeMessage?: string;
  lengthMessage?: string;
}

export interface IntegerFieldOptions {
  label: string;
  required: boolean;
  min: number;
  max: number | (() => number);
  requiredMessage?: string;
}

export interface StringArrayFieldOptions {
  label: string;
  required: boolean;
  minItems?: number;
  maxItemLength: number;
  requiredMessage?: string;
}

export interface ValidateBodyOptions {
  requireAtLeastOne?: boolean;
}

function readPlainObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

export function stringField(options: StringFieldOptions): FieldValidator<string | undefined> {
  const { label, required, trim = true, min, max } = options;

  return (value: unknown) => {
    if (value === undefined) {
      if (required) {
        return { ok: false, error: options.requiredMessage ?? `${label} is required and must be a non-empty string` };
      }
      return { ok: true, value: undefined };
    }

    if (typeof value !== 'string') {
      return { ok: false, error: options.typeMessage ?? `${label} must be a non-empty string` };
    }

    const normalized = trim ? value.trim() : value;
    if (!normalized) {
      return { ok: false, error: options.typeMessage ?? `${label} must be a non-empty string` };
    }

    if (min !== undefined && normalized.length < min && max !== undefined) {
      return { ok: false, error: options.lengthMessage ?? `${label} must be between ${min} and ${max} characters` };
    }
    if (min !== undefined && normalized.length < min) {
      return { ok: false, error: options.lengthMessage ?? `${label} must be at least ${min} characters` };
    }
    if (max !== undefined && normalized.length > max) {
      return { ok: false, error: options.lengthMessage ?? `${label} must be at most ${max} characters` };
    }

    return { ok: true, value: normalized };
  };
}

export function integerField(options: IntegerFieldOptions): FieldValidator<number | undefined> {
  const { label, required, min } = options;

  return (value: unknown) => {
    if (value === undefined) {
      if (required) {
        return { ok: false, error: options.requiredMessage ?? `${label} is required and must be an integer` };
      }
      return { ok: true, value: undefined };
    }

    const max = typeof options.max === 'function' ? options.max() : options.max;
    if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
      return { ok: false, error: `${label} must be an integer between ${min} and ${max}` };
    }

    return { ok: true, value };
  };
}

export function stringArrayField(options: StringArrayFieldOptions): FieldValidator<string[] | undefined> {
  const { label, required, minItems = 1, maxItemLength } = options;

  return (value: unknown) => {
    if (value === undefined) {
      if (required) {
        return { ok: false, error: options.requiredMessage ?? `${label} is required and must be a non-empty array of strings` };
      }
      return { ok: true, value: undefined };
    }

    if (!Array.isArray(value) || value.length < minItems) {
      return {
        ok: false,
        error: `${label} must contain at least ${minItems} non-empty string(s) (max ${maxItemLength} characters each)`,
      };
    }

    const normalized: string[] = [];
    for (const item of value) {
      if (typeof item !== 'string' || !item.trim() || item.trim().length > maxItemLength) {
        return {
          ok: false,
          error: `${label} must contain at least ${minItems} non-empty string(s) (max ${maxItemLength} characters each)`,
        };
      }
      normalized.push(item.trim());
    }

    return { ok: true, value: normalized };
  };
}

/**
 * Builds an Express middleware that validates and strips unknown fields from `req.body`.
 */
export function validateBody(
  rules: Record<string, FieldValidator<unknown>>,
  options: ValidateBodyOptions = {},
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const body = readPlainObject(req.body);
    if (!body) {
      res.status(StatusCodes.BAD_REQUEST).json({ error: 'Request body is required' });
      return;
    }

    const sanitized: Record<string, unknown> = {};
    for (const [field, validate] of Object.entries(rules)) {
      const result = validate(body[field]);
      if (!result.ok) {
        res.status(StatusCodes.BAD_REQUEST).json({ error: result.error });
        return;
      }
      if (result.value !== undefined) {
        sanitized[field] = result.value;
      }
    }

    if (options.requireAtLeastOne && Object.keys(sanitized).length === 0) {
      res.status(StatusCodes.BAD_REQUEST).json({ error: 'At least one editable field must be provided' });
      return;
    }

    req.body = sanitized;
    next();
  };
}

/**
 * Extracts a single query string, rejecting repeated query params (e.g., `?page=1&page=2`).
 */
export function singleQueryString(value: unknown): { ok: true; value: string | undefined } | { ok: false } {
  if (value === undefined) {
    return { ok: true, value: undefined };
  }
  if (typeof value === 'string') {
    return { ok: true, value };
  }
  return { ok: false };
}

const MAX_PAGINATION_LIMIT = 100;

/**
 * Validates optional `page` and `limit` pagination query parameters.
 */
export function validatePaginationQuery(req: Request, res: Response, next: NextFunction): void {
  const pageParam = singleQueryString(req.query.page);
  const limitParam = singleQueryString(req.query.limit);

  if (!pageParam.ok || !limitParam.ok) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Duplicate query parameters are not allowed' });
    return;
  }

  const page = pageParam.value === undefined ? 1 : Number(pageParam.value);
  const limit = limitParam.value === undefined ? 20 : Number(limitParam.value);

  if (!Number.isInteger(page) || page < 1) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'page must be a positive integer' });
    return;
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGINATION_LIMIT) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: `limit must be an integer between 1 and ${MAX_PAGINATION_LIMIT}` });
    return;
  }

  next();
}
