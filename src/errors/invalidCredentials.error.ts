import { StatusCodes } from 'http-status-codes';
import { AppError } from './app.error';

/**
 * Raised when login credentials are invalid.
 */
export class InvalidCredentialsError extends AppError {
  constructor(message = 'Invalid username or password') {
    super(StatusCodes.UNAUTHORIZED, message);
  }
}
