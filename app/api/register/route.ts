import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { append, existsByPhone } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { name, phone, eventName } = (body ?? {}) as {
    name?: unknown;
    phone?: unknown;
    eventName?: unknown;
  };

  if (
    typeof name !== "string" ||
    typeof phone !== "string" ||
    typeof eventName !== "string"
  ) {
    return NextResponse.json(
      { error: "Name, phone and event name are required." },
      { status: 400 }
    );
  }

  const trimmedName = name.trim().slice(0, 120);
  const digits = phone.replace(/\D/g, "").slice(0, 15);
  const trimmedEvent = eventName.trim().slice(0, 120);

  if (trimmedName.length < 2) {
    return NextResponse.json(
      { error: "Please enter a valid name." },
      { status: 400 }
    );
  }
  if (digits.length < 10) {
    return NextResponse.json(
      { error: "Please enter a valid phone number." },
      { status: 400 }
    );
  }
  if (trimmedEvent.length < 2) {
    return NextResponse.json(
      { error: "Please select an event." },
      { status: 400 }
    );
  }

  if (await existsByPhone(digits)) {
    return NextResponse.json(
      { error: "This phone number is already registered." },
      { status: 409 }
    );
  }

  const entry = {
    id: randomUUID(),
    name: trimmedName,
    phone: digits,
    eventName: trimmedEvent,
    createdAt: new Date().toISOString(),
  };

  await append(entry);

  return NextResponse.json({ ok: true, id: entry.id }, { status: 201 });
}
