import '../setup';
import request from "supertest";
import app from "../../src/app";
import { describe, it, expect, jest } from "@jest/globals";
import { Types } from "mongoose";
import { User } from "../../src/models/user.model";

const validMovie = {
  title: "Dune",
  releaseYear: 2021,
  genre: ["Sci-Fi", "Adventure"],
  director: "Denis Villeneuve",
  cast: ["Timothee Chalamet", "Zendaya"],
  description: "Paul Atreides travels to Arrakis.",
};

interface RegisteredUser {
  id: string;
  username: string;
  token: string;
}

async function registerUser(username: string): Promise<RegisteredUser> {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ username, password: "password123" });
  expect(res.status).toBe(201);
  return {
    id: res.body.user.id as string,
    username: res.body.user.username as string,
    token: res.body.tokens.accessToken as string,
  };
}

describe("Movies API", () => {
  describe("GET /api/movies", () => {
    it("returns an empty paginated list when no movies exist (public)", async () => {
      const res = await request(app).get("/api/movies");

      expect(res.status).toBe(200);
      expect(res.body.movies).toEqual([]);
      expect(res.body.pagination).toMatchObject({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      });
    });

    it("returns all movies and paginates", async () => {
      const creator = await registerUser("listcreator");
      await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`)
        .send(validMovie);
      await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`)
        .send({ ...validMovie, title: "Dune: Part Two", releaseYear: 2024 });

      const all = await request(app).get("/api/movies");
      expect(all.status).toBe(200);
      expect(all.body.movies).toHaveLength(2);
      expect(all.body.pagination.total).toBe(2);

      const page = await request(app).get("/api/movies?page=2&limit=1");
      expect(page.status).toBe(200);
      expect(page.body.movies).toHaveLength(1);
      expect(page.body.pagination).toMatchObject({
        page: 2,
        limit: 1,
        total: 2,
        totalPages: 2,
      });
    });

    it("searches movies by title and ignores unsupported genre filters", async () => {
      const creator = await registerUser("filtercreator");
      await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`)
        .send(validMovie);
      await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`)
        .send({ ...validMovie, title: "Arrival", genre: ["Drama"] });

      const all = await request(app).get("/api/movies");
      expect(all.status).toBe(200);
      expect(all.body.movies).toHaveLength(2);
      expect(all.body.pagination.total).toBe(2);

      const bySearch = await request(app).get("/api/movies?search=dune");
      expect(bySearch.body.movies).toHaveLength(1);
      expect(bySearch.body.movies[0].title).toBe("Dune");
      expect(bySearch.body.pagination.total).toBe(1);

      const byGenre = await request(app).get("/api/movies?genre=Drama");
      expect(byGenre.body.movies).toHaveLength(2);
    });

    it("rejects invalid pagination params with 400", async () => {
      const res = await request(app).get("/api/movies?page=0&limit=-1");
      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it("rejects duplicate pagination params with 400", async () => {
      const dupPage = await request(app).get("/api/movies?page=1&page=2");
      expect(dupPage.status).toBe(400);
    });
  });

  describe("POST /api/movies", () => {
    it("rejects unauthenticated creation with 401", async () => {
      const res = await request(app).post("/api/movies").send(validMovie);
      expect(res.status).toBe(401);
    });

    it("creates a movie, setting createdBy from the token", async () => {
      const creator = await registerUser("moviecreator");

      const res = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`)
        .send(validMovie);

      expect(res.status).toBe(201);
      const movie = res.body.movie;
      expect(movie.id).toBeDefined();
      expect(movie.title).toBe("Dune");
      expect(movie.releaseYear).toBe(2021);
      expect(movie.genre).toEqual(["Sci-Fi", "Adventure"]);
      expect(movie.director).toBe("Denis Villeneuve");
      expect(movie.cast).toEqual(["Timothee Chalamet", "Zendaya"]);
      expect(movie.description).toBe("Paul Atreides travels to Arrakis.");
      expect(movie.createdBy).toBe(creator.id);
      expect(movie.createdAt).toBeDefined();
      expect(movie.updatedAt).toBeDefined();
      expect(movie._id).toBeUndefined();
    });

    it("ignores client-supplied createdBy (mass-assignment protection)", async () => {
      const creator = await registerUser("spoofcreator");
      const victimId = new Types.ObjectId().toString();

      const res = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`)
        .send({ ...validMovie, createdBy: victimId });

      expect(res.status).toBe(201);
      expect(res.body.movie.createdBy).toBe(creator.id);
    });

    it.each([
      ["missing title", { ...validMovie, title: undefined }],
      ["blank title", { ...validMovie, title: "   " }],
      [
        "releaseYear before earliest film",
        { ...validMovie, releaseYear: 1800 },
      ],
      ["non-integer releaseYear", { ...validMovie, releaseYear: 2021.5 }],
      ["empty genre", { ...validMovie, genre: [] }],
      ["genre with blank item", { ...validMovie, genre: ["  "] }],
      ["non-array genre", { ...validMovie, genre: "Sci-Fi" }],
      ["empty cast", { ...validMovie, cast: [] }],
      ["cast with blank member", { ...validMovie, cast: ["  "] }],
      ["missing description", { ...validMovie, description: undefined }],
    ])("returns 400 for %s", async (_label, payload) => {
      const creator = await registerUser(
        `invalid-${_label.replace(/[^a-z]/gi, "").toLowerCase()}`,
      );
      const res = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`)
        .send(payload);
      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it("returns 400 with a generic integer range error for out-of-range releaseYear", async () => {
      const creator = await registerUser("outofrangeyear");
      const maxYear = new Date().getFullYear() + 1;
      const res = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`)
        .send({ ...validMovie, releaseYear: maxYear + 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe(
        `releaseYear must be an integer between 1888 and ${maxYear}`,
      );
    });

    it("evaluates maximum releaseYear dynamically at request time", async () => {
      const creator = await registerUser("dynamicyearapi");
      const yearSpy = jest.spyOn(Date.prototype, "getFullYear").mockReturnValue(2035);
      try {
        const okRes = await request(app)
          .post("/api/movies")
          .set("Authorization", `Bearer ${creator.token}`)
          .send({ ...validMovie, releaseYear: 2036 });
        expect(okRes.status).toBe(201);
        expect(okRes.body.movie.releaseYear).toBe(2036);

        const tooFarRes = await request(app)
          .post("/api/movies")
          .set("Authorization", `Bearer ${creator.token}`)
          .send({ ...validMovie, releaseYear: 2037 });
        expect(tooFarRes.status).toBe(400);
        expect(tooFarRes.body.error).toBe(
          "releaseYear must be an integer between 1888 and 2036",
        );
      } finally {
        yearSpy.mockRestore();
      }
    });

    it("returns 400 when the body is missing", async () => {
      const creator = await registerUser("nobodycreator");
      const res = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`);
      expect(res.status).toBe(400);
    });

    it("returns 400 without parser internals on malformed JSON", async () => {
      const creator = await registerUser("badjsoncreator");
      const res = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`)
        .set("Content-Type", "application/json")
        .send("{bad");
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: "Invalid JSON payload" });
    });
  });

  describe("GET /api/movies/:id", () => {
    it("returns one movie by id (public)", async () => {
      const creator = await registerUser("getcreator");
      const created = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`)
        .send(validMovie);

      const res = await request(app).get(
        `/api/movies/${created.body.movie.id}`,
      );

      expect(res.status).toBe(200);
      expect(res.body.movie.id).toBe(created.body.movie.id);
      expect(res.body.movie.title).toBe("Dune");
    });

    it("returns 404 for a nonexistent movie", async () => {
      const res = await request(app).get(
        `/api/movies/${new Types.ObjectId().toString()}`,
      );
      expect(res.status).toBe(404);
      expect(res.body.error).toBeDefined();
    });

    it("returns 404 for a malformed id", async () => {
      const res = await request(app).get("/api/movies/not-a-real-id");
      expect(res.status).toBe(404);
    });
  });

  describe("PATCH /api/movies/:id", () => {
    async function setupMovie(): Promise<{
      creator: RegisteredUser;
      editor: RegisteredUser;
      movieId: string;
    }> {
      const creator = await registerUser("patchcreator");
      const editor = await registerUser("patcheditor");
      const created = await request(app)
        .post("/api/movies")
        .set("Authorization", `Bearer ${creator.token}`)
        .send(validMovie);
      return { creator, editor, movieId: created.body.movie.id as string };
    }

    it("rejects unauthenticated edits with 401", async () => {
      const { movieId } = await setupMovie();
      const res = await request(app)
        .patch(`/api/movies/${movieId}`)
        .send({ title: "X" });
      expect(res.status).toBe(401);
    });

    it("updates editable fields, keeps createdBy, and records movie edits", async () => {
      const { creator, editor, movieId } = await setupMovie();

      const res = await request(app)
        .patch(`/api/movies/${movieId}`)
        .set("Authorization", `Bearer ${editor.token}`)
        .send({ title: "Dune (Director's Cut)", genre: ["Epic Sci-Fi"] });

      expect(res.status).toBe(200);
      expect(res.body.movie.title).toContain("Director");
      expect(res.body.movie.genre).toEqual(["Epic Sci-Fi"]);
      expect(res.body.movie.createdBy).toBe(creator.id);
      expect(res.body.movie.director).toBe("Denis Villeneuve");
      expect(res.body.movie.releaseYear).toBe(2021);

      const editsRes = await request(app).get(`/api/movies/${movieId}/edits`);
      expect(editsRes.status).toBe(200);
      expect(editsRes.body.edits).toHaveLength(1);
      expect(editsRes.body.edits[0].username).toBe(editor.username);
      expect(editsRes.body.edits[0].userId).toBeUndefined();
      expect(editsRes.body.edits[0].change).toMatchObject({
        title: "Dune (Director's Cut)",
        genre: ["Epic Sci-Fi"],
      });
      expect(editsRes.body.edits[0].timestamp).toBeDefined();
    });

    it("cannot change createdBy via PATCH (immutable; other fields still apply)", async () => {
      const { creator, editor, movieId } = await setupMovie();
      const otherId = new Types.ObjectId().toString();

      const res = await request(app)
        .patch(`/api/movies/${movieId}`)
        .set("Authorization", `Bearer ${editor.token}`)
        .send({ title: "Renamed", createdBy: otherId });

      expect(res.status).toBe(200);
      expect(res.body.movie.title).toBe("Renamed");
      expect(res.body.movie.createdBy).toBe(creator.id);

      const fetched = await request(app).get(`/api/movies/${movieId}`);
      expect(fetched.body.movie.createdBy).toBe(creator.id);
    });

    it("returns 404 for a nonexistent movie", async () => {
      const editor = await registerUser("patch404user");
      const res = await request(app)
        .patch(`/api/movies/${new Types.ObjectId().toString()}`)
        .set("Authorization", `Bearer ${editor.token}`)
        .send({ title: "X" });
      expect(res.status).toBe(404);
    });

    it("reports [deleted] in edit history after editor user is removed", async () => {
      const { creator, editor, movieId } = await setupMovie();

      await request(app)
        .patch(`/api/movies/${movieId}`)
        .set("Authorization", `Bearer ${editor.token}`)
        .send({ title: "Dune (Editor Removed Test)" });

      await User.deleteOne({ id: editor.id });

      const editsRes = await request(app).get(`/api/movies/${movieId}/edits`);
      expect(editsRes.status).toBe(200);
      expect(editsRes.body.edits).toHaveLength(2);
      expect(editsRes.body.edits[1].username).toBe("[deleted]");
      expect(editsRes.body.edits[1].userId).toBeUndefined();
      expect(editsRes.body.edits[1].change).toMatchObject({
        title: "Dune (Editor Removed Test)",
      });
      expect(editsRes.body.edits[1].timestamp).toBeDefined();
    });

    it("returns [deleted] in edit history after the editor is removed", async () => {
      const { editor, movieId } = await setupMovie();

      const patchRes = await request(app)
        .patch(`/api/movies/${movieId}`)
        .set("Authorization", `Bearer ${editor.token}`)
        .send({ title: "Edited before deletion" });
      expect(patchRes.status).toBe(200);

      await User.findByIdAndDelete(editor.id).exec();

      const editsRes = await request(app).get(`/api/movies/${movieId}/edits`);
      expect(editsRes.status).toBe(200);
      expect(editsRes.body.edits).toHaveLength(1);
      expect(editsRes.body.edits[0].username).toBe("[deleted]");
      expect(editsRes.body.edits[0].userId).toBeUndefined();
    });
  });
});
