export interface MovieResponse {
  id: string;
  title: string;
  releaseYear: number;
  genre: string[];
  director: string;
  cast: string[];
  description: string;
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

