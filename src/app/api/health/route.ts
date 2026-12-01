import { NextResponse } from "next/server";
import { canUseDatabase } from "@/lib/prisma";
import { getSupabaseEnvStatus } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const dbOk = await canUseDatabase();
  const supa = getSupabaseEnvStatus();

  const hint =
    !dbOk && supa.urlConfigured && !supa.databaseUrlConfigured
      ? "Variabel Supabase URL terdeteksi, namun DATABASE_URL (PostgreSQL Session Pooler) belum diisi di .env sehingga aplikasi berjalan pada mode simulasi memori."
      : !dbOk
      ? "PostgreSQL tidak terjangkau; aplikasi otomatis menggunakan data simulasi in-memory."
      : undefined;

  return NextResponse.json({
    status: "ok",
    database: dbOk,
    dataSource: dbOk ? "postgresql" : "demo-memory",
    supabaseEnvConfigured: supa.urlConfigured && supa.publishableKeyConfigured,
    analyticsEngine: "builtin-ts",
    ...(hint ? { hint } : {}),
    timestamp: new Date().toISOString(),
  });
}
