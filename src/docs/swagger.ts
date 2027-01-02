import swaggerUi from 'swagger-ui-express';
import { Router } from 'express';
import m2s from 'mongoose-to-swagger';
import { Movie } from '../models/movie.model';
import { MovieEdit } from '../models/movieEdit.model';

const SERVER_MANAGED_MOVIE_FIELDS = ['_id', 'createdBy', 'createdAt', 'updatedAt', 'ratingSum', 'reviewCount', 'averageRating'];

function omitKeys(obj: Record<string, unknown>, keys: string[]): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...obj };
  for (const key of keys) {
    delete copy[key];
  }
  return copy;
}

const rawMovie = m2s(Movie, {
  openapi: '3.0',
  omitFields: ['_id', 'ratingSum'],
});

const movieSchema = {
  ...omitKeys(rawMovie as unknown as Record<string, unknown>, ['title']),
  properties: {
    id: { type: 'string' },
    ...rawMovie.properties,
    reviewCount: { type: "integer", minimum: 0 },
    averageRating: { type: "number", minimum: 1, maximum: 5, nullable: true },
  },
};

const createMovieSchema = omitKeys(
  m2s(Movie, {
    openapi: '3.0',
    omitFields: SERVER_MANAGED_MOVIE_FIELDS,
  }) as unknown as Record<string, unknown>,
  ['title'],
);

const updateMovieSchema = {
  ...omitKeys(createMovieSchema, ['required']),
  minProperties: 1,
  description:
    'Any subset of the create fields. createdBy is immutable; values sent in the body are ignored.',
};

const rawMovieEdit = m2s(MovieEdit, {
  openapi: '3.0',
  omitFields: ['_id'],
});

const movieEditSchema = {
  ...omitKeys(rawMovieEdit as unknown as Record<string, unknown>, ['movieId', 'userId', 'username']),
  properties: {
    id: { type: 'string' },
    movieId: { type: 'string' },
    username: {
      type: 'string',
      description: 'The editor\'s current username, or [deleted] if the user was removed.',
      example: '[deleted]',
    },
    ...rawMovieEdit.properties,
  },
};


const reviewInputProperties = {
  rating: { type: 'integer', minimum: 1, maximum: 5 },
  content: { type: 'string', minLength: 1, maxLength: 5000 },
};
const movieIdParam = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
const reviewIdParam = { name: 'reviewId', in: 'path', required: true, schema: { type: 'string' } };
const paginationParams = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
];
const reviewResponse = {
  content: { 'application/json': { schema: {
    type: 'object', properties: { review: { $ref: '#/components/schemas/Review' } },
  } } },
};
const reviewErrors = {
  '400': { description: 'Invalid input' },
  '401': { description: 'Missing or invalid access token' },
  '404': { description: 'Movie or review not found' },
};
const ownerErrors = { ...reviewErrors, '403': { description: 'Only the author can modify the review' } };

const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'Movie Reviews API',
    version: '1.0.0',
    description: 'REST API for Movie Reviews course project',
  },
  servers: [
    {
      url: '/api',
      description: 'API base path',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Movie: movieSchema,
      CreateMovieInput: createMovieSchema,
      UpdateMovieInput: updateMovieSchema,
      MovieEdit: movieEditSchema,
      Review: {
        type: 'object',
        properties: {
          id: { type: 'string' }, movieId: { type: 'string' },
          username: {
            type: 'string',
            description: "The author's current username, or [deleted] if the user was removed.",
            example: '[deleted]',
          },
          ...reviewInputProperties,
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CreateReviewInput: { type: 'object', properties: reviewInputProperties, required: ['rating', 'content'] },
      UpdateReviewInput: { type: 'object', properties: reviewInputProperties, minProperties: 1 },
    },
  },
  paths: {
    '/movies': {
      get: {
        summary: 'List movies (public)',
        tags: ['Movies'],
        description: 'Paginated movie list (newest first). Optional text search by title.',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string', minLength: 1, maxLength: 200 }, description: 'Search movie titles' },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
        ],
        responses: {
          '200': {
            description: 'Paginated movie list',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    movies: { type: 'array', items: { $ref: '#/components/schemas/Movie' } },
                    pagination: {
                      type: 'object',
                      properties: {
                        page: { type: 'integer', example: 1 },
                        limit: { type: 'integer', example: 20 },
                        total: { type: 'integer', example: 42 },
                        totalPages: { type: 'integer', example: 3 },
                      },
                    },
                  },
                },
              },
            },
          },
          '400': { description: 'Invalid pagination parameters' },
        },
      },
      post: {
        summary: 'Create a movie (authenticated)',
        tags: ['Movies'],
        security: [{ bearerAuth: [] }],
        description: 'createdBy is set from the access token; values sent in the body are ignored.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateMovieInput' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Movie created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Movie created successfully' },
                    movie: { $ref: '#/components/schemas/Movie' },
                  },
                },
              },
            },
          },
          '400': { description: 'Validation error' },
          '401': { description: 'Missing or invalid access token' },
        },
      },
    },
    '/movies/{id}': {
      get: {
        summary: 'Get one movie by id (public)',
        tags: ['Movies'],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Movie id' },
        ],
        responses: {
          '200': {
            description: 'Movie found',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    movie: { $ref: '#/components/schemas/Movie' },
                  },
                },
              },
            },
          },
          '404': { description: 'Movie not found (including malformed ids)' },
        },
      },
      patch: {
        summary: 'Partially update a movie (authenticated)',
        tags: ['Movies'],
        security: [{ bearerAuth: [] }],
        description:
          'Only the supplied editable fields change. createdBy never changes (immutable); an edit record is created.',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Movie id' },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateMovieInput' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Movie updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Movie updated successfully' },
                    movie: { $ref: '#/components/schemas/Movie' },
                  },
                },
              },
            },
          },
          '400': { description: 'Validation error (including empty patches)' },
          '401': { description: 'Missing or invalid access token' },
          '404': { description: 'Movie not found (including malformed ids)' },
        },
      },
      delete: {
        summary: 'Delete a movie and its reviews (authenticated)', tags: ['Movies'],
        security: [{ bearerAuth: [] }], parameters: [movieIdParam],
        responses: {
          '204': { description: 'Movie deleted' },
          '401': reviewErrors['401'], '404': reviewErrors['404'],
        },
      },
    },
    '/movies/{id}/reviews': {
      get: {
        summary: 'List reviews (public, anonymous)', tags: ['Reviews'],
        parameters: [movieIdParam, ...paginationParams],
        responses: {
          '200': {
            description: 'Paginated review list',
            content: { 'application/json': { schema: {
              type: 'object', properties: {
                reviews: { type: 'array', items: { $ref: '#/components/schemas/Review' } },
                pagination: { type: 'object', properties: {
                  page: { type: 'integer' }, limit: { type: 'integer' },
                  total: { type: 'integer' }, totalPages: { type: 'integer' },
                } },
              },
            } } },
          },
          '400': reviewErrors['400'], '404': reviewErrors['404'],
        },
      },
      post: {
        summary: 'Create a review (one per user and movie)', tags: ['Reviews'],
        parameters: [movieIdParam], security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateReviewInput' } } } },
        responses: {
          '201': { description: 'Review created', ...reviewResponse },
          ...reviewErrors, '409': { description: 'User already reviewed this movie' },
        },
      },
    },
    '/movies/{id}/reviews/{reviewId}': {
      patch: {
        summary: 'Update your review', tags: ['Reviews'], security: [{ bearerAuth: [] }],
        parameters: [movieIdParam, reviewIdParam],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateReviewInput' } } } },
        responses: { '200': { description: 'Review updated', ...reviewResponse }, ...ownerErrors },
      },
      delete: {
        summary: 'Delete your review', tags: ['Reviews'], security: [{ bearerAuth: [] }],
        parameters: [movieIdParam, reviewIdParam],
        responses: { '204': { description: 'Review deleted' }, ...ownerErrors },
      },
    },
    '/movies/{id}/edits': {
      get: {
        summary: 'Get movie edit history (public)',
        tags: ['Movies'],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Movie id' },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
        ],
        responses: {
          '200': {
            description: 'Paginated edit history (newest first)',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    edits: { type: 'array', items: { $ref: '#/components/schemas/MovieEdit' } },
                    pagination: {
                      type: 'object',
                      properties: {
                        page: { type: 'integer', example: 1 },
                        limit: { type: 'integer', example: 20 },
                        total: { type: 'integer', example: 5 },
                        totalPages: { type: 'integer', example: 1 },
                      },
                    },
                  },
                },
              },
            },
          },
          '404': { description: 'Movie not found (including malformed ids)' },
        },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Register a new user',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string', example: 'john_doe' },
                  password: { type: 'string', example: 'password123' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'User registered successfully' },
          '400': { description: 'Validation error' },
          '409': { description: 'Username already exists' },
        },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Login user',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string', example: 'john_doe' },
                  password: { type: 'string', example: 'password123' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Login successful' },
          '400': { description: 'Validation error' },
          '401': { description: 'Invalid username or password' },
        },
      },
    },
    '/auth/refresh': {
      post: {
        summary: 'Refresh access token',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: {
                  refreshToken: { type: 'string', example: 'jwt_refresh_token' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Token refreshed successfully' },
          '400': { description: 'Validation error' },
          '401': { description: 'Invalid or expired refresh token' },
        },
      },
    },
    '/auth/logout': {
      post: {
        summary: 'Logout and revoke a refresh token',
        description: 'Provide the refresh token in the Authorization header using the Bearer scheme. Reusing an already-revoked token revokes all active refresh tokens for that user.',
        tags: ['Auth'],
        parameters: [
          {
            name: 'Authorization',
            in: 'header',
            required: true,
            schema: { type: 'string' },
            example: 'Bearer jwt_refresh_token',
          },
        ],
        responses: {
          '200': { description: 'Logout successful; the supplied refresh token was revoked' },
          '401': { description: 'Authorization header is missing or malformed' },
          '403': { description: 'Refresh token is invalid, unknown, or has already been revoked' },
        },
      },
    },
  },
};

const router = Router();
router.get('/openapi.json', (_req, res) => {
  res.json(swaggerDocument);
});
router.use('/', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

export default router;
