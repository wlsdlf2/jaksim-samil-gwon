import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Holes } from "@/components/Holes";
import { Source } from "@/components/Source";
import { getShare } from "@/lib/db";
import { findResolution, stock } from "@/lib/resolutions";
import { punchCount, seqLabel } from "@/lib/ticket";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ share: string }> };
const load = cache(async (id: string) => (/^[0-9a-f]{12}$/.test(id) ? getShare(id) : null));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const j = await load((await params).share);
  if (!j) return {};
  const r = findResolution(j.resolution)!, t = j.tickets.at(-1)!;
  return {
    title: `${r.label} 3일권 ${t.seq}장째`,
    description: `${t.pick.name}, 3일씩 이어 가는 중입니다. 나도 3일치만 끊어 보세요.`,
    robots: { index: false },
  };
}

export default async function Share({ params }: Props) {
  const j = await load((await params).share);
  if (!j) notFound();
  const r = findResolution(j.resolution)!, t = j.tickets.at(-1)!;
  const total = j.tickets.reduce((n, x) => n + punchCount(x), 0);
  return (
    <>
      <article className="ticket desk" style={{ background: stock[r.key] }}>
        <header><h1>{r.label} 3일권</h1><p>{seqLabel(t.seq)}</p></header>
        <p className="name">{t.pick.name}</p>
        <Holes punches={t.punches} />
        <p className="say">지금까지 {total}일 했습니다.</p>
      </article>
      <div className="row"><Link className="btn" href={`/go/${r.key}`}>나도 {r.label} 3일권 끊기</Link><Link className="btn quiet" href="/">다른 결심 보기</Link></div>
      <Source pick={t.pick} />
    </>
  );
}
