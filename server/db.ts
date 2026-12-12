/**
 * Lead storage (phone numbers from the level quiz; agency requests in Phase 3).
 * Uses Node's built-in SQLite (node:sqlite, Node ≥ 22.13). For production you can
 * switch to Postgres: only this file needs to change.
 */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export interface Lead {
  type: string;
  phone: string;
  name: string | null;
  lang: string | null;
  profession: string | null;
  payload: string | null; // JSON
}

let db: DatabaseSync | null = null;

function open(): DatabaseSync {
  if (db) return db;
  const file = process.env.DATABASE_FILE || 'server/data/mahorat.db';
  mkdirSync(dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    type TEXT NOT NULL,
    phone TEXT NOT NULL,
    name TEXT,
    lang TEXT,
    profession TEXT,
    payload TEXT,
    consent INTEGER NOT NULL
  )`);
  return db;
}

export function saveLead(lead: Lead): number {
  const stmt = open().prepare(
    'INSERT INTO leads (type, phone, name, lang, profession, payload, consent) VALUES (?, ?, ?, ?, ?, ?, 1)',
  );
  const r = stmt.run(lead.type, lead.phone, lead.name, lead.lang, lead.profession, lead.payload);
  return Number(r.lastInsertRowid);
}
