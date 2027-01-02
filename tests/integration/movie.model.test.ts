import '../setup';
import { describe, it, expect, jest } from '@jest/globals';
import { Types } from 'mongoose';
import { Movie } from '../../src/models/movie.model';
import { MovieEdit } from '../../src/models/movieEdit.model';
import { User } from '../../src/models/user.model';

async function createUser(username = 'creator'): Promise<Types.ObjectId> {
  const user = await new User({ username, passwordHash: 'hash' }).save();
  return user._id as Types.ObjectId;
}

function validMovieData(createdBy: Types.ObjectId) {
  return {
    title: '  Dune  ',
    releaseYear: 2021,
    genre: ['Sci-Fi', 'Adventure'],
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
    expect(movie.genre).toEqual(['Sci-Fi', 'Adventure']);
    expect(movie.director).toBe('Denis Villeneuve');
    expect(movie.cast).toEqual(['Timothee Chalamet', 'Zendaya']);
    expect(movie.description).toBe('Paul Atreides travels to Arrakis.');
    expect(movie.createdBy).toEqual(createdBy);
    expect(movie.createdAt).toBeInstanceOf(Date);
    expect(movie.updatedAt).toBeInstanceOf(Date);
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

  it('requires a non-empty genre', async () => {
    const createdBy = await createUser('emptygenre');
    await expect(
      new Movie({ ...validMovieData(createdBy), genre: [] }).save(),
    ).rejects.toMatchObject({ name: 'ValidationError', errors: { genre: expect.anything() } });
  });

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

  it('evaluates maximum releaseYear dynamically based on the current year', async () => {
    const createdBy = await createUser('dynamicyear');
    const yearSpy = jest.spyOn(Date.prototype, 'getFullYear').mockReturnValue(2035);
    try {
      const validFuture = await new Movie({ ...validMovieData(createdBy), releaseYear: 2036 }).save();
      expect(validFuture.releaseYear).toBe(2036);

      await expect(
        new Movie({ ...validMovieData(createdBy), releaseYear: 2037 }).save(),
      ).rejects.toMatchObject({
        name: 'ValidationError',
        errors: { releaseYear: expect.anything() },
      });
    } finally {
      yearSpy.mockRestore();
    }
  });

  it('ignores attempts to change createdBy after creation (immutable)', async () => {
    const creator = await createUser('immutablecreator');
    const other = await createUser('otheruser');
    const movie = await new Movie(validMovieData(creator)).save();

    movie.createdBy = other;
    await movie.save();

    const reloaded = await Movie.findById(movie._id).exec();
    expect(reloaded?.createdBy).toEqual(creator);
  });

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

describe('MovieEdit Model Integration Tests', () => {
  async function validMovieEditData() {
    const userId = await createUser('movieeditor');
    const movie = await new Movie(validMovieData(userId)).save();
    return { movieId: movie._id as Types.ObjectId, userId, username: 'movieeditor' };
  }

  it('creates and saves a valid edit with a generated ObjectId and default timestamp', async () => {
    const { movieId, userId, username } = await validMovieEditData();
    const edit = await new MovieEdit({
      movieId,
      userId,
      username,
      change: { title: "Dune (Director's Cut)" },
    }).save();

    expect(edit._id).toBeInstanceOf(Types.ObjectId);
    expect(edit.movieId).toEqual(movieId);
    expect(edit.userId).toEqual(userId);
    expect(edit.username).toBe(username);
    expect(edit.change).toEqual({ title: "Dune (Director's Cut)" });
    expect(edit.timestamp).toBeInstanceOf(Date);
  });

  it.each(['movieId', 'userId', 'username', 'change'] as const)('requires %s', async (field) => {
    const { movieId, userId, username } = await validMovieEditData();
    const data: Record<string, unknown> = {
      movieId,
      userId,
      username,
      change: { title: 'New Title' },
    };
    delete data[field];

    await expect(new MovieEdit(data).save()).rejects.toMatchObject({
      name: 'ValidationError',
      errors: { [field]: expect.anything() },
    });
  });

  it('stores multiple edits for one movie, retrievable newest first', async () => {
    const { movieId, userId, username } = await validMovieEditData();
    const first = new Date('2024-01-01T00:00:00.000Z');
    const second = new Date('2024-06-01T00:00:00.000Z');

    await new MovieEdit({ movieId, userId, username, change: { title: 'First' }, timestamp: first }).save();
    await new MovieEdit({ movieId, userId, username, change: { title: 'Second' }, timestamp: second }).save();

    const edits = await MovieEdit.find({ movieId }).sort({ timestamp: -1 }).exec();
    expect(edits).toHaveLength(2);
    expect(edits.map((edit) => edit.change)).toEqual([{ title: 'Second' }, { title: 'First' }]);
  });
});

