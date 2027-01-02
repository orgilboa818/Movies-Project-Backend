import '../setup';
import { AuthService } from '../../src/services/auth.service';
import { User } from '../../src/models/user.model';
import { describe, it, expect } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { config } from '../../src/config/env';

describe('AuthService Unit Tests', () => {
  it('should register a new user successfully with peppered password', async () => {
    const username = 'newauthuser';
    const password = 'securePassword123';

    const result = await AuthService.register(username, password);

    expect(result.user.username).toBe(username);
    expect(result.tokens.accessToken).toBeDefined();
    expect(result.tokens.refreshToken).toBeDefined();

    const dbUser = await User.findOne({ username });
    expect(dbUser).not.toBeNull();
    expect(dbUser?.passwordHash).toBeDefined();
    expect(dbUser?.passwordHash).not.toBe(password);
  });

  it('should generate different salted hashes for the same password across users', async () => {
    const userA = await AuthService.register('useralpha', 'commonPassword123');
    const userB = await AuthService.register('userbeta', 'commonPassword123');

    const dbUserA = await User.findById(userA.user.id);
    const dbUserB = await User.findById(userB.user.id);

    expect(dbUserA?.passwordHash).toBeDefined();
    expect(dbUserB?.passwordHash).toBeDefined();
    expect(dbUserA?.passwordHash).not.toBe(dbUserB?.passwordHash);
  });

  it('should prevent duplicate user registration', async () => {
    const username = 'duplicateauthuser';
    const password = 'password123';

    await AuthService.register(username, password);

    await expect(AuthService.register(username, password)).rejects.toThrow('Username already exists');
  });

  it('should login successfully with correct credentials', async () => {
    const username = 'loginuser';
    const password = 'loginPassword123';

    await AuthService.register(username, password);

    const result = await AuthService.login(username, password);
    expect(result.user.username).toBe(username);
    expect(result.tokens.accessToken).toBeDefined();
  });

  it('should reject login for non-existent user with generic error', async () => {
    await expect(AuthService.login('nonexistentuser', 'somePassword123')).rejects.toThrow('Invalid username or password');
  });

  it('should reject login with incorrect password', async () => {
    const username = 'wrongpassuser';
    await AuthService.register(username, 'correctPassword');

    await expect(AuthService.login(username, 'wrongPassword')).rejects.toThrow('Invalid username or password');
  });

  it('should refresh access token successfully with valid refresh token', async () => {
    const regResult = await AuthService.register('refreshtestuser', 'password123');
    const refreshToken = regResult.tokens.refreshToken;

    const res = await AuthService.refreshAccessToken(refreshToken);
    expect(res.accessToken).toBeDefined();
  });

  it('should reject invalid or expired refresh token', async () => {
    await expect(AuthService.refreshAccessToken('invalid.token')).rejects.toThrow('Invalid or expired refresh token');
  });

  it('should reject refresh token with non-string userId', async () => {
    const badToken = jwt.sign({ userId: 12345 }, config.jwtRefreshSecret);

    await expect(AuthService.refreshAccessToken(badToken)).rejects.toThrow('Invalid or expired refresh token');
  });

  it('should reject refresh token when user does not exist in DB', async () => {
    const nonExistentIdUserToken = jwt.sign({ userId: '507f1f77bcf86cd799439011' }, config.jwtRefreshSecret);

    await expect(AuthService.refreshAccessToken(nonExistentIdUserToken)).rejects.toThrow('Invalid or expired refresh token');
  });

  it('should reject refresh token with invalid ObjectId format', async () => {
    const invalidIdToken = jwt.sign({ userId: 'not-a-valid-object-id' }, config.jwtRefreshSecret);

    await expect(AuthService.refreshAccessToken(invalidIdToken)).rejects.toThrow('Invalid or expired refresh token');
  });
});

