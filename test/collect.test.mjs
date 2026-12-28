import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPicks, quoteFor } from "../scripts/collect.mjs";

const ent = (id, name, rank) => ({ id, slug: id, name, rank });
const answer = (model_id, response_text, entities, status = "ok") => ({ model_id, status, response_text, entities });
const result = (slug, week_start, responses) => ({
  week_start, question: { slug, text: `${slug}?` }, responses,
  models: [{ model_id: "a", name: "가 AI" }, { model_id: "b", name: "나 AI" }],
});

test("AI 수, 답 순서대로 정렬하고 실패한 답과 지난 주는 뺀다", () => {
  const rows = buildPicks("move", [
    result("q1", "2026-12-27", [
      answer("a", "1. **나이키 앱**: 집에서 혼자 운동하기 좋은 무료 앱입니다.", [ent("n", "나이키 앱", 1), ent("h", "헤비", 2)]),
      answer("b", "헤비는 기록하기 좋은 앱이라 추천합니다.", [ent("h", "헤비", 1)]),
      answer("c", null, [ent("z", "제트", 1)], "failed"),
    ]),
    result("q0", "2026-12-20", [answer("a", "옛날 답", [ent("old", "옛날 앱", 1)])]),
  ]);
  assert.deepEqual(rows.map((r) => [r.name, r.ai_count, r.ai_total, r.position]), [["헤비", 2, 2, 1], ["나이키 앱", 1, 2, 2]]);
  assert.equal(rows[1].quote, "나이키 앱: 집에서 혼자 운동하기 좋은 무료 앱입니다.");
  assert.equal(rows[0].quote_ai, "나 AI");
});

test("표의 줄, 주소, 긴 문장은 인용하지 않는다", () => {
  assert.equal(quoteFor("헤비", "| 헤비 | 무료 플랜 있음 | 기록하기 좋은 앱입니다 |"), undefined);
  assert.equal(quoteFor("헤비", `헤비는 ${"아주 ".repeat(60)}좋습니다.`), undefined);
  assert.equal(quoteFor("헤비 (Hevy)", "Hevy는 세트 기록을 남기기에 편합니다."), "Hevy는 세트 기록을 남기기에 편합니다.");
});
