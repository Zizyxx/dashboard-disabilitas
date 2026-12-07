import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasPermission } from "@/lib/auth/rbac";
import { requireApiAuth } from "@/lib/auth/server";
import {
  getDisabilityProfileByEmail,
  listDisabilityProfiles,
  updateDisabilityProfile,
} from "@/lib/data/portal-store";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const updateProfileSchema = z.object({
  disabilityType: z.enum(["TUNANETRA", "TUNARUNGU", "DAKSA", "NEURODIVERGEN", "LAINNYA"]),
  accessPreferences: z
    .string()
    .min(5, "Preferensi akses minimal 5 karakter")
    .max(500),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;

  const { session } = auth;
  if (hasPermission(session.role, "profile:verify")) {
    return NextResponse.json({ profiles: listDisabilityProfiles() });
  }
  const own = getDisabilityProfileByEmail(session.email);
  return NextResponse.json({ profile: own });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(req, "portal:access");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`profile-patch:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak pembaruan profil. Coba sebentar lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid" }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data profil disabilitas tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = updateDisabilityProfile(auth.session.email, {
    disabilityType: parsed.data.disabilityType,
    accessPreferences: parsed.data.accessPreferences,
    fallbackName: auth.session.name,
    fallbackUnitCode: auth.session.unitCode,
    fallbackUnitName: auth.session.unitCode,
  });

  return NextResponse.json({ profile: updated });
}
