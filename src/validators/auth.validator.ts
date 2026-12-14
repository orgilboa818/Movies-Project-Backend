import { stringField, validateBody } from './validate';

export const validateRegister = validateBody({
  username: stringField({
    label: 'Username',
    required: true,
    min: 3,
    max: 50,
    requiredMessage: 'Username must be a non-empty string',
    lengthMessage: 'Username must be between 3 and 50 characters',
  }),
  password: stringField({
    label: 'Password',
    required: true,
    trim: false,
    min: 6,
    max: 128,
    requiredMessage: 'Password must be a non-empty string',
    lengthMessage: 'Password must be between 6 and 128 characters',
  }),
});

export const validateLogin = validateBody({
  username: stringField({
    label: 'Username',
    required: true,
    requiredMessage: 'Username must be a non-empty string',
  }),
  password: stringField({
    label: 'Password',
    required: true,
    trim: false,
    requiredMessage: 'Password must be a non-empty string',
  }),
});

export const validateRefresh = validateBody({
  refreshToken: stringField({
    label: 'Refresh token',
    required: true,
    requiredMessage: 'Refresh token is required',
    typeMessage: 'Refresh token is required',
  }),
});
