import { entities, events, voices, estimates, resources, hardware, signatures, exposure, unknowns, sources, checks, market, DATA_AS_OF } from "@/lib/data";
export function GET() {
  return Response.json({ dataAsOf: DATA_AS_OF, entities, events, voices, estimates, resources, hardware, signatures, exposure, unknowns, sources, checks, market: { asOf: market.asOf, source: market.source, values: market.market } });
}
