"use client";

import { SAMPLE_NUMBERS, type CheckResult } from "@cin-checker/shared";
import { CircleAlert } from "lucide-react";
import { useLenis } from "lenis/react";
import { useEffect, useRef, useState } from "react";
import { NumberInput } from "@/components/number-input";
import { Results } from "@/components/results";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { checkList } from "@/lib/check";

export function Checker() {
  const [text, setText] = useState("");
  const [results, setResults] = useState<CheckResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [done, setDone] = useState(0);
  const [run, setRun] = useState(0);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const lenis = useLenis();

  const count = text.split(/\r\n|\r|\n/).filter((line) => line.trim()).length;

  // Bring each new set of results into view and move focus to it.
  useEffect(() => {
    const heading = resultsHeading.current;
    if (run === 0 || !heading) return;
    heading.focus({ preventScroll: true });
    if (lenis) {
      // The page has just grown; without this it would stop at the old bottom.
      lenis.resize();
      lenis.scrollTo(heading, { duration: 1.3 });
    } else {
      heading.scrollIntoView({ block: "start" });
    }
  }, [run, lenis]);

  async function check() {
    if (count === 0 || checking) return;
    setChecking(true);
    setDone(0);
    setError(null);
    try {
      setResults(await checkList(text, setDone));
      setRun((n) => n + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setChecking(false);
    }
  }

  return (
    <>
      <section id="check" className="px-2 pt-16 pb-14 sm:px-8 sm:pt-28 sm:pb-20">
        <div className="mx-auto max-w-3xl text-center text-white">
          <h1 className="text-4xl leading-[1.08] font-medium tracking-[-0.03em] sm:text-6xl">
            Paste your CINs. <br className="hidden sm:inline" />
            See what each one means.
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-balance sm:text-lg">
            Find out which numbers are valid, exactly what is wrong with the rest, and the state,
            year and company type behind each one.
          </p>
        </div>

        <form
          className="mx-auto mt-10 max-w-3xl glass rounded-[1.9rem] p-3 pt-5 [--glass-tint:0.5] sm:mt-12 sm:p-5"
          onSubmit={(event) => {
            event.preventDefault();
            void check();
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 pb-3">
            <label htmlFor="numbers" className="font-medium">
              CINs and LLPINs, one per line
            </label>
            <Button
              type="button"
              variant="link"
              className="press h-9 px-0 underline"
              onClick={() => setText(SAMPLE_NUMBERS.join("\n"))}
            >
              Use the sample list
            </Button>
          </div>

          <NumberInput id="numbers" value={text} onChange={setText} onSubmit={() => void check()} />

          {error && (
            <Alert variant="destructive" className="mt-3 border-destructive/30 bg-destructive-soft">
              <CircleAlert />
              <AlertTitle>The list was not checked</AlertTitle>
              <AlertDescription className="text-destructive">{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-3 px-2 pt-4 pb-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Looked up in the MCA register on data.gov.in, through LegalJini.
            </p>
            <Button
              type="submit"
              disabled={count === 0 || checking}
              className="h-11 rounded-xl bg-brand px-5 text-base text-white tabular-nums press sheen shadow-[inset_0_1px_0_rgb(255_255_255/0.4)]"
            >
              {checking
                ? done > 0
                  ? `Checked ${done} of ${count}…`
                  : "Checking…"
                : count === 0
                  ? "Check list"
                  : `Check ${count} ${count === 1 ? "number" : "numbers"}`}
            </Button>
          </div>
        </form>
      </section>

      {results && <Results key={run} results={results} headingRef={resultsHeading} />}
    </>
  );
}
