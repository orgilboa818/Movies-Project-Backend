export function nextRating(sum: number, count: number, ratingDelta: number, countDelta: number) {
  const ratingSum = sum + ratingDelta;
  const reviewCount = count + countDelta;

  return {
    ratingSum,
    reviewCount,
    averageRating: reviewCount === 0 ? null : ratingSum / reviewCount,
  };
}
