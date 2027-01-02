import { RequestHandler } from 'express';
import { z } from 'zod';
import { singleQueryString, validateBody } from './validate';

// Mirrors the constraints in movie.model.ts — validation at the API boundary
// gives a clean 400 instead of leaking a Mongoose ValidationError.
const EARLIEST_FILM_YEAR = 1888;
const TITLE_MAX = 200;
const GENRE_MAX = 50;
const DIRECTOR_MAX = 200;
const CAST_MEMBER_MAX = 200;
const DESCRIPTION_MAX = 5000;

function nonEmptyString(label: string, max: number) {
  return z
    .string({
      required_error: `${label} is required and must be a non-empty string`,
      invalid_type_error: `${label} must be a non-empty string`,
    })
    .trim()
    .min(1, `${label} must be a non-empty string`)
    .max(max, `${label} must be at most ${max} characters`);
}

function nonEmptyStringArray(label: string, maxItemLength: number) {
  const itemError = `${label} must contain at least 1 non-empty string(s) (max ${maxItemLength} characters each)`;
  return z
    .array(
      z
        .string({ invalid_type_error: itemError })
        .trim()
        .min(1, itemError)
        .max(maxItemLength, itemError),
      {
        required_error: `${label} is required and must be a non-empty array of strings`,
        invalid_type_error: itemError,
      },
    )
    .min(1, itemError);
}

const createMovieSchema = z.object({
  title: nonEmptyString('title', TITLE_MAX),
  releaseYear: z
    .number({
      required_error: 'releaseYear is required and must be an integer',
      invalid_type_error: 'releaseYear must be an integer',
    })
    .superRefine((year, ctx) => {
      const maxYear = new Date().getFullYear() + 1;
      if (!Number.isInteger(year) || year < EARLIEST_FILM_YEAR || year > maxYear) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `releaseYear must be an integer between ${EARLIEST_FILM_YEAR} and ${maxYear}`,
        });
      }
    }),
  genre: nonEmptyStringArray('genre', GENRE_MAX),
  director: nonEmptyString('director', DIRECTOR_MAX),
  cast: nonEmptyStringArray('cast', CAST_MEMBER_MAX),
  description: nonEmptyString('description', DESCRIPTION_MAX),
});

const updateMovieSchema = createMovieSchema.partial();

export const validateCreateMovie = validateBody(createMovieSchema);

export const validateUpdateMovie = validateBody(updateMovieSchema, { requireAtLeastOne: true });

export const validateMovieSearch: RequestHandler = (req, res, next) => {
  const search = singleQueryString(req.query.search);
  if (!search.ok || (search.value !== undefined && (!search.value.trim() || search.value.length > 200))) {
    res.status(400).json({ error: 'search must be a non-empty string of at most 200 characters' });
    return;
  }
  next();
};
