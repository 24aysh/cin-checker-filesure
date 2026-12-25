"use client";

import { Tabs } from "@base-ui/react/tabs";
import { COMPANY_TYPES, STATES } from "@cin-checker/shared";
import { useRef, useState, type ReactNode } from "react";
import { LiquidSelection } from "@/components/liquid-selection";
import { Reveal } from "@/components/reveal";
import { SmoothHeight } from "@/components/smooth-height";

interface Part {
  text: string;
  name: string;
  position: string;
  meaning: string;
  detail?: ReactNode;
}

const PARTS: Part[] = [
  {
    text: "L",
    name: "Listing",
    position: "Character 1",
    meaning:
      "L is a company listed on a stock exchange. U is an unlisted one. No other letter is used.",
  },
  {
    text: "17110",
    name: "Industry",
    position: "Characters 2 to 6",
    meaning:
      "A five-digit code for the business the company declared when the number was issued. Codes starting with 17 were textiles in the older industry lists, so this company began there.",
  },
  {
    text: "MH",
    name: "State",
    position: "Characters 7 and 8",
    meaning:
      "The state of the registered office when the number was issued. MH is Maharashtra. Some states have more than one code.",
    detail: (
      <CodeList
        entries={STATES.map((state) => ({ code: state.codes.join(", "), name: state.name }))}
      />
    ),
  },
  {
    text: "1973",
    name: "Year",
    position: "Characters 9 to 12",
    meaning: "The year the company was incorporated.",
  },
  {
    text: "PLC",
    name: "Company type",
    position: "Characters 13 to 15",
    meaning: "What kind of company it is. PLC is a public limited company.",
    detail: <CodeList entries={COMPANY_TYPES} />,
  },
  {
    text: "019786",
    name: "Registration number",
    position: "Characters 16 to 21",
    meaning: "Six digits given by the Registrar of Companies. They have no meaning of their own.",
  },
];

export function CinAnatomy() {
  const [selected, setSelected] = useState("Company type");
  const card = useRef<HTMLDivElement>(null);

  return (
    <section id="cin" className="mx-auto max-w-6xl scroll-mt-4 px-2 pt-20 sm:px-8 sm:pt-28">
      <Reveal fade className="mx-auto max-w-xl px-2 text-center">
        <h2 className="text-3xl leading-tight font-medium tracking-[-0.025em] sm:text-5xl">
          A CIN is six parts in a row
        </h2>
        <p className="mt-4 text-balance text-foreground/80 sm:text-lg">
          Choose any part of this one to see what it says.
        </p>
      </Reveal>

      <Reveal>
        <Tabs.Root
          value={selected}
          onValueChange={(value) => setSelected(value as string)}
          className="mt-10 [--chip-ring:3px] [--neck:0.375rem] sm:mt-12 sm:[--chip-ring:5px] sm:[--neck:0.875rem]"
        >
          <Tabs.List
            aria-label="Parts of L17110MH1973PLC019786"
            activateOnFocus
            className="relative isolate mx-auto flex w-fit gap-(--neck)"
          >
            {PARTS.map((part, index) => (
              <Tabs.Tab
                key={part.name}
                value={part.name}
                data-selected-item={part.name === selected || undefined}
                aria-label={`${part.name}: ${part.text}`}
                className={`${index > 0 ? "neck-left" : ""} group/part h-14 cursor-pointer chip corners-[0.625rem] px-[3px] font-mono text-[0.9375rem] font-medium outline-none transition-[--chip-on,color] duration-300 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foreground data-active:chip-selected sm:h-20 sm:corners-[1rem] sm:px-3 sm:text-2xl lg:h-24 lg:px-4 lg:text-3xl`}
              >
                <span className="relative z-20 press-label">{part.text}</span>
              </Tabs.Tab>
            ))}
            <LiquidSelection
              selected={selected}
              card={card}
              className="corners-[0.625rem] sm:corners-[1rem]"
            />
          </Tabs.List>

          <div
            ref={card}
            className="mx-auto mt-(--neck) max-w-5xl glass rounded-[1.4rem] px-5 py-7 sm:rounded-[1.9rem] sm:px-12 sm:py-12"
          >
            <SmoothHeight>
              {PARTS.map((part) => (
                <Tabs.Panel
                  key={part.name}
                  value={part.name}
                  className="animate-in duration-300 outline-none fade-in"
                >
                  <div className="grid gap-x-10 gap-y-2 sm:grid-cols-[14rem_1fr]">
                    <div>
                      <h3 className="text-2xl font-medium tracking-tight">{part.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{part.position}</p>
                    </div>
                    <p className="max-w-prose leading-relaxed sm:text-lg">{part.meaning}</p>
                  </div>
                  {part.detail}
                </Tabs.Panel>
              ))}
            </SmoothHeight>
          </div>
        </Tabs.Root>
      </Reveal>
    </section>
  );
}

function CodeList({ entries }: { entries: { code: string; name: string }[] }) {
  return (
    <dl className="mt-8 gap-x-10 border-t pt-6 sm:columns-2 lg:columns-3">
      {entries.map(({ code, name }) => (
        <div
          key={code}
          className="flex break-inside-avoid items-baseline gap-4 py-1.5 text-[0.9375rem]"
        >
          <dt className="w-24 shrink-0 font-mono font-medium sm:w-auto sm:min-w-10">{code}</dt>
          <dd>{name}</dd>
        </div>
      ))}
    </dl>
  );
}
