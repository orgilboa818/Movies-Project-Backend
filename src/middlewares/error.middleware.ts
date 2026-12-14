import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import mongoose from 'mongoose';
import { logger } from '../config/logger';
import { AppError } from '../errors';

interface NormalizedError {
  status: number;
  clientMessage: string;
  logMessage: string;
  stack?: string;
}

interface ErrorMapping {
  matches: (err: unknown) => boolean;
  status: number;
  clientMessage: string;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const ERROR_MAPPINGS: ErrorMapping[] = [
  {
    matches: (err) => err instanceof SyntaxError && isPlainRecord(err) && err.type === 'entity.parse.failed',
    status: StatusCodes.BAD_REQUEST,
    clientMessage: 'Invalid JSON payload',
  },
  {
    matches: (err) => err instanceof mongoose.Error.ValidationError,
    status: StatusCodes.BAD_REQUEST,
    clientMessage: 'Validation failed',
  },
  {
    matches: (err) => err instanceof mongoose.Error.CastError,
    status: StatusCodes.BAD_REQUEST,
    clientMessage: 'Invalid resource identifier',
  },
  {
    matches: (err) => isPlainRecord(err) && err.code === 11000,
    status: StatusCodes.CONFLICT,
    clientMessage: 'Resource already exists',
  },
];

function normalizeError(err: unknown): NormalizedError {
  const stack = err instanceof Error ? err.stack : undefined;
  const logMessage = err instanceof Error ? err.message : String(err ?? 'Unknown error');

  if (err instanceof AppError) {
    return { status: err.statusCode, clientMessage: err.message, logMessage, stack };
  }

  const matched = ERROR_MAPPINGS.find((mapping) => mapping.matches(err));
  if (matched) {
    return { status: matched.status, clientMessage: matched.clientMessage, logMessage, stack };
  }

  return {
    status: StatusCodes.INTERNAL_SERVER_ERROR,
    clientMessage: 'Internal Server Error',
    logMessage,
    stack,
  };
}

export function errorHandler(err: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  const { status, clientMessage, logMessage, stack } = normalizeError(err);

  if (status >= StatusCodes.INTERNAL_SERVER_ERROR) {
    logger.error(logMessage, stack ? { stack } : undefined);
  } else {
    logger.warn(logMessage);
  }

  res.status(status).json({ error: clientMessage });
}
