import dotenv from "dotenv"
import path from "path"
import Koa from "koa";
import Router from "koa-router";
import bodyParser from 'koa-body-parser';
import { Sequelize } from "sequelize";
import { getUsers, getUserExpiration, addUser, init as userService, extendExpiration, extendExpirationById, resetPasswordById, deleteUserById } from "./service/userService.js";
import { v4 as uuidv4 } from 'uuid';
import NodeCache from 'node-cache';
import { createSessionStore } from "./session-store.js";
// import https from "https";
import { init as userModel } from "./models/User.model.js";
// import { fileURLToPath } from 'url';
// import { dirname } from 'path';

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = dirname(__filename);
import yargs from 'yargs'
import { ssh224 } from "./utils/index.js";
import { serveClient } from "./serve-client.js";
import { serveDocs } from "./serve-docs.js";
const args = yargs(process.argv.slice(2)).argv
if (args.env) {
  dotenv.config({ path: args.env });
} else {
  dotenv.config({ path: path.resolve(__dirname, '../.env') });
}
const nodeCache = new NodeCache({ stdTTL: 120, checkperiod: 120 });
const sessionStore = createSessionStore();
const database = process.env.DATABASE;
const username = process.env.USERNAME;
const password = process.env.PASSWORD;
const sequelize = new Sequelize(database, username, password, {
  dialect: "mysql",
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  dialectOptions: process.env.DB_SOCKET_PATH ? { socketPath: process.env.DB_SOCKET_PATH } : {},
  pool: {
    max: 5,
    idle: 30000,
    acquire: 60000,
    evict: 0
  },
  logging: true,
});
const app = new Koa();
app.proxy = process.env.TRUST_PROXY === "true";
const apiPrefix = process.env.API_PREFIX || "";
const router = new Router({ prefix: apiPrefix });
const HOST = process.env.HOST || "0.0.0.0";
const HTTP_PORT = Number(process.env.PORT || 8080);
// const HTTPS_PORT = 443;
const userAuth = function () {
  return async function (ctx, next) {
    let token = ctx.cookies.get("access_token");
    if (!token) {
      ctx.throw('Access denied. Please login!', 401);
      return
    }
    if (!await sessionStore.touch(token)) {
      ctx.throw('Access denied. Please login!', 401);
      return
    }
    await next();
  }
}
const handleError = function (ctx, e) {
  ctx.body = { error: e.message };
}
const cached = async (ctx, key, func) => {
  try {
    if (nodeCache.has(key)) {
      ctx.body = JSON.parse(nodeCache.get(key));
      console.info(`${key} hitted`);
    } else {
      const result = await func()()
      nodeCache.set(key, JSON.stringify(result), 5)
      console.info(`${key} cached`);
      ctx.body = result;
    }
  } catch (e) {
    ctx.status = 500;
    handleError(ctx, e);
  }

}
async function setToken(ctx) {
  const newToken = uuidv4();
  await sessionStore.set(newToken);
  ctx.cookies.set('access_token', newToken, { httpOnly: true, secure: ctx.secure, sameSite: "lax" });
  ctx.status = 200;
}
const isValidUserId = function (id) {
  return typeof id === "number"
    ? Number.isSafeInteger(id) && id > 0
    : typeof id === "string" && /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));
}
async function start() {
  await userModel(sequelize);
  await userService(sequelize);
  app.use(bodyParser());
  router.use(["/users", "/users/:id", "/extend", "/extendById", "/adduser", "/resetPassword"], userAuth())
  router
    .get("/signin", async (ctx, next) => {
      const username = ctx.request.query.username;
      const password = ctx.request.query.password;
      /**
       * update token
       */
      const accessToken = ctx.cookies.get('access_token')
      if (accessToken && await sessionStore.touch(accessToken)) {
        ctx.status = 200;
        return
      }
      /**
       * check username and password
       */
      if (username && password && username === process.env.ADMIN && password === process.env.ADMIN_PASSWORD) {
        await setToken(ctx)
        return
      }
      ctx.status = 401;
    })
    .post("/signout", async (ctx) => {
      const token = ctx.cookies.get("access_token");
      if (token) await sessionStore.delete(token);
      ctx.cookies.set("access_token", null, { httpOnly: true, secure: ctx.secure, sameSite: "lax" });
      ctx.status = 204;
    })
    .get("/users", async (ctx, next) => {
      const offset = parseInt(ctx.request.query.offset);
      const limit = parseInt(ctx.request.query.limit);
      const id = ctx.request.query.id;
      const username = ctx.request.query.username || "";
      if (typeof username !== "string") {
        ctx.status = 400;
        ctx.body = { error: "username must be a string" };
        return;
      }
      if (Number.isNaN(offset) || Number.isNaN(limit)) {
        ctx.body = { error: 'wrong params' }
        return;
      }
      let where = {}
      if (id && !Number.isNaN(id)) {
        where = Object.assign({}, where, { id })
      }
      const key = ssh224(`/users`, JSON.stringify([id || "", offset, limit, username]));
      await cached(ctx, key, () => {
        return async () => {
          return await getUsers(offset, limit, where, username);
        }
      });

    })
    .get("/expiration", async (ctx, next) => {
      const username = ctx.request.query.username;
      if (typeof username !== "string" || !username.trim()) {
        ctx.status = 400;
        ctx.body = { error: "username is required" };
        return;
      }
      const key = ssh224("/expiration", username)
      await cached(ctx, key, () => {
        return async () => {
          return await getUserExpiration(username);
        }
      });
    })
    .put("/extend", async (ctx, next) => {
      const username = ctx.request.body.username;
      const password = ctx.request.body.password;
      const quantity = ctx.request.body.quantity;
      try {
        const user = await extendExpiration(username, password, quantity)
        ctx.body = user;
      } catch (e) {
        handleError(ctx, e)
      }

    })
    .put("/extendById", async (ctx, next) => {
      const id = ctx.request.body.id;
      const quantity = ctx.request.body.quantity;
      try {
        const user = await extendExpirationById(id, quantity)
        ctx.body = user;
      } catch (e) {
        handleError(ctx, e)
      }

    })
    .put("/resetPassword", async (ctx) => {
      const { id, password } = ctx.request.body || {};
      if (!isValidUserId(id) || typeof password !== "string" || !/^[0-9]+$/.test(password)) {
        ctx.status = 400;
        ctx.body = { error: "A valid user ID and numeric password are required" };
        return;
      }
      try {
        if (!await resetPasswordById(Number(id), password)) {
          ctx.status = 404;
          ctx.body = { error: "User not found" };
          return;
        }
        nodeCache.flushAll();
        ctx.status = 204;
      } catch (e) {
        console.error("Failed to reset user password", e);
        ctx.status = 500;
        ctx.body = { error: "Could not reset password" };
      }
    })
    .delete("/users/:id", async (ctx) => {
      const { id } = ctx.params;
      if (!isValidUserId(id)) {
        ctx.status = 400;
        ctx.body = { error: "A valid user ID is required" };
        return;
      }
      try {
        if (!await deleteUserById(Number(id))) {
          ctx.status = 404;
          ctx.body = { error: "User not found" };
          return;
        }
        nodeCache.flushAll();
        ctx.status = 204;
      } catch (e) {
        console.error("Failed to delete user", e);
        ctx.status = 500;
        ctx.body = { error: "Could not delete user" };
      }
    })
    .post("/adduser", async (ctx, next) => {
      try {
        const user = ctx.request.body;
        ctx.body = await addUser(user.username, user.password);
      } catch (e) {
        handleError(ctx, e)
      }
    });
  app.use(router.routes());
  app.use(serveDocs(apiPrefix));
  if (process.env.CLIENT_DIST) {
    app.use(serveClient(path.resolve(process.env.CLIENT_DIST), apiPrefix));
  }
  const server = await app.listen(HTTP_PORT, HOST, () => {
    console.log(`Server running on http://${HOST}:${server.address().port}`);
  });
  return server;
}
export { sequelize, start, nodeCache, sessionStore }



