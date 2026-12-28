import type { Metadata } from "next";
import Link from "next/link";
import { getBoard, MIN_SAMPLE } from "@/lib/db";
import { resolutions, stock } from "@/lib/resolutions";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "3일 뒤 연장률",
  description: "AI가 추천한 앱과 책을 3일 써 본 사람 가운데 몇 %가 계속하기로 했는지 보여 줍니다.",
  alternates: { canonical: "/board" },
};

const RULE = "한 칸이라도 뚫은 표만 셉니다. 3일이 끝나고 이틀 안에 정하지 않으면 그만둔 것으로 봅니다. 연장률은 이 사이트 이용자의 선택을 센 것이고 GenRank.com의 조사 결과가 아닙니다.";

export default async function BoardPage() {
  const board = await getBoard();
  const ended = board.resolutions.reduce((n, x) => n + x.ended, 0);
  const rows = resolutions.map((r) => ({ r, row: board.resolutions.find((x) => x.resolution === r.key) }));
  const open = rows.filter((x) => x.row?.rate != null);
  const closed = rows.filter((x) => x.row?.rate == null);
  if (!open.length) {
    return (
      <section className="lead">
        <h1>3일 뒤에도 할까</h1>
        <p>3일을 끝낸 표가 결심마다 {MIN_SAMPLE}장 모이면 연장한 비율을 공개합니다. 지금까지 끝난 표는 {ended.toLocaleString()}장입니다.</p>
        <Link className="btn" href="/">3일권 끊기</Link>
        <p className="note">{RULE}</p>
      </section>
    );
  }
  return (
    <>
      <section className="lead">
        <h1>3일 뒤에도 할까</h1>
        <p>AI가 추천한 것을 3일 써 본 뒤 연장한 비율입니다. {board.issued > 0 && ` 지금까지 ${board.issued.toLocaleString()}장이 쓰였습니다.`}</p>
      </section>
      <ul className="rates">
        {open.map(({ r, row }) => (
          <li key={r.key}>
            <h2>{r.label}</h2>
            <span className="bar"><i style={{ width: `${row!.rate}%`, background: stock[r.key] }} /></span>
            <p><b>{row!.rate}%</b> {row!.ended.toLocaleString()}장 중</p>
          </li>
        ))}
      </ul>
      {closed.length > 0 && (
        <p>나머지 결심({closed.map((x) => `${x.r.label} ${x.row?.ended ?? 0}장`).join(", ")})은 {MIN_SAMPLE}장이 끝나면 공개합니다.</p>
      )}
      {board.picks.length > 0 && (
        <table>
          <caption>앱과 책별 연장률</caption>
          <thead><tr><th scope="col">이름</th><th scope="col">연장률</th><th scope="col">끝난 표</th></tr></thead>
          <tbody>{board.picks.map((p) => <tr key={p.pick_id}><th scope="row"><Link href={`/p/${p.pick_id}`}>{p.name}</Link></th><td>{p.rate}%</td><td>{p.ended}</td></tr>)}</tbody>
        </table>
      )}
      <p className="note">{RULE}</p>
    </>
  );
}
