import { NextRequest, NextResponse } from "next/server";
import { parseFilters } from "@/lib/filters";
import { getPhysicalAuditData } from "@/lib/data/audits";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const filters = parseFilters(req.nextUrl.searchParams);
  const data = await getPhysicalAuditData(filters);
  return NextResponse.json(data);
}
