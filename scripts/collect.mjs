// GenRank.com API에서 결심별 추천을 받아 DB에 저장한다. 매주 월요일 GitHub Actions가 실행한다.
//   node --env-file=.env.local scripts/collect.mjs         받아서 저장
//   node --env-file=.env.local scripts/collect.mjs --dry   저장하지 않고 화면에만 출력
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const API = "https://www.genrank.com/api/v2";
const PER_RESOLUTION = 8;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function sentencesOf(text) {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .split(/(?<=[.!?])\s+|\n+/)
    .filter((s) => (s.match(/\|/g) ?? []).length < 2) // 표의 줄은 문장이 아니다
    .map((s) =>
      s.replace(/\[\d+\]/g, "").replace(/[*_`#>|]+/g, "").replace(/\s+/g, " ")
        .replace(/^[\s\-•·\d.)]+/, "").trim(),
    );
}

// 이름이 들어간 짧은 문장 하나만 옮긴다. 전문은 GenRank.com 링크로 읽게 한다.
export function quoteFor(name, text) {
  const forms = [name, ...name.split(/[()]/)].map((s) => s.trim()).filter((s) => s.length > 1);
  return sentencesOf(text).find(
    (s) => s.length >= 18 && s.length <= 90 && !/https?:/.test(s) && forms.some((f) => s.includes(f)),
  );
}

// 결심 하나의 질문 결과들 -> 추천 목록. AI 여러 곳이 부른 것이 먼저, 같으면 답에서 앞선 것이 먼저.
export function buildPicks(resolution, results) {
  const week = results.map((r) => r.week_start).sort().at(-1);
  const current = results.filter((r) => r.week_start === week);
  const answered = new Set();
  const found = new Map();
  for (const result of current) {
    const names = new Map((result.models ?? []).map((m) => [m.model_id, m.name]));
    for (const res of result.responses ?? []) {
      if (res.status !== "ok" || !res.response_text) continue;
      answered.add(res.model_id);
      for (const e of res.entities ?? []) {
        const item = found.get(e.id) ?? { e, ais: new Set(), ranks: [], question: result.question };
        item.ais.add(res.model_id);
        item.ranks.push(e.rank ?? 99);
        if (!item.quote) {
          const quote = quoteFor(e.name, res.response_text);
          if (quote) Object.assign(item, {
            quote, quoteAi: names.get(res.model_id) ?? res.model_id, question: result.question,
          });
        }
        found.set(e.id, item);
      }
    }
  }
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  return [...found.values()]
    .sort((a, b) => b.ais.size - a.ais.size || mean(a.ranks) - mean(b.ranks))
    .slice(0, PER_RESOLUTION)
    .map((x, i) => ({
      resolution, entity_id: x.e.id, slug: x.e.slug, name: x.e.name, week_start: week,
      position: i + 1, ai_count: x.ais.size, ai_total: answered.size,
      question_slug: x.question.slug, question_text: x.question.text,
      quote: x.quote ?? null, quote_ai: x.quoteAi ?? null,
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
    const picks = buildPicks(r.key, results);
    if (picks.length < 3) throw new Error(`${r.label}: 추천이 ${picks.length}개뿐이라 저장하지 않습니다.`);
    console.log(`\n${r.label} (${picks[0].week_start})`);
    for (const p of picks) console.log(`  ${p.position}. ${p.name}  AI ${p.ai_count}/${p.ai_total}\n     ${p.quote ?? "(인용 없음)"}`);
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
