"use client";

import { useRef } from "react";
import { Textarea } from "@/components/ui/textarea";

interface NumberInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

/** A plain textarea with line numbers, so "line 12" in the results is easy to find. */
export function NumberInput({ id, value, onChange, onSubmit }: NumberInputProps) {
  const gutter = useRef<HTMLDivElement>(null);
  const lineCount = value.split("\n").length;

  return (
    <div className="flex h-60 overflow-hidden rounded-2xl border border-input bg-muted/60 transition-colors duration-300 focus-within:bg-muted">
      <div
        ref={gutter}
        aria-hidden
        className="shrink-0 overflow-hidden py-3 pr-2 pl-3 text-right font-mono text-base leading-7 text-muted-foreground select-none"
      >
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
        {/* Room for the textarea's horizontal scrollbar, so both can scroll equally far. */}
        <div className="h-6" />
      </div>
      <Textarea
        id={id}
        value={value}
        wrap="off"
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="characters"
        placeholder={"L17110MH1973PLC019786\nAAA-1234"}
        className="field-sizing-fixed scrollbar-sleek h-full resize-none rounded-none border-0 border-l bg-transparent px-3 py-3 font-mono text-base leading-7 focus-visible:border-border focus-visible:ring-0 md:text-base"
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => {
          if (gutter.current) gutter.current.scrollTop = event.currentTarget.scrollTop;
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            onSubmit();
          }
        }}
      />
    </div>
  );
}
