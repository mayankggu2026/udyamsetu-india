// Small, dependency-free protections for the public server.
// Kept separate from server.ts so they can be unit tested.
import type { NextFunction, Request, Response } from "express";
import { timingSafeEqual } from "crypto";

/** Fixed-window counter per key. Old windows are swept so memory stays small. */
export function createRateLimiter(opts: {
  windowMs: number;
  max: number;
  now?: () => number;
}) {
  const now = opts.now ?? Date.now;
  const hits = new Map<string, { count: number; resetAt: number }>();
  let lastSweep = now();

  return function check(key: string): { allowed: boolean; retryAfterSec: number } {
    const t = now();
    if (t - lastSweep > opts.windowMs) {
      for (const [k, v] of hits) if (v.resetAt <= t) hits.delete(k);
      lastSweep = t;
    }
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= t) {
      hits.set(key, { count: 1, resetAt: t + opts.windowMs });
      return { allowed: true, retryAfterSec: 0 };
    }
    entry.count += 1;
    if (entry.count > opts.max) {
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - t) / 1000)) };
    }
    return { allowed: true, retryAfterSec: 0 };
  };
}

export function clientIp(req: Pick<Request, "ip" | "socket">): string {
  return req.ip || req.socket?.remoteAddress || "unknown";
}

/** Express middleware: 429 with a plain message when a caller is too fast. */
export function rateLimit(opts: { windowMs: number; max: number; name: string }) {
  const check = createRateLimiter(opts);
  return (req: Request, res: Response, next: NextFunction) => {
    const r = check(`${opts.name}:${clientIp(req)}`);
    if (r.allowed) return next();
    res.setHeader("Retry-After", String(r.retryAfterSec));
    res.status(429).json({
      error: "Too many requests. Please wait a minute and try again.",
      retryAfterSec: r.retryAfterSec,
    });
  };
}

/**
 * The expert desk lists other people's phone numbers, so it is closed unless the
 * server operator sets EXPERT_DESK_KEY and the caller presents the same key.
 */
export function isValidDeskKey(provided: unknown, expected = process.env.EXPERT_DESK_KEY): boolean {
  if (!expected || typeof provided !== "string" || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Phone and expert email are shown only to the ticket's owner or a verified desk user. */
export function redactTicket<T extends { ownerId: string; phone?: string; assignedExpertEmail?: string }>(
  ticket: T,
  viewerUid: string | null | undefined,
  isDesk: boolean
): T {
  if (isDesk || (viewerUid && viewerUid === ticket.ownerId)) return ticket;
  return { ...ticket, phone: "", assignedExpertEmail: "" };
}

/** Security headers that are safe for this app (no CSP: Firebase/Google sign-in need inline loaders). */
export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.removeHeader("X-Powered-By");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Permissions-Policy", "microphone=(self), geolocation=(self), camera=()");
  next();
}
