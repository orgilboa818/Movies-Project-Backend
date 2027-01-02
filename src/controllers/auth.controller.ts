import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { StatusCodes } from 'http-status-codes';

export class AuthController {
  static async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { username, password } = req.body;
      const result = await AuthService.register(username, password);
      res.status(StatusCodes.CREATED).json({
        message: 'User registered successfully',
        ...result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { username, password } = req.body;
      const result = await AuthService.login(username, password);
      res.status(StatusCodes.OK).json({
        message: 'Login successful',
        ...result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  static async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = req.body;
      const result = await AuthService.refreshAccessToken(refreshToken);
      res.status(StatusCodes.OK).json({
        message: 'Token refreshed successfully',
        ...result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}

