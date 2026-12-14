import { Types, type QueryFilter } from "mongoose";
import { MovieNotFoundError } from "../errors";
import { IMovie, Movie } from "../models/movie.model";
import { MovieEdit } from "../models/movieEdit.model";
import { MovieEditResponse, MovieResponse } from "../types/apiResponses.types";
import {
  CreateMovieInput,
  MovieEditListResult,
  MovieListResult,
  UpdateMovieInput,
} from "../types/movie.types";
import { PaginationMeta } from "../types/pagination.types";

function toMovieResponse(movie: IMovie): MovieResponse {
  return {
    id: movie._id.toString(),
    title: movie.title,
    releaseYear: movie.releaseYear,
    genre: [...movie.genre],
    director: movie.director,
    cast: [...movie.cast],
    description: movie.description,
    createdBy: movie.createdBy.toString(),
    createdAt: movie.createdAt.toISOString(),
    updatedAt: movie.updatedAt.toISOString(),
  };
}

export class MovieService {
  static async listMovies(
    pagination: Pick<PaginationMeta, "page" | "limit">,
  ): Promise<MovieListResult> {
    const query: QueryFilter<IMovie> = {};

    const total = await Movie.countDocuments(query);
    const docs = await Movie.find(query)
      .sort({ createdAt: -1 })
      .skip((pagination.page - 1) * pagination.limit)
      .limit(pagination.limit)
      .exec();

    return {
      movies: docs.map(toMovieResponse),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    };
  }

  static async getMovieById(id: string): Promise<MovieResponse> {
    if (!Types.ObjectId.isValid(id)) {
      throw new MovieNotFoundError();
    }
    const movie = await Movie.findById(id).exec();
    if (!movie) {
      throw new MovieNotFoundError();
    }
    return toMovieResponse(movie);
  }

  static async createMovie(
    input: CreateMovieInput,
    userId: string,
  ): Promise<MovieResponse> {
    const movie = new Movie({
      ...input,
      createdBy: userId,
    });
    await movie.save();
    return toMovieResponse(movie);
  }

  static async updateMovie(
    id: string,
    patch: UpdateMovieInput,
    userId: string,
    username: string,
  ): Promise<MovieResponse> {
    if (!Types.ObjectId.isValid(id)) {
      throw new MovieNotFoundError();
    }

    const movie = await Movie.findByIdAndUpdate(
      id,
      { $set: patch },
      { returnDocument: "after", runValidators: true },
    ).exec();

    if (!movie) {
      throw new MovieNotFoundError();
    }

    // Record the edit document in the movieEdits collection
    await new MovieEdit({
      movieId: movie._id,
      userId: new Types.ObjectId(userId),
      username,
      change: patch,
    }).save();

    return toMovieResponse(movie);
  }

  static async getMovieEdits(
    id: string,
    pagination: Pick<PaginationMeta, "page" | "limit">,
  ): Promise<MovieEditListResult> {
    if (!Types.ObjectId.isValid(id)) {
      throw new MovieNotFoundError();
    }
    const movie = await Movie.findById(id).exec();
    if (!movie) {
      throw new MovieNotFoundError();
    }

    const query = { movieId: movie._id };
    const total = await MovieEdit.countDocuments(query);
    const edits = await MovieEdit.find(query)
      .sort({ timestamp: -1 })
      .skip((pagination.page - 1) * pagination.limit)
      .limit(pagination.limit)
      .exec();

    const editResponses: MovieEditResponse[] = edits.map((edit) => ({
      id: edit._id.toString(),
      movieId: edit.movieId.toString(),
      username: edit.username,
      change: edit.change as Record<string, unknown>,
      timestamp: edit.timestamp.toISOString(),
    }));

    return {
      edits: editResponses,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    };
  }
}
