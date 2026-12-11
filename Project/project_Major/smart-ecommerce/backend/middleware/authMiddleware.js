import jwt from "jsonwebtoken";
import { database } from "../config/db.js";
import { fail } from "../validation.js";

export const sessionCookie = "bazaar_session";
export const sessionLifetime = 60 * 60 * 24 * 7;
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL),
  sameSite: "lax",
  path: "/api",
};
export const jwtOptions = { issuer: "bazaar", audience: "bazaar-marketplace" };
export const userFields = "id, name, email, role, active";

export function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error("JWT_SECRET must be at least 32 bytes");
  return secret;
}

export async function readSession(req) {
  const token = req.headers.cookie?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${sessionCookie}=`))?.slice(sessionCookie.length + 1);
  if (!token) return null;
  const secret = jwtSecret();
  let claims;
  try {
    claims = jwt.verify(token, secret, { ...jwtOptions, algorithms: ["HS256"] });
  } catch {
    return null;
  }

  const { rows } = await database().query(
    `SELECT u.id, u.name, u.email, u.role, u.active FROM users u
     JOIN sessions s ON s.user_id = u.id
     WHERE s.id = $1 AND u.id::text = $2 AND u.active AND s.expires_at > now()`,
    [claims.jti, claims.sub],
  );
  return rows.length ? { user: rows[0], id: claims.jti } : null;
}

export default async function authenticate(req, res, next) {
  const session = await readSession(req);
  if (!session) fail(401, "Please sign in");
  req.user = session.user;
  req.sessionId = session.id;
  res.set("Cache-Control", "no-store");
  next();
}

export const allowRoles = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) fail(403, "You do not have permission for this action");
  next();
};
