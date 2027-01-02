import { Router } from 'express';
import { ReviewController } from '../controllers/review.controller';
import { validateCreateReview, validateUpdateReview } from '../validators/review.validator';
import { MovieController } from '../controllers/movie.controller';
import { authenticateToken } from '../middlewares/auth.middleware';
import {
  validateCreateMovie,
  validateUpdateMovie,
  validateMovieSearch,
} from '../validators/movie.validator';

const router = Router();

router.get('/', validateMovieSearch, MovieController.listMovies);
router.get('/:id', MovieController.getMovieById);
router.get('/:id/edits', MovieController.getMovieEdits);
router.post('/', authenticateToken, validateCreateMovie, MovieController.createMovie);
router.patch('/:id', authenticateToken, validateUpdateMovie, MovieController.updateMovie);

router.delete('/:id', authenticateToken, MovieController.deleteMovie);
router.get('/:id/reviews', ReviewController.list);
router.post('/:id/reviews', authenticateToken, validateCreateReview, ReviewController.create);
router.patch('/:id/reviews/:reviewId', authenticateToken, validateUpdateReview, ReviewController.update);
router.delete('/:id/reviews/:reviewId', authenticateToken, ReviewController.delete);

export default router;

