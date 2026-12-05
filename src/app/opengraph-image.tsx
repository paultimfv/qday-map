import { ImageResponse } from "next/og";
import { entities, valueAtStake, DATA_AS_OF, fmtDate } from "@/lib/data";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Q-Day Map: post-quantum readiness across crypto";
const S = ["#8faac4", "#6e8fb0", "#4f749b", "#335a85", "#1c3f66"];

export default function Image() {
  const counts = [1, 2, 3, 4, 5].map((s) => entities.filter((e) => e.stage === s).length);
  const top = entities.filter((e) => valueAtStake(e)).sort((a, b) => valueAtStake(b)! - valueAtStake(a)!).slice(0, 6);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#edf0f2", color: "#17212b", padding: 64, fontFamily: "serif" }}>
        <div style={{ fontSize: 28, color: "#4b5966", display: "flex" }}>Q-Day Map, data as of {fmtDate(DATA_AS_OF)}</div>
        <div style={{ fontSize: 64, lineHeight: 1.02, marginTop: 14, letterSpacing: -2, display: "flex", maxWidth: 950 }}>Who&rsquo;s ready if crypto&rsquo;s signatures break</div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 10 }}>
          {top.map((e) => (
            <div key={e.slug} style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 24 }}>
              <div style={{ width: 170, display: "flex" }}>{e.name}</div>
              <div style={{ display: "flex", gap: 6 }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <div key={s} style={{ width: 54, height: 18, borderRadius: 3, background: e.stage && s <= e.stage ? S[e.stage - 1] : "#d5dce2" }} />
                ))}
              </div>
              <div style={{ fontSize: 20, color: "#4b5966", display: "flex" }}>{e.stage ? `stage ${e.stage}` : "not assessed"}</div>
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", right: 64, bottom: 64, display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 22, color: "#4b5966" }}>
          <div style={{ display: "flex" }}>{counts[4]} live, {counts[3]} on testnet, {counts[2]} at proposal</div>
          <div style={{ display: "flex" }}>{entities.length} tracked, every value sourced</div>
        </div>
      </div>
    ),
    size,
  );
}
