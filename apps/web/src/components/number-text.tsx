import type { CheckResult } from "@cin-checker/shared";
import { cn } from "@/lib/utils";

/** Where each part of a CIN starts, after the first: industry, state, year, type, registration number. */
const CIN_BREAKS = new Set([1, 6, 8, 12, 15]);
const CIN_LENGTH = 21;

/** With the wrong length the usual places are off, so go by where letters and digits meet. */
function breaksIn(value: string): Set<number> {
  if (value.length === CIN_LENGTH) return CIN_BREAKS;
  return new Set(Array.from(value.matchAll(/(?<=[A-Z])(?=\d)|(?<=\d)(?=[A-Z])/g), (m) => m.index));
}

/** The number with its parts spaced apart and the wrong characters marked. Copies as plain text. */
export function NumberText({ result }: { result: CheckResult }) {
  const { value, kind, problems } = result;
  const breaks = kind === "company" ? breaksIn(value) : null;
  const isWrong = (index: number) =>
    problems.some(({ range }) => range && index >= range[0] && index < range[1]);

  return (
    <span
      className={cn(
        "font-mono text-sm sm:text-[0.9375rem]",
        // Real numbers stay on one line; anything much longer is junk and may wrap.
        value.length > 24 ? "break-all" : "whitespace-nowrap",
      )}
    >
      {Array.from(value, (character, index) => (
        <span
          key={index}
          className={cn(
            breaks?.has(index) && "ml-1.5",
            isWrong(index) &&
              "bg-destructive-soft py-0.5 font-semibold text-destructive underline decoration-2 underline-offset-4",
          )}
        >
          {character}
        </span>
      ))}
    </span>
  );
}
