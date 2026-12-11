import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { createHash, randomUUID } from "node:crypto";
import { database } from "../config/db.js";
import { cookieOptions, jwtOptions, jwtSecret, sessionCookie, sessionLifetime, userFields } from "../middleware/authMiddleware.js";
import { bodyObject, emailAddress, fail, string } from "../validation.js";

const dummyHash = bcrypt.hash(randomUUID(), 12);

function password(value, minLength) {
  if (typeof value !== "string" || value.length < minLength || Buffer.byteLength(value) > 72) {
    fail(400, `Password must be at least ${minLength} characters and at most 72 UTF-8 bytes`);
  }
  return value;
}

async function throttle(req, action, limit) {
  const address = process.env.VERCEL ? req.headers["x-vercel-forwarded-for"] || req.ip : req.ip;
  const scope = createHash("sha256").update(`${action}:${address}`).digest("hex");
  const { rows } = await database().query(
    `INSERT INTO auth_attempts (scope, expires_at, attempts) VALUES ($1, now() + interval '15 minutes', 1)
     ON CONFLICT (scope) DO UPDATE SET
       attempts = CASE WHEN auth_attempts.expires_at <= now() THEN 1 ELSE LEAST(auth_attempts.attempts + 1, $2 + 1) END,
       expires_at = CASE WHEN auth_attempts.expires_at <= now() THEN EXCLUDED.expires_at ELSE auth_attempts.expires_at END
     RETURNING attempts`, [scope, limit],
  );
  if (rows[0].attempts > limit) fail(429, "Too many attempts. Try again in 15 minutes.");
}

export async function register(req, res) {
  const input = bodyObject(req.body);
  const name = string(input.name, "Name", 100);
  const email = emailAddress(input.email);
  const secret = password(input.password, 10);
  await throttle(req, "register", 12);
  const hash = await bcrypt.hash(secret, 12);
  const { rows } = await database().query(
    `INSERT INTO users (name, email, password) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING RETURNING ${userFields}`, [name, email, hash],
  );
  if (!rows.length) fail(409, "An account already uses this email");
  res.status(201).json({ user: rows[0] });
}

export async function login(req, res) {
  const input = bodyObject(req.body);
  const email = emailAddress(input.email);
  const secret = password(input.password, 1);
  await throttle(req, "login", 30);
  const { rows: [record] } = await database().query(
    `SELECT ${userFields}, password FROM users WHERE email = $1`, [email],
  );
  const valid = await bcrypt.compare(secret, record?.password ?? await dummyHash);
  if (!valid || !record?.active) fail(401, "Invalid email or password");
  const user = { id: record.id, name: record.name, email: record.email, role: record.role, active: record.active };
  const sessionId = randomUUID();
  const token = jwt.sign({}, jwtSecret(), {
    ...jwtOptions, algorithm: "HS256", subject: String(user.id), jwtid: sessionId, expiresIn: sessionLifetime,
  });
  await database().query(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, now() + $3 * interval '1 second')",
    [sessionId, user.id, sessionLifetime],
  );
  res.cookie(sessionCookie, token, { ...cookieOptions, maxAge: sessionLifetime * 1000 }).json({ user });
}

export async function logout(req, res) {
  await database().query("DELETE FROM sessions WHERE id = $1", [req.sessionId]);
  res.clearCookie(sessionCookie, cookieOptions).sendStatus(204);
}

export function profile(req, res) {
  res.json({ user: req.user });
}

export async function updateProfile(req, res) {
  const { name } = bodyObject(req.body);
  const { rows: [user] } = await database().query(
    `UPDATE users SET name = $1 WHERE id = $2 RETURNING ${userFields}`, [string(name, "Name", 100), req.user.id],
  );
  res.json({ user });
}
