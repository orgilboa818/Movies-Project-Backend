import { describe, it, expect, jest } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AppError, MovieNotFoundError, UsernameAlreadyExistsError } from '../../src/errors';
import { errorHandler } from '../../src/middlewares/error.middleware';

function createMockResponse(): {
  res: Response;
  statusMock: jest.Mock;
  jsonMock: jest.Mock;
} {
  const jsonMock = jest.fn();
  const statusMock = jest.fn(() => ({ json: jsonMock }));
  const res = { status: statusMock } as unknown as Response;
  return { res, statusMock, jsonMock };
}

describe('errorHandler middleware', () => {
  const req = {} as Request;
  const next = jest.fn() as unknown as NextFunction;

  it('handles null or undefined errors without throwing', () => {
    const { res, statusMock, jsonMock } = createMockResponse();

    expect(() => errorHandler(null, req, res, next)).not.toThrow();
    expect(statusMock).toHaveBeenCalledWith(500);
    expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal Server Error' });
  });

  it('returns status and message for AppError and its subclasses', () => {
    const { res, statusMock, jsonMock } = createMockResponse();

    errorHandler(new AppError(404, 'Movie not found'), req, res, next);

    expect(statusMock).toHaveBeenCalledWith(404);
    expect(jsonMock).toHaveBeenCalledWith({ error: 'Movie not found' });

    const sub = createMockResponse();
    errorHandler(new MovieNotFoundError(), req, sub.res, next);
    expect(sub.statusMock).toHaveBeenCalledWith(404);
    expect(sub.jsonMock).toHaveBeenCalledWith({ error: 'Movie not found' });

    const conflict = createMockResponse();
    errorHandler(new UsernameAlreadyExistsError(), req, conflict.res, next);
    expect(conflict.statusMock).toHaveBeenCalledWith(409);
    expect(conflict.jsonMock).toHaveBeenCalledWith({ error: 'Username already exists' });
  });

  it('maps JSON body-parser SyntaxError to 400 without leaking parser details', () => {
    const { res, statusMock, jsonMock } = createMockResponse();
    const syntaxErr = Object.assign(new SyntaxError('Unexpected token b in JSON at position 1'), {
      status: 400,
      type: 'entity.parse.failed',
    });

    errorHandler(syntaxErr, req, res, next);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(jsonMock).toHaveBeenCalledWith({ error: 'Invalid JSON payload' });
  });

  it('maps Mongoose ValidationError to 400 without exposing raw internals', () => {
    const { res, statusMock, jsonMock } = createMockResponse();
    const validationErr = new mongoose.Error.ValidationError();

    errorHandler(validationErr, req, res, next);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(jsonMock).toHaveBeenCalledWith({ error: 'Validation failed' });
  });

  it('maps Mongoose CastError to 400', () => {
    const { res, statusMock, jsonMock } = createMockResponse();
    const castErr = new mongoose.Error.CastError('ObjectId', 'bad-id', '_id');

    errorHandler(castErr, req, res, next);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(jsonMock).toHaveBeenCalledWith({ error: 'Invalid resource identifier' });
  });

  it('maps Mongo duplicate key error (11000) to 409', () => {
    const { res, statusMock, jsonMock } = createMockResponse();
    const dupErr = Object.assign(new Error('E11000 duplicate key error'), { code: 11000 });

    errorHandler(dupErr, req, res, next);

    expect(statusMock).toHaveBeenCalledWith(409);
    expect(jsonMock).toHaveBeenCalledWith({ error: 'Resource already exists' });
  });

  it('hides unexpected internal error messages', () => {
    const { res, statusMock, jsonMock } = createMockResponse();

    errorHandler(new Error('mongodb://secret-connection-failed'), req, res, next);

    expect(statusMock).toHaveBeenCalledWith(500);
    expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal Server Error' });
  });

  it('delegates to next(err) when headers have already been sent', () => {
    const { res, statusMock, jsonMock } = createMockResponse();
    (res as unknown as { headersSent: boolean }).headersSent = true;
    const localNext = jest.fn() as unknown as NextFunction;
    const err = new Error('stream failure');

    errorHandler(err, req, res, localNext);

    expect(localNext).toHaveBeenCalledWith(err);
    expect(statusMock).not.toHaveBeenCalled();
    expect(jsonMock).not.toHaveBeenCalled();
  });
});
