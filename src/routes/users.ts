import { Hono } from "hono";
import type { AppBindings } from "../types";
import {
  countUsersByRole,
  createUser,
  deleteUser,
  getUserById,
  getUserByUsername,
  hashPassword,
  listUsers,
  updateUser,
} from "../db/users";
import { deleteSessionsForUser } from "../db/sessions";
import { writeAudit } from "../db/audit";
import { getPrincipal, requireAdmin } from "../middleware/auth";
import { CreateUserSchema, UpdateUserSchema, zodErrorMessage } from "../schemas";
import { clientIp, generateID } from "../utils";

const app = new Hono<AppBindings>();

app.use("/users", requireAdmin());
app.use("/users/*", requireAdmin());

app.get("/users", async (c) => {
  const users = await listUsers(c.env);
  return c.json(
    users.map((user) => ({
      ...user,
      disabled: Number(user.disabled ?? 0) === 1,
    })),
  );
});

app.post("/users", async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = CreateUserSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: zodErrorMessage(parsed.error) }, 400);
  }

  const { username, password, role = "user" } = parsed.data;

  const existing = await getUserByUsername(c.env, username);
  if (existing) return c.json({ error: "Username already exists" }, 409);

  const id = generateID();
  const passwordHash = await hashPassword(password);

  try {
    await createUser(c.env, { id, username, passwordHash, role });
  } catch (error) {
    // Unique constraint race: a concurrent request created the same username.
    if (/unique/i.test(String(error))) {
      return c.json({ error: "Username already exists" }, 409);
    }
    throw error;
  }

  await writeAudit(c.env, {
    userId: getPrincipal(c).userId,
    action: "user.create",
    resourceType: "user",
    resourceId: id,
    details: `${username} (${role})`,
    ip: clientIp((name) => c.req.header(name)),
  });

  return c.json({ id, username, role }, 201);
});

app.patch("/users/:id", async (c) => {
  const id = c.req.param("id");
  const target = await getUserById(c.env, id);
  if (!target) return c.json({ error: "Not Found" }, 404);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = UpdateUserSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: zodErrorMessage(parsed.error) }, 400);
  }

  const principal = getPrincipal(c);
  const losingAdmin =
    (parsed.data.role === "user" || parsed.data.disabled === true) && target.role === "admin";

  if (losingAdmin && (await countUsersByRole(c.env, "admin")) <= 1) {
    return c.json({ error: "The last active admin cannot be demoted or disabled" }, 409);
  }
  if (principal.kind === "session" && principal.userId === id && parsed.data.disabled === true) {
    return c.json({ error: "You cannot disable your own account" }, 409);
  }

  const fields: Parameters<typeof updateUser>[2] = {};
  if (parsed.data.role !== undefined) fields.role = parsed.data.role;
  if (parsed.data.disabled !== undefined) fields.disabled = parsed.data.disabled;
  if (parsed.data.password !== undefined) {
    fields.passwordHash = await hashPassword(parsed.data.password);
  }

  const updated = await updateUser(c.env, id, fields);
  if (!updated) return c.json({ error: "Not Found" }, 404);

  if (parsed.data.password !== undefined || parsed.data.disabled === true) {
    await deleteSessionsForUser(c.env, id);
  }

  await writeAudit(c.env, {
    userId: principal.userId,
    action: "user.update",
    resourceType: "user",
    resourceId: id,
    details: Object.keys(fields).join(", "),
    ip: clientIp((name) => c.req.header(name)),
  });

  const refreshed = await getUserById(c.env, id);
  if (!refreshed) return c.json({ ok: true });
  return c.json({ ...refreshed, disabled: Number(refreshed.disabled ?? 0) === 1 });
});

app.delete("/users/:id", async (c) => {
  const id = c.req.param("id");
  const target = await getUserById(c.env, id);
  if (!target) return c.json({ error: "Not Found" }, 404);

  const principal = getPrincipal(c);
  if (principal.kind === "session" && principal.userId === id) {
    return c.json({ error: "You cannot delete your own account" }, 409);
  }
  if (target.role === "admin" && (await countUsersByRole(c.env, "admin")) <= 1) {
    return c.json({ error: "The last admin cannot be deleted" }, 409);
  }

  await deleteSessionsForUser(c.env, id);
  await deleteUser(c.env, id);

  await writeAudit(c.env, {
    userId: principal.userId,
    action: "user.delete",
    resourceType: "user",
    resourceId: id,
    details: target.username,
    ip: clientIp((name) => c.req.header(name)),
  });

  return c.json({ ok: true });
});

export default app;
