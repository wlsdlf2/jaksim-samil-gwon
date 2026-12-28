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

/** 받침에 맞는 조사. 영어 이름은 읽는 소리를 따라 l, m, n, ng로 끝나면 받침이 있다고 본다. */
export function josa(/** @type {string} */ word, /** @type {"을/를" | "이/가"} */ pair) {
  const [closed, open] = pair.split("/");
  const last = word.replace(/\s*\([^)]*\)\s*$/, "").at(-1) ?? "";
  const code = last.charCodeAt(0) - 0xac00;
  const batchim = code >= 0 && code < 11172 ? code % 28 > 0 : /(?:[lmn]|ng)$/i.test(word);
  return word + (batchim ? closed : open);
}

/** 4주 동안 가장 자주 나온 횟수와 그 이름들(동률이면 모두). 값이 하나라도 없으면 null. */
function topOf(/** @type {Counted[]} */ picks) {
  if (!picks.length || picks.some((p) => p.trials_4w == null)) return null;
  const n = Number(picks[0].trials_4w);
  const m = Math.max(...picks.map((p) => p.mentions_4w ?? 0));
  return { n, m, names: picks.filter((p) => p.mentions_4w === m).map((p) => p.name) };
}
const almostAlways = (/** @type {{ n: number, m: number }} */ t) => t.m * 10 >= t.n * 9; // 90% 이상
const underHalf = (/** @type {{ n: number, m: number }} */ t) => t.m * 2 < t.n;

/**
 * 결심 화면의 첫 문장. 값이 없으면 null. noun은 '앱', '책'처럼 받침이 있는 말이고,
 * tryIt은 '써 보고', '읽어 보고'처럼 그것을 해 보는 말이다.
 */
export function headline(/** @type {Counted[]} */ picks, /** @type {string} */ noun, /** @type {string} */ tryIt) {
  const top = topOf(picks);
  if (!top) return null;
  const { n, m, names } = top;
  const list = names.join(", ");
  if (m === n) {
    const only = names.length === 1 ? `${list}뿐입니다.` : `${names.length}개입니다.`;
    return `지난 4주 동안 AI에게 ${n}번 물었습니다. 한 번도 빠지지 않은 ${noun}은 ${only}`;
  }
  if (almostAlways(top)) {
    const next = names.length === 1 ? "고민하지 말고 여기서 시작하세요." : "이 중 하나로 시작하세요.";
    return `AI에게 ${n}번 물었더니 ${m}번은 ${josa(list, "을/를")} 말했습니다. ${next}`;
  }
  if (underHalf(top)) {
    return `AI에게 ${n}번 물었는데 가장 많이 나온 ${noun}도 ${m}번뿐입니다. 정답이 없으니 3일씩 ${tryIt} 고르세요.`;
  }
  return `지난 4주 동안 AI에게 ${n}번 물었더니 ${josa(list, "이/가")} ${m}번으로 가장 자주 나왔습니다.`;
}

/**
 * 첫 화면의 한 문장. 앱 결심의 1위가 모두 90% 이상이고 책의 1위가 절반 미만인 주에만 보여 준다.
 * @param {{ label: string, noun: string, picks: Counted[] }[]} groups
 */
export function contrastText(groups) {
  const tops = groups.map((g) => ({ ...g, top: topOf(g.picks) }));
  const apps = tops.filter((g) => g.noun === "앱"), books = tops.filter((g) => g.noun === "책");
  if (!apps.length || !books.length) return null;
  if (!apps.every((g) => g.top && almostAlways(g.top)) || !books.every((g) => g.top && underHalf(g.top))) return null;
  return `${apps[0].label} 앱은 AI의 답이 거의 같았고, 책은 제각각이었습니다. 어느 쪽이든 3일만 해 보면 압니다.`;
}

/** 두 질문을 4주 동안 매주 물은 횟수의 설명. 횟수가 딱 맞지 않거나 값이 없으면 null. */
export function askedText(/** @type {Counted[]} */ picks) {
  const p = picks.find((x) => (x.questions?.length ?? 0) > 1 && x.trials_4w === (x.questions?.length ?? 0) * x.ai_total * 4);
  return p ? `${p.trials_4w}번은 질문 ${p.questions?.length}개를 AI ${p.ai_total}곳에 4주 동안 매주 물은 횟수입니다.` : null;
}

/** 집계에 쓴 질문들. 예전에 저장한 자료에는 대표 질문 하나만 있다. */
export const questionsOf = (/** @type {Counted} */ p) =>
  p.questions?.length ? p.questions : [{ slug: p.question_slug, text: p.question_text }];
