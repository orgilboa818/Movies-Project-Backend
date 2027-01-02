import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { StatusCodes } from 'http-status-codes';

export interface AuthPayload {
  userId: string;
  username: string;
}

declare module 'express' {
  interface Request {
    user?: AuthPayload;
  }
}

export const authenticateToken = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Access token missing or malformed' });
    return;
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Access token missing or malformed' });
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret) as unknown;
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof (decoded as AuthPayload).userId !== 'string' ||
      typeof (decoded as AuthPayload).username !== 'string'
    ) {
      res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid access token payload' });
      return;
    }

    req.user = decoded as AuthPayload;
    next();
  } catch {
    res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid or expired access token' });
  }
};


