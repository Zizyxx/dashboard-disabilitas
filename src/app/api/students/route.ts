import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/server";
import { getStudentsData } from "@/lib/data/students";
import { parseFilters } from "@/lib/filters";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, "students:view");
  if ("error" in auth) return auth.error;

  const filters = parseFilters(req.nextUrl.searchParams);
  const data = await getStudentsData(filters);
  return NextResponse.json(data);
}
