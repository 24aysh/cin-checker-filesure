import {
  COMPANY_TYPES,
  STATES,
  type EntityKind,
  type Listing,
  type Problem,
} from "@cin-checker/shared";

/** What can be read from a number without looking it up. */
export interface Decoded {
  kind: EntityKind | null;
  problems: Problem[];
  /** Whether it has the exact shape of a CIN or LLPIN, so that the register could know it. */
  searchable: boolean;
  listing: Listing | null;
  state: string | null;
  year: number | null;
  companyType: string | null;
}

const CIN = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
const LLPIN = /^[A-Z]{3}-\d{4}$/;

/** The parts of a CIN after the first letter, in order. */
const CIN_PARTS = [
  { name: "industry code", size: 5, type: "digit" },
  { name: "state code", size: 2, type: "letter" },
  { name: "year", size: 4, type: "digit" },
  { name: "company type", size: 3, type: "letter" },
  { name: "registration number", size: 6, type: "digit" },
] as const;

const CIN_LENGTH = 21;
/** The first law for registering companies in India is from 1850. */
const FIRST_YEAR = 1850;

const STATE_NAMES = new Map(STATES.flatMap((s) => s.codes.map((code) => [code, s.name])));
const TYPE_NAMES = new Map(COMPANY_TYPES.map((t) => [t.code, t.name]));

type CharacterType = "digit" | "letter";
const PATTERN = { digit: /[0-9]/, letter: /[A-Z]/ };

const LOOKALIKES: Record<CharacterType, Record<string, string>> = {
  digit: { O: "a zero", I: "a one", L: "a one", S: "a five", B: "an eight", Z: "a two" },
  letter: { "0": "the letter O", "1": "the letter I", "5": "the letter S", "8": "the letter B" },
};

const nothing = { searchable: false, listing: null, state: null, year: null, companyType: null };

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function describe(character: string): string {
  if (/\s/.test(character)) return "a space";
  if (character === "-") return "a hyphen";
  if (PATTERN.letter.test(character)) return `the letter ${character}`;
  if (PATTERN.digit.test(character)) return `the digit ${character}`;
  return `“${character}”`;
}

/** Checks that `text`, found at `start`, is all digits or all letters. `rule` is the rule it breaks. */
function checkCharacters(
  text: string,
  start: number,
  type: CharacterType,
  name: string,
  rule: string,
): Problem[] {
  const wrong = [...text].flatMap((c, i) => (PATTERN[type].test(c) ? [] : [i]));
  if (wrong.length === 0) return [];
  if (wrong.length > 1) {
    return [{ message: `${rule}, not ${text}.`, range: [start, start + text.length] }];
  }
  const index = wrong[0]!;
  const character = text[index]!;
  const lookalike = LOOKALIKES[type][character];
  const hint = lookalike ? `, so this is probably ${lookalike}` : "";
  return [
    {
      message: `Character ${start + index + 1} is ${describe(character)}. ${rule}${hint}.`,
      range: [start + index, start + index + 1],
    },
  ];
}

function decodeCin(value: string): Decoded {
  const stray = [...value].flatMap((c, i) => (/[A-Z0-9]/.test(c) ? [] : [i]));
  if (stray.length > 0) {
    const problems = stray.map((i): Problem => ({
      message: `Character ${i + 1} is ${describe(value[i]!)}. A CIN has only letters and digits.`,
      range: [i, i + 1],
    }));
    return { ...nothing, kind: "company", problems };
  }

  const problems: Problem[] = [];
  const first = value[0]!;
  if (first !== "L" && first !== "U") {
    const what = PATTERN.letter.test(first) ? "letter" : "character";
    problems.push({
      message: `The first ${what} is ${first}. It must be L (listed) or U (unlisted).`,
      range: [0, 1],
    });
  }

  let sizes: number[] = CIN_PARTS.map((part) => part.size);
  if (value.length !== CIN_LENGTH) {
    const difference = value.length - CIN_LENGTH;
    const off = `${plural(Math.abs(difference), "character")} too ${difference < 0 ? "short" : "long"}`;
    // With letters and digits in the usual order, the part with the wrong length can be named.
    const runs = value
      .slice(1)
      .match(/^(\d+)([A-Z]+)(\d+)([A-Z]+)(\d+)$/)
      ?.slice(1);
    if (!runs) {
      problems.push({ message: `${off}: this has ${value.length} and a CIN has ${CIN_LENGTH}.` });
      return {
        ...nothing,
        kind: "company",
        problems,
        listing: first === "L" ? "listed" : first === "U" ? "unlisted" : null,
      };
    }
    sizes = runs.map((run) => run.length);
    let start = 1;
    CIN_PARTS.forEach((part, i) => {
      const size = sizes[i]!;
      if (size !== part.size) {
        problems.push({
          message: `The ${part.name} has ${plural(size, part.type)} and needs ${part.size}. The whole number is ${off}.`,
          range: [start, start + size],
        });
      }
      start += size;
    });
  }

  let start = 1;
  const [, state, year, type] = CIN_PARTS.map((part, i) => {
    const text = value.slice(start, start + sizes[i]!);
    const from = start;
    start += sizes[i]!;
    const wrong = checkCharacters(
      text,
      from,
      part.type,
      part.name,
      `The ${part.name} must be ${part.size} ${part.type}s`,
    );
    problems.push(...wrong);
    // Null when it cannot be read at all.
    return { text, from, readable: wrong.length === 0 && text.length === part.size };
  });

  const range = (part: { text: string; from: number }): [number, number] => [
    part.from,
    part.from + part.text.length,
  ];

  const stateName = state!.readable ? (STATE_NAMES.get(state!.text) ?? null) : null;
  if (state!.readable && !stateName) {
    problems.push({ message: `${state!.text} is not a state code.`, range: range(state!) });
  }

  let yearNumber = year!.readable ? Number(year!.text) : null;
  if (yearNumber !== null && yearNumber > new Date().getFullYear()) {
    problems.push({
      message: `The year of incorporation, ${year!.text}, is in the future.`,
      range: range(year!),
    });
    yearNumber = null;
  } else if (yearNumber !== null && yearNumber < FIRST_YEAR) {
    problems.push({
      message: `The year of incorporation, ${year!.text}, is too early. India has registered companies since ${FIRST_YEAR}.`,
      range: range(year!),
    });
    yearNumber = null;
  }

  const typeName = type!.readable ? (TYPE_NAMES.get(type!.text) ?? null) : null;
  if (type!.readable && !typeName) {
    problems.push({ message: `${type!.text} is not a company type code.`, range: range(type!) });
  }

  return {
    kind: "company",
    problems: problems.sort((a, b) => (a.range?.[0] ?? 0) - (b.range?.[0] ?? 0)),
    searchable: CIN.test(value),
    listing: first === "L" ? "listed" : first === "U" ? "unlisted" : null,
    state: stateName,
    year: yearNumber,
    companyType: typeName,
  };
}

function decodeLlpin(value: string): Decoded {
  const llp = { ...nothing, kind: "llp" as const };
  if (LLPIN.test(value)) return { ...llp, problems: [], searchable: true };

  const separator = value.search(/[^A-Z0-9]+/);
  if (separator === -1) {
    const fixed = `${value.slice(0, 3)}-${value.slice(3)}`;
    return {
      ...llp,
      problems: [
        {
          message: `The hyphen is missing.${LLPIN.test(fixed) ? ` Write it as ${fixed}.` : " An LLPIN looks like AAA-1234."}`,
        },
      ],
    };
  }

  const between = value.slice(separator).match(/^[^A-Z0-9]+/)![0];
  const letters = value.slice(0, separator);
  const digits = value.slice(separator + between.length);
  const digitsStart = separator + between.length;
  const problems: Problem[] = [];

  if (letters.length !== 3) {
    problems.push({
      message: `There ${letters.length === 1 ? "is" : "are"} ${plural(letters.length, "character")} before the hyphen. An LLPIN starts with 3 letters.`,
      range: [0, letters.length],
    });
  }
  problems.push(
    ...checkCharacters(letters, 0, "letter", "start", "An LLPIN starts with 3 letters"),
  );
  if (between !== "-") {
    problems.push({
      message: "The letters and digits must be joined by one plain hyphen, with no spaces.",
      range: [separator, digitsStart],
    });
  }
  if (digits.length !== 4) {
    problems.push({
      message: `There ${digits.length === 1 ? "is" : "are"} ${plural(digits.length, "character")} after the hyphen. An LLPIN ends in 4 digits.`,
      range: [digitsStart, value.length],
    });
  }
  problems.push(
    ...checkCharacters(digits, digitsStart, "digit", "end", "An LLPIN ends in 4 digits"),
  );
  return { ...llp, problems };
}

/** Reads a number, already trimmed and upper-cased, and lists everything that is wrong with it. */
export function decode(value: string): Decoded {
  const compact = value.replace(/[^A-Z0-9]/g, "");
  const digits = compact.replace(/[^0-9]/g, "").length;

  if (/^F\d{5}$/.test(value)) {
    return {
      ...nothing,
      kind: null,
      problems: [{ message: "This is a foreign company’s number (FCRN), not a CIN or an LLPIN." }],
    };
  }
  if (compact.length >= 17 && compact.length <= 25 && digits >= 8 && digits < compact.length) {
    return decodeCin(value);
  }
  if (
    /^[A-Z0-9]{1,5}[^A-Z0-9]+[A-Z0-9]{1,6}$/.test(value)
      ? digits >= 2
      : /^[A-Z]{3}\d{4}$/.test(value)
  ) {
    return decodeLlpin(value);
  }
  return {
    ...nothing,
    kind: null,
    problems: [
      {
        message:
          "Not a CIN or an LLPIN. A CIN has 21 characters; an LLPIN has 3 letters and 4 digits, like AAA-1234.",
      },
    ],
  };
}
