import { MovieEditResponse, MovieResponse } from './apiResponses.types';
import { PaginationMeta } from './pagination.types';

/** Fields a client may supply when creating a movie. createdBy is never accepted from the body. */
export interface CreateMovieInput {
  title: string;
  releaseYear: number;
  genre: string[];
  director: string;
  cast: string[];
  description: string;
}

/** Same as create, but every field is optional and only present fields are applied. */
export type UpdateMovieInput = Partial<CreateMovieInput>;

export interface MovieListResult {
  movies: MovieResponse[];
  pagination: PaginationMeta;
}

export interface MovieEditListResult {
  edits: MovieEditResponse[];
  pagination: PaginationMeta;
}

