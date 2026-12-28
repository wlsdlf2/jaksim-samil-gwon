import Link from "next/link";
import { Holes } from "@/components/Holes";
import { MyTickets } from "@/components/MyTickets";
import { SourceLine } from "@/components/Source";
import { getBoard, listPicks } from "@/lib/db";
import { resolutions, stock } from "@/lib/resolutions";

export const revalidate = 300;

export default async function Home() {
  const [picks, board] = await Promise.all([listPicks(), getBoard()]);
  return (
    <div className="home">
      <section className="lead">
        <h1>새해 결심,<br />3일치만 끊으세요</h1>
        <p>결심을 고르면 AI가 이번 주 추천한 앱이나 책으로 3일권을 드립니다. 하루 한 번 구멍을 뚫고, 3일 뒤에 연장하거나 다른 걸로 갈아타세요.</p>
        <MyTickets />
        {board.active > 0 && <p className="count">지금 {board.active.toLocaleString()}명이 3일권을 쓰고 있습니다.</p>}
      </section>
      <ul className="sheet">
        {resolutions.map((r) => {
          const first = picks.find((p) => p.resolution === r.key);
          return (
            <li key={r.key} style={{ background: stock[r.key] }}>
              <Link href={`/go/${r.key}`}>
                <span>
                  <strong>{r.label} 3일권</strong>
                  <small>{first ? `AI ${first.ai_count}곳이 말한 ${first.name}부터` : "추천을 준비하고 있습니다"}</small>
                </span>
                <Holes />
              </Link>
            </li>
          );
        })}
      </ul>
      {picks[0] && <div className="wide">
        <SourceLine items={resolutions.flatMap((r) => {
          const pick = picks.find((x) => x.resolution === r.key);
          return pick ? [{ label: r.label, pick }] : [];
        })} />
      </div>}
    </div>
  );
}
