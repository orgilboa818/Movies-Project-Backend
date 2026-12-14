import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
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

export class AuthService {
  static async register(username: string, password: string): Promise<AuthResult> {
    try {
      const trimmedUsername = username.trim().toLowerCase();
      const existing = await User.findOne({ username: trimmedUsername });
      if (existing) {
        throw new UsernameAlreadyExistsError();
      }

      // Pre-hash password with sha256 to avoid bcrypt 72-byte limit truncation with pepper
      const passwordSha = crypto.createHash('sha256').update(password).digest('hex');
      const pepperedPassword = passwordSha + config.passwordPepper;
      const passwordHash = await bcrypt.hash(pepperedPassword, 10);

      const user = new User({
        username: trimmedUsername,
        passwordHash,
      });

      await user.save();

      const tokens = this.generateTokens(user);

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

    const passwordSha = crypto.createHash('sha256').update(password).digest('hex');
    const pepperedPassword = passwordSha + config.passwordPepper;
    const isMatch = await bcrypt.compare(pepperedPassword, user.passwordHash);
    if (!isMatch) {
      throw new InvalidCredentialsError();
    }

    const tokens = this.generateTokens(user);

    return {
      user: {
        id: user._id.toString(),
        username: user.username,
      },
      tokens,
    };
  }

  static async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string }> {
    let decoded: unknown;
    try {
      decoded = jwt.verify(refreshToken, config.jwtRefreshSecret);
    } catch {
      throw new InvalidRefreshTokenError();
    }

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof (decoded as { userId?: unknown }).userId !== 'string'
    ) {
      throw new InvalidRefreshTokenError();
    }

    const userId = (decoded as { userId: string }).userId;

    try {
      const user = await User.findById(userId);
      if (!user) {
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

  private static generateTokens(user: IUser): TokenPair {
    const accessToken = jwt.sign(
      { userId: user._id.toString(), username: user.username },
      config.jwtAccessSecret,
      { expiresIn: config.jwtAccessExpiry as jwt.SignOptions['expiresIn'] }
    );

    const refreshToken = jwt.sign(
      { userId: user._id.toString() },
      config.jwtRefreshSecret,
      { expiresIn: config.jwtRefreshExpiry as jwt.SignOptions['expiresIn'] }
    );

    return { accessToken, refreshToken };
  }
}

