import { z } from 'zod';
import { validateBody } from './validate';
import { nonEmptyString } from './string.schemas';

const reviewSchema = z.object({
  rating: z.number({
    required_error: 'rating is required and must be an integer',
    invalid_type_error: 'rating must be an integer',
  }).int('rating must be an integer').min(1, 'rating must be at least 1').max(5, 'rating must be at most 5'),
  content: nonEmptyString('content', 5000),
});

export const validateCreateReview = validateBody(reviewSchema);
export const validateUpdateReview = validateBody(reviewSchema.partial(), { requireAtLeastOne: true });
