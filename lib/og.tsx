import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { INK } from "./resolutions";

export const ogSize = { width: 1200, height: 630 };

/** 공유 이미지: 종이표 한 장 */
export async function ticketImage(o: { stock: string; title: string; name: string; foot: string; punches?: number }) {
  const font = await readFile(join(process.cwd(), "assets/DoHyeon-Regular.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#fff", padding: 48, fontFamily: "Do Hyeon", color: INK }}>
        <div style={{ flex: 1, display: "flex", background: o.stock, borderRadius: 20 }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "52px 56px" }}>
            <div style={{ display: "flex", fontSize: 108, lineHeight: 1 }}>{o.title}</div>
            <div style={{ display: "flex", fontSize: 58, lineHeight: 1.25 }}>{o.name}</div>
            <div style={{ display: "flex", fontSize: 30 }}>{o.foot}</div>
          </div>
          <div style={{ width: 232, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-around", borderLeft: `5px dashed ${INK}` }}>
            {[1, 2, 3].map((d) => {
              const hole = ((o.punches ?? 0) & (1 << (d - 1))) !== 0;
              return (
                <div key={d} style={{ width: 124, height: 124, borderRadius: 62, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 64, background: hole ? "#fff" : "transparent", border: `5px solid ${INK}`, color: hole ? "#fff" : INK }}>
                  {d}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    ),
    { ...ogSize, fonts: [{ name: "Do Hyeon", data: font }] },
  );
}
