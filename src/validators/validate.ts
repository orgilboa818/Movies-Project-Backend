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

