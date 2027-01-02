import '../setup';
import { jest, describe, it, expect } from '@jest/globals';
import { Types } from 'mongoose';
import { Movie } from '../../src/models/movie.model';
import { Review } from '../../src/models/review.model';
import { ReviewService } from '../../src/services/review.service';

async function createMovie() {
  return Movie.create({
    title: 'Dune', releaseYear: 2021, genre: ['Sci-Fi'], director: 'Denis Villeneuve',
    cast: ['Zendaya'], description: 'A desert planet.', createdBy: new Types.ObjectId(),
  });
}

describe('Review service transactions', () => {
  it('keeps totals correct when two reviews are created concurrently', async () => {
    const movie = await createMovie();
    const id = movie._id.toString();
    await Promise.all([
      ReviewService.create(id, new Types.ObjectId().toString(), { rating: 5, content: 'Great' }),
      ReviewService.create(id, new Types.ObjectId().toString(), { rating: 3, content: 'Good' }),
    ]);
    expect(await Review.countDocuments({ movieId: id })).toBe(2);
    expect(await Movie.findById(id)).toMatchObject({ reviewCount: 2, ratingSum: 8, averageRating: 4 });
  });

  it('rolls back review creation if the movie update fails', async () => {
    const movie = await createMovie();
    const id = movie._id.toString();
    const failure = jest.spyOn(Movie, 'updateOne').mockImplementationOnce(() => {
      throw new Error('Simulated database failure');
    });
    try {
      await expect(ReviewService.create(id, new Types.ObjectId().toString(), { rating: 5, content: 'Great' })).rejects.toThrow('Simulated database failure');
    } finally {
      failure.mockRestore();
    }
    expect(await Review.countDocuments({ movieId: id })).toBe(0);
    expect(await Movie.findById(id)).toMatchObject({ reviewCount: 0, ratingSum: 0, averageRating: null });
  });
});
