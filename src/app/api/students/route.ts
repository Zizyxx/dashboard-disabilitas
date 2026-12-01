import { NextRequest, NextResponse } from "next/server";
import { parseFilters } from "@/lib/filters";
import { getStudentsData } from "@/lib/data/students";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const filters = parseFilters(req.nextUrl.searchParams);
  const data = await getStudentsData(filters);
  return NextResponse.json(data);
}
