import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/server";
import {
  listNotifications,
  markAllNotificationsRead,
} from "@/lib/data/portal-store";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;

  const items = listNotifications(auth.session.email, auth.session.role);
  const unreadCount = items.filter((n) => !n.read).length;
  return NextResponse.json({ notifications: items, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`notifications-patch:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba sebentar lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const marked = markAllNotificationsRead(auth.session.email, auth.session.role);
  const items = listNotifications(auth.session.email, auth.session.role);
  return NextResponse.json({ marked, notifications: items, unreadCount: 0 });
}
