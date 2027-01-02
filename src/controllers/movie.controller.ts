import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { MovieService } from '../services/movie.service';
import { CreateMovieInput, UpdateMovieInput } from '../types/movie.types';

export class MovieController {
  static async listMovies(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await MovieService.listMovies({
        page: Number(req.query.page ?? 1),
        limit: Number(req.query.limit ?? 20),
      }, typeof req.query.search === "string" ? req.query.search.trim() : undefined);
      res.status(StatusCodes.OK).json(result);
    } catch (error: unknown) {
      next(error);
    }
  }

  static async getMovieById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const movie = await MovieService.getMovieById(req.params.id as string);
      res.status(StatusCodes.OK).json({ movie });
    } catch (error: unknown) {
      next(error);
    }
  }

  static async createMovie(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const movie = await MovieService.createMovie(
        req.body as CreateMovieInput,
        (req.user as { userId: string }).userId,
      );
      res.status(StatusCodes.CREATED).json({ message: 'Movie created successfully', movie });
    } catch (error: unknown) {
      next(error);
    }
  }

  static async updateMovie(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const movie = await MovieService.updateMovie(
        req.params.id as string,
        req.body as UpdateMovieInput,
        (req.user as { userId: string }).userId,
        (req.user as { username: string }).username,
      );
      res.status(StatusCodes.OK).json({ message: 'Movie updated successfully', movie });
    } catch (error: unknown) {
      next(error);
    }
  }

  static async deleteMovie(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await MovieService.deleteMovie(req.params.id as string);
      res.sendStatus(StatusCodes.NO_CONTENT);
    } catch (error: unknown) {
      next(error);
    }
  }

  static async getMovieEdits(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await MovieService.getMovieEdits(req.params.id as string, {
        page: Number(req.query.page ?? 1),
        limit: Number(req.query.limit ?? 20),
      });
      res.status(StatusCodes.OK).json(result);
    } catch (error: unknown) {
      next(error);
    }
  }
}

