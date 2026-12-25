"use client";

import type { CheckResult, CheckStatus } from "@cin-checker/shared";
import { Check, ChevronDown, Minus, SearchX, X } from "lucide-react";
import {
  Fragment,
  useDeferredValue,
  useId,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { LiquidSelection } from "@/components/liquid-selection";
import { NumberText } from "@/components/number-text";
import { RecordDetails } from "@/components/record-details";
import { SmoothHeight } from "@/components/smooth-height";
import { Button } from "@/components/ui/button";
import { Table, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

const STATUS: Record<CheckStatus, { label: string; icon: typeof Check; className: string }> = {
  valid: { label: "Valid", icon: Check, className: "bg-secondary text-secondary-foreground" },
  invalid: { label: "Not valid", icon: X, className: "bg-destructive-soft text-destructive" },
  not_found: { label: "Not found", icon: SearchX, className: "bg-muted text-foreground" },
  unavailable: { label: "Not checked", icon: Minus, className: "bg-muted text-muted-foreground" },
};

/** Fixed widths where there is room, so columns stay put when the filter changes. */
const COLUMNS = [
  { name: "Line", width: "xl:w-13" },
  { name: "Number", width: "xl:w-64" },
  { name: "Result", width: "xl:w-30" },
  { name: "Entity", width: "xl:w-22" },
  { name: "Listing", width: "xl:w-22" },
  { name: "State", width: "xl:w-28" },
  { name: "Year", width: "xl:w-22" },
  { name: "Type", width: "" },
];

/** Rows below the first screenful appear without an animation. */
const ANIMATED_ROWS = 16;

type Filter = "all" | CheckStatus;

interface ResultsProps {
  results: CheckResult[];
  headingRef: Ref<HTMLHeadingElement>;
}

export function Results({ results, headingRef }: ResultsProps) {
  const [filter, setFilter] = useState<Filter>("all");
  // The bubble moves at once; the rows follow as soon as they are ready.
  const listed = useDeferredValue(filter);
  const card = useRef<HTMLDivElement>(null);

  const count = (status: CheckStatus) => results.filter((r) => r.status === status).length;
  const filters = [
    { value: "all" as Filter, label: "All", count: results.length },
    ...(Object.keys(STATUS) as CheckStatus[]).map((status) => ({
      value: status as Filter,
      label: STATUS[status].label,
      count: count(status),
    })),
  ].filter((f) => f.count > 0);
  const shown = listed === "all" ? results : results.filter((r) => r.status === listed);

  return (
    <section className="mx-auto max-w-6xl px-2 pt-6 [--neck:0.875rem] sm:px-8">
      <div className="flex flex-col gap-5 px-3 sm:px-8 lg:flex-row lg:items-end lg:justify-between">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-8 text-3xl font-medium tracking-[-0.02em] outline-none sm:text-4xl"
        >
          {count("valid")} of {results.length} {results.length === 1 ? "number is" : "numbers are"}{" "}
          valid
        </h2>
        <ToggleGroup
          aria-label="Show"
          spacing={2}
          value={[filter]}
          onValueChange={([next]) => next && setFilter(next as Filter)}
          className="relative isolate"
        >
          {filters.map((f) => (
            // No z-index on the button itself, or its label could not rise above the bubble.
            <ToggleGroupItem
              key={f.value}
              value={f.value}
              data-selected-item={f.value === filter || undefined}
              className="chip h-12 corners-[0.875rem]! px-2 duration-300 focus:z-auto focus-visible:z-auto hover:bg-transparent aria-pressed:bg-transparent aria-pressed:chip-selected sm:px-3"
            >
              <span className="relative z-20 press-label">
                {f.label} <span className="tabular-nums opacity-75">{f.count}</span>
              </span>
            </ToggleGroupItem>
          ))}
          <LiquidSelection selected={filter} card={card} className="corners-[0.875rem]" />
        </ToggleGroup>
      </div>

      {/* A table from `lg` up; below that each result is a block. Roles keep it a table for screen readers. */}
      <div ref={card} className="mt-(--neck) glass rounded-[1.9rem] px-4 py-1 sm:px-6 lg:py-4">
        <SmoothHeight>
          <Table role="table" className="block text-sm lg:table xl:table-fixed">
            <TableHeader role="rowgroup" className="sr-only lg:not-sr-only lg:table-header-group">
              <TableRow role="row" className="hover:bg-transparent">
                {COLUMNS.map(({ name, width }) => (
                  <TableHead
                    key={name}
                    role="columnheader"
                    className={cn("px-3 text-muted-foreground", width)}
                  >
                    {name}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <Fragment key={listed}>
              {shown.map((result, index) => (
                <ResultRows key={result.line} result={result} index={index} />
              ))}
            </Fragment>
          </Table>
        </SmoothHeight>
      </div>
    </section>
  );
}

function ResultRows({ result, index }: { result: CheckResult; index: number }) {
  const { icon: Icon, label, className } = STATUS[result.status];
  const { record } = result;
  const [open, setOpen] = useState(false);
  const detailsId = useId();

  return (
    <tbody
      role="rowgroup"
      style={{ animationDelay: `${index * 18}ms` }}
      className={cn(
        "block border-b py-5 last:border-b-0 lg:table-row-group lg:py-0",
        index < ANIMATED_ROWS &&
          "animate-in duration-300 ease-out fill-mode-backwards fade-in slide-in-from-bottom-2",
      )}
    >
      <TableRow
        role="row"
        className="grid grid-cols-2 gap-x-4 gap-y-3 border-0 hover:bg-transparent lg:table-row"
      >
        <Cell
          label="Line"
          className="order-2 text-right text-muted-foreground tabular-nums lg:text-left"
        >
          <span className="lg:hidden">Line </span>
          {result.line}
        </Cell>
        <Cell label="Number" className="order-3 col-span-2">
          <NumberText result={result} />
        </Cell>
        <Cell label="Result" className="order-1">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-1.5 text-[0.8125rem] font-medium whitespace-nowrap",
              className,
            )}
          >
            <Icon aria-hidden className="size-3.5" />
            {label}
          </span>
        </Cell>
        <Meaning result={result} />
      </TableRow>

      {record && (
        <Below>
          <div className="flex flex-wrap items-center gap-x-3">
            <span className="font-medium">{record.name}</span>
            <span className="text-muted-foreground">{record.status}</span>
            <Button
              type="button"
              variant="link"
              aria-expanded={open}
              aria-controls={detailsId}
              className="press h-8 gap-1 lg:h-6 px-0 text-[0.8125rem] font-normal"
              onClick={() => setOpen(!open)}
            >
              {open ? "Hide record" : "Full record"}
              <span className="sr-only"> of {record.name}</span>
              <ChevronDown
                aria-hidden
                className={cn("size-3.5 transition-transform duration-300", open && "rotate-180")}
              />
            </Button>
          </div>
          <div id={detailsId}>
            {open && (
              <div className="animate-in pt-2 pb-1 duration-300 fade-in">
                <RecordDetails record={record} />
              </div>
            )}
          </div>
        </Below>
      )}

      {result.problems.length > 0 && (
        <Below className="text-destructive">
          <ul className="space-y-1">
            {result.problems.map((problem) => (
              <li key={problem.message}>{problem.message}</li>
            ))}
          </ul>
        </Below>
      )}

      {result.status === "not_found" && (
        <Below className="text-muted-foreground">
          {result.kind === "llp"
            ? "The format is right, but no LLP on the register has this number. It may be mistyped, or too new to be in our copy."
            : "The format is right, but no company on the register has this number. It may be mistyped, replaced by a newer CIN, or too new to be in our copy."}
        </Below>
      )}

      {result.status === "unavailable" && (
        <Below className="text-muted-foreground">
          The format is right, but the register did not answer. Check the list again in a minute.
        </Below>
      )}
    </tbody>
  );
}

/** A second line under a result, starting at the Number column. */
function Below({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <TableRow
      role="row"
      className="block border-0 hover:bg-transparent has-aria-expanded:bg-transparent lg:table-row"
    >
      <TableCell aria-hidden className="hidden lg:table-cell" />
      <TableCell
        role="cell"
        colSpan={COLUMNS.length - 1}
        className={cn(
          "block px-0 pt-3 pb-0 whitespace-normal lg:table-cell lg:px-3 lg:pt-0 lg:pb-3.5",
          className,
        )}
      >
        {children}
      </TableCell>
    </TableRow>
  );
}

/** The Entity, Listing, State, Year and Type cells, or one sentence where those do not apply. */
function Meaning({ result }: { result: CheckResult }) {
  if (result.kind === null) {
    return <Note span={5}>Nothing more can be read from this.</Note>;
  }
  if (result.kind === "llp") {
    return (
      <>
        <Cell label="Entity" showLabel className="order-4">
          LLP
        </Cell>
        {result.record ? (
          <>
            <Cell label="Listing" showLabel className="order-4">
              Unlisted
            </Cell>
            <Cell label="State" showLabel className="order-4">
              {result.state ?? <Unreadable />}
            </Cell>
            <Cell label="Year" showLabel className="order-4 tabular-nums">
              {result.year ?? <Unreadable />}
            </Cell>
            <Cell label="Type" showLabel className="order-4 col-span-2 lg:min-w-52">
              Limited liability partnership
            </Cell>
          </>
        ) : (
          <Note span={4}>An LLPIN has no state or year in it.</Note>
        )}
      </>
    );
  }

  const listing = result.listing && (result.listing === "listed" ? "Listed" : "Unlisted");
  return (
    <>
      <Cell label="Entity" showLabel className="order-4">
        Company
      </Cell>
      <Cell label="Listing" showLabel className="order-4">
        {listing ?? <Unreadable />}
      </Cell>
      <Cell label="State" showLabel className="order-4">
        {result.state ?? <Unreadable />}
      </Cell>
      <Cell label="Year" showLabel className="order-4 tabular-nums">
        {result.year ?? <Unreadable />}
      </Cell>
      <Cell label="Type" showLabel className="order-4 col-span-2 lg:min-w-52">
        {result.companyType ?? <Unreadable />}
      </Cell>
    </>
  );
}

function Unreadable() {
  return <span className="whitespace-nowrap text-muted-foreground">Can’t tell</span>;
}

function Note({ span, children }: { span: number; children: ReactNode }) {
  return (
    <TableCell
      role="cell"
      colSpan={span}
      className="order-5 col-span-2 block p-0 whitespace-normal text-muted-foreground lg:table-cell lg:px-3 lg:py-3.5"
    >
      {children}
    </TableCell>
  );
}

interface CellProps {
  label: string;
  /** Print the column name above the value when there is no visible header row. */
  showLabel?: boolean;
  className?: string;
  children: ReactNode;
}

function Cell({ label, showLabel, className, children }: CellProps) {
  return (
    <TableCell
      role="cell"
      className={cn("block p-0 whitespace-normal lg:table-cell lg:px-3 lg:py-3.5", className)}
    >
      {showLabel && (
        <span aria-hidden className="block text-[0.8125rem] text-muted-foreground lg:hidden">
          {label}
        </span>
      )}
      {children}
    </TableCell>
  );
}
