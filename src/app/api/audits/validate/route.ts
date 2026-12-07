import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/server";
import { validateDemoAudit } from "@/lib/data/demo-store";
import { createNotification } from "@/lib/data/portal-store";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const validateSchema = z.object({
  type: z.enum(["physical", "digital"]),
  auditId: z.string().min(1).max(120),
  status: z.enum(["TERVALIDASI", "PERLU_REVISI"]),
  note: z.string().min(3, "Catatan validasi minimal 3 karakter").max(500),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(req, "profile:verify");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`audit-validate:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba sebentar lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid" }, { status: 400 });
  }

  const parsed = validateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Input validasi audit tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = validateDemoAudit({
    ...parsed.data,
    actor: auth.session.name,
  });
  if (!updated) {
    return NextResponse.json({ error: "Entri audit tidak ditemukan" }, { status: 404 });
  }

  createNotification({
    recipientRole: "PETUGAS_UNIT",
    title:
      updated.validationStatus === "TERVALIDASI"
        ? `Temuan Audit Tervalidasi (${updated.label})`
        : `Audit Perlu Verifikasi Ulang (${updated.label})`,
    message: updated.validationNote ?? "Status validasi diperbarui.",
    linkHref: updated.type === "physical" ? "/audit/physical" : "/audit/digital",
  });

  return NextResponse.json({ audit: updated });
}
