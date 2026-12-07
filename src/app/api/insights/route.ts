import { NextRequest, NextResponse } from "next/server";
import { analyzeInclusiveData } from "@/lib/analytics";
import { requireApiAuth } from "@/lib/auth/server";
import { buildAnalyzePayload } from "@/lib/data/insights-payload";
import { parseFilters } from "@/lib/filters";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, "ai:view");
  if ("error" in auth) return auth.error;

  const filters = parseFilters(req.nextUrl.searchParams);
  const payload = await buildAnalyzePayload(filters);
  const insights = analyzeInclusiveData(payload);
  return NextResponse.json(insights);
}
