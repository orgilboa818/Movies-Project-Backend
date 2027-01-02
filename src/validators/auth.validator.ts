import { z } from 'zod';
import { validateBody } from './validate';

const usernameSchema = z
  .string({
    required_error: 'Username must be a non-empty string',
    invalid_type_error: 'Username must be a non-empty string',
  })
  .refine((username) => Boolean(username.trim()), 'Username must be a non-empty string')
  .refine((username) => username === username.toLowerCase(), 'Username must be lowercase');

const registerUsernameSchema = usernameSchema.refine(
  (username) => username.trim().length >= 3 && username.trim().length <= 50,
  'Username must be between 3 and 50 characters',
);

const registerPasswordSchema = z
  .string({
    required_error: 'Password must be a non-empty string',
    invalid_type_error: 'Password must be a non-empty string',
  })
  .min(1, 'Password must be a non-empty string')
  .refine(
    (password) => password.length >= 6 && password.length <= 128,
    'Password must be between 6 and 128 characters',
  );

const loginPasswordSchema = z
  .string({
    required_error: 'Password must be a non-empty string',
    invalid_type_error: 'Password must be a non-empty string',
  })
  .min(1, 'Password must be a non-empty string');

const registerSchema = z.object({
  username: registerUsernameSchema,
  password: registerPasswordSchema,
});

const loginSchema = z.object({
  username: usernameSchema,
  password: loginPasswordSchema,
});

const refreshSchema = z.object({
  refreshToken: z
    .string({
      required_error: 'Refresh token is required',
      invalid_type_error: 'Refresh token is required',
    })
    .refine((refreshToken) => Boolean(refreshToken.trim()), 'Refresh token is required'),
});

export const validateRegister = validateBody(registerSchema);
export const validateLogin = validateBody(loginSchema);
export const validateRefresh = validateBody(refreshSchema);

