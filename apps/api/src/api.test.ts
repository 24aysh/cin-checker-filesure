import { MAX_LINES, SAMPLE_NUMBERS, STATES } from "@cin-checker/shared";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { app } from "./app";
import { checkLines, readLines } from "./check";
import { decode } from "./decode";
import { lookUp, type Entry } from "./register";

/** Real answers, shortened. Tests talk to this instead of the live service. */
const ROWS: Record<string, object> = {
  L17110MH1973PLC019786: {
    cin: "L17110MH1973PLC019786",
    roc: "ROC Mumbai",
    name: "RELIANCE INDUSTRIES LIMITED",
    class: "Public",
    state: "maharashtra",
    status: "Active",
    address: "222 NARIMAN POINT,MUMBAI,Maharashtra,400021-India",
    category: "Company limited by shares",
    industry: "Manufacturing (Textiles)",
    incorporated: "1973-05-08",
    sub_category: "Non-government company",
    paidup_capital: 135325387220,
    authorized_capital: 500000000000,
  },
  "AAA-1234": {
    cin: "AAA-1234",
    roc: "ROC Mumbai II",
    name: "STRIDE INDUSTRIES LIMITED LIABILITY PARTNERSHIP",
    class: null,
    state: "orissa",
    status: "Active",
    address: null,
    category: null,
    industry: "Manufacturing (Others)",
    incorporated: "2010-04-28",
    sub_category: null,
    paidup_capital: null,
    authorized_capital: null,
  },
};

const asked: string[] = [];
let answerWith = 200;
let mostAtOnce = 0;
let atOnce = 0;
let register: Server;
let server: Server;
let base = "";

const listen = async (s: Server) => {
  if (!s.listening) await new Promise((resolve) => s.once("listening", resolve));
  return `http://localhost:${(s.address() as AddressInfo).port}`;
};

before(async () => {
  register = createServer(async (req, res) => {
    atOnce += 1;
    mostAtOnce = Math.max(mostAtOnce, atOnce);
    let body = "";
    for await (const chunk of req) body += chunk;
    const id = JSON.parse(body).p_id as string;
    asked.push(id);
    await new Promise((resolve) => setTimeout(resolve, 5));
    atOnce -= 1;
    res.writeHead(answerWith, { "content-type": "application/json" });
    res.end(JSON.stringify(ROWS[id] ? [ROWS[id]] : []));
  }).listen(0);
  process.env.REGISTER_URL = await listen(register);
  server = app.listen(0);
  base = await listen(server);
});
after(() => {
  server.close();
  register.close();
});

const post = (body: string) =>
  fetch(`${base}/api/check`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
const messages = (value: string) => decode(value).problems.map((p) => p.message);
const marked = (value: string) =>
  decode(value).problems.map((p) => p.range && value.slice(...p.range));

test("no state code is listed twice", () => {
  const codes = STATES.flatMap((s) => s.codes);
  assert.equal(new Set(codes).size, codes.length);
});

test("reads every part of a CIN", () => {
  assert.deepEqual(decode("L17110MH1973PLC019786"), {
    kind: "company",
    problems: [],
    searchable: true,
    listing: "listed",
    state: "Maharashtra",
    year: 1973,
    companyType: "Public limited company",
  });
});

test("says exactly what is wrong with a CIN", () => {
  assert.deepEqual(messages("U72900KA2019PTC12345"), [
    "The registration number has 5 digits and needs 6. The whole number is 1 character too short.",
  ]);
  assert.deepEqual(messages("X72900KA2019PTC123456"), [
    "The first letter is X. It must be L (listed) or U (unlisted).",
  ]);
  assert.deepEqual(messages("U729O0KA2019PTC123456"), [
    "Character 5 is the letter O. The industry code must be 5 digits, so this is probably a zero.",
  ]);
  assert.deepEqual(messages("U72900KA2091PTC123456"), [
    "The year of incorporation, 2091, is in the future.",
  ]);
  assert.deepEqual(messages("U72900ZZ2019ABC123456"), [
    "ZZ is not a state code.",
    "ABC is not a company type code.",
  ]);
  assert.deepEqual(messages("U72900 KA2019PTC123456"), [
    "Character 7 is a space. A CIN has only letters and digits.",
  ]);
  assert.deepEqual(marked("B51909QQ2004PLC118230"), ["B", "QQ"]);
  assert.equal(messages("U72900KA1500PTC123456").length, 1);
  // Two characters missing, with the rest still readable.
  const short = decode("L17110MH73PLC019786");
  assert.deepEqual(
    [short.state, short.year, short.companyType],
    ["Maharashtra", null, "Public limited company"],
  );
});

test("says exactly what is wrong with an LLPIN", () => {
  assert.deepEqual(messages("AAA-1234"), []);
  assert.deepEqual(messages("AAA1234"), ["The hyphen is missing. Write it as AAA-1234."]);
  assert.deepEqual(messages("AAA-12B4"), [
    "Character 7 is the letter B. An LLPIN ends in 4 digits, so this is probably an eight.",
  ]);
  assert.deepEqual(messages("AAA-123"), [
    "There are 3 characters after the hyphen. An LLPIN ends in 4 digits.",
  ]);
  assert.deepEqual(marked("AAA – 1234"), [" – "]);
});

test("recognises what is neither", () => {
  for (const value of ["HELLO", "constructor", "12345", "F06704", "-", "27AAACR5055K1Z7"]) {
    const { kind, problems, searchable } = decode(value.toUpperCase());
    assert.deepEqual([kind, problems.length, searchable], [null, 1, false], value);
  }
});

test("marks stay inside the number, whatever is pasted", () => {
  const pieces = [
    "L",
    "U",
    "17110",
    "MH",
    "1973",
    "PLC",
    "019786",
    "AAA",
    "-",
    "1234",
    " ",
    "É",
    "😀",
  ];
  for (let i = 0; i < 5000; i += 1) {
    const value = Array.from({ length: 1 + (i % 9) }, (_, j) => pieces[(i * 7 + j * (i % 11)) % 13])
      .join("")
      .trim();
    if (!value) continue;
    const { problems, searchable } = decode(value);
    assert.ok(searchable || problems.length > 0, value);
    for (const { range } of problems) {
      if (range) assert.ok(range[0] <= range[1] && range[1] <= value.length, value);
    }
  }
});

test("trims, upper-cases, skips blank lines and keeps line numbers", () => {
  assert.deepEqual(readLines("  aaa-1234 \r\n\r\n\tl17110mh1973plc019786\n"), [
    { line: 1, value: "AAA-1234" },
    { line: 3, value: "L17110MH1973PLC019786" },
  ]);
});

test("the register decides between valid and not found", async () => {
  const entry: Entry = {
    state: "Goa",
    year: 2001,
    record: {
      name: "ODD CODE LIMITED",
      status: "Active",
      incorporated: "2001-01-01",
      registrar: null,
      companyClass: null,
      category: null,
      industry: null,
      authorizedCapital: null,
      paidUpCapital: null,
      address: null,
    },
  };
  const lines = readLines("U12345ZZ2001PTC000001\nU12345GA2001PTC000002\nU12345GA2001PTC000003");
  const [odd, missing, down] = await checkLines(lines, async (id) => {
    if (id.endsWith("3")) throw new Error("down");
    return id.endsWith("1") ? entry : null;
  });
  // On the register, so valid even though ZZ is in no table.
  assert.deepEqual([odd!.status, odd!.problems, odd!.state], ["valid", [], "Goa"]);
  assert.deepEqual([missing!.status, missing!.record], ["not_found", null]);
  assert.deepEqual([down!.status, down!.state], ["unavailable", "Goa"]);
});

test("the endpoint answers with records, and asks for each number once", async () => {
  const ok = await post(JSON.stringify({ text: [...SAMPLE_NUMBERS, "aaa-1234"].join("\n") }));
  assert.equal(ok.status, 200);
  const { results } = await ok.json();
  assert.equal(results.length, SAMPLE_NUMBERS.length + 1);
  assert.equal(results[0].record.name, "RELIANCE INDUSTRIES LIMITED");
  assert.equal(results[0].record.registrar, "Mumbai");
  assert.equal(results[0].record.address, "222 NARIMAN POINT, MUMBAI, Maharashtra, 400021-India");
  // An LLPIN has no state or year in it; these come from the register.
  assert.deepEqual([results[1].state, results[1].year], ["Odisha", 2010]);

  assert.equal(asked.filter((id) => id === "AAA-1234").length, 1);
  assert.ok(!asked.includes("HELLO"));
  assert.ok(mostAtOnce > 1 && mostAtOnce <= 6, String(mostAtOnce));
});

test("the endpoint turns bad requests away", async () => {
  assert.equal((await post("{oops")).status, 400);
  assert.equal((await post("{}")).status, 400);
  assert.equal((await post(JSON.stringify({ text: " \n " }))).status, 400);
  assert.equal((await post(JSON.stringify({ text: "A\n".repeat(MAX_LINES + 1) }))).status, 413);
  assert.equal((await post(JSON.stringify({ text: "A".repeat(2_000_000) }))).status, 413);
});

// Last, because it leaves lookups paused.
test("when the register is down, a long list fails quickly and says so", async () => {
  answerWith = 500;
  asked.length = 0;
  const text = Array.from({ length: 200 }, (_, i) => `U12345KA2020PTC${100000 + i}`).join("\n");
  const { results } = await (await post(JSON.stringify({ text }))).json();
  assert.ok(results.every((r: { status: string }) => r.status === "unavailable"));
  assert.ok(asked.length < 20, String(asked.length));
  await assert.rejects(lookUp("U12345KA2020PTC999999"));
});
