import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getDashboardSnapshot } from "@/lib/db";

export async function GET() {
  await connection();
  const snapshot = getDashboardSnapshot();
  return NextResponse.json(snapshot);
}
