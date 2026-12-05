// Fetches every source URL and checks that its `check` phrase appears on the page.
// Writes data/checks.json and data/GAPS.md section for failures.
import fs from "node:fs";
const sources = JSON.parse(fs.readFileSync("data/sources.json", "utf8"));
const prev = fs.existsSync("data/checks.json") ? JSON.parse(fs.readFileSync("data/checks.json", "utf8")) : {};
const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const norm = (t) => t.replace(/<[^>]+>/g, " ").replace(/&#160;|&nbsp;/g, " ").replace(/&#8217;|&rsquo;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");
async function check(s) {
  if (s.kind === "query") return { status: "live", checked: today };
  if (s.kind === "social") return prev[s.id]?.status === "manual" ? prev[s.id] : { status: "social", checked: null, note: "X posts need a browser; checked by hand" };
  if (prev[s.id]?.status === "manual") return prev[s.id];
  try {
    const r = await fetch(s.url, { headers: { "user-agent": UA, accept: "text/html,*/*" }, redirect: "follow", signal: AbortSignal.timeout(25000) });
    const body = norm(await r.text());
    if (!r.ok) return { status: "unreachable", http: r.status, checked: today };
    if (!s.check) return { status: "reachable", http: r.status, checked: today };
    const ok = body.toLowerCase().includes(s.check.toLowerCase());
    return { status: ok ? "ok" : "phrase-missing", http: r.status, checked: today, phrase: s.check };
  } catch (e) {
    return { status: "unreachable", error: String(e.message || e).slice(0, 80), checked: today };
  }
}
const out = {};
const queue = [...sources];
await Promise.all(Array.from({ length: 8 }, async () => {
  while (queue.length) { const s = queue.shift(); out[s.id] = await check(s); process.stdout.write(`${out[s.id].status.padEnd(15)} ${s.id}\n`); }
}));
fs.writeFileSync("data/checks.json", JSON.stringify(out, null, 1));
const counts = Object.values(out).reduce((a, c) => ((a[c.status] = (a[c.status] || 0) + 1), a), {});
console.log(counts);
