import { NextResponse } from "next/server";
import { getUnitsList } from "@/lib/data/overview";

export const dynamic = "force-dynamic";

export async function GET() {
  const units = await getUnitsList();
  return NextResponse.json({ units });
}
