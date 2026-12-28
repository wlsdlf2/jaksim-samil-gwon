// 4주 언급 기록을 세고 문장으로 만든다. 수집기, 화면, 테스트가 함께 쓴다.

/** @typedef {{ name: string, ai_total: number, trials_4w?: number | null, mentions_4w?: number | null, week_mentions?: number | null, question_slug: string, question_text: string, questions?: { slug: string, text: string }[] | null }} Counted */

/**
 * 질문들의 cells_4w를 합친다. 하나라도 없으면 null.
 * 언급 0번인 행은 빠질 수 있어서, trials는 질문·AI마다 가장 큰 값을 한 번만 더한다.
 */
export function sumCells(results) {
  if (!results.length || results.some((r) => !r.cells_4w?.cells?.length)) return null;
  let trials = 0;
  const mentions = new Map();
  for (const result of results) {
    const byModel = new Map();
    for (const c of result.cells_4w.cells) {
      byModel.set(c.model_id, Math.max(byModel.get(c.model_id) ?? 0, c.trials));
      mentions.set(c.entity_id, (mentions.get(c.entity_id) ?? 0) + c.mentions);
    }
    for (const n of byModel.values()) trials += n;
  }
  return { trials, mentions };
}

/** 4주 동안 물을 때마다 나왔는가 */
export const isEvery = (/** @type {Counted} */ p) => p.trials_4w != null && p.mentions_4w === p.trials_4w;

/** 지난 3주에는 없다가 이번 주에 나왔는가. 이번 주 답변은 많아야 AI 수 x 질문 수다. */
export const isNew = (/** @type {Counted} */ p) =>
  p.trials_4w != null && p.mentions_4w === p.week_mentions && p.trials_4w > p.ai_total * (p.questions?.length ?? 1);

/** 추천마다 붙이는 문장. 값이 없으면 null. */
export function recordText(/** @type {Counted} */ p) {
  if (p.trials_4w == null) return null;
  const count = `4주 동안 ${p.trials_4w}번 중 ${p.mentions_4w}번 나옴`;
  return isNew(p) ? `${count}. 지난 3주에는 나오지 않다가 이번 주에 나온 추천` : count;
}

/** 결심 화면의 첫 문장. 하나라도 값이 없으면 null. noun은 '앱', '책'처럼 받침이 있는 말이다. */
export function headline(/** @type {Counted[]} */ picks, /** @type {string} */ noun) {
  if (!picks.length || picks.some((p) => p.trials_4w == null)) return null;
  const asked = `지난 4주 동안 AI에게 ${picks[0].trials_4w}번 물었습니다.`;
  const every = picks.filter(isEvery);
  if (every.length === 1) return `${asked} 한 번도 빠지지 않은 ${noun}은 ${every[0].name}뿐입니다.`;
  if (every.length > 1) return `${asked} 한 번도 빠지지 않은 ${noun}은 ${every.length}개입니다.`;
  const most = Math.max(...picks.map((p) => p.mentions_4w ?? 0));
  return `${asked} 매번 나온 ${noun}은 없습니다. 가장 자주 나온 ${noun}도 ${most}번입니다.`;
}

/** 첫 화면의 한 문장. 매번 나온 추천이 없으면 null. */
export function everyText(/** @type {Counted[]} */ picks) {
  const names = picks.filter(isEvery).map((p) => p.name);
  if (!names.length) return null;
  const end = names.length === 1 ? "뿐입니다." : "입니다.";
  return `지난 4주 동안 AI에게 물을 때마다 빠지지 않은 추천은 ${names.join(", ")}${end}`;
}

/** 집계에 쓴 질문들. 예전에 저장한 자료에는 대표 질문 하나만 있다. */
export const questionsOf = (/** @type {Counted} */ p) =>
  p.questions?.length ? p.questions : [{ slug: p.question_slug, text: p.question_text }];
