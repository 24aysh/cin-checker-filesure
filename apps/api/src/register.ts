import { STATES, type RegisterRecord } from "@cin-checker/shared";

/**
 * The company register, through the service behind LegalJini's free search tools:
 * https://legaljini.com/tools/cin-search/ and https://legaljini.com/tools/llp-search/.
 * Its data is the Ministry of Corporate Affairs register published on data.gov.in.
 *
 * The key is a publishable one that those pages give to every visitor; it is not a secret. It can
 * change without notice, so both values can be set from outside.
 */
const DEFAULT_URL = "https://swgkvqwmffgnpysgkqdj.supabase.co";
const DEFAULT_KEY = "sb_publishable_vi6UJda5A1s6gMGc3R0x7w_JPMs3e-7";

/** It is someone else's free service: ask for a few at a time and never twice for the same thing. */
const MAX_PARALLEL = 6;
const CACHE_SIZE = 10_000;
const CACHE_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 6_000;
/** After this many failures in a row, stop asking for a while so that a long list fails quickly. */
const MAX_FAILURES = 4;
const PAUSE_MS = 15_000;

export interface Entry {
  state: string | null;
  year: number | null;
  record: RegisterRecord;
}

/** Finds a company or LLP by its exact number; null when there is none. Throws when it can't ask. */
export type Lookup = (id: string) => Promise<Entry | null>;

interface Row {
  cin: string;
  name: string;
  status: string | null;
  state: string | null;
  incorporated: string | null;
  roc: string | null;
  class: string | null;
  category: string | null;
  sub_category: string | null;
  industry: string | null;
  authorized_capital: number | null;
  paidup_capital: number | null;
  address: string | null;
}

const RENAMED: Record<string, string> = {
  orissa: "Odisha",
  pondicherry: "Puducherry",
  uttaranchal: "Uttarakhand",
};
const STATE_NAMES = new Map(STATES.map((s) => [s.name.toLowerCase(), s.name]));

function stateName(raw: string | null): string | null {
  if (!raw?.trim()) return null;
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/\s*&\s*/g, " and ");
  return RENAMED[key] ?? STATE_NAMES.get(key) ?? key.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

function toEntry(row: Row): Entry {
  const category = [row.category, row.sub_category].filter(Boolean).join(", ");
  return {
    state: stateName(row.state),
    year: row.incorporated ? Number(row.incorporated.slice(0, 4)) : null,
    record: {
      name: row.name,
      status: row.status ?? "Unknown",
      incorporated: row.incorporated,
      registrar: row.roc?.replace(/^ROC\s+/i, "") ?? null,
      companyClass: row.class,
      category: category || null,
      industry: row.industry,
      authorizedCapital: row.authorized_capital,
      paidUpCapital: row.paidup_capital,
      address: row.address?.replace(/\s*,\s*/g, ", ") ?? null,
    },
  };
}

let running = 0;
const waiting: (() => void)[] = [];

async function takeTurn<T>(task: () => Promise<T>): Promise<T> {
  if (running >= MAX_PARALLEL) await new Promise<void>((resolve) => waiting.push(resolve));
  else running += 1;
  try {
    return await task();
  } finally {
    // Hand the place straight to the next in line, if there is one.
    const next = waiting.shift();
    if (next) next();
    else running -= 1;
  }
}

async function request(id: string): Promise<Entry | null> {
  const response = await fetch(
    `${process.env.REGISTER_URL ?? DEFAULT_URL}/rest/v1/rpc/mca_lookup`,
    {
      method: "POST",
      headers: {
        apikey: process.env.REGISTER_KEY ?? DEFAULT_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({ p_id: id }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  if (!response.ok) throw new Error(`The register answered ${response.status}`);
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) throw new Error("The register sent something unexpected");
  const row = (rows as Row[]).find((r) => r.cin === id);
  return row ? toEntry(row) : null;
}

let failures = 0;
let pausedUntil = 0;

async function ask(id: string): Promise<Entry | null> {
  for (let attempt = 1; ; attempt += 1) {
    if (Date.now() < pausedUntil) throw new Error("The register is not answering");
    try {
      const entry = await request(id);
      failures = 0;
      return entry;
    } catch (error) {
      failures += 1;
      if (failures >= MAX_FAILURES) {
        pausedUntil = Date.now() + PAUSE_MS;
        failures = 0;
        console.error("Pausing register lookups:", error);
      }
      if (attempt === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
}

const cache = new Map<string, { answer: Promise<Entry | null>; until: number }>();

export const lookUp: Lookup = (id) => {
  const cached = cache.get(id);
  if (cached && cached.until > Date.now()) return cached.answer;

  const answer = takeTurn(() => ask(id));
  // A Map keeps its order, so the first key is the oldest.
  if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value!);
  cache.delete(id);
  cache.set(id, { answer, until: Date.now() + CACHE_MS });
  // Only answers are worth keeping, not failures.
  answer.catch(() => cache.delete(id));
  return answer;
};
