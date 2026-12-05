// Pulls market caps (value at stake) and a 60-day BTC price series from CoinGecko.
// Appends to data/metrics-history.json so every value keeps a dated history.
import fs from "node:fs";
const entities = JSON.parse(fs.readFileSync("data/entities.json", "utf8"));
const ids = entities.map((e) => e.coingecko).filter(Boolean);
const base = "https://api.coingecko.com/api/v3";
const q = `${base}/coins/markets?vs_currency=usd&ids=${ids.join(",")}`;
const rows = await (await fetch(q)).json();
const prices = Object.fromEntries(rows.map((r) => [r.id, r]));
const now = new Date().toISOString();
const histPath = "data/metrics-history.json";
const hist = fs.existsSync(histPath) ? JSON.parse(fs.readFileSync(histPath, "utf8")) : [];
const market = {};
for (const e of entities) {
  const p = e.coingecko && prices[e.coingecko];
  if (!p) continue;
  market[e.slug] = { price: p.current_price, marketCap: p.market_cap, supply: p.circulating_supply, asOf: p.last_updated };
  hist.push({ metric: "market_cap_usd", entity: e.slug, value: p.market_cap, date: now, source: q });
  hist.push({ metric: "price_usd", entity: e.slug, value: p.current_price, date: now, source: q });
}
const chartQ = `${base}/coins/bitcoin/market_chart?vs_currency=usd&days=60&interval=daily`;
const chart = await (await fetch(chartQ)).json();
const btcSeries = (chart.prices || []).map(([t, v]) => ({ t: new Date(t).toISOString().slice(0, 10), v }));
fs.writeFileSync("data/market.json", JSON.stringify({ asOf: now, source: q, chartSource: chartQ, market, btcSeries }, null, 1));
fs.writeFileSync(histPath, JSON.stringify(hist, null, 1));
console.log(Object.keys(market).length, "market caps;", btcSeries.length, "BTC days");
