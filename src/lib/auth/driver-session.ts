import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

export const DRIVER_COOKIE_NAME = "ld_driver_session";
const DRIVER_SESSION_TTL_SECONDS = 12 * 60 * 60;

export interface DriverSessionPayload {
  role: "driver";
  driverId: string;
  driverCode: string;
  iat: number;
  exp: number;
}

export class DriverUnauthorizedError extends Error {
  readonly status = 401;
  readonly code = "DRIVER_UNAUTHORIZED";

  constructor(message = "Sesi supir tidak valid atau telah berakhir.") {
    super(message);
    this.name = "DriverUnauthorizedError";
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

function signPayload(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac("sha256", `${secret}:driver-portal`)
    .update(encodedPayload, "utf8")
    .digest("base64url");
}

export function createDriverSessionToken(
  driverId: string,
  driverCode: string,
): string {
  const secret = getSessionSecret();
  const iat = Math.floor(Date.now() / 1000);
  const payload: DriverSessionPayload = {
    role: "driver",
    driverId,
    driverCode,
    iat,
    exp: iat + DRIVER_SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

export function verifyDriverSessionToken(
  token: string | undefined | null,
): DriverSessionPayload | null {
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
    const candidate = decoded as Partial<DriverSessionPayload>;
    if (
      candidate.role !== "driver" ||
      typeof candidate.driverId !== "string" ||
      typeof candidate.driverCode !== "string" ||
      typeof candidate.iat !== "number" ||
      typeof candidate.exp !== "number"
    ) {
      return null;
    }
    const now = Math.floor(Date.now() / 1000);
    if (candidate.exp <= now) {
      return null;
    }
    return {
      role: "driver",
      driverId: candidate.driverId,
      driverCode: candidate.driverCode,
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

export async function getDriverSession(): Promise<DriverSessionPayload | null> {
  getSessionSecret();
  const cookieStore = await cookies();
  const token = cookieStore.get(DRIVER_COOKIE_NAME)?.value;
  return verifyDriverSessionToken(token);
}

export async function requireDriverSession(): Promise<DriverSessionPayload> {
  const session = await getDriverSession();
  if (!session) {
    throw new DriverUnauthorizedError();
  }
  return session;
}

export function attachDriverSessionCookie(
  response: NextResponse,
  driverId: string,
  driverCode: string,
): void {
  const token = createDriverSessionToken(driverId, driverCode);
  response.cookies.set(
    DRIVER_COOKIE_NAME,
    token,
    getCookieOptions(DRIVER_SESSION_TTL_SECONDS),
  );
}

export function clearDriverSessionCookie(response: NextResponse): void {
  response.cookies.set(DRIVER_COOKIE_NAME, "", getCookieOptions(0));
}
