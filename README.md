# CIN Checker

Paste a list of Indian company numbers (CINs) and LLP numbers (LLPINs), one per line, and see what
each one means: valid or not and why, company or LLP, listing, state, year and company type.
No sign-in.

Live: https://cin-checker-filesure-blush.vercel.app

Each well-formed number is looked up in the company register, so valid ones come with the real
record: name, status, date, registrar, capital and address.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
npm run dev
```

Web page: http://localhost:3000. API: http://localhost:4000.

| Command             | What it does                                |
| ------------------- | ------------------------------------------- |
| `npm run dev`       | Web page and API, reloading on change       |
| `npm run build`     | Production build of the web page            |
| `npm start`         | Web page and API in production mode         |
| `npm test`          | API tests                                   |
| `npm run typecheck` | Type checks in every workspace              |
| `npm run lint`      | Lints the web page                          |

The API port is `API_PORT` (default 4000). If you change it, set `API_URL` for the web app too; see
`apps/web/.env.example`.

## Layout

- `apps/web`: Next.js, Tailwind and shadcn/ui. Passes `/api/*` on to the backend.
- `apps/api`: Express in TypeScript. `POST /api/check` takes `{"text": "one number per line"}`.
- `packages/shared`: the API contract, state and company type codes, and the sample list.

## How a number is checked

1. `apps/api/src/decode.ts` reads the number and lists everything wrong with it.
2. If the shape is right, `apps/api/src/register.ts` looks it up. The register has the last word.

| Result      | Meaning                                                             |
| ----------- | ------------------------------------------------------------------- |
| Valid       | On the register. That includes companies since struck off or merged |
| Not valid   | Badly formed, with the reasons                                      |
| Not found   | Well formed, but nobody on the register has it                      |
| Not checked | Well formed, but the register did not answer                        |

## Where the records come from

The Ministry of Corporate Affairs register as published on [data.gov.in](https://data.gov.in) under
the Government Open Data License, through the service behind LegalJini's free
[CIN](https://legaljini.com/tools/cin-search/) and [LLP](https://legaljini.com/tools/llp-search/)
search tools. It is a copy, so the newest companies can be missing.

That service has no public documentation or guarantee, and can change or stop without notice. The
API asks for at most six numbers at once and remembers answers for a day. If LegalJini changes its
address or its publishable key, set `REGISTER_URL` and `REGISTER_KEY` for the API.

## Deploy

`vercel.json` runs the web page and the API as two [services](https://vercel.com/docs/services) in
one Vercel project: `/api/*` goes to Express, everything else to Next.js.

```bash
vercel deploy          # preview
vercel deploy --prod   # production
```
