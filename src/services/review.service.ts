import mongoose, { ClientSession, Types } from 'mongoose';
import { StatusCodes } from 'http-status-codes';
import { AppError, MovieNotFoundError } from '../errors';
import { IMovie, Movie } from '../models/movie.model';
import { IReview, Review } from '../models/review.model';
import { User } from '../models/user.model';
import { ReviewResponse } from '../types/apiResponses.types';
import { PaginationMeta } from '../types/pagination.types';
import { nextRating } from './rating.service';

export interface CreateReviewInput {
  rating: number;
  content: string;
}

export type UpdateReviewInput = Partial<CreateReviewInput>;

async function resolveUsername(authorId: Types.ObjectId): Promise<string> {
  const user = await User.findById(authorId).select({ username: 1 }).lean().exec();
  return user?.username ?? '[deleted]';
}

async function toReviewResponse(review: IReview): Promise<ReviewResponse> {
  return {
    id: review._id.toString(),
    movieId: review.movieId.toString(),
    username: await resolveUsername(review.authorId),
    rating: review.rating,
    content: review.content,
    createdAt: review.createdAt.toISOString(),
    updatedAt: review.updatedAt.toISOString(),
  };
}

async function findMovie(id: string, session?: ClientSession): Promise<IMovie> {
  if (!Types.ObjectId.isValid(id)) throw new MovieNotFoundError();
  const movie = await Movie.findById(id).session(session ?? null).exec();
  if (!movie) throw new MovieNotFoundError();
  return movie;
}

async function findOwnedReview(movieId: string, reviewId: string, userId: string, session: ClientSession): Promise<IReview> {
  if (!Types.ObjectId.isValid(reviewId)) throw new AppError(StatusCodes.NOT_FOUND, 'Review not found');
  const review = await Review.findOne({ _id: reviewId, movieId }).session(session).exec();
  if (!review) throw new AppError(StatusCodes.NOT_FOUND, 'Review not found');
  if (review.authorId.toString() !== userId) throw new AppError(StatusCodes.FORBIDDEN, 'Only the author can modify this review');
  return review;
}

// The movie is read inside the transaction. Concurrent writes conflict and are retried
// by Mongoose, so a delta is never calculated from an outdated committed total.
async function updateRating(movie: IMovie, ratingDelta: number, countDelta: number, session: ClientSession) {
  const totals = nextRating(movie.ratingSum, movie.reviewCount, ratingDelta, countDelta);
  await Movie.updateOne({ _id: movie._id }, { $set: totals }, { session, runValidators: true });
}

export class ReviewService {
  static async list(movieId: string, pagination: Pick<PaginationMeta, 'page' | 'limit'>) {
    await findMovie(movieId);
    const query = { movieId };
    const total = await Review.countDocuments(query);
    const reviews = await Review.find(query).sort({ createdAt: -1, _id: -1 })
      .skip((pagination.page - 1) * pagination.limit).limit(pagination.limit).exec();

    const authorIds = [...new Set(reviews.map((review) => review.authorId.toString()))];
    const users = await User.find(
      { _id: { $in: authorIds } },
      { username: 1 },
    ).lean().exec();
    const usernamesById = new Map(
      users.map((user) => [user._id.toString(), user.username]),
    );

    return {
      reviews: reviews.map((review) => ({
        id: review._id.toString(),
        movieId: review.movieId.toString(),
        username: usernamesById.get(review.authorId.toString()) ?? '[deleted]',
        rating: review.rating,
        content: review.content,
        createdAt: review.createdAt.toISOString(),
        updatedAt: review.updatedAt.toISOString(),
      })),
      pagination: { ...pagination, total, totalPages: Math.ceil(total / pagination.limit) },
    };
  }

  static async create(movieId: string, userId: string, input: CreateReviewInput): Promise<ReviewResponse> {
    return mongoose.connection.transaction(async (session) => {
      const movie = await findMovie(movieId, session);
      const review = new Review({ ...input, movieId, authorId: userId });
      await review.save({ session });
      await updateRating(movie, review.rating, 1, session);
      return toReviewResponse(review);
    });
  }

  static async update(movieId: string, reviewId: string, userId: string, patch: UpdateReviewInput): Promise<ReviewResponse> {
    return mongoose.connection.transaction(async (session) => {
      const movie = await findMovie(movieId, session);
      const review = await findOwnedReview(movieId, reviewId, userId, session);
      const previousRating = review.rating;
      review.set(patch);
      await review.save({ session });
      if (review.rating !== previousRating) {
        await updateRating(movie, review.rating - previousRating, 0, session);
      }
      return toReviewResponse(review);
    });
  }

  static async delete(movieId: string, reviewId: string, userId: string): Promise<void> {
    await mongoose.connection.transaction(async (session) => {
      const movie = await findMovie(movieId, session);
      const review = await findOwnedReview(movieId, reviewId, userId, session);
      await review.deleteOne({ session });
      await updateRating(movie, -review.rating, -1, session);
    });
  }
}
