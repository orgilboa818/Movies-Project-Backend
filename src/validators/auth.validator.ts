import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';

export function validateRegister(req: Request, res: Response, next: NextFunction): void {
  if (!req.body || typeof req.body !== 'object') {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Request body is required' });
    return;
  }

  const { username, password } = req.body;

  if (typeof username !== 'string' || !username.trim()) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Username must be a non-empty string' });
    return;
  }

  const trimmedUsername = username.trim();
  if (trimmedUsername.length < 3 || trimmedUsername.length > 50) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Username must be between 3 and 50 characters' });
    return;
  }

  if (typeof password !== 'string' || !password) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Password must be a non-empty string' });
    return;
  }

  if (password.length < 6 || password.length > 128) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Password must be between 6 and 128 characters' });
    return;
  }

  next();
}

export function validateLogin(req: Request, res: Response, next: NextFunction): void {
  if (!req.body || typeof req.body !== 'object') {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Request body is required' });
    return;
  }

  const { username, password } = req.body;

  if (typeof username !== 'string' || !username.trim()) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Username must be a non-empty string' });
    return;
  }

  if (typeof password !== 'string' || !password) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Password must be a non-empty string' });
    return;
  }

  next();
}

export function validateRefresh(req: Request, res: Response, next: NextFunction): void {
  if (!req.body || typeof req.body !== 'object') {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Request body is required' });
    return;
  }

  const { refreshToken } = req.body;

  if (typeof refreshToken !== 'string' || !refreshToken.trim()) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: 'Refresh token is required' });
    return;
  }

  next();
}
