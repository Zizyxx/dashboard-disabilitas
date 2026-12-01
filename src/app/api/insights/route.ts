import { NextRequest, NextResponse } from "next/server";
import { analyzeInclusiveData } from "@/lib/analytics";
import { buildAnalyzePayload } from "@/lib/data/insights-payload";
import { parseFilters } from "@/lib/filters";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const filters = parseFilters(req.nextUrl.searchParams);
  const payload = await buildAnalyzePayload(filters);
  const insights = analyzeInclusiveData(payload);
  return NextResponse.json(insights);
}
