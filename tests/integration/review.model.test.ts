import '../setup';
import { Types } from 'mongoose';
import { Review } from '../../src/models/review.model';
import {expect, describe, it} from '@jest/globals';

describe('Review model', () => {
  const movieId = new Types.ObjectId();
  const authorId = new Types.ObjectId();

  it('enforces one review per user and movie at the database level', async () => {
    const data = { movieId, authorId, rating: 5, content: 'Great' };
    await Review.create(data);
    await expect(Review.create(data)).rejects.toMatchObject({ code: 11000 });
    await expect(Review.create({ ...data, authorId: new Types.ObjectId() })).resolves.toBeDefined();
  });

  it('rejects ratings outside the integer range and blank content', async () => {
    for (const rating of [0, 6, 2.5]) {
      await expect(new Review({ movieId, authorId, rating, content: 'Good' }).validate()).rejects.toThrow();
    }
    await expect(new Review({ movieId, authorId, rating: 3, content: ' ' }).validate()).rejects.toThrow();
  });
});
