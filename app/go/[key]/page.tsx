import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EntityLink, Source } from "@/components/Source";
import { StartButton } from "@/components/StartButton";
import { listPicks } from "@/lib/db";
import { headline, recordText } from "@/lib/record.mjs";
import { findResolution, resolutions, stock } from "@/lib/resolutions";

export const revalidate = 300;
export const dynamicParams = false;
export const generateStaticParams = () => resolutions.map((r) => ({ key: r.key }));
type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = findResolution((await params).key)!;
  return {
    title: `${r.label} 3일권`,
    description: `${r.goal}, 3일만 해 보세요. AI 6곳이 이번 주 추천한 ${r.noun} 중 하나를 골라 바로 시작합니다.`,
    alternates: { canonical: `/go/${r.key}` },
  };
}

export default async function Go({ params }: Props) {
  const r = findResolution((await params).key);
  if (!r) notFound();
  const picks = (await listPicks()).filter((p) => p.resolution === r.key);
  const [first, ...rest] = picks;
  if (!first) {
    return (
      <section className="lead">
        <h1>{r.label} 3일권</h1>
        <p>이번 주 추천을 아직 받지 못했습니다. 다른 결심을 먼저 골라 보세요.</p>
        <Link className="btn" href="/">결심 고르기</Link>
      </section>
    );
  }
  const all = picks.filter((p) => p.ai_count === p.ai_total).length;
  const sources = first.questions ? [first] : [...new Map(picks.map((p) => [p.question_slug, p])).values()];
  return (
    <div className="go">
      <section className="lead">
        <h1>{r.label} 3일권</h1>
        <p>
          {headline(picks, r.noun, r.tryIt.replace("직접 ", "")) ?? (all > 0
            ? `이번 주 AI ${first.ai_total}곳이 모두 말한 ${r.noun}은 ${all}개뿐입니다. 거기서부터 3일만 해 보세요.`
            : `이번 주 AI ${first.ai_total}곳이 모두 말한 ${r.noun}은 하나도 없습니다. 그래서 3일씩 ${r.tryIt} 고르는 편이 빠릅니다.`)}
        </p>
      </section>
      <div className="cols">
        <article className="ticket first" style={{ background: stock[r.key] }}>
          <h2><Link href={`/p/${first.id}`}>{first.name}</Link></h2>
          <p className="by">AI {first.ai_total}곳 중 {first.ai_count}곳이 말했습니다.{recordText(first) && <><br />{recordText(first)}</>}</p>
          {first.quote && <blockquote>{first.quote}<cite>{first.quote_ai}</cite></blockquote>}
          <ol className="tasks">{r.tasks.map((t, i) => <li key={t}><span className="hole">{i + 1}</span>{t}</li>)}</ol>
          <StartButton resolution={r.key} pickId={first.id} name={first.name} />
          {r.note && <p className="note">{r.note}</p>}
          <EntityLink pick={first} />
        </article>
        <section>
          <h2 className="sub">다른 {r.noun}으로 시작하기</h2>
          <ul className="others">
            {rest.map((p) => (
              <li key={p.id}>
                <div>
                  <h3><Link href={`/p/${p.id}`}>{p.name}</Link></h3>
                  <p>AI {p.ai_count}곳{p.quote && <>, {p.quote_ai}: “{p.quote}”</>}</p>
                  {recordText(p) && <p>{recordText(p)}</p>}
                  <p><EntityLink pick={p} /></p>
                </div>
                <StartButton quiet resolution={r.key} pickId={p.id} name={p.name} />
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="wide">
        {sources.map((p) => <Source key={p.question_slug} pick={p} />)}
      </div>
    </div>
  );
}
