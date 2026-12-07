import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/server";
import {
  approveIntegrationDataset,
  authorizeIntegrationConnector,
  runIntegrationSync,
} from "@/lib/data/portal-store";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const syncSchema = z.object({
  action: z.enum(["sync", "authorize", "approve"]).optional().default("sync"),
  connectorId: z.string().max(60).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, "integration:manage");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`integration-sync:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan sinkronisasi. Coba sebentar lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown = {};
  try {
    const raw = await req.text();
    if (raw.trim()) body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid" }, { status: 400 });
  }

  const parsed = syncSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Parameter sinkronisasi tidak valid" }, { status: 400 });
  }

  const { action, connectorId } = parsed.data;
  if (action === "authorize") {
    if (!connectorId) {
      return NextResponse.json({ error: "connectorId wajib untuk otorisasi" }, { status: 400 });
    }
    const result = authorizeIntegrationConnector(connectorId, auth.session.name);
    if (!result) return NextResponse.json({ error: "Konektor tidak ditemukan" }, { status: 404 });
    return NextResponse.json(result);
  }

  if (action === "approve") {
    if (!connectorId) {
      return NextResponse.json({ error: "connectorId wajib untuk persetujuan dataset" }, { status: 400 });
    }
    const result = approveIntegrationDataset(connectorId, auth.session.name);
    if (!result) return NextResponse.json({ error: "Konektor tidak ditemukan" }, { status: 404 });
    return NextResponse.json(result);
  }

  const result = runIntegrationSync(auth.session.name, connectorId);
  if (!result) {
    return NextResponse.json({ error: "Konektor tidak ditemukan" }, { status: 404 });
  }
  if (result.blocked) {
    return NextResponse.json(
      {
        error: result.reason,
        blocked: true,
        connectors: result.connectors,
        syncLogs: result.syncLogs,
      },
      { status: 409 }
    );
  }

  return NextResponse.json(result);
}
