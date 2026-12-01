import crypto from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";

const COOKIE_NAME = "ocote_colab_auth";
const SESSION_HOURS = 12;

function getSessionSecret(): string {
  const secret =
    process.env.SESSION_SECRET ??
    process.env.COLABORACION_PASSWORD ??
    process.env.TEMPERATURA_PIN;
  if (!secret) {
    throw new Error("SESSION_SECRET o COLABORACION_PASSWORD requerido");
  }
  return secret;
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("hex");
}

function safeEqualString(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) {
    const dummy = Buffer.alloc(left.length || 1);
    crypto.timingSafeEqual(dummy, dummy);
    return false;
  }
  return crypto.timingSafeEqual(left, right);
}

export function createColabSessionToken(): string {
  const expires = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  const payload = String(expires);
  return `${payload}.${sign(payload)}`;
}

export function verifyColabSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  try {
    const [expStr, sig] = token.split(".");
    if (!expStr || !sig) return false;
    const expires = Number(expStr);
    if (!Number.isFinite(expires) || expires < Date.now()) return false;
    const expected = crypto.createHmac("sha256", getSessionSecret()).update(expStr).digest("hex");
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function getColabCredentials(): { user: string; password: string } | null {
  const user = process.env.COLABORACION_USER?.trim();
  const password = process.env.COLABORACION_PASSWORD;
  if (!user || !password) return null;
  return { user, password };
}

export function verifyColabCredentials(user: string, password: string): boolean {
  const expected = getColabCredentials();
  if (!expected) return false;
  const userOk = safeEqualString(user.trim(), expected.user);
  const passOk = safeEqualString(password, expected.password);
  return userOk && passOk;
}

function isProduction(): boolean {
  return process.env.VERCEL_ENV === "production";
}

export function setColabSessionCookie(res: VercelResponse, token: string): void {
  const maxAge = SESSION_HOURS * 60 * 60;
  const secure = isProduction() ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`,
  );
}

export function clearColabSessionCookie(res: VercelResponse): void {
  const secure = isProduction() ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`,
  );
}

export function readColabSessionToken(req: VercelRequest): string | undefined {
  const raw = req.headers.cookie;
  if (!raw) return undefined;
  for (const part of raw.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === COOKIE_NAME) {
      return rest.join("=");
    }
  }
  return undefined;
}

export function requireColabAuth(req: VercelRequest, res: VercelResponse): boolean {
  if (verifyColabSessionToken(readColabSessionToken(req))) {
    return true;
  }
  res.status(401).json({ error: "No autorizado" });
  return false;
}
