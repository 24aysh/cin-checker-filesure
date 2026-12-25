import { MAX_LINES, type ApiError, type CheckResponse } from "@cin-checker/shared";
import express, { type NextFunction, type Request, type Response } from "express";
import { checkLines, readLines } from "./check";

export const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/check", async (req: Request, res: Response<CheckResponse | ApiError>) => {
  const text: unknown = req.body?.text;
  if (typeof text !== "string") {
    res.status(400).json({ error: 'Send JSON like {"text": "one number per line"}.' });
    return;
  }

  const lines = readLines(text);
  if (lines.length === 0) {
    res.status(400).json({ error: "The list is empty. Add at least one CIN or LLPIN." });
    return;
  }
  if (lines.length > MAX_LINES) {
    res.status(413).json({
      error: `That list has ${lines.length} numbers. Check up to ${MAX_LINES} at a time.`,
    });
    return;
  }
  res.json({ results: await checkLines(lines) });
});

app.use((_req, res) => {
  res.status(404).json({ error: "No such endpoint." });
});

// Express recognises error handlers by their four parameters.
app.use((err: { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  if (err.status === 413) {
    res
      .status(413)
      .json({ error: `That list is too large. Check up to ${MAX_LINES} numbers at a time.` });
  } else if (err.status && err.status < 500) {
    res.status(err.status).json({ error: "The request body is not valid JSON." });
  } else {
    console.error(err);
    res.status(500).json({ error: "Something failed on the server. Try again." });
  }
});
