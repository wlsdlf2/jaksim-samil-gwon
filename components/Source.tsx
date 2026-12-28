import { Fragment } from "react";
import { questionUrl } from "@/lib/links";
import type { Pick } from "@/lib/types";

const measured = (week: string) => {
  const [y, m, d] = week.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일 측정`;
};

/** 데이터 옆에 늘 붙는 출처: 원문 링크와 측정 주 */
export function Source({ pick }: { pick: Pick }) {
  return (
    <p className="source">
      출처: <a href={questionUrl(pick)}>GenRank.com “{pick.question_text}”</a>, {measured(pick.week_start)}
    </p>
  );
}

/** 여러 질문의 출처를 한 줄로. 측정 주가 모두 같으면 끝에 한 번만 적는다. */
export function SourceLine({ items }: { items: { label: string; pick: Pick }[] }) {
  const same = items.every((x) => x.pick.week_start === items[0].pick.week_start);
  return (
    <p className="source">
      출처: GenRank.com{" "}
      {items.map(({ label, pick }, i) => (
        <Fragment key={label}>
          {i > 0 && " · "}
          <a href={questionUrl(pick)} title={pick.question_text}>{label}</a>
          {!same && ` (${measured(pick.week_start)})`}
        </Fragment>
      ))}
      {" "}질문{same && `, ${measured(items[0].pick.week_start)}`}
    </p>
  );
}
