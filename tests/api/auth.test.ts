import request from "supertest";
import app from "../../src/app";
import { describe, it, expect, jest } from "@jest/globals";
import { authenticateToken } from "../../src/middlewares/auth.middleware";
import { Request, Response } from "express";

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

  it("should refresh access token via POST /api/auth/refresh", async () => {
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

  it("should return 401 on invalid or expired refresh token", async () => {
    const res = await request(app)
      .post("/api/auth/refresh")
      .send({ refreshToken: "invalid.token.here" });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Invalid or expired refresh token");
  });

  it("should return 400 when request body is missing on register, login, or refresh", async () => {
    const regRes = await request(app).post("/api/auth/register");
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

  describe("Auth Middlewares Unit Tests", () => {
    it("authenticateToken should reject missing or malformed auth header", () => {
      const req = { headers: {} } as Request;
      const res = {
        status: (code: number) => ({
          json: (body: unknown) => {
            expect(code).toBe(401);
            expect(body).toEqual({
              error: "Access token missing or malformed",
            });
          },
        }),
      } as unknown as Response;
      const next = jest.fn();

      authenticateToken(req, res, next);
      expect(next).not.toHaveBeenCalled();
    });
  });
});
