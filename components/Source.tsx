import { Fragment } from "react";
import { entityUrl, questionUrl } from "@/lib/links";
import { questionsOf } from "@/lib/record.mjs";
import type { Pick } from "@/lib/types";

const measured = (week: string) => {
  const [y, m, d] = week.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일 측정`;
};

/** 데이터 옆에 늘 붙는 출처: 집계에 쓴 질문 전부의 링크와 측정 주 */
export function Source({ pick }: { pick: Pick }) {
  return (
    <p className="source">
      출처: GenRank.com{" "}
      {questionsOf(pick).map((q, i) => (
        <Fragment key={q.slug}>{i > 0 && " · "}<a href={questionUrl(q.slug)}>“{q.text}”</a></Fragment>
      ))}
      , {measured(pick.week_start)}
    </p>
  );
}

/** 여러 결심의 출처를 한 줄로. 측정 주가 모두 같으면 끝에 한 번만 적는다. */
export function SourceLine({ items }: { items: { label: string; pick: Pick }[] }) {
  const same = items.every((x) => x.pick.week_start === items[0].pick.week_start);
  return (
    <p className="source">
      출처: GenRank.com{" "}
      {items.map(({ label, pick }, i) => (
        <Fragment key={label}>
          {i > 0 && " · "}
          {questionsOf(pick).map((q, n) => (
            <Fragment key={q.slug}>
              {n > 0 && " · "}
              <a href={questionUrl(q.slug)} title={q.text} aria-label={`${label} 질문: ${q.text}`}>{n ? `${label} ${n + 1}` : label}</a>
            </Fragment>
          ))}
          {!same && ` (${measured(pick.week_start)})`}
        </Fragment>
      ))}
      {" "}질문{same && `, ${measured(items[0].pick.week_start)}`}
    </p>
  );
}

/** 추천 하나의 GenRank.com 페이지 */
export function EntityLink({ pick }: { pick: Pick }) {
  return <a className="source" href={entityUrl(pick)} aria-label={`${pick.name}, GenRank.com에서 보기`}>GenRank.com에서 보기</a>;
}
