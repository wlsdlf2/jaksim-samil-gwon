import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Source } from "@/components/Source";
import { StartButton } from "@/components/StartButton";
import { getBoard, getPick, MIN_SAMPLE } from "@/lib/db";
import { entityUrl, searchUrl } from "@/lib/links";
import { recordText } from "@/lib/record.mjs";
import { findResolution, stock } from "@/lib/resolutions";

export const revalidate = 300;
type Props = { params: Promise<{ id: string }> };
const load = cache(async (id: string) => (/^\d{1,9}$/.test(id) ? getPick(Number(id)) : null));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).id);
  if (!p) return {};
  return {
    title: `${p.name} 3일만 해 보기`,
    description: `AI ${p.ai_total}곳 중 ${p.ai_count}곳이 말한 ${p.name}. 3일권을 끊어 직접 해 보고 계속할지 정하세요.`,
    alternates: { canonical: `/p/${p.id}` },
    openGraph: { images: [`/go/${p.resolution}/opengraph-image`] },
  };
}

export default async function PickPage({ params }: Props) {
  const p = await load((await params).id);
  if (!p) notFound();
  const r = findResolution(p.resolution)!;
  const rate = (await getBoard()).picks.find((x) => x.pick_id === p.id);
  return (
    <>
      <article className="ticket first" style={{ background: stock[r.key] }}>
        <h1>{p.name}</h1>
        <p className="by">AI {p.ai_total}곳 중 {p.ai_count}곳이 말했습니다.{recordText(p) && <><br />{recordText(p)}</>}</p>
        {p.quote && <blockquote>{p.quote}<cite>{p.quote_ai}</cite></blockquote>}
        <p>{rate
          ? `3일을 해 본 ${rate.ended.toLocaleString()}장 가운데 ${rate.rate}%가 연장했습니다.`
          : `3일 뒤에도 계속하는 사람이 얼마나 되는지는 표가 ${MIN_SAMPLE}장 모이면 알려 드립니다.`}</p>
        <StartButton resolution={r.key} pickId={p.id} name={p.name} />
      </article>
      <p className="links">
        <a href={searchUrl(p, r.noun)}>{p.name} 찾아보기</a>
        <a href={entityUrl(p)}>GenRank.com에서 순위 보기</a>
        <Link href={`/go/${r.key}`}>다른 {r.noun} 보기</Link>
      </p>
      <Source pick={p} />
    </>
  );
}
