import { StatusCodes } from 'http-status-codes';
import { AppError } from './app.error';

/**
 * Raised when a refresh token is missing, malformed, expired, or revoked.
 */
export class InvalidRefreshTokenError extends AppError {
  constructor(message = 'Invalid or expired refresh token') {
    super(StatusCodes.UNAUTHORIZED, message);
  }
}
