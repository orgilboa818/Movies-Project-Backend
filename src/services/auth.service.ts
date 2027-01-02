import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { User, IUser } from '../models/user.model';
import { config } from '../config/env';
import {
  InvalidCredentialsError,
  InvalidRefreshTokenError,
  UsernameAlreadyExistsError,
} from '../errors';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  user: {
    id: string;
    username: string;
  };
  tokens: TokenPair;
}

export interface TokenInfo {
  userId: string;
}

export interface LogoutResult {
  status: 200 | 403;
  message: string;
}

export class AuthService {
  static async register(username: string, password: string): Promise<AuthResult> {
    try {
      const trimmedUsername = username.trim().toLowerCase();
      const existing = await User.findOne({ username: trimmedUsername });
      if (existing) {
        throw new UsernameAlreadyExistsError();
      }

      // Pre-hash password with HMAC-SHA256 using the pepper per salt-pepper-auth standard
      const peppered = crypto.createHmac('sha256', config.passwordPepper).update(password).digest('hex');
      const passwordHash = await bcrypt.hash(peppered, 10);

      const user = new User({
        username: trimmedUsername,
        passwordHash,
      });

      const tokens = this.generateTokens(user);
      user.tokens.push(tokens.refreshToken);
      await user.save();

      return {
        user: {
          id: user._id.toString(),
          username: user.username,
        },
        tokens,
      };
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && (error as { code?: number }).code === 11000) {
        throw new UsernameAlreadyExistsError();
      }
      throw error;
    }
  }

  static async login(username: string, password: string): Promise<AuthResult> {
    const trimmedUsername = username.trim().toLowerCase();
    const user = await User.findOne({ username: trimmedUsername });
    if (!user) {
      throw new InvalidCredentialsError();
    }

    // Pre-hash password with HMAC-SHA256 using the pepper per salt-pepper-auth standard
    const peppered = crypto.createHmac('sha256', config.passwordPepper).update(password).digest('hex');
    const isMatch = await bcrypt.compare(peppered, user.passwordHash);
    if (!isMatch) {
      throw new InvalidCredentialsError();
    }

    const tokens = this.generateTokens(user);
    user.tokens.push(tokens.refreshToken);
    await user.save();

    return {
      user: {
        id: user._id.toString(),
        username: user.username,
      },
      tokens,
    };
  }

  static async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string }> {
    let decoded: TokenInfo;
    try {
      decoded = jwt.verify(refreshToken, config.jwtRefreshSecret) as TokenInfo;
    } catch {
      throw new InvalidRefreshTokenError();
    }

    if (typeof decoded !== 'object' || decoded === null || typeof decoded.userId !== 'string') {
      throw new InvalidRefreshTokenError();
    }

    try {
      const user = await User.findById(decoded.userId);
      if (!user || !user.tokens.includes(refreshToken)) {
        throw new InvalidRefreshTokenError();
      }

      const tokens = this.generateTokens(user);
      return { accessToken: tokens.accessToken };
    } catch (error: unknown) {
      if (error instanceof InvalidRefreshTokenError) {
        throw error;
      }
      throw new InvalidRefreshTokenError();
    }
  }

  static async logout(refreshToken: string): Promise<LogoutResult> {
    let decoded: TokenInfo;
    try {
      decoded = jwt.verify(refreshToken, config.jwtRefreshSecret) as TokenInfo;
    } catch (error: unknown) {
      return {
        status: 403,
        message: error instanceof Error ? error.message : 'invalid request',
      };
    }

    if (typeof decoded !== 'object' || decoded === null || typeof decoded.userId !== 'string') {
      return { status: 403, message: 'invalid request' };
    }

    if (!mongoose.isValidObjectId(decoded.userId)) {
      return { status: 403, message: 'invalid request' };
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return { status: 403, message: 'invalid request' };
    }

    const tokenIndex = user.tokens.indexOf(refreshToken);
    if (tokenIndex === -1) {
      user.tokens = [];
      await user.save();
      return { status: 403, message: 'invalid request' };
    }

    user.tokens.splice(tokenIndex, 1);
    await user.save();
    return { status: 200, message: 'Logout successful' };
  }

  private static generateTokens(user: IUser): TokenPair {
    const accessToken = jwt.sign(
      { userId: user._id.toString(), username: user.username },
      config.jwtAccessSecret,
      { expiresIn: config.jwtAccessExpiry as jwt.SignOptions['expiresIn'] }
    );

    const refreshToken = jwt.sign(
      { userId: user._id.toString(), jti: crypto.randomUUID() },
      config.jwtRefreshSecret,
      { expiresIn: config.jwtRefreshExpiry as jwt.SignOptions['expiresIn'] }
    );

    return { accessToken, refreshToken };
  }
}
