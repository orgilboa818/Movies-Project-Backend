import { NextFunction, Request, RequestHandler, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';

export interface ValidateBodyOptions {
  requireAtLeastOne?: boolean;
}

function readPlainObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

/**
 * Builds an Express middleware that validates `req.body` against a Zod schema.
 */
export function validateBody(
  schema: z.ZodTypeAny,
  options: ValidateBodyOptions = {},
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const body = readPlainObject(req.body);
    if (!body) {
      res.status(StatusCodes.BAD_REQUEST).json({ error: 'Request body is required' });
      return;
    }

    const result = schema.safeParse(body);
    if (!result.success) {
      const message = result.error.issues[0]?.message ?? 'Invalid request body';
      res.status(StatusCodes.BAD_REQUEST).json({ error: message });
      return;
    }

    if (
      options.requireAtLeastOne &&
      (typeof result.data !== 'object' ||
        result.data === null ||
        Object.keys(result.data as Record<string, unknown>).length === 0)
    ) {
      res.status(StatusCodes.BAD_REQUEST).json({ error: 'At least one editable field must be provided' });
      return;
    }

    req.body = result.data;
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

  if (!Number.isSafeInteger(page) || page < 1) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'page must be a positive integer' });
    return;
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_PAGINATION_LIMIT) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: `limit must be an integer between 1 and ${MAX_PAGINATION_LIMIT}` });
    return;
  }

  if (!Number.isSafeInteger((page - 1) * limit)) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Pagination offset is too large' });
    return;
  }

  next();
}
