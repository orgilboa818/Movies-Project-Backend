import { Request, Response, NextFunction } from 'express';
import { validateRegister, validateLogin, validateRefresh } from '../../src/validators/auth.validator';
import { StatusCodes } from 'http-status-codes';
import { describe, it, expect, jest } from '@jest/globals';

describe('Auth Validators Unit Tests', () => {
  const mockResponse = () => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnValue(res) as unknown as Response['status'];
    res.json = jest.fn().mockReturnValue(res) as unknown as Response['json'];
    return res;
  };

  describe('validateRegister', () => {
    it('should call next() for valid register payload', () => {
      const req = { body: { username: 'validuser', password: 'password123' } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRegister(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should reject missing body with 400', () => {
      const req = { body: null } as unknown as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRegister(req, res, next);
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ error: 'Request body is required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should reject non-string or empty username with 400', () => {
      const req = { body: { username: 123, password: 'password123' } } as unknown as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRegister(req, res, next);
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ error: 'Username must be a non-empty string' });
    });

    it('should reject uppercase username with 400', () => {
      const req = { body: { username: 'ValidUser', password: 'password123' } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRegister(req, res, next);
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ error: 'Username must be lowercase' });
    });

    it('should reject too short or too long username with 400', () => {
      const req = { body: { username: 'ab', password: 'password123' } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRegister(req, res, next);
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ error: 'Username must be between 3 and 50 characters' });
    });

    it('should accept a trimmed username at the maximum length without changing its value', () => {
      const username = `${'a'.repeat(50)} `;
      const req = { body: { username, password: 'password123' } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRegister(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(req.body.username).toBe(username);
    });

    it('should reject a registration password longer than 128 characters', () => {
      const req = { body: { username: 'validuser', password: 'p'.repeat(129) } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRegister(req, res, next);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ error: 'Password must be between 6 and 128 characters' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should strip unrecognized fields from the parsed body', () => {
      const req = { body: { username: 'validuser', password: 'password123', role: 'admin' } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRegister(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(req.body).toEqual({ username: 'validuser', password: 'password123' });
    });

    it('should reject non-string password with 400', () => {
      const req = { body: { username: 'validuser', password: '' } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRegister(req, res, next);
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ error: 'Password must be a non-empty string' });
    });

    it('should reject password shorter than 6 characters with 400', () => {
      const req = { body: { username: 'validuser', password: '123' } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRegister(req, res, next);
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ error: 'Password must be between 6 and 128 characters' });
    });
  });

  describe('validateLogin', () => {
    it('should call next() for valid login payload', () => {
      const req = { body: { username: 'validuser', password: 'password123' } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateLogin(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('should preserve login behavior without registration length limits', () => {
      const req = {
        body: { username: 'u'.repeat(51), password: 'p'.repeat(129) },
      } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateLogin(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should preserve acceptance of a whitespace-only login password', () => {
      const req = { body: { username: 'validuser', password: '   ' } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateLogin(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(req.body.password).toBe('   ');
    });

    it('should reject uppercase username on login with 400', () => {
      const req = { body: { username: 'ValidUser', password: 'password123' } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateLogin(req, res, next);
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ error: 'Username must be lowercase' });
    });

    it('should reject missing password on login with 400', () => {
      const req = { body: { username: 'validuser' } } as unknown as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateLogin(req, res, next);
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ error: 'Password must be a non-empty string' });
    });
  });

  describe('validateRefresh', () => {
    it('should call next() for valid refresh payload', () => {
      const req = { body: { refreshToken: 'some.refresh.token' } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRefresh(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('should reject non-string and whitespace-only refresh tokens', () => {
      for (const refreshToken of [123, '   ']) {
        const req = { body: { refreshToken } } as unknown as Request;
        const res = mockResponse();
        const next = jest.fn() as NextFunction;

        validateRefresh(req, res, next);

        expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
        expect(res.json).toHaveBeenCalledWith({ error: 'Refresh token is required' });
        expect(next).not.toHaveBeenCalled();
      }
    });

    it('should preserve surrounding whitespace on a nonblank refresh token', () => {
      const refreshToken = ' token.value ';
      const req = { body: { refreshToken } } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRefresh(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(req.body.refreshToken).toBe(refreshToken);
    });

    it('should reject missing refresh token with 400', () => {
      const req = { body: {} } as Request;
      const res = mockResponse();
      const next = jest.fn() as NextFunction;

      validateRefresh(req, res, next);
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ error: 'Refresh token is required' });
    });
  });
});
