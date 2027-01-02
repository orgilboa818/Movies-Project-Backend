import { Document, Schema, Types, model } from 'mongoose';

export interface IMovie extends Document {
  title: string;
  releaseYear: number;
  genre: string[];
  director: string;
  cast: string[];
  description: string;
  ratingSum: number;
  reviewCount: number;
  averageRating: number | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const EARLIEST_FILM_YEAR = 1888;

const movieSchema = new Schema<IMovie>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
      index: true,
    },
    releaseYear: {
      type: Number,
      required: true,
      min: EARLIEST_FILM_YEAR,
      validate: {
        // Allow next year's releases announced ahead of time, nothing further.
        validator: (year: number): boolean =>
          Number.isInteger(year) && year <= new Date().getFullYear() + 1,
        message: 'Release year must be a whole year no later than next year.',
      },
    },
    genre: {
      type: [
        {
          type: String,
          required: true,
          trim: true,
          maxlength: 50,
        },
      ],
      required: true,
      validate: {
        validator: (genres: string[]): boolean =>
          genres.length > 0 && genres.every((g) => g.trim().length > 0),
        message: 'A movie must list at least one genre.',
      },
    },
    director: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    cast: {
      type: [
        {
          type: String,
          required: true,
          trim: true,
          maxlength: 200,
        },
      ],
      required: true,
      validate: {
        validator: (cast: string[]): boolean =>
          cast.length > 0 && cast.every((actor) => actor.trim().length > 0),
        message: 'A movie must list at least one cast member.',
      },
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    ratingSum: { type: Number, default: 0, min: 0 },
    reviewCount: { type: Number, default: 0, min: 0 },
    averageRating: { type: Number, default: null, min: 1, max: 5 },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

movieSchema.index({ title: 'text' });

export const Movie = model<IMovie>('Movie', movieSchema);

