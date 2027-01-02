import request from "supertest";
import { describe, it, expect } from "@jest/globals";
import app from "../../src/app";

describe("Swagger / OpenAPI spec", () => {
  it("serves Swagger UI at /api-docs/", async () => {
    const res = await request(app).get("/api-docs/");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/html");
  });

  it("serves the OpenAPI JSON with Movie schemas generated from Mongoose", async () => {
    const res = await request(app).get("/api-docs/openapi.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.0.0");
    expect(res.body.info.title).toBe("Movie Reviews API");

    const schemas = res.body.components?.schemas;
    expect(schemas).toBeDefined();
    expect(schemas.Movie).toBeDefined();
    expect(schemas.CreateMovieInput).toBeDefined();
    expect(schemas.UpdateMovieInput).toBeDefined();
    expect(schemas.MovieEdit).toBeDefined();
    expect(schemas.Review.properties.authorId).toBeUndefined();
    expect(schemas.Movie.properties.ratingSum).toBeUndefined();
    expect(schemas.Movie.properties.averageRating.nullable).toBe(true);
    expect(schemas.CreateMovieInput.properties.averageRating).toBeUndefined();

    // Movie response exposes id (not _id) and all Mongoose fields
    expect(schemas.Movie.properties.id).toEqual({ type: "string" });
    expect(schemas.Movie.properties._id).toBeUndefined();
    expect(schemas.Movie.properties.title).toMatchObject({ type: "string" });
    expect(schemas.Movie.properties.releaseYear).toMatchObject({
      type: "number",
    });
    expect(schemas.Movie.properties.genre).toMatchObject({
      type: "array",
      items: { type: "string" },
    });
    expect(schemas.Movie.properties.cast).toMatchObject({
      type: "array",
      items: { type: "string" },
    });
    expect(schemas.Movie.properties.createdBy).toMatchObject({
      type: "string",
    });
    expect(schemas.Movie.properties.lastEditedBy).toBeUndefined();

    // CreateMovieInput omits server-managed fields and keeps required fields
    expect(schemas.CreateMovieInput.properties._id).toBeUndefined();
    expect(schemas.CreateMovieInput.properties.createdBy).toBeUndefined();
    expect(schemas.CreateMovieInput.properties.createdAt).toBeUndefined();
    expect(schemas.CreateMovieInput.properties.updatedAt).toBeUndefined();
    expect(schemas.CreateMovieInput.required).toEqual(
      expect.arrayContaining([
        "title",
        "releaseYear",
        "genre",
        "director",
        "cast",
        "description",
      ]),
    );

    // UpdateMovieInput has no required fields and requires at least one property
    expect(schemas.UpdateMovieInput.required).toBeUndefined();
    expect(schemas.UpdateMovieInput.minProperties).toBe(1);
    expect(schemas.UpdateMovieInput.properties.title).toMatchObject({
      type: "string",
    });

    // Paths are documented
    expect(res.body.paths["/movies"]?.get).toBeDefined();
    expect(res.body.paths["/movies"]?.post).toBeDefined();
    expect(res.body.paths["/movies/{id}"]?.get).toBeDefined();
    expect(res.body.paths["/movies/{id}"]?.patch).toBeDefined();
    expect(res.body.paths["/movies/{id}"]?.delete).toBeDefined();
    expect(res.body.paths["/movies/{id}/reviews"]?.get).toBeDefined();
    expect(res.body.paths["/movies/{id}/reviews"]?.post).toBeDefined();
    expect(res.body.paths["/movies/{id}/reviews/{reviewId}"]?.patch).toBeDefined();
    expect(res.body.paths["/movies/{id}/reviews/{reviewId}"]?.delete).toBeDefined();
    expect(res.body.paths["/movies/{id}/edits"]?.get).toBeDefined();
    expect(res.body.paths["/auth/register"]?.post).toBeDefined();
    expect(res.body.paths["/auth/login"]?.post).toBeDefined();
    expect(res.body.paths["/auth/refresh"]?.post).toBeDefined();
  });
});
