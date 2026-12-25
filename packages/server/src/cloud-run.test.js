import fs from "fs";
import os from "os";
import path from "path";
import supertest from "supertest";

jest.mock("./session-store.js", () => {
  const records = new Map();
  return {
    createSessionStore: jest.fn(() => ({
      touch: jest.fn(async (token) => records.has(token)),
      set: jest.fn(async (token) => {
        records.set(token, true);
      }),
      delete: jest.fn(async (token) => records.delete(token)),
    })),
  };
});

jest.mock("./models/User.model.js", () => ({ init: jest.fn() }));
jest.mock("./service/userService.js", () => ({
  init: jest.fn(),
  getUsers: jest.fn().mockResolvedValue({ users: [], total: 0 }),
  getUserExpiration: jest.fn().mockResolvedValue([{ expiration: 30 }]),
  addUser: jest.fn(),
  extendExpiration: jest.fn(),
  extendExpirationById: jest.fn().mockResolvedValue({ id: 1, delta: 2 }),
  resetPasswordById: jest.fn().mockResolvedValue(true),
  deleteUserById: jest.fn().mockResolvedValue(true),
}));

describe("combined Cloud Run service", () => {
  let server, request, sequelize, nodeCache, sessionStore, clientRoot;
  const originalEnv = { ...process.env };
  const originalArgv = [...process.argv];

  beforeAll(async () => {
    clientRoot = fs.mkdtempSync(path.join(os.tmpdir(), "twm-client-"));
    fs.writeFileSync(path.join(clientRoot, "index.html"), "<html>Trojan Web Manager</html>");
    fs.mkdirSync(path.join(clientRoot, "assets"));
    fs.writeFileSync(path.join(clientRoot, "assets", "app.js"), "console.log('client');");
    const envPath = path.join(clientRoot, "database.env");
    fs.writeFileSync(envPath, "DB_HOST=203.0.113.10\nDB_PORT=3307\n");
    delete process.env.DB_HOST;
    delete process.env.DB_PORT;
    delete process.env.DB_SOCKET_PATH;
    process.argv.push("--env", envPath);
    Object.assign(process.env, {
      HOST: "127.0.0.1",
      PORT: "0",
      DATABASE: "test",
      USERNAME: "test",
      PASSWORD: "test",
      ADMIN: "test-admin",
      ADMIN_PASSWORD: "test-password",
      API_PREFIX: "/api",
      CLIENT_DIST: clientRoot,
      TRUST_PROXY: "true",
    });
    const httpServer = require("./http-server.js");
    sequelize = httpServer.sequelize;
    nodeCache = httpServer.nodeCache;
    sessionStore = httpServer.sessionStore;
    server = await httpServer.start();
    request = supertest(server);
  });

  afterAll(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (sequelize) await sequelize.close();
    if (nodeCache) nodeCache.close();
    fs.rmSync(clientRoot, { recursive: true });
    process.env = originalEnv;
    process.argv = originalArgv;
  });

  it("loads an external database IP and port from the selected .env file", () => {
    expect(sequelize.config.host).toBe("203.0.113.10");
    expect(sequelize.config.port).toBe(3307);
    expect(sequelize.options.dialectOptions).toEqual({});
  });

  it.each(["/", "/login", "/users", "/admin/42"])("serves the SPA at %s", async (url) => {
    const response = await request.get(url);
    expect(response.status).toBe(200);
    expect(response.type).toBe("text/html");
    expect(response.text).toContain("Trojan Web Manager");
  });

  it("serves built assets and HEAD requests", async () => {
    const response = await request.get("/assets/app.js");
    expect(response.status).toBe(200);
    expect(response.text).toContain("console.log('client')");
    await request.head("/").expect(200).expect("Content-Type", /text\/html/);
  });

  it.each(["/docs", "/docs/"])("serves Swagger UI at %s instead of the client SPA", async (url) => {
    const response = await request.get(url).expect(200);
    expect(response.type).toBe("text/html");
    expect(response.text).toContain('url: "/openapi.json"');
    expect(response.text).toContain('href="/docs/swagger-ui.css"');
    expect(response.text).toContain('src="/docs/swagger-ui-bundle.js"');
    expect(response.text).toContain("validatorUrl: null");
    expect(response.text).toContain("withCredentials: true");
  });

  it("serves a same-origin specification and bundled Swagger assets", async () => {
    const response = await request.get("/openapi.json").expect(200);
    expect(response.type).toBe("application/json");
    expect(response.body.openapi).toBe("3.0.3");
    expect(response.body.servers).toEqual([{ url: "/api", description: "This server" }]);
    expect(response.body.paths["/signin"].get).toBeDefined();
    expect(response.body.paths["/extendById"].put.security).toEqual([{ AccessTokenCookie: [] }]);
    expect(response.body.paths["/users/{id}"].delete.security).toEqual([{ AccessTokenCookie: [] }]);
    await request.get("/docs/swagger-ui.css").expect(200).expect("Content-Type", /text\/css/);
    await request.get("/docs/swagger-ui-bundle.js").expect(200).expect("Content-Type", /javascript/);
    await request.head("/docs").expect(200).expect("Content-Type", /text\/html/);
    await request.get("/docs/missing").expect(404);
  });

  it.each(["/api", "/api/missing", "/assets/missing.js"])("does not return HTML for %s", async (url) => {
    const response = await request.get(url);
    expect(response.status).toBe(404);
    expect(response.text).not.toContain("Trojan Web Manager");
  });

  it("keeps the prefixed API protected", async () => {
    await request.get("/api/users").query({ offset: 0, limit: 5 }).expect(401);
    await request.put("/api/extendById").send({ id: 1, quantity: 1 }).expect(401);
    await request.put("/api/resetPassword").send({ id: 1, password: "123" }).expect(401);
    await request.delete("/api/users/1").expect(401);
  });

  it("resets a password only for an authenticated administrator and clears cached users", async () => {
    const { resetPasswordById } = require("./service/userService.js");
    const signin = await request.get("/api/signin")
      .query({ username: "test-admin", password: "test-password" }).expect(200);
    const cookie = signin.headers["set-cookie"][0].split(";")[0];
    nodeCache.set("cached-user", "old hash");
    const response = await request.put("/api/resetPassword").set("Cookie", cookie)
      .send({ id: "42", password: "00123" }).expect(204);
    expect(response.text).toBe("");
    expect(resetPasswordById).toHaveBeenLastCalledWith(42, "00123");
    expect(nodeCache.has("cached-user")).toBe(false);
  });

  it("rejects invalid reset requests, missing users, and storage errors", async () => {
    const { resetPasswordById } = require("./service/userService.js");
    const signin = await request.get("/api/signin")
      .query({ username: "test-admin", password: "test-password" }).expect(200);
    const cookie = signin.headers["set-cookie"][0].split(";")[0];
    resetPasswordById.mockClear();
    for (const body of [{}, { id: 0, password: "123" }, { id: "1x", password: "123" },
      { id: 1, password: "" }, { id: 1, password: "abc" }, { id: 1, password: 123 }]) {
      await request.put("/api/resetPassword").set("Cookie", cookie).send(body).expect(400);
    }
    expect(resetPasswordById).not.toHaveBeenCalled();
    resetPasswordById.mockResolvedValueOnce(false);
    await request.put("/api/resetPassword").set("Cookie", cookie)
      .send({ id: 1, password: "123" }).expect(404, { error: "User not found" });
    resetPasswordById.mockRejectedValueOnce(new Error("Database unavailable"));
    await request.put("/api/resetPassword").set("Cookie", cookie)
      .send({ id: 1, password: "123" }).expect(500, { error: "Could not reset password" });
  });

  it("deletes a user only for an authenticated administrator and clears cached users", async () => {
    const { deleteUserById } = require("./service/userService.js");
    const signin = await request.get("/api/signin")
      .query({ username: "test-admin", password: "test-password" }).expect(200);
    const cookie = signin.headers["set-cookie"][0].split(";")[0];
    nodeCache.set("cached-user", "existing");
    const response = await request.delete("/api/users/42").set("Cookie", cookie).expect(204);
    expect(response.text).toBe("");
    expect(deleteUserById).toHaveBeenLastCalledWith(42);
    expect(nodeCache.has("cached-user")).toBe(false);
  });

  it("rejects invalid delete requests, missing users, and storage errors", async () => {
    const { deleteUserById } = require("./service/userService.js");
    const signin = await request.get("/api/signin")
      .query({ username: "test-admin", password: "test-password" }).expect(200);
    const cookie = signin.headers["set-cookie"][0].split(";")[0];
    deleteUserById.mockClear();
    for (const id of ["0", "-1", "1x", "abc"]) {
      await request.delete(`/api/users/${id}`).set("Cookie", cookie).expect(400);
    }
    expect(deleteUserById).not.toHaveBeenCalled();
    deleteUserById.mockResolvedValueOnce(false);
    await request.delete("/api/users/1").set("Cookie", cookie)
      .expect(404, { error: "User not found" });
    deleteUserById.mockRejectedValueOnce(new Error("Database unavailable"));
    await request.delete("/api/users/1").set("Cookie", cookie)
      .expect(500, { error: "Could not delete user" });
  });

  it("allows username-only expiration lookup without administrator authentication", async () => {
    const { getUserExpiration } = require("./service/userService.js");
    await request.get("/api/expiration").query({ username: "alice" })
      .expect(200, [{ expiration: 30 }]);
    expect(getUserExpiration).toHaveBeenLastCalledWith("alice");
    const calls = getUserExpiration.mock.calls.length;
    await request.get("/api/expiration").query({ username: "alice" })
      .expect(200, [{ expiration: 30 }]);
    expect(getUserExpiration).toHaveBeenCalledTimes(calls);
    await request.get("/api/expiration").query({ username: "bob" }).expect(200);
    expect(getUserExpiration).toHaveBeenLastCalledWith("bob");
  });

  it("forwards username filters and keeps cached search results separate", async () => {
    const { getUsers } = require("./service/userService.js");
    const signin = await request.get("/api/signin")
      .query({ username: "test-admin", password: "test-password" }).expect(200);
    const cookie = signin.headers["set-cookie"][0].split(";")[0];
    for (const username of ["alice*", "bob*", ""]) {
      await request.get("/api/users").set("Cookie", cookie)
        .query({ offset: 0, limit: 25, username }).expect(200);
      expect(getUsers).toHaveBeenLastCalledWith(0, 25, {}, username);
    }
    const calls = getUsers.mock.calls.length;
    await request.get("/api/users").set("Cookie", cookie)
      .query({ offset: 0, limit: 25, username: "alice*" }).expect(200);
    expect(getUsers).toHaveBeenCalledTimes(calls);
  });

  it.each([{}, { username: "" }, { username: " " }])("rejects an empty expiration query %j", async (query) => {
    await request.get("/api/expiration").query(query)
      .expect(400, { error: "username is required" });
  });

  it("reports failed expiration lookups instead of returning a successful empty result", async () => {
    const { getUserExpiration } = require("./service/userService.js");
    getUserExpiration.mockRejectedValueOnce(new Error("Database unavailable"));
    await request.get("/api/expiration").query({ username: "unavailable" })
      .expect(500, { error: "Database unavailable" });
  });

  it("issues secure same-origin cookies behind the HTTPS proxy and accepts them", async () => {
    const signin = await request.get("/api/signin")
      .set("X-Forwarded-Proto", "https")
      .query({ username: "test-admin", password: "test-password" })
      .expect(200);
    const cookie = signin.headers["set-cookie"][0];
    expect(cookie).toMatch(/httponly/i);
    expect(cookie).toMatch(/secure/i);
    expect(cookie).toMatch(/samesite=lax/i);
    await request.get("/api/users")
      .set("Cookie", cookie.split(";")[0])
      .query({ offset: 0, limit: 5 })
      .expect(200, { users: [], total: 0 });
    await request.put("/api/extendById")
      .set("Cookie", cookie.split(";")[0])
      .send({ id: 1, quantity: 1 })
      .expect(200, { id: 1, delta: 2 });
  });

  it("supports sign-in over local HTTP without secure cookies", async () => {
    const response = await request.get("/api/signin")
      .query({ username: "test-admin", password: "test-password" })
      .expect(200);
    expect(response.headers["set-cookie"][0]).not.toMatch(/;\s*secure/i);
  });

  it("renews a persisted session without putting the token in the response cache", async () => {
    const signin = await request.get("/api/signin")
      .query({ username: "test-admin", password: "test-password" })
      .expect(200);
    const cookie = signin.headers["set-cookie"][0].split(";")[0];
    expect(nodeCache.has(cookie.split("=")[1])).toBe(false);
    await request.get("/api/signin").set("Cookie", cookie).expect(200);
    expect(sessionStore.touch).toHaveBeenCalledWith(cookie.split("=")[1]);
  });

  it("checks persisted authentication even when a response is cached", async () => {
    const signin = await request.get("/api/signin")
      .query({ username: "test-admin", password: "test-password" })
      .expect(200);
    const cookie = signin.headers["set-cookie"][0].split(";")[0];
    await request.get("/api/users")
      .set("Cookie", cookie).query({ offset: 0, limit: 5 }).expect(200);
    sessionStore.touch.mockResolvedValueOnce(false);
    await request.get("/api/users")
      .set("Cookie", cookie).query({ offset: 0, limit: 5 }).expect(401);
  });

  it("awaits session persistence before issuing a cookie", async () => {
    sessionStore.set.mockRejectedValueOnce(new Error("Firestore unavailable"));
    const response = await request.get("/api/signin")
      .query({ username: "test-admin", password: "test-password" })
      .expect(500);
    expect(response.headers["set-cookie"]).toBeUndefined();
  });

  it("does not authenticate when session storage is unavailable", async () => {
    sessionStore.touch.mockRejectedValueOnce(new Error("Firestore unavailable"));
    await request.get("/api/users")
      .set("Cookie", "access_token=unavailable")
      .query({ offset: 0, limit: 5 })
      .expect(500);
  });

  it("logs out only the current session, clears the cookie, and rejects the old token", async () => {
    const first = await request.get("/api/signin")
      .query({ username: "test-admin", password: "test-password" }).expect(200);
    const second = await request.get("/api/signin")
      .query({ username: "test-admin", password: "test-password" }).expect(200);
    const cookie = first.headers["set-cookie"][0].split(";")[0];
    const otherCookie = second.headers["set-cookie"][0].split(";")[0];
    const logout = await request.post("/api/signout").set("X-Forwarded-Proto", "https")
      .set("Cookie", cookie).expect(204);
    expect(logout.headers["set-cookie"][0]).toMatch(/access_token=;/);
    expect(logout.headers["set-cookie"][0]).toMatch(/expires=Thu, 01 Jan 1970/i);
    expect(logout.headers["set-cookie"][0]).toMatch(/secure/i);
    await request.get("/api/users").set("Cookie", cookie)
      .query({ offset: 0, limit: 5 }).expect(401);
    await request.get("/api/users").set("Cookie", otherCookie)
      .query({ offset: 0, limit: 5 }).expect(200);
    await request.post("/api/signout").expect(204);
  });

  it("does not claim logout succeeded when revocation fails", async () => {
    sessionStore.delete.mockRejectedValueOnce(new Error("Firestore unavailable"));
    const response = await request.post("/api/signout")
      .set("Cookie", "access_token=unavailable").expect(500);
    expect(response.headers["set-cookie"]).toBeUndefined();
  });
});
