import { promises as fs } from "fs";
import path from "path";
import { sql } from "@vercel/postgres";

export type Registration = {
  id: string;
  name: string;
  phone: string;
  eventName: string;
  createdAt: string;
};

// Use Postgres when POSTGRES_URL is provided (Vercel). Otherwise fall back to
// a local JSON file so `npm run dev` works without any DB setup.
const USE_POSTGRES = !!process.env.POSTGRES_URL;

// -------- Postgres backend --------

let schemaReady: Promise<void> | null = null;

async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS registrations (
          id UUID PRIMARY KEY,
          name TEXT NOT NULL,
          phone TEXT NOT NULL UNIQUE,
          created_at TIMESTAMPTZ NOT NULL
        )
      `;
      // Backfill-safe migration for existing deployments.
      await sql`
        ALTER TABLE registrations
        ADD COLUMN IF NOT EXISTS event_name TEXT NOT NULL DEFAULT ''
      `;
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}

async function pgReadAll(): Promise<Registration[]> {
  await ensureSchema();
  const { rows } = await sql<{
    id: string;
    name: string;
    phone: string;
    event_name: string;
    created_at: Date;
  }>`SELECT id, name, phone, event_name, created_at FROM registrations ORDER BY created_at DESC`;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    eventName: r.event_name,
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

async function pgExistsByPhone(phone: string): Promise<boolean> {
  await ensureSchema();
  const { rows } =
    await sql`SELECT 1 FROM registrations WHERE phone = ${phone} LIMIT 1`;
  return rows.length > 0;
}

async function pgAppend(entry: Registration): Promise<void> {
  await ensureSchema();
  await sql`
    INSERT INTO registrations (id, name, phone, event_name, created_at)
    VALUES (${entry.id}, ${entry.name}, ${entry.phone}, ${entry.eventName}, ${entry.createdAt})
  `;
}

// -------- JSON-file backend --------

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "registrations.json");

let writeLock: Promise<void> = Promise.resolve();

async function ensureFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, "[]", "utf8");
  }
}

async function jsonReadAll(): Promise<Registration[]> {
  await ensureFile();
  const raw = await fs.readFile(DATA_FILE, "utf8");
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Registration[]) : [];
  } catch {
    return [];
  }
}

async function jsonExistsByPhone(phone: string): Promise<boolean> {
  const all = await jsonReadAll();
  return all.some((r) => r.phone === phone);
}

async function jsonAppend(entry: Registration): Promise<void> {
  const next = writeLock.then(async () => {
    const all = await jsonReadAll();
    all.push(entry);
    await fs.writeFile(DATA_FILE, JSON.stringify(all, null, 2), "utf8");
  });
  writeLock = next.catch(() => undefined);
  await next;
}

// -------- Public API --------

export const readAll = USE_POSTGRES ? pgReadAll : jsonReadAll;
export const existsByPhone = USE_POSTGRES ? pgExistsByPhone : jsonExistsByPhone;
export const append = USE_POSTGRES ? pgAppend : jsonAppend;
