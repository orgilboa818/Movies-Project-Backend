import * as winston from 'winston';
const { combine, timestamp, printf, json } = winston.format;

const isTest = process.env.NODE_ENV === 'test';
const isProduction = process.env.NODE_ENV === 'production';

const logLevel = isTest ? 'silent' : (process.env.LOG_LEVEL || 'info');

const devFormat = printf((info: Record<string, unknown>) => {
  const { level, message, timestamp: ts } = info;
  const rest = { ...info };
  delete rest.level; delete rest.message; delete rest.timestamp;
  const meta = Object.keys(rest).length ? ` ${JSON.stringify(rest)}` : '';
  return `${ts} [${level}]: ${message}${meta}`;
});

const jsonFormat = json();

const logFormat = isProduction ? jsonFormat : devFormat;

export const logger = winston.createLogger({
  level: logLevel,
  format: combine(timestamp(), logFormat),
  transports: [new winston.transports.Console()],
});