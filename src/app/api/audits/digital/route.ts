import { NextRequest, NextResponse } from "next/server";
import { parseFilters } from "@/lib/filters";
import { getDigitalAuditData } from "@/lib/data/audits";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const filters = parseFilters(req.nextUrl.searchParams);
  const data = await getDigitalAuditData(filters);
  return NextResponse.json(data);
}
