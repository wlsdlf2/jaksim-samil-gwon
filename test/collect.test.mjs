import assert from "node:assert/strict";
import { test } from "node:test";
import { everyText, headline, isNew, recordText } from "../lib/record.mjs";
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

const pickQuote = (name, text, names) => quoteFor(name, text, names)?.quote;

test("표의 줄, 주소, 긴 문장은 인용하지 않는다", () => {
  assert.equal(pickQuote("헤비", "| 헤비 | 무료 플랜 있음 | 기록하기 좋은 앱입니다 |"), undefined);
  assert.equal(pickQuote("헤비", `헤비는 ${"아주 ".repeat(60)}좋습니다.`), undefined);
  assert.equal(pickQuote("헤비 (Hevy)", "Hevy는 세트 기록을 남기기에 편합니다."), "Hevy는 세트 기록을 남기기에 편합니다.");
});

// 아래 문장들은 2026-12-27 측정에서 실제로 나온 모양이다.
test("이름만 적힌 제목은 버리고 아래 설명을 쓴다", () => {
  const text = "### 1. 나이키 트레이닝 클럽 (NTC - Nike Training Club)\n- **특징**: 기구 없이 따라 할 수 있는 영상이 많습니다.\n### 2. 짐워크";
  assert.equal(pickQuote("나이키 트레이닝 클럽", text, ["나이키 트레이닝 클럽", "짐워크"]), "기구 없이 따라 할 수 있는 영상이 많습니다.");
  assert.equal(pickQuote("짐워크", text, ["나이키 트레이닝 클럽", "짐워크"]), undefined);
});

test("여러 개를 묶어 말한 문장은 쓰지 않는다", () => {
  const names = ["Babbel", "Busuu", "플랜핏", "짐워크"];
  assert.equal(pickQuote("Busuu", "체계적인 문법을 배우고 싶다면: 배블 (Babbel) 또는 부수 (Busuu)", names), undefined);
  assert.equal(pickQuote("플랜핏", "중량 기록을 하고 싶다면 👉 플랜핏 또는 짐워크를 추천합니다.", names), undefined);
});

test("긴 이름 속의 짧은 이름을 헷갈리지 않는다", () => {
  const names = ["습관의 힘", "아주 작은 습관의 힘"];
  const text = "『아주 작은 습관의 힘』은 작은 행동부터 시작하게 돕습니다.\n『습관의 힘』은 습관이 생기는 원리를 설명합니다.";
  assert.equal(pickQuote("습관의 힘", text, names), "『습관의 힘』은 습관이 생기는 원리를 설명합니다.");
  assert.equal(pickQuote("아주 작은 습관의 힘", text, names), "『아주 작은 습관의 힘』은 작은 행동부터 시작하게 돕습니다.");
});

test("전해 들은 말보다 이유를 말한 문장을 고른다", () => {
  const text = "Babbel이 문법을 배우는 앱으로 자주 꼽힙니다.\nBabbel은 짧은 대화로 문법을 익히게 합니다.";
  assert.equal(pickQuote("Babbel", text), "Babbel은 짧은 대화로 문법을 익히게 합니다.");
});

test("빼기로 한 것은 빠지고 순서는 이어진다. 이름 뒤의 (소설)은 뗀다", () => {
  const rows = buildPicks("lang", [result("q", "2026-12-27", [
    answer("a", "답", [ent("i", "아이토키", 1), ent("m", "아몬드 (소설)", 2)]),
  ])], ["아이토키"]);
  assert.deepEqual(rows.map((r) => [r.position, r.name]), [[1, "아몬드"]]);
});

test("지은이 줄과 섞어 쓰라는 문장은 인용하지 않는다", () => {
  const title = "**『아주 작은 습관의 힘』 (제임스 클리어 지음)**";
  assert.equal(pickQuote("아주 작은 습관의 힘", title), undefined);
  assert.equal(pickQuote("아주 작은 습관의 힘", `${title}\n- 특징: 하루 1%씩 나아지는 방법을 알려 줍니다.`), "하루 1%씩 나아지는 방법을 알려 줍니다.");
  assert.equal(pickQuote("Pimsleur", "예를 들어 듀올링고로 매일 습관을 만들고, 말하기는 italki나 Pimsleur로 보완하는 식입니다."), undefined);
});

// 4주 기록
const cell = (entity_id, model_id, trials, mentions) => ({ entity_id, model_id, trials, mentions });
const counted = (slug, responses, cells) => ({ ...result(slug, "2026-12-27", responses), cells_4w: { cells } });
const said = (model_id, ...ids) => answer(model_id, "답", ids.map((id, i) => ent(id, id, i + 1)));

test("0번 행이 빠져도 trials는 질문·AI마다 가장 큰 값을 한 번만 더한다", () => {
  const rows = buildPicks("move", [counted("q1", [said("a", "x", "y"), said("b", "x")], [
    cell("x", "a", 4, 4), cell("y", "a", 3, 1), cell("x", "b", 4, 2), // y의 b 행은 없다
  ])]);
  assert.deepEqual(rows.map((r) => [r.name, r.trials_4w, r.mentions_4w, r.week_mentions]), [["x", 8, 6, 2], ["y", 8, 1, 1]]);
});

test("질문 두 개는 합치고, AI 수가 같으면 4주에 자주 나온 것이 먼저다", () => {
  const rows = buildPicks("move", [
    counted("q1", [said("a", "x", "y")], [cell("x", "a", 4, 1), cell("y", "a", 4, 4)]),
    counted("q2", [said("a", "x", "y")], [cell("x", "a", 4, 2), cell("y", "a", 4, 4)]),
  ]);
  assert.deepEqual(rows.map((r) => [r.name, r.trials_4w, r.mentions_4w, r.week_mentions]), [["y", 8, 8, 2], ["x", 8, 3, 2]]);
  assert.deepEqual(rows[0].questions, [{ slug: "q1", text: "q1?" }, { slug: "q2", text: "q2?" }]);
});

test("cells_4w가 없거나 합이 이번 주보다 작으면 세 값 모두 null", () => {
  const nulls = [null, null, null];
  const values = (r) => [r.trials_4w, r.mentions_4w, r.week_mentions];
  const none = buildPicks("move", [result("q", "2026-12-27", [said("a", "x")])]);
  assert.deepEqual(values(none[0]), nulls);
  const half = buildPicks("move", [counted("q1", [said("a", "x")], [cell("x", "a", 4, 4)]), result("q2", "2026-12-27", [said("a", "x")])]);
  assert.deepEqual(values(half[0]), nulls);
  const short = buildPicks("move", [counted("q", [said("a", "x"), said("b", "x")], [cell("x", "a", 4, 1)])]);
  assert.deepEqual(values(short[0]), nulls);
});

const rec = (name, trials_4w, mentions_4w, week_mentions) => ({ name, ai_total: 6, trials_4w, mentions_4w, week_mentions, questions: [{ slug: "q", text: "q?" }] });

test("매번 나온 추천 판별", () => {
  const all = rec("가", 24, 24, 6), some = rec("나", 24, 17, 4);
  assert.equal(headline([all, some], "앱"), "지난 4주 동안 AI에게 24번 물었습니다. 한 번도 빠지지 않은 앱은 가뿐입니다.");
  assert.match(headline([all, all], "앱"), /앱은 2개입니다\.$/);
  assert.match(headline([some], "책"), /매번 나온 책은 없습니다\. 가장 자주 나온 책도 17번입니다\.$/);
  assert.equal(headline([all, rec("다", null, null, null)], "앱"), null);
  assert.equal(everyText([some]), null);
  assert.match(everyText([all, some]), /추천은 가뿐입니다\.$/);
});

test("지난 3주에 없던 추천 판별", () => {
  assert.equal(isNew(rec("가", 24, 3, 3)), true);
  assert.equal(isNew(rec("나", 24, 4, 3)), false); // 지난 주에도 나왔다
  assert.equal(isNew(rec("다", 6, 3, 3)), false);  // 지난 기록이 없다
  assert.equal(recordText(rec("가", 24, 3, 3)), "4주 동안 24번 중 3번 나옴. 지난 3주에는 나오지 않다가 이번 주에 나온 추천");
  assert.equal(recordText(rec("라", null, null, null)), null);
});
