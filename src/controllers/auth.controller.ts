import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { AuthService } from "../services/auth.service";

export class AuthController {
  static async register(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { username, password } = req.body;
      const result = await AuthService.register(username, password);
      res.status(StatusCodes.CREATED).json({
        message: "User registered successfully",
        ...result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  static async login(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { username, password } = req.body;
      const result = await AuthService.login(username, password);
      res.status(StatusCodes.OK).json({
        message: "Login successful",
        ...result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  static async refresh(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { refreshToken } = req.body;
      const result = await AuthService.refreshAccessToken(refreshToken);
      res.status(StatusCodes.OK).json({
        message: "Token refreshed successfully",
        ...result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  static async logout(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const authorization = req.header("Authorization");
    const [scheme, token] = authorization?.split(" ") ?? [];
    if (scheme !== "Bearer" || !token) {
      res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: "Authorization header with Bearer token is required" });
      return;
    }

    try {
      const result = await AuthService.logout(token);
      if (result.status === StatusCodes.FORBIDDEN) {
        res.status(StatusCodes.FORBIDDEN).json({ error: result.message });
        return;
      }
      res.status(StatusCodes.OK).json({ message: result.message });
    } catch (error: unknown) {
      next(error);
    }
  }
}
