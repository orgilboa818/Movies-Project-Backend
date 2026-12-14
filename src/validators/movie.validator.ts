import {
  FieldValidator,
  integerField,
  stringArrayField,
  stringField,
  validateBody,
} from './validate';

// Mirrors the constraints in movie.model.ts — validation at the API boundary
// gives a clean 400 instead of leaking a Mongoose ValidationError.
const EARLIEST_FILM_YEAR = 1888;
const TITLE_MAX = 200;
const GENRE_MAX = 50;
const DIRECTOR_MAX = 200;
const CAST_MEMBER_MAX = 200;
const DESCRIPTION_MAX = 5000;

function movieRules(required: boolean): Record<string, FieldValidator<unknown>> {
  return {
    title: stringField({ label: 'title', required, max: TITLE_MAX }),
    releaseYear: integerField({
      label: 'releaseYear',
      required,
      min: EARLIEST_FILM_YEAR,
      max: () => new Date().getFullYear() + 1,
    }),
    genre: stringArrayField({ label: 'genre', required, minItems: 1, maxItemLength: GENRE_MAX }),
    director: stringField({ label: 'director', required, max: DIRECTOR_MAX }),
    cast: stringArrayField({ label: 'cast', required, minItems: 1, maxItemLength: CAST_MEMBER_MAX }),
    description: stringField({ label: 'description', required, max: DESCRIPTION_MAX }),
  };
}

export const validateCreateMovie = validateBody(movieRules(true));

export const validateUpdateMovie = validateBody(movieRules(false), { requireAtLeastOne: true });
