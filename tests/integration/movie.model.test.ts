import { describe, it, expect } from '@jest/globals';
import { Types } from 'mongoose';
import { Movie } from '../../src/models/movie.model';
import { User } from '../../src/models/user.model';

async function createUser(username = 'creator'): Promise<Types.ObjectId> {
  const user = await new User({ username, passwordHash: 'hash' }).save();
  return user._id as Types.ObjectId;
}

function validMovieData(createdBy: Types.ObjectId) {
  return {
    title: '  Dune  ',
    releaseYear: 2021,
    genre: 'Sci-Fi',
    director: 'Denis Villeneuve',
    cast: ['Timothee Chalamet', 'Zendaya'],
    description: 'Paul Atreides travels to Arrakis.',
    createdBy,
  };
}

describe('Movie Model Integration Tests', () => {
  it('creates and saves a valid movie with id, trimmed fields and timestamps', async () => {
    const createdBy = await createUser();
    const movie = await new Movie(validMovieData(createdBy)).save();

    expect(movie._id).toBeDefined();
    expect(movie.id).toBe(movie._id.toString());
    expect(movie.title).toBe('Dune');
    expect(movie.releaseYear).toBe(2021);
    expect(movie.genre).toBe('Sci-Fi');
    expect(movie.director).toBe('Denis Villeneuve');
    expect(movie.cast).toEqual(['Timothee Chalamet', 'Zendaya']);
    expect(movie.description).toBe('Paul Atreides travels to Arrakis.');
    expect(movie.createdBy).toEqual(createdBy);
    expect(movie.createdAt).toBeInstanceOf(Date);
    expect(movie.updatedAt).toBeInstanceOf(Date);
  });

  it('accepts name/actors aliases for title/cast', async () => {
    const createdBy = await createUser('aliascreator');
    const data = validMovieData(createdBy) as unknown as Record<string, unknown>;
    const title = data.title;
    const cast = data.cast;
    delete data.title;
    delete data.cast;
    data.name = title;
    data.actors = cast;

    const movie = await new Movie(data).save();
    expect(movie.title).toBe('Dune');
    expect(movie.cast).toEqual(['Timothee Chalamet', 'Zendaya']);
  });

  it('populates the details of the user who created the movie', async () => {
    const createdBy = await createUser('moviemaker');
    await new Movie(validMovieData(createdBy)).save();

    const found = await Movie.findOne({ title: 'Dune' })
      .populate<{ createdBy: { _id: Types.ObjectId; username: string } }>(
        'createdBy',
        'username',
      )
      .exec();

    expect(found).not.toBeNull();
    expect(found?.createdBy.username).toBe('moviemaker');
    expect(found?.createdBy._id).toEqual(createdBy);
  });

  it.each(['title', 'releaseYear', 'genre', 'director', 'description', 'createdBy'] as const)(
    'requires %s',
    async (field) => {
      const createdBy = await createUser(`req-${field}`);
      const data: Record<string, unknown> = { ...validMovieData(createdBy) };
      delete data[field];

      await expect(new Movie(data).save()).rejects.toMatchObject({
        name: 'ValidationError',
        errors: { [field]: expect.anything() },
      });
    },
  );

  it('requires a non-empty cast', async () => {
    const createdBy = await createUser('emptycast');
    await expect(
      new Movie({ ...validMovieData(createdBy), cast: [] }).save(),
    ).rejects.toMatchObject({ name: 'ValidationError', errors: { cast: expect.anything() } });
  });

  it.each([1800, new Date().getFullYear() + 5, 2021.5])(
    'rejects invalid releaseYear %s',
    async (releaseYear) => {
      const createdBy = await createUser(`year-${String(releaseYear).replace('.', '-')}`);
      await expect(
        new Movie({ ...validMovieData(createdBy), releaseYear }).save(),
      ).rejects.toMatchObject({
        name: 'ValidationError',
        errors: { releaseYear: expect.anything() },
      });
    },
  );

  it('allows two movies with the same title (remakes, no unique constraint)', async () => {
    const createdBy = await createUser('remakes');
    await new Movie(validMovieData(createdBy)).save();
    const second = await new Movie({
      ...validMovieData(createdBy),
      releaseYear: 1984,
    }).save();
    expect(second._id).toBeDefined();
  });
});
