import express, { Request, Response, NextFunction } from 'express';
import authRouter from './routes/auth.route';
import swaggerRouter from './docs/swagger';
import { logger } from './config/logger';
import { StatusCodes } from 'http-status-codes';

const app = express();

app.use(express.json());

app.use('/api-docs', swaggerRouter);
app.use('/api/auth', authRouter);


app.get('/health', (_req: Request, res: Response) => {
  res.status(StatusCodes.OK).json({ status: 'OK' });
});

// Centralized error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  logger.error(err instanceof Error ? err.message : (err as { message?: string }).message || 'Unknown error', {
    ...(err instanceof Error ? { stack: err.stack } : {}),
  });
  const errorObj = err as { status?: number; message?: string };
  const status = errorObj.status || StatusCodes.INTERNAL_SERVER_ERROR;
  const isProduction = process.env.NODE_ENV === 'production';

  const message = status === StatusCodes.INTERNAL_SERVER_ERROR && isProduction
    ? 'Internal Server Error'
    : (errorObj.message || 'Internal Server Error');

  res.status(status).json({
    error: message,
  });
});

export default app;

