import sourcesJson from "../../data/sources.json";
import entitiesJson from "../../data/entities.json";
import eventsJson from "../../data/events.json";
import voicesJson from "../../data/voices.json";
import estimatesJson from "../../data/estimates.json";
import resourcesJson from "../../data/resources.json";
import hardwareJson from "../../data/hardware.json";
import signaturesJson from "../../data/signatures.json";
import exposureJson from "../../data/exposure.json";
import unknownsJson from "../../data/unknowns.json";
import checksJson from "../../data/checks.json";
import marketJson from "../../data/market.json";

export type Stage = 1 | 2 | 3 | 4 | 5;
export type Source = { id: string; url: string; title: string; publisher: string; published: string; kind: "primary" | "secondary" | "social" | "query"; check?: string };
export type Check = { status: string; checked: string | null; http?: number; note?: string; phrase?: string };
export type Target = { label: string; date: string; sources: string[] };
export type Fact<L extends string> = { level: L; note: string; sources: string[] };
export type PlanItem = { label: string; status: string; note: string; sources: string[] };
export const EXPOSURE_LABEL = { always: "Always", "after-spend": "After first spend", "by-type": "Depends on address type", none: "No curve keys" } as const;
export const ROTATION_LABEL = { yes: "Yes, in place", partly: "Partly", no: "No, funds must move" } as const;
export const USABLE_LABEL = { native: "Yes, by default", "opt-in": "Yes, opt-in", experimental: "Experimental only", none: "No" } as const;
export type Entity = {
  slug: string; name: string; ticker: string | null; coingecko: string | null; category: string; website: string;
  stage: Stage | null; stageNote: string; schemes: string[]; exposure: string; pqApproach: string[];
  migration: string; migrationNote: string; difficulty: string; difficultyNote: string;
  people: string[]; targets: Target[]; sources: string[];
  keyExposure?: Fact<keyof typeof EXPOSURE_LABEL>; rotation?: Fact<keyof typeof ROTATION_LABEL>; usable?: Fact<keyof typeof USABLE_LABEL>;
  plan?: PlanItem[];
};
export type Event = { date: string; title: string; entity: string | null; lane: "crypto" | "threat" | "policy"; sources: string[]; future?: boolean; key?: boolean; short?: string };
export type Voice = { person: string; affiliation: string; stance: number; view: string; date: string; sources: string[]; disclosure?: string };

export const sources = sourcesJson as Source[];
export const sourceById = Object.fromEntries(sources.map((s) => [s.id, s])) as Record<string, Source>;
export const checks = checksJson as Record<string, Check>;
export const entities = entitiesJson as unknown as Entity[];
export const entityBySlug = Object.fromEntries(entities.map((e) => [e.slug, e])) as Record<string, Entity>;
export const events = (eventsJson as Event[]).slice().sort((a, b) => a.date.localeCompare(b.date));
export const voices = voicesJson as Voice[];
export const estimates = estimatesJson;
export const resources = resourcesJson as Array<{ target: string; year: number; date: string; who: string; logical: number | null; physical: number | null; toffoli?: number | null; note: string; sources: string[]; hardware?: string }>;
export const hardware = hardwareJson as Array<{ company: string; modality: string; year: number; logical: number; status: "demonstrated" | "target"; label: string; sources: string[] }>;
export const signatures = signaturesJson as Array<{ scheme: string; family: string; sig: number; pk: number | null; pq: boolean; usedBy: string[]; note?: string; sources: string[] }>;
export const exposure = exposureJson;
export const unknowns = unknownsJson as Array<{ q: string; positions: { side: string; who: string; sources: string[] }[]; settles: string }>;
export const market = marketJson as { asOf: string; source: string; chartSource: string; market: Record<string, { price: number; marketCap: number; supply: number; asOf: string }>; btcSeries: { t: string; v: number }[] };

export const DATA_AS_OF = "2026-12-14";

export const STAGES: Record<Stage, { name: string; short: string }> = {
  1: { name: "No public plan", short: "No plan" },
  2: { name: "Research or discussion", short: "Research" },
  3: { name: "Formal proposal", short: "Proposal" },
  4: { name: "Testnet or implementation", short: "Testnet" },
  5: { name: "Live on mainnet", short: "Live" },
};

export const isVerified = (id: string) => ["ok", "manual", "reachable", "live"].includes(checks[id]?.status ?? "");

/** Latest date any of the entity's sources was confirmed. */
export function lastVerified(ids: string[]): string | null {
  const ds = ids.map((id) => (isVerified(id) ? checks[id]?.checked : null)).filter(Boolean) as string[];
  return ds.length ? ds.sort().at(-1)! : null;
}

export const valueAtStake = (e: Entity) => (e.slug in market.market ? market.market[e.slug].marketCap : null);

export function fmtUsd(n: number | null | undefined) {
  if (n == null) return "TBD";
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(n >= 1e11 ? 0 : 1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(0)}M`;
  return `$${n.toLocaleString("en-US")}`;
}
export const fmtNum = (n: number) => n.toLocaleString("en-US");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function fmtDate(d: string) {
  if (/^\d{4}$/.test(d)) return d;
  const q = d.match(/^(\d{4})-(Q\d|H\d)$/);
  if (q) return `${q[2]} ${q[1]}`;
  const [y, m, day] = d.split("-");
  if (!day) return `${MONTHS[+m - 1]} ${y}`;
  return `${MONTHS[+m - 1]} ${+day}, ${y}`;
}

export function nextTarget(e: Entity) {
  const t = e.targets.filter((t) => t.date >= DATA_AS_OF.slice(0, 7)).sort((a, b) => a.date.localeCompare(b.date));
  return t[0] ?? null;
}

export const categories = Array.from(new Set(entities.map((e) => e.category)));

/** ISO timestamp to a YYYY-MM-DD date in US Eastern time. */
export const etDate = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
