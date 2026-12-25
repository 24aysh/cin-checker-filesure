import type { CheckResult } from "@cin-checker/shared";
import { decode } from "./decode";
import { lookUp, type Entry, type Lookup } from "./register";

async function checkNumber(value: string, find: Lookup): Promise<Omit<CheckResult, "line">> {
  const { searchable, ...decoded } = decode(value);
  const result = { value, ...decoded, record: null };
  if (!searchable) return { ...result, status: "invalid" };

  let entry: Entry | null;
  try {
    entry = await find(value);
  } catch {
    return { ...result, status: decoded.problems.length > 0 ? "invalid" : "unavailable" };
  }
  if (!entry) return { ...result, status: decoded.problems.length > 0 ? "invalid" : "not_found" };

  return {
    ...result,
    status: "valid",
    // On the register means valid, even with a code that is missing from our tables.
    problems: [],
    // A CIN says these itself; an LLPIN does not.
    state: decoded.state ?? entry.state,
    year: decoded.year ?? entry.year,
    record: entry.record,
  };
}

/** Splits the text into one number per line. Blank lines are skipped but still counted in `line`. */
export function readLines(text: string): { line: number; value: string }[] {
  return text.split(/\r\n|\r|\n/).flatMap((raw, index) => {
    const value = raw.trim().toUpperCase();
    return value ? [{ line: index + 1, value }] : [];
  });
}

export function checkLines(
  lines: { line: number; value: string }[],
  find: Lookup = lookUp,
): Promise<CheckResult[]> {
  return Promise.all(
    lines.map(async ({ line, value }) => ({ line, ...(await checkNumber(value, find)) })),
  );
}
