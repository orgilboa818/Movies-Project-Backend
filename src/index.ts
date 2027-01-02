import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app';
import { config } from './config/env';
import { Movie } from './models/movie.model';
import { MovieEdit } from './models/movieEdit.model';
import { Review } from './models/review.model';
import { User } from './models/user.model';
import { logger } from './config/logger';

const PORT = config.port;

async function startServer() {
  try {
    await mongoose.connect(config.mongodbUri);
    await Promise.all([Movie.init(), MovieEdit.init(), Review.init(), User.init()]);
    logger.info('[database] Connected to MongoDB');

    app.listen(PORT, () => {
      logger.info(`[server] Server is running on port ${PORT}`);
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('[server] Failed to start server', { error: errorMessage, stack: error instanceof Error ? error.stack : undefined });
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
