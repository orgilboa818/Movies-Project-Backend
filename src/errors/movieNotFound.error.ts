import { StatusCodes } from 'http-status-codes';
import { AppError } from './app.error';

/**
 * Raised when a requested movie does not exist.
 */
export class MovieNotFoundError extends AppError {
  constructor(message = 'Movie not found') {
    super(StatusCodes.NOT_FOUND, message);
  }
}
