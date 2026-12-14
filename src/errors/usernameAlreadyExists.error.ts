import { StatusCodes } from 'http-status-codes';
import { AppError } from './app.error';

/**
 * Raised when attempting to register with a username that is already taken.
 */
export class UsernameAlreadyExistsError extends AppError {
  constructor(message = 'Username already exists') {
    super(StatusCodes.CONFLICT, message);
  }
}
