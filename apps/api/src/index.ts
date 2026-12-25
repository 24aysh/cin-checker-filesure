import { app } from "./app";

// Not PORT: that one belongs to the web app when both start from the same shell.
const port = Number(process.env.API_PORT ?? 4000);

app.listen(port, (error) => {
  if (error) {
    console.error(error.message);
    process.exit(1);
  }
  console.log(`API listening on http://localhost:${port}`);
});

// Vercel runs the app itself instead of listening on the port.
export default app;
