export interface MovieResponse {
  id: string;
  title: string;
  releaseYear: number;
  genre: string[];
  director: string;
  cast: string[];
  description: string;
  reviewCount: number;
  averageRating: number | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MovieEditResponse {
  id: string;
  movieId: string;
  username: string;
  change: Record<string, unknown>;
  timestamp: string;
}


export interface ReviewResponse {
  id: string;
  movieId: string;
  username: string;
  rating: number;
  content: string;
  createdAt: string;
  updatedAt: string;
}
