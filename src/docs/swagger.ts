import swaggerUi from 'swagger-ui-express';
import { Router } from 'express';
import m2s from 'mongoose-to-swagger';
import { Movie } from '../models/movie.model';
import { MovieEdit } from '../models/movieEdit.model';

const SERVER_MANAGED_MOVIE_FIELDS = ['_id', 'createdBy', 'createdAt', 'updatedAt'];

function omitKeys(obj: Record<string, unknown>, keys: string[]): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...obj };
  for (const key of keys) {
    delete copy[key];
  }
  return copy;
}

const rawMovie = m2s(Movie, {
  openapi: '3.0',
  omitFields: ['_id'],
});

const movieSchema = {
  ...omitKeys(rawMovie as unknown as Record<string, unknown>, ['title']),
  properties: {
    id: { type: 'string' },
    ...rawMovie.properties,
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
    username: { type: 'string' },
    ...rawMovieEdit.properties,
  },
};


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
    },
  },
  paths: {
    '/movies': {
      get: {
        summary: 'List movies (public)',
        tags: ['Movies'],
        description: 'Paginated list of all movies (newest first). Only page and limit query params are supported; no filtering is applied.',
        parameters: [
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
  },
};

const router = Router();
router.get('/openapi.json', (_req, res) => {
  res.json(swaggerDocument);
});
router.use('/', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

export default router;
