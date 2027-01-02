// Global test setup — runs once before all test suites
import * as os from 'os';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { Movie } from '../src/models/movie.model';
import { MovieEdit } from '../src/models/movieEdit.model';
import { Review } from '../src/models/review.model';
import { User } from '../src/models/user.model';
import {afterAll, afterEach, beforeAll} from '@jest/globals';

// Pin the mongod binary version instead of taking the library default.
// The default resolved by mongodb-memory-server@12 (8.3.16) does not start
// on Windows 10 (build 19045): the process exits immediately with
// 0xC0000142 (STATUS_DLL_INIT_FAILED), even for `--version`, despite a
// valid checksum and the VC++ runtime being installed. 7.0.14 is verified
// to boot on this host and is fully supported by mongoose 9 / driver 7.x.
const MONGODB_VERSION = '7.0.14';

// First run downloads the ~487 MB mongod binary; 30s is not enough.
const HOOK_TIMEOUT_MS = 180_000;

let mongod: MongoMemoryReplSet | undefined;

beforeAll(async () => {
  mongod = await MongoMemoryReplSet.create({
    binary: { version: MONGODB_VERSION },
    replSet: { count: 1 },
  });
  // Avoid "Can't call openUri on an active connection" if a previous
  // connection is still open (e.g. watch-mode re-runs).
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  // mongodb driver 7.x loads its `os` runtime adapter via dynamic import(),
  // which is unavailable inside Jest's vm sandbox (no import callback). The
  // metadata promise then rejects, gets squashed to {}, and mongod rejects
  // the handshake: "Missing required sub-document 'driver' in the client
  // metadata document" (surfacing as a 30s MongooseServerSelectionError).
  // Supplying the adapter explicitly skips the dynamic import entirely.
  await mongoose.connect(mongod.getUri(), { runtimeAdapters: { os } });
  await Promise.all([Movie.init(), MovieEdit.init(), Review.init(), User.init()]);
}, HOOK_TIMEOUT_MS);

afterAll(async () => {
  try {
    await mongoose.disconnect();
  } finally {
    // Guarded: if beforeAll failed, mongod was never assigned and the
    // original code crashed here with "Cannot read properties of
    // undefined (reading 'stop')", masking the real startup error.
    await mongod?.stop();
    mongod = undefined;
  }
}, HOOK_TIMEOUT_MS);

afterEach(async () => {
  if (mongoose.connection.readyState !== 1) {
    return;
  }
  // List collections from the database itself, not mongoose.connection.collections:
  // the latter only contains collections of models already registered on this
  // connection, so raw-driver collections (and not-yet-touched models) would
  // survive cleanup and leak state between tests.
  const db = mongoose.connection.db;
  if (!db) {
    return;
  }
  const collectionInfos = await db.listCollections().toArray();
  await Promise.all(
    collectionInfos.map(({ name }) => db.collection(name).deleteMany({})),
  );
});