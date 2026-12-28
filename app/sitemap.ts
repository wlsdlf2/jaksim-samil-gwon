import type { MetadataRoute } from "next";
import { listPicks } from "@/lib/db";
import { siteUrl } from "@/lib/links";
import { resolutions } from "@/lib/resolutions";

export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const picks = await listPicks();
  return ["", "/board", "/about", ...resolutions.map((r) => `/go/${r.key}`), ...picks.map((p) => `/p/${p.id}`)]
    .map((path) => ({ url: siteUrl + path }));
}
