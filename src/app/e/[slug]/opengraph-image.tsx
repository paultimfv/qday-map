import { ImageResponse } from "next/og";
import { entities, entityBySlug, STAGES, valueAtStake, fmtUsd, nextTarget, fmtDate } from "@/lib/data";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
const S = ["#8faac4", "#6e8fb0", "#4f749b", "#335a85", "#1c3f66"];

export function generateStaticParams() {
  return entities.map((e) => ({ slug: e.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = entityBySlug[slug];
  const nt = e ? nextTarget(e) : null;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#edf0f2", color: "#17212b", padding: 64, fontFamily: "serif" }}>
        <div style={{ fontSize: 28, color: "#4b5966", display: "flex" }}>Q-Day Map: post-quantum readiness</div>
        <div style={{ fontSize: 110, letterSpacing: -3, marginTop: 10, display: "flex" }}>{e?.name ?? slug}</div>
        <div style={{ display: "flex", gap: 10, marginTop: 30 }}>
          {[1, 2, 3, 4, 5].map((s) => (
            <div key={s} style={{ display: "flex", flexDirection: "column", gap: 10, width: 200 }}>
              <div style={{ height: 22, borderRadius: 4, background: e?.stage && s <= e.stage ? S[e.stage - 1] : "#d5dce2", display: "flex" }} />
              <div style={{ fontSize: 22, color: e?.stage === s ? "#17212b" : "#6f7c88", display: "flex" }}>{STAGES[s as 1].short}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: "auto", display: "flex", gap: 60, fontSize: 30 }}>
          <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontSize: 22, color: "#4b5966" }}>At stake</span>{e ? fmtUsd(valueAtStake(e)) : "TBD"}</div>
          <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontSize: 22, color: "#4b5966" }}>Next target</span>{nt ? `${fmtDate(nt.date)}` : "None published"}</div>
          <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontSize: 22, color: "#4b5966" }}>Stage</span>{e?.stage ? STAGES[e.stage].name : "Not assessed"}</div>
        </div>
      </div>
    ),
    size,
  );
}
