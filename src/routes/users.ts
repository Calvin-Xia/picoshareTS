import { Hono } from "hono";
import type { Env } from "../types";
import { generateID } from "../utils";
import { listUsers, createUser, deleteUser, hashPassword } from "../db/users";

const VALID_ROLES = ["user", "admin"];

const app = new Hono<{ Bindings: Env }>();

app.get("/users", async (c) => {
  const users = await listUsers(c.env);
  return c.json(users);
});

app.post("/users", async (c) => {
  const body = await c.req.json();
  const username = body.username?.trim();
  const password = body.password?.trim();
  const role = body.role || "user";
  
  if (!username || !password) {
    return c.json({ error: "username and password are required" }, 400);
  }
  
  if (!VALID_ROLES.includes(role)) {
    return c.json({ error: "role must be 'user' or 'admin'" }, 400);
  }
  
  const id = generateID();
  const passwordHash = await hashPassword(password);
  await createUser(c.env, id, username, passwordHash, role);
  
  return c.json({ id });
});

app.delete("/users/:id", async (c) => {
  const id = c.req.param("id");
  await deleteUser(c.env, id);
  return c.json({ ok: true });
});

export default app;