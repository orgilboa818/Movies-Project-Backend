import '../setup';
import request from 'supertest';
import app from '../../src/app';
import { Review } from '../../src/models/review.model';
import { User } from '../../src/models/user.model';
import {expect, describe, it} from '@jest/globals';

async function register(username: string): Promise<{ token: string; userId: string }> {
  const res = await request(app).post('/api/auth/register').send({ username, password: 'password123' });
  expect(res.status).toBe(201);
  return {
    token: res.body.tokens.accessToken as string,
    userId: res.body.user.id as string,
  };
}

async function setupMovie() {
  const { token } = await register('reviewer');
  const res = await request(app).post('/api/movies').set('Authorization', 'Bearer ' + token).send({
    title: 'Dune', releaseYear: 2021, genre: ['Sci-Fi'], director: 'Denis Villeneuve',
    cast: ['Zendaya'], description: 'A desert planet.',
  });
  expect(res.status).toBe(201);
  return { token, id: res.body.movie.id as string };
}

describe('Reviews API', () => {
  it('updates movie aggregates on create, edit and delete', async () => {
    const { token, id } = await setupMovie();
    const other = await register('other');
    const url = '/api/movies/' + id + '/reviews';
    const movie = async () => (await request(app).get('/api/movies/' + id)).body.movie;
    expect(await movie()).toMatchObject({ reviewCount: 0, averageRating: null });
    const first = await request(app).post(url).set('Authorization', 'Bearer ' + token).send({ rating: 5, content: 'Great' });
    expect(first.status).toBe(201);
    expect(first.body.review.authorId).toBeUndefined();
    const second = await request(app).post(url).set('Authorization', 'Bearer ' + other.token).send({ rating: 3, content: 'Good' });
    expect(second.status).toBe(201);
    expect(await movie()).toMatchObject({ reviewCount: 2, averageRating: 4 });
    const reviewUrl = url + '/' + first.body.review.id;
    expect((await request(app).patch(reviewUrl).set('Authorization', 'Bearer ' + token).send({ rating: 1 })).status).toBe(200);
    expect(await movie()).toMatchObject({ reviewCount: 2, averageRating: 2 });
    expect((await request(app).delete(reviewUrl).set('Authorization', 'Bearer ' + token)).status).toBe(204);
    expect(await movie()).toMatchObject({ reviewCount: 1, averageRating: 3 });
    expect((await request(app).delete(url + '/' + second.body.review.id).set('Authorization', 'Bearer ' + other.token)).status).toBe(204);
    expect(await movie()).toMatchObject({ reviewCount: 0, averageRating: null });
  });

  it('enforces authorization, ownership, validation and uniqueness', async () => {
    const { token, id } = await setupMovie();
    const other = await register('other');
    const url = '/api/movies/' + id + '/reviews';
    const payload = { rating: 4, content: 'Good' };
    expect((await request(app).post(url).send(payload)).status).toBe(401);
    expect((await request(app).post(url).set('Authorization', 'Bearer ' + token).send({ ...payload, rating: 6 })).status).toBe(400);
    const first = await request(app).post(url).set('Authorization', 'Bearer ' + token).send(payload);
    expect(first.status).toBe(201);
    expect((await request(app).post(url).set('Authorization', 'Bearer ' + token).send(payload)).status).toBe(409);
    const second = await request(app).post(url).set('Authorization', 'Bearer ' + other.token).send({ rating: 3, content: 'Also good' });
    expect(second.status).toBe(201);
    const reviewUrl = url + '/' + first.body.review.id;
    expect((await request(app).patch(reviewUrl).set('Authorization', 'Bearer ' + other.token).send({ rating: 1 })).status).toBe(403);
    expect((await request(app).delete(reviewUrl).set('Authorization', 'Bearer ' + other.token)).status).toBe(403);
    const list = await request(app).get(url + '?page=1&limit=1');
    expect(list.status).toBe(200);
    expect(list.body.pagination).toBeUndefined();
    expect(list.body.reviews).toHaveLength(2);
    expect(list.body.reviews[0].authorId).toBeUndefined();
    expect((await request(app).delete(url + '/' + second.body.review.id).set('Authorization', 'Bearer ' + other.token)).status).toBe(204);
    expect((await request(app).get('/api/movies/' + id)).body.movie).toMatchObject({ reviewCount: 1, averageRating: 4 });
  });

  it('shows [deleted] when a review author is removed', async () => {
    const writer = await register('reviewwriter');
    const movie = await request(app).post('/api/movies').set('Authorization', 'Bearer ' + writer.token).send({
      title: 'Arrival', releaseYear: 2016, genre: ['Sci-Fi'], director: 'Denis Villeneuve',
      cast: ['Amy Adams'], description: 'A linguist investigates alien arrivals.',
    });
    expect(movie.status).toBe(201);

    const url = '/api/movies/' + movie.body.movie.id + '/reviews';
    const created = await request(app).post(url).set('Authorization', 'Bearer ' + writer.token).send({
      rating: 5,
      content: 'Excellent',
    });
    expect(created.status).toBe(201);
    expect(created.body.review.username).toBe('reviewwriter');
    expect(created.body.review.authorId).toBeUndefined();

    await User.findByIdAndDelete(writer.userId);

    const list = await request(app).get(url);
    expect(list.status).toBe(200);
    expect(list.body.reviews).toHaveLength(1);
    expect(list.body.reviews[0].username).toBe('[deleted]');
    expect(list.body.reviews[0].authorId).toBeUndefined();
  });

  it('deletes a movie and its reviews', async () => {
    const { token, id } = await setupMovie();
    const url = '/api/movies/' + id;
    expect((await request(app).post(url + '/reviews').set('Authorization', 'Bearer ' + token).send({ rating: 4, content: 'Good' })).status).toBe(201);
    expect((await request(app).delete(url)).status).toBe(401);
    expect((await request(app).delete(url).set('Authorization', 'Bearer ' + token)).status).toBe(204);
    expect((await request(app).get(url + '/reviews')).status).toBe(404);
    expect(await Review.countDocuments({ movieId: id })).toBe(0);
  });
});
