import { nextRating } from '../../src/services/rating.service';

describe('Rating totals', () => {
  it('adds, edits and removes a rating without rounding the stored sum', () => {
    expect(nextRating(0, 0, 5, 1)).toEqual({ ratingSum: 5, reviewCount: 1, averageRating: 5 });
    expect(nextRating(5, 1, 4, 1)).toEqual({ ratingSum: 9, reviewCount: 2, averageRating: 4.5 });
    expect(nextRating(9, 2, -2, 0)).toEqual({ ratingSum: 7, reviewCount: 2, averageRating: 3.5 });
    expect(nextRating(3, 1, -3, -1)).toEqual({ ratingSum: 0, reviewCount: 0, averageRating: null });
  });
});
