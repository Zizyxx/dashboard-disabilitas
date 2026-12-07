import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/server";
import { verifyDisabilityProfile } from "@/lib/data/portal-store";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, "profile:verify");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`profile-verify:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba sebentar lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 100 || /[^a-zA-Z0-9_-]/.test(id)) {
    return NextResponse.json({ error: "ID profil tidak valid" }, { status: 400 });
  }

  const verified = verifyDisabilityProfile(id, auth.session.name);
  if (!verified) {
    return NextResponse.json({ error: "Profil disabilitas tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ profile: verified });
}
