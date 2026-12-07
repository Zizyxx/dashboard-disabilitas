import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/server";
import { getIntegrationState } from "@/lib/data/portal-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, "integration:manage");
  if ("error" in auth) return auth.error;

  return NextResponse.json(getIntegrationState());
}
