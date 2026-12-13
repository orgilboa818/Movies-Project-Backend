import { User } from '../../src/models/user.model';
import {describe, it, expect} from '@jest/globals';

describe('User Model Integration Tests', () => {
  it('should successfully create and save a user', async () => {
    const userData = {
      username: 'testuser',
      passwordHash: 'dummyhash123',
      salt: 'dummysalt123',
      role: 'user' as const,
    };

    const user = new User(userData);
    const savedUser = await user.save();

    expect(savedUser._id).toBeDefined();
    expect(savedUser.username).toBe('testuser');
    expect(savedUser.passwordHash).toBe('dummyhash123');
    expect(savedUser.salt).toBe('dummysalt123');
    expect(savedUser.role).toBe('user');
  });

  it('should enforce unique username constraint', async () => {
    const userData = {
      username: 'duplicateuser',
      passwordHash: 'hash1',
      salt: 'salt1',
    };

    await new User(userData).save();

    const duplicate = new User({
      username: 'DUPLICATEUSER', // should match due to lowercase/unique
      passwordHash: 'hash2',
      salt: 'salt2',
    });

    await expect(duplicate.save()).rejects.toThrow();
  });
});

