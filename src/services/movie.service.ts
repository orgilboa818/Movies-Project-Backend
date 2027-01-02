import mongoose, { Types, type QueryFilter } from "mongoose";
import { MovieNotFoundError } from "../errors";
import { IMovie, Movie } from "../models/movie.model";
import { Review } from "../models/review.model";
import { MovieEdit } from "../models/movieEdit.model";
import { User } from "../models/user.model";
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
    reviewCount: movie.reviewCount ?? 0,
    averageRating: movie.averageRating ?? null,
    createdBy: movie.createdBy.toString(),
    createdAt: movie.createdAt.toISOString(),
    updatedAt: movie.updatedAt.toISOString(),
  };
}

export class MovieService {
  static async listMovies(
    pagination: Pick<PaginationMeta, "page" | "limit">,
    search?: string,
  ): Promise<MovieListResult> {
    const query: QueryFilter<IMovie> = search ? { $text: { $search: search } } : {};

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
  ): Promise<MovieResponse> {
    if (!Types.ObjectId.isValid(id)) {
      throw new MovieNotFoundError();
    }

    return mongoose.connection.transaction(async (session) => {
      const movie = await Movie.findByIdAndUpdate(
        id, { $set: patch }, { returnDocument: "after", runValidators: true, session },
      ).exec();
      if (!movie) throw new MovieNotFoundError();

      await new MovieEdit({
        movieId: movie._id,
        userId: new Types.ObjectId(userId),
        change: patch,
      }).save({ session });
      return toMovieResponse(movie);
    });
  }

  static async deleteMovie(id: string): Promise<void> {
    if (!Types.ObjectId.isValid(id)) throw new MovieNotFoundError();
    await mongoose.connection.transaction(async (session) => {
      const movie = await Movie.findByIdAndDelete(id, { session }).exec();
      if (!movie) throw new MovieNotFoundError();
      await Review.deleteMany({ movieId: movie._id }, { session });
      await MovieEdit.deleteMany({ movieId: movie._id }, { session });
    });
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

    const userIds = [...new Set(edits.map((edit) => edit.userId.toString()))];
    const users = await User.find(
      { _id: { $in: userIds } },
      { username: 1 },
    ).lean().exec();
    const usernamesById = new Map(
      users.map((user) => [user._id.toString(), user.username]),
    );

    const editResponses: MovieEditResponse[] = edits.map((edit) => ({
      id: edit._id.toString(),
      movieId: edit.movieId.toString(),
      username: usernamesById.get(edit.userId.toString()) ?? "[deleted]",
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
