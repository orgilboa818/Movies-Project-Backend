// Global test setup — runs once before all test suites
import * as os from 'os';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { Movie } from '../src/models/movie.model';
import { MovieEdit } from '../src/models/movieEdit.model';
import { Review } from '../src/models/review.model';
import { User } from '../src/models/user.model';
import {afterAll, afterEach, beforeAll} from '@jest/globals';

// Use a MongoDB binary version that works on this Windows host.
const MONGODB_VERSION = '7.0.14';

// Allow extra time for the initial binary download.
const HOOK_TIMEOUT_MS = 180_000;

let mongod: MongoMemoryReplSet | undefined;

beforeAll(async () => {
  // Start an isolated MongoDB replica set for all tests.
  mongod = await MongoMemoryReplSet.create({
    binary: { version: MONGODB_VERSION },
    replSet: { count: 1 },
  });
  // Avoid reconnecting while Mongoose is already connected.
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  // The OS adapter avoids MongoDB 7.x metadata failures inside Jest.
  await mongoose.connect(mongod.getUri(), { runtimeAdapters: { os } });
  // Initialize schemas and indexes.
  await Promise.all([Movie.init(), MovieEdit.init(), Review.init(), User.init()]);
}, HOOK_TIMEOUT_MS);

afterAll(async () => {
  try {
    await mongoose.disconnect();
  } finally {
    // Stop MongoDB only if setup started it.
    await mongod?.stop();
    mongod = undefined;
  }
}, HOOK_TIMEOUT_MS);

afterEach(async () => {
  if (mongoose.connection.readyState !== 1) {
    return;
  }
  // Clear every collection between tests, including unregistered models.
  const db = mongoose.connection.db;
  if (!db) {
    return;
  }
  const collectionInfos = await db.listCollections().toArray();
  await Promise.all(
    collectionInfos.map(({ name }) => db.collection(name).deleteMany({})),
  );
});