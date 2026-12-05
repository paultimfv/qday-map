// Weekly snapshot: refresh market values and source checks, then write a short
// "what moved this week" note to data/weekly/<date>.md for review before posting.
import fs from "node:fs";
import { execSync } from "node:child_process";
execSync("node scripts/market.mjs", { stdio: "inherit" });
execSync("node scripts/verify.mjs", { stdio: "inherit" });

const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
const hist = JSON.parse(fs.readFileSync("data/metrics-history.json", "utf8"));
const entities = JSON.parse(fs.readFileSync("data/entities.json", "utf8"));
const events = JSON.parse(fs.readFileSync("data/events.json", "utf8"));
const checks = JSON.parse(fs.readFileSync("data/checks.json", "utf8"));
const name = Object.fromEntries(entities.map((e) => [e.slug, e.name]));

const caps = hist.filter((h) => h.metric === "market_cap_usd");
const moves = [];
for (const slug of new Set(caps.map((c) => c.entity))) {
  const series = caps.filter((c) => c.entity === slug).sort((a, b) => a.date.localeCompare(b.date));
  const now = series.at(-1);
  const then = series.filter((c) => c.date.slice(0, 10) <= weekAgo).at(-1);
  if (now && then) moves.push({ slug, pct: (now.value / then.value - 1) * 100 });
}
moves.sort((a, b) => a.pct - b.pct);
const newEvents = events.filter((e) => !e.future && e.date > weekAgo && e.date <= today);
const broken = Object.entries(checks).filter(([, c]) => ["unreachable", "phrase-missing"].includes(c.status)).map(([id]) => id);

const lines = [
  `# What moved, week to ${today}`,
  "",
  "## New events",
  ...(newEvents.length ? newEvents.map((e) => `- ${e.date}: ${e.title}`) : ["- None recorded"]),
  "",
  "## Value at stake, week over week",
  ...(moves.length ? moves.map((m) => `- ${name[m.slug]}: ${m.pct >= 0 ? "+" : ""}${m.pct.toFixed(1)}%`) : ["- Not enough history yet (needs a snapshot from a week ago)"]),
  "",
  "## Sources to re-check",
  ...(broken.length ? broken.map((b) => `- ${b}`) : ["- None"]),
  "",
];
fs.mkdirSync("data/weekly", { recursive: true });
fs.writeFileSync(`data/weekly/${today}.md`, lines.join("\n"));
console.log(lines.join("\n"));
