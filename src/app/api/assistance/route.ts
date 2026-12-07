import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasPermission } from "@/lib/auth/rbac";
import { requireApiAuth } from "@/lib/auth/server";
import { getDemoUnitsList } from "@/lib/data/demo-store";
import {
  createAssistanceRequest,
  listAssistanceRequests,
} from "@/lib/data/portal-store";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const createAssistanceSchema = z.object({
  unitCode: z.string().min(1).max(20),
  disabilityType: z.enum(["TUNANETRA", "TUNARUNGU", "DAKSA", "NEURODIVERGEN", "LAINNYA"]),
  assistanceType: z.string().min(4, "Jenis bantuan minimal 4 karakter").max(120),
  scheduleNote: z.string().min(4, "Jadwal/lokasi minimal 4 karakter").max(200),
  description: z.string().min(10, "Keterangan kebutuhan minimal 10 karakter").max(1500),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;

  const { session } = auth;
  const canManageAll = hasPermission(session.role, "assistance:manage");
  if (!canManageAll && !hasPermission(session.role, "portal:access")) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const items = canManageAll
    ? listAssistanceRequests(
        session.role === "PETUGAS_UNIT" ? { unitCode: session.unitCode } : undefined
      )
    : listAssistanceRequests({ requesterEmail: session.email });

  return NextResponse.json({ requests: items });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, "assistance:create");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`assistance-post:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid" }, { status: 400 });
  }

  const parsed = createAssistanceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data pengajuan bantuan tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const units = getDemoUnitsList();
  const unit = units.find((u) => u.code === parsed.data.unitCode);
  if (!unit) {
    return NextResponse.json({ error: "Unit/Fakultas tidak ditemukan" }, { status: 404 });
  }

  const created = createAssistanceRequest({
    requesterEmail: auth.session.email,
    requesterName: auth.session.name,
    unitCode: unit.code,
    unitName: unit.shortName,
    disabilityType: parsed.data.disabilityType,
    assistanceType: parsed.data.assistanceType,
    scheduleNote: parsed.data.scheduleNote,
    description: parsed.data.description,
  });

  return NextResponse.json({ request: created }, { status: 201 });
}
