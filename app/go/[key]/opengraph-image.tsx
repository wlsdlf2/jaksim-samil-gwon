import { listPicks } from "@/lib/db";
import { ogSize, ticketImage } from "@/lib/og";
import { findResolution, stock } from "@/lib/resolutions";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "결심별 3일권";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ key: string }> }) {
  const r = findResolution((await params).key)!;
  const first = (await listPicks()).find((p) => p.resolution === r.key);
  return ticketImage({
    stock: stock[r.key], title: `${r.label} 3일권`, name: first ? `${first.name}부터 3일만` : "3일만 해 보세요",
    foot: "작심삼일권  출처: GenRank.com",
  });
}
