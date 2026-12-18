import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authenticateToken } from '../../src/middlewares/auth.middleware';
import { config } from '../../src/config/env';
import { StatusCodes } from 'http-status-codes';
import { describe, it, expect, jest } from '@jest/globals';

describe('Auth Middleware Unit Tests', () => {
  const mockResponse = () => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnValue(res) as unknown as Response['status'];
    res.json = jest.fn().mockReturnValue(res) as unknown as Response['json'];
    return res;
  };

  it('should reject missing authorization header with 401', () => {
    const req = { headers: {} } as Request;
    const res = mockResponse();
    const next = jest.fn() as NextFunction;

    authenticateToken(req, res, next);
    expect(res.status).toHaveBeenCalledWith(StatusCodes.UNAUTHORIZED);
    expect(res.json).toHaveBeenCalledWith({ error: 'Access token missing or malformed' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject non-Bearer authorization header with 401', () => {
    const req = { headers: { authorization: 'Basic 12345' } } as unknown as Request;
    const res = mockResponse();
    const next = jest.fn() as NextFunction;

    authenticateToken(req, res, next);
    expect(res.status).toHaveBeenCalledWith(StatusCodes.UNAUTHORIZED);
    expect(res.json).toHaveBeenCalledWith({ error: 'Access token missing or malformed' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject empty Bearer token with 401', () => {
    const req = { headers: { authorization: 'Bearer ' } } as Request;
    const res = mockResponse();
    const next = jest.fn() as NextFunction;

    authenticateToken(req, res, next);
    expect(res.status).toHaveBeenCalledWith(StatusCodes.UNAUTHORIZED);
    expect(res.json).toHaveBeenCalledWith({ error: 'Access token missing or malformed' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject invalid or expired access token with 401', () => {
    const req = { headers: { authorization: 'Bearer invalid.jwt.token' } } as Request;
    const res = mockResponse();
    const next = jest.fn() as NextFunction;

    authenticateToken(req, res, next);
    expect(res.status).toHaveBeenCalledWith(StatusCodes.UNAUTHORIZED);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid or expired access token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject access token with invalid payload structure with 401', () => {
    const badPayloadToken = jwt.sign({ userId: 123 }, config.jwtAccessSecret);
    const req = { headers: { authorization: `Bearer ${badPayloadToken}` } } as Request;
    const res = mockResponse();
    const next = jest.fn() as NextFunction;

    authenticateToken(req, res, next);
    expect(res.status).toHaveBeenCalledWith(StatusCodes.UNAUTHORIZED);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid access token payload' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should authenticate successfully with valid access token, attach req.user, and call next()', () => {
    const payload = { userId: '507f1f77bcf86cd799439011', username: 'testuser' };
    const validToken = jwt.sign(payload, config.jwtAccessSecret, { expiresIn: '15m' });
    const req = { headers: { authorization: `Bearer ${validToken}` } } as unknown as Request;
    const res = mockResponse();
    const next = jest.fn() as NextFunction;

    authenticateToken(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toEqual(expect.objectContaining(payload));
    expect(res.status).not.toHaveBeenCalled();
  });
});
