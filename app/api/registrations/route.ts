import { NextResponse } from "next/server";
import { readAll } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD is not configured." },
      { status: 500 }
    );
  }

  const provided = req.headers.get("x-admin-password");
  if (provided !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const registrations = await readAll();
  registrations.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ registrations });
}
