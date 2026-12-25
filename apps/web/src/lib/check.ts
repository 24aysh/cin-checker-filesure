import {
  MAX_LINES,
  type ApiError,
  type CheckRequest,
  type CheckResponse,
  type CheckResult,
} from "@cin-checker/shared";

const UNREACHABLE = "The checker is not responding. Make sure the API is running, then try again.";

/** Small enough that each request is quick and the progress moves often. */
const BATCH = 25;

async function checkBatch(text: string): Promise<CheckResult[]> {
  let response: Response;
  try {
    response = await fetch("/api/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text } satisfies CheckRequest),
    });
  } catch {
    throw new Error(UNREACHABLE);
  }

  // When the backend is down the proxy answers with plain text, not JSON.
  const body = (await response.json().catch(() => null)) as CheckResponse | ApiError | null;
  if (body && "results" in body) return body.results;
  throw new Error(body?.error ?? UNREACHABLE);
}

/**
 * Sends the list to the backend, a part at a time. `onProgress` gets how many numbers are done.
 * Throws an Error whose message can be shown as is.
 */
export async function checkList(
  text: string,
  onProgress: (done: number) => void,
): Promise<CheckResult[]> {
  const lines = text
    .split(/\r\n|\r|\n/)
    .map((value, index) => ({ line: index + 1, value }))
    .filter(({ value }) => value.trim());
  if (lines.length > MAX_LINES) {
    throw new Error(`That list has ${lines.length} numbers. Check up to ${MAX_LINES} at a time.`);
  }

  const results: CheckResult[] = [];
  for (let start = 0; start < lines.length; start += BATCH) {
    const batch = lines.slice(start, start + BATCH);
    const checked = await checkBatch(batch.map(({ value }) => value).join("\n"));
    // The backend counts lines within the part; put back the ones from the whole list.
    results.push(...checked.map((result, i) => ({ ...result, line: batch[i].line })));
    onProgress(results.length);
  }
  return results;
}
