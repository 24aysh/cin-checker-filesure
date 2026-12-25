/** The API contract shared by the web page and the backend. */

export const MAX_LINES = 1000;

export type EntityKind = "company" | "llp";
export type Listing = "listed" | "unlisted";

/**
 * - `valid`: the number belongs to a company or LLP on the register; `record` has its details.
 * - `invalid`: the number is badly formed; `problems` says exactly what is wrong.
 * - `not_found`: the number is well formed, but the register has nobody with it.
 * - `unavailable`: the number is well formed, but the register could not be reached.
 */
export type CheckStatus = "valid" | "invalid" | "not_found" | "unavailable";

export interface Problem {
  /** Plain-language description of what is wrong. */
  message: string;
  /** Character range in `value` that is wrong, end exclusive. Absent if it is about the whole number. */
  range?: [start: number, end: number];
}

/** What the register says about a company or LLP. LLPs have no class, category or capital. */
export interface RegisterRecord {
  name: string;
  /** In the register's own words: "Active", "Strike Off", "Amalgamated" and so on. */
  status: string;
  /** ISO date, like 1973-05-08. */
  incorporated: string | null;
  registrar: string | null;
  companyClass: string | null;
  category: string | null;
  industry: string | null;
  /** In rupees. */
  authorizedCapital: number | null;
  paidUpCapital: number | null;
  address: string | null;
}

/** Fields are null when they could not be read, or when the number does not carry them. */
export interface CheckResult {
  /** 1-based line in the pasted text. */
  line: number;
  /** The number, trimmed and upper-cased. */
  value: string;
  status: CheckStatus;
  problems: Problem[];
  kind: EntityKind | null;
  listing: Listing | null;
  state: string | null;
  year: number | null;
  companyType: string | null;
  record: RegisterRecord | null;
}

export interface CheckRequest {
  text: string;
}

export interface CheckResponse {
  results: CheckResult[];
}

export interface ApiError {
  error: string;
}
