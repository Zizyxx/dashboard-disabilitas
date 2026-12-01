import { NextRequest, NextResponse } from "next/server";
import { getComplaintsAndSatisfactionData } from "@/lib/data/complaints";
import { parseFilters } from "@/lib/filters";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const filters = parseFilters(req.nextUrl.searchParams);
  const data = await getComplaintsAndSatisfactionData(filters);
  return NextResponse.json(data.satisfaction);
}
