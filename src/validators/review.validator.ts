import { z } from 'zod';
import { validateBody } from './validate';

const reviewSchema = z.object({
  rating: z.number({
    required_error: 'rating is required and must be an integer',
    invalid_type_error: 'rating must be an integer',
  }).int('rating must be an integer').min(1, 'rating must be at least 1').max(5, 'rating must be at most 5'),
  content: z.string({
    required_error: 'content is required and must be a non-empty string',
    invalid_type_error: 'content must be a non-empty string',
  }).trim().min(1, 'content must be a non-empty string').max(5000, 'content must be at most 5000 characters'),
});

export const validateCreateReview = validateBody(reviewSchema);
export const validateUpdateReview = validateBody(reviewSchema.partial(), { requireAtLeastOne: true });
