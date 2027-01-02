import crypto from 'crypto';

const isTest = process.env.NODE_ENV === 'test';

function getRequiredEnv(key: string, fallback: string): string {
  const value = process.env[key];
  if (!value) {
    if (isTest) {
      return fallback;
    }
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}


export const config = {
  port: process.env.PORT || 3000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/movies-project',
  passwordPepper: getRequiredEnv('PASSWORD_PEPPER', crypto.randomBytes(32).toString('hex')),
  jwtAccessSecret: getRequiredEnv('JWT_ACCESS_SECRET', crypto.randomBytes(64).toString('hex')),
  jwtRefreshSecret: getRequiredEnv('JWT_REFRESH_SECRET', crypto.randomBytes(64).toString('hex')),
  jwtAccessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
  jwtRefreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
};

