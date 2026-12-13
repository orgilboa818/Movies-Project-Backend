import { Document, Schema, Types, model } from 'mongoose';

export interface IMovie extends Document {
  title: string;
  releaseYear: number;
  genre: string;
  director: string;
  cast: string[];
  description: string;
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
      alias: 'name',
      index: true,
    },
    releaseYear: {
      type: Number,
      required: true,
      min: EARLIEST_FILM_YEAR,
      // Allow next year's releases announced ahead of time, nothing further.
      max: new Date().getFullYear() + 1,
      index: true,
      validate: {
        validator: (year: number): boolean => Number.isInteger(year),
        message: 'Release year must be a whole year.',
      },
    },
    genre: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
      index: true,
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
      alias: 'actors',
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
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const Movie = model<IMovie>('Movie', movieSchema);
