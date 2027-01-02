import express, { Request, Response } from 'express';
import authRouter from './routes/auth.route';
import movieRouter from './routes/movie.route';
import swaggerRouter from './docs/swagger';
import { StatusCodes } from 'http-status-codes';
import { errorHandler } from './middlewares/error.middleware';

const app = express();

app.use(express.json());

app.use('/api-docs', swaggerRouter);
app.use('/api/auth', authRouter);
app.use('/api/movies', movieRouter);


app.get('/health', (_req: Request, res: Response) => {
  res.status(StatusCodes.OK).json({ status: 'OK' });
});

app.use(errorHandler);

export default app;

