import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "ld_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

export interface AdminSessionPayload {
  role: "admin";
  iat: number;
  exp: number;
}

export class AdminUnauthorizedError extends Error {
  readonly status = 401;
  readonly code = "UNAUTHORIZED";

  constructor(message = "Sesi admin tidak valid atau telah berakhir.") {
    super(message);
    this.name = "AdminUnauthorizedError";
  }
}

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() ?? "";
  if (secret.length < 32) {
    throw new Error(
      "Konfigurasi ADMIN_SESSION_SECRET tidak valid atau kurang dari 32 karakter.",
    );
  }
  return secret;
}

function getConfiguredAdminPin(): string {
  const raw = process.env.ADMIN_PIN;
  if (raw === undefined) {
    return "202604";
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    throw new Error("Konfigurasi ADMIN_PIN tidak boleh kosong.");
  }
  return trimmed;
}

export function shouldShowDemoPinHint(): boolean {
  const raw = process.env.ADMIN_PIN;
  if (raw === undefined) {
    return true;
  }
  return raw.trim() === "202604";
}

export function verifyAdminPin(pin: string): boolean {
  if (typeof pin !== "string" || pin.length === 0) {
    return false;
  }
  const expectedPin = getConfiguredAdminPin();
  const actualDigest = crypto.createHash("sha256").update(pin, "utf8").digest();
  const expectedDigest = crypto
    .createHash("sha256")
    .update(expectedPin, "utf8")
    .digest();
  return crypto.timingSafeEqual(actualDigest, expectedDigest);
}

function signPayload(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(encodedPayload, "utf8")
    .digest("base64url");
}

export function createAdminSessionToken(nowSeconds?: number): string {
  const secret = getSessionSecret();
  const iat = nowSeconds ?? Math.floor(Date.now() / 1000);
  const payload: AdminSessionPayload = {
    role: "admin",
    iat,
    exp: iat + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

export function verifyAdminSessionToken(
  token: string | undefined | null,
): AdminSessionPayload | null {
  const secret = getSessionSecret();
  if (!token || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = signPayload(encodedPayload, secret);
  const actualBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  if (actualBuf.length !== expectedBuf.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as unknown;
    if (typeof decoded !== "object" || decoded === null) {
      return null;
    }
    const candidate = decoded as Partial<AdminSessionPayload>;
    if (
      candidate.role !== "admin" ||
      typeof candidate.iat !== "number" ||
      typeof candidate.exp !== "number" ||
      !Number.isFinite(candidate.iat) ||
      !Number.isFinite(candidate.exp)
    ) {
      return null;
    }
    const now = Math.floor(Date.now() / 1000);
    if (candidate.exp <= now) {
      return null;
    }
    return {
      role: "admin",
      iat: candidate.iat,
      exp: candidate.exp,
    };
  } catch {
    return null;
  }
}

function getCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  getSessionSecret();
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token) !== null;
}

export async function requireAdminSession(): Promise<AdminSessionPayload> {
  getSessionSecret();
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const payload = verifyAdminSessionToken(token);
  if (!payload) {
    throw new AdminUnauthorizedError();
  }
  return payload;
}

export async function setAdminSessionCookie(
  response?: NextResponse,
): Promise<string> {
  const token = createAdminSessionToken();
  const options = getCookieOptions(SESSION_TTL_SECONDS);
  if (response) {
    response.cookies.set(ADMIN_COOKIE_NAME, token, options);
  } else {
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_COOKIE_NAME, token, options);
  }
  return token;
}

export async function clearAdminSessionCookie(
  response?: NextResponse,
): Promise<void> {
  const options = getCookieOptions(0);
  if (response) {
    response.cookies.set(ADMIN_COOKIE_NAME, "", options);
  } else {
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_COOKIE_NAME, "", options);
  }
}
