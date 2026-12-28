import { getShare } from "@/lib/db";
import { ogSize, ticketImage } from "@/lib/og";
import { findResolution, stock } from "@/lib/resolutions";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "친구의 3일권";

export default async function Image({ params }: { params: Promise<{ share: string }> }) {
  const { share } = await params;
  const j = /^[0-9a-f]{12}$/.test(share) ? await getShare(share) : null;
  if (!j) return new Response("not found", { status: 404 });
  const r = findResolution(j.resolution)!, t = j.tickets.at(-1)!;
  return ticketImage({
    stock: stock[r.key], title: `${r.label} 3일권 ${t.seq}장째`, name: t.pick.name, punches: t.punches,
    foot: "작심삼일권  출처: GenRank.com",
  });
}
