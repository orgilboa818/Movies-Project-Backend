import '../setup';
import request from 'supertest';
import app from '../../src/app';
import { describe, it, expect } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { config } from '../../src/config/env';
import { User } from '../../src/models/user.model';

describe("Auth API & Middleware Endpoints", () => {
  const testUser = {
    username: "apiuser",
    password: "apiPassword123",
  };

  it("should register a user via POST /api/auth/register", async () => {
    const res = await request(app).post("/api/auth/register").send(testUser);

    expect(res.status).toBe(201);
    expect(res.body.user.username).toBe(testUser.username);
    expect(res.body.tokens.accessToken).toBeDefined();
    expect(res.body.tokens.refreshToken).toBeDefined();
  });

  it("should validate input parameters (400) on registration", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ username: "ab", password: "123" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it("should return 409 on duplicate username registration", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ username: "dupuser", password: "password123" });

    const res = await request(app)
      .post("/api/auth/register")
      .send({ username: "dupuser", password: "password123" });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Username already exists");
  });

  it("should login the user via POST /api/auth/login", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ username: "loginapiuser", password: "password123" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "loginapiuser", password: "password123" });

    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe("loginapiuser");
    expect(res.body.tokens.accessToken).toBeDefined();
  });

  it("should return 401 on invalid login credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "nonexistent", password: "wrongpassword" });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Invalid username or password");
  });

  it('should return 400 when registering with uppercase username', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'BadUser', password: 'password123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Username must be lowercase');
  });

  it('should return 400 when logging in with uppercase username', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'validuser', password: 'password123' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'ValidUser', password: 'password123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Username must be lowercase');
  });

  it('should refresh access token via POST /api/auth/refresh', async () => {
    const regRes = await request(app)
      .post("/api/auth/register")
      .send({ username: "refreshuser", password: "password123" });

    const refreshToken = regRes.body.tokens.refreshToken;

    const res = await request(app)
      .post("/api/auth/refresh")
      .send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  it('should return 401 when logout has no Authorization header', async () => {
    const res = await request(app).post('/api/auth/logout');

    expect(res.status).toBe(401);
  });

  it('should return 403 when logout receives an invalid refresh token', async () => {
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', 'Bearer malformed.token');

    expect(res.status).toBe(403);
  });

  it('should return invalid request when the refresh token user does not exist', async () => {
    const refreshToken = jwt.sign(
      { userId: '507f1f77bcf86cd799439011' },
      config.jwtRefreshSecret,
    );

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${refreshToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('invalid request');
  });

  it('should revoke only the supplied refresh token on logout', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send({ username: 'logoutuser', password: 'password123' });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ username: 'logoutuser', password: 'password123' });
    const refreshToken = registration.body.tokens.refreshToken as string;
    const otherRefreshToken = login.body.tokens.refreshToken as string;
    expect(otherRefreshToken).not.toBe(refreshToken);

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${refreshToken}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Logout successful');

    const user = await User.findById(registration.body.user.id);
    expect(user?.tokens).not.toContain(refreshToken);
    expect(user?.tokens).toContain(login.body.tokens.refreshToken);

    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken });
    expect(refreshRes.status).toBe(401);
  });

  it('should clear all active tokens when a revoked refresh token is reused', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send({ username: 'tokenreuseuser', password: 'password123' });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ username: 'tokenreuseuser', password: 'password123' });
    const refreshToken = registration.body.tokens.refreshToken as string;
    const otherRefreshToken = login.body.tokens.refreshToken as string;
    expect(otherRefreshToken).not.toBe(refreshToken);

    const firstLogout = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${refreshToken}`);
    expect(firstLogout.status).toBe(200);
    const userAfterLogout = await User.findById(registration.body.user.id);
    expect(userAfterLogout?.tokens).toEqual([otherRefreshToken]);

    const reuse = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${refreshToken}`);

    expect(reuse.status).toBe(403);
    expect(reuse.body.error).toBe('invalid request');

    const user = await User.findById(registration.body.user.id);
    expect(user?.tokens).toEqual([]);
  });

  it("should return 401 on invalid or expired refresh token", async () => {
    const res = await request(app)
      .post("/api/auth/refresh")
      .send({ refreshToken: "invalid.token.here" });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Invalid or expired refresh token");
  });

  it('should return 401 when refresh token is expired', async () => {
    const expiredToken = jwt.sign({ userId: '507f1f77bcf86cd799439011' }, config.jwtRefreshSecret, { expiresIn: '-1s' });
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: expiredToken });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired refresh token');
  });

  it('should return 400 when request body is missing on register, login, or refresh', async () => {
    const regRes = await request(app).post('/api/auth/register');
    expect(regRes.status).toBe(400);
    expect(regRes.body.error).toBe("Request body is required");

    const loginRes = await request(app).post("/api/auth/login");
    expect(loginRes.status).toBe(400);
    expect(loginRes.body.error).toBe("Request body is required");

    const refreshRes = await request(app).post("/api/auth/refresh");
    expect(refreshRes.status).toBe(400);
    expect(refreshRes.body.error).toBe("Request body is required");

    const arrayBodyRes = await request(app)
      .post("/api/auth/register")
      .send(["not", "an", "object"]);
    expect(arrayBodyRes.status).toBe(400);
    expect(arrayBodyRes.body.error).toBe("Request body is required");
  });
});


