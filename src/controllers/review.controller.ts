import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ReviewService, CreateReviewInput, UpdateReviewInput } from '../services/review.service';

export class ReviewController {
  static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      res.json(await ReviewService.list(req.params.id as string, {
        page: Number(req.query.page ?? 1), limit: Number(req.query.limit ?? 20),
      }));
    } catch (error: unknown) { next(error); }
  }

  static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const review = await ReviewService.create(req.params.id as string, req.user!.userId, req.body as CreateReviewInput);
      res.status(StatusCodes.CREATED).json({ review });
    } catch (error: unknown) { next(error); }
  }

  static async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const review = await ReviewService.update(req.params.id as string, req.params.reviewId as string, req.user!.userId, req.body as UpdateReviewInput);
      res.json({ review });
    } catch (error: unknown) { next(error); }
  }

  static async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await ReviewService.delete(req.params.id as string, req.params.reviewId as string, req.user!.userId);
      res.sendStatus(StatusCodes.NO_CONTENT);
    } catch (error: unknown) { next(error); }
  }
}
