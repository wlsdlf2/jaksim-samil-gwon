import { questionUrl } from "@/lib/links";
import type { Pick } from "@/lib/types";

/** 데이터 옆에 늘 붙는 출처: 원문 링크와 측정 주 */
export function Source({ pick }: { pick: Pick }) {
  const [y, m, d] = pick.week_start.split("-").map(Number);
  return (
    <p className="source">
      출처: <a href={questionUrl(pick)}>GenRank.com “{pick.question_text}”</a>, {y}년 {m}월 {d}일 측정
    </p>
  );
}
