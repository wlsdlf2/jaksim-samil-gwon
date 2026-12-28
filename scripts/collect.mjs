// GenRank.com API에서 결심별 추천을 받아 DB에 저장한다. 매주 월요일 GitHub Actions가 실행한다.
//   node --env-file=.env.local scripts/collect.mjs         받아서 저장
//   node --env-file=.env.local scripts/collect.mjs --dry   저장하지 않고 화면에만 출력
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { sumCells } from "../lib/record.mjs";

const API = "https://www.genrank.com/api/v2";
const PER_RESOLUTION = 8;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 답변을 문장 단위로 나눈다. 표의 줄은 문장이 아니라서 뺀다.
export function sentencesOf(text) {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .split(/(?<=[.!?])\s+|\n+/)
    .filter((s) => (s.match(/\|/g) ?? []).length < 2)
    .map((s) =>
      s.replace(/\[\d+\]/g, "").replace(/[*_`#>|]+/g, "").replace(/\p{Extended_Pictographic}\uFE0F?/gu, "")
        .replace(/\s+/g, " ").replace(/^[\s\-•·\d.)]+/, "").trim(),
    )
    .filter(Boolean);
}

const formsOf = (name) =>
  [...new Set([name, ...name.split(/[()]/)].map((s) => s.trim()).filter((s) => s.length > 1))];

/** 문장에 나온 이름들. "아주 작은 습관의 힘"에서 "습관의 힘"을 찾지 않도록 긴 이름부터 지워 가며 본다. */
export function namesIn(sentence, names) {
  const pairs = names.flatMap((n) => formsOf(n).map((f) => [f, n])).sort((a, b) => b[0].length - a[0].length);
  const hit = new Set();
  let rest = sentence;
  for (const [form, name] of pairs) {
    if (!rest.includes(form)) continue;
    hit.add(name);
    rest = rest.replaceAll(form, "\u0000");
  }
  return hit;
}

const COMPLETE = /(?:다|요|죠|있음|없음|좋음|높음|많음|함|됨)[.!]?["'”’)]*$/; // 끝을 맺은 문장
const HEARSAY = /소개가 많|소개되어|거론|꼽힙니다|꼽혀|언급|평가가 많|알려져/; // 추천 이유가 아니라 전해 들은 말
const MIXED = /^예를 들어|보완하|병행|조합/; // 다른 추천과 섞어 쓰라는 말
const LABEL = /^(?:특징|장점|강점|추천 이유|추천 대상|핵심|내용|이유)\s*[:：]\s*/;

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * 다른 이름과 "나/이나/또는"으로 나란히 묶였는가. 상대는 답에 나온 이름이나 영어 이름일 때만 이름으로 본다.
 * 그래서 "언제나", "누구나"는 걸리지 않는다.
 */
function pairedWithOther(sentence, name, names) {
  const plain = sentence.replace(/\s*\([^)]*\)/g, "").replace(/[『』《》「」"“”]/g, "");
  const mine = formsOf(name).map(escape).join("|");
  const other = [...names.filter((n) => n !== name).flatMap(formsOf).map(escape), "[A-Za-z][A-Za-z0-9.+&'-]*"].join("|");
  const joint = "(?:(?:이)?나\\s+|\\s*또는\\s+)";
  return new RegExp(`(?:${other})${joint}(?:${mine})|(?:${mine})${joint}(?:${other})`).test(plain);
}

/**
 * 추천마다 옮길 문장 하나를 고른다. 이름만 적힌 제목 줄은 쓰지 않고, 그 아래 설명 문장을 쓴다.
 * 전문은 옮기지 않고 GenRank.com 링크로 읽게 한다.
 */
export function quoteFor(name, text, names = [name]) {
  const lines = sentencesOf(text);
  let best;
  const offer = (raw, bonus) => {
    const s = raw.replace(LABEL, "");
    if (s.length < 15 || s.length > 90 || !COMPLETE.test(s) || /https?:/.test(s) || MIXED.test(s) || pairedWithOther(s, name, names)) return;
    const score = bonus - (HEARSAY.test(s) ? 2 : 0) + (s.length >= 25 && s.length <= 70 ? 1 : 0);
    if (!best || score > best.score) best = { quote: s, score };
  };
  lines.forEach((line, i) => {
    const hit = namesIn(line, names);
    if (!hit.has(name) || hit.size > 1) return; // 여러 개를 묶어 말한 문장은 이 추천의 이유가 아니다
    if (COMPLETE.test(line)) offer(line, formsOf(name).some((f) => line.replace(/^[『《「"“]+/, "").startsWith(f)) ? 1 : 0);
    else if (line.length <= 60 && lines[i + 1] && namesIn(lines[i + 1], names).size === 0) offer(lines[i + 1], 0);
  });
  return best;
}

// 결심 하나의 질문 결과들 -> 추천 목록. AI 여러 곳이 부른 것이 먼저, 같으면 4주 동안 자주 나온 것, 그다음 답에서 앞선 것.
export function buildPicks(resolution, results, skip = []) {
  const week = results.map((r) => r.week_start).sort().at(-1);
  const current = results.filter((r) => r.week_start === week);
  const answered = new Set();
  const found = new Map();
  const cells = sumCells(current);
  const questions = current.map((r) => ({ slug: r.question.slug, text: r.question.text }));
  for (const result of current) {
    const names = new Map((result.models ?? []).map((m) => [m.model_id, m.name]));
    for (const res of result.responses ?? []) {
      if (res.status !== "ok" || !res.response_text) continue;
      answered.add(res.model_id);
      for (const e of res.entities ?? []) {
        const item = found.get(e.id) ?? { e, ais: new Set(), answers: new Set(), ranks: [], question: result.question };
        item.ais.add(res.model_id);
        item.answers.add(`${result.question.slug} ${res.model_id}`);
        item.ranks.push(e.rank ?? 99);
        const q = quoteFor(e.name, res.response_text, res.entities.map((x) => x.name));
        if (q && (!item.quote || q.score > item.score)) {
          Object.assign(item, { ...q, quoteAi: names.get(res.model_id) ?? res.model_id, question: result.question });
        }
        found.set(e.id, item);
      }
    }
  }
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  // 4주 합이 이번 주 언급보다 작으면 셀이 빠진 것이므로 추정하지 않고 비운다.
  const count = (x) => {
    const mentions = cells?.mentions.get(x.e.id);
    return mentions >= x.answers.size
      ? { trials_4w: cells.trials, mentions_4w: mentions, week_mentions: x.answers.size }
      : { trials_4w: null, mentions_4w: null, week_mentions: null };
  };
  return [...found.values()]
    .filter((x) => !skip.includes(x.e.name))
    .map((x) => ({ ...x, four: count(x) }))
    .sort((a, b) => b.ais.size - a.ais.size || (b.four.mentions_4w ?? -1) - (a.four.mentions_4w ?? -1) || mean(a.ranks) - mean(b.ranks))
    .slice(0, PER_RESOLUTION)
    .map((x, i) => ({
      resolution, entity_id: x.e.id, slug: x.e.slug, name: x.e.name.replace(/\s*\((?:소설|책|도서|앱)\)$/, ""), week_start: week,
      position: i + 1, ai_count: x.ais.size, ai_total: answered.size,
      question_slug: x.question.slug, question_text: x.question.text,
      quote: x.quote ?? null, quote_ai: x.quoteAi ?? null,
      ...x.four, questions,
    }));
}

async function fetchQuestion(slug, key) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(`${API}/questions/${encodeURIComponent(slug)}/results?language=ko`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(30_000),
    }).catch((e) => ({ ok: false, status: 0, json: async () => ({ code: e.name }) }));
    const body = await res.json().catch(() => ({}));
    if (res.ok) return body;
    const retry = [0, 429, 500, 503].includes(res.status) && body.code !== "QUOTA_EXCEEDED";
    if (!retry || attempt === 4) throw new Error(`${slug}: ${res.status} ${body.code ?? ""} ${body.error ?? ""}`);
    await sleep(Math.min(Number(body.retry_after_seconds) || 10, 90) * 1000);
  }
}

async function main() {
  const dry = process.argv.includes("--dry");
  const { GENRANK_API_KEY, SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!GENRANK_API_KEY) throw new Error("GENRANK_API_KEY 가 없습니다.");
  if (!dry && !(SUPABASE_URL && SUPABASE_SECRET_KEY)) throw new Error("SUPABASE_URL 과 SUPABASE_SECRET_KEY 가 필요합니다.");

  const resolutions = JSON.parse(readFileSync(new URL("../config/resolutions.json", import.meta.url)));
  const rows = [];
  for (const r of resolutions) {
    const results = [];
    for (const slug of r.questions) {
      results.push(await fetchQuestion(slug, GENRANK_API_KEY));
      await sleep(6200); // 기본 한도(분당 10건)에 맞춘다
    }
    const picks = buildPicks(r.key, results, r.skip.map((x) => x.name));
    if (picks.length < 3) throw new Error(`${r.label}: 추천이 ${picks.length}개뿐이라 저장하지 않습니다.`);
    console.log(`\n${r.label} (${picks[0].week_start})`);
    for (const p of picks) {
      const four = p.trials_4w == null ? "4주 기록 없음" : `4주 ${p.mentions_4w}/${p.trials_4w}, 이번 주 ${p.week_mentions}`;
      console.log(`  ${p.position}. ${p.name}  AI ${p.ai_count}/${p.ai_total}  ${four}\n     ${p.quote ?? "(인용 없음)"}`);
    }
    rows.push(...picks);
  }
  if (dry) return;

  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/save_picks`, {
    method: "POST",
    headers: { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_rows: rows }),
  });
  if (!res.ok) throw new Error(`저장 실패: ${res.status} ${await res.text()}`);
  console.log(`\n${await res.json()}개를 저장했습니다.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((e) => { console.error(`\n중단: ${e.message}`); process.exit(1); });
}
