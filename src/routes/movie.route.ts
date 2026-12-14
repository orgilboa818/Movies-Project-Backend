import { Router } from 'express';
import { MovieController } from '../controllers/movie.controller';
import { authenticateToken } from '../middlewares/auth.middleware';
import {
  validateCreateMovie,
  validateUpdateMovie,
} from '../validators/movie.validator';
import { validatePaginationQuery } from '../validators/validate';

const router = Router();

router.get('/', validatePaginationQuery, MovieController.listMovies);
router.get('/:id', MovieController.getMovieById);
router.get('/:id/edits', validatePaginationQuery, MovieController.getMovieEdits);
router.post('/', authenticateToken, validateCreateMovie, MovieController.createMovie);
router.patch('/:id', authenticateToken, validateUpdateMovie, MovieController.updateMovie);

export default router;

