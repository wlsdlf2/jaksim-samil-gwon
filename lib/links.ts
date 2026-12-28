import type { Pick } from "./types";

export const siteUrl = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

const GENRANK = "https://www.genrank.com/ko-kr";
export const questionUrl = (p: Pick) => `${GENRANK}/q/${encodeURIComponent(p.question_slug)}`;
export const entityUrl = (p: Pick) => `${GENRANK}/e/${encodeURIComponent(p.slug)}`;
export const searchUrl = (p: Pick, noun: string) =>
  `https://search.naver.com/search.naver?query=${encodeURIComponent(`${p.name} ${noun}`)}`;
