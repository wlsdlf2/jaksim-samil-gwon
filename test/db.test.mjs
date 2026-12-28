import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { sampleRows } from "../lib/sample.mjs";

const db = new PGlite();
const schema = readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8");
const call = async (sql, args = []) => (await db.query(`select ${sql} as r`, args)).rows[0].r;
const day = (d) => db.exec(`select set_config('app.today', '${d}', false)`);
let picks, ip = 0;
const start = async (res = "move", i = 0) => {
  const mine = picks.filter((p) => p.resolution === res);
  return (await call("start_journey($1,$2,$3)", [res, mine[i].id, `ip${ip++}`])).token;
};

before(async () => {
  await db.exec("create role anon; create role authenticated; create role service_role;");
  await db.exec(schema);
  await db.exec(schema); // 두 번 실행해도 된다
  assert.equal(await call("save_picks($1::jsonb)", [JSON.stringify(sampleRows)]), 16);
  picks = await call("list_picks()");
});

test("4주 기록과 질문 목록이 저장되고 조회된다", async () => {
  const [row] = (await call("list_picks()")).filter((p) => p.resolution === "lang");
  assert.deepEqual([row.trials_4w, row.mentions_4w, row.week_mentions], [24, 24, 6]);
  assert.deepEqual(row.questions, [{ slug: "sample", text: "예시 질문입니다" }]);
  assert.deepEqual(await call("get_pick($1)", [row.id]), row);
});

test("스키마를 다시 실행해도 자료가 남는다. 새 컬럼이 없던 DB에도 된다", async () => {
  await db.exec(schema);
  assert.deepEqual(await call("list_picks()"), picks);
  const old = new PGlite();
  await old.exec("create role anon; create role authenticated; create role service_role;");
  await old.exec(schema);
  await old.query("select save_picks($1::jsonb)", [JSON.stringify(sampleRows)]);
  await old.exec("alter table picks drop column trials_4w, drop column mentions_4w, drop column week_mentions, drop column questions");
  await old.exec(schema);
  const rows = (await old.query("select name, trials_4w from picks")).rows;
  assert.equal(rows.length, 16);
  assert.ok(rows.every((r) => r.trials_4w === null));
});

test("하루에 한 칸만, 여러 번 눌러도 같다", async () => {
  await day("2027-01-05");
  const t = await start();
  await call("punch($1)", [t]);
  let j = await call("punch($1)", [t]);
  assert.equal(j.tickets[0].punches, 1);
  await day("2027-01-07"); // 2일차를 건너뜀
  j = await call("punch($1)", [t]);
  assert.equal(j.tickets[0].punches, 5);
});

test("3일차를 찍기 전에는 연장할 수 없고, 찍으면 다음 표는 내일 시작한다", async () => {
  await day("2027-01-05");
  const t = await start();
  assert.equal((await call("decide($1,'extend',null)", [t])).tickets.length, 1);
  await day("2027-01-07");
  assert.equal((await call("decide($1,'extend',null)", [t])).tickets.length, 1);
  await call("punch($1)", [t]);
  const [a, b] = await Promise.all([1, 2].map(() => call("decide($1,'extend',null)", [t])));
  assert.equal(Math.max(a.tickets.length, b.tickets.length), 2);
  const next = b.tickets[1];
  assert.equal(next.start_date, "2027-01-08");
  assert.equal(next.pick.id, a.tickets[0].pick.id);
  assert.equal((await call("punch($1)", [t])).tickets[1].punches, 0); // 아직 시작 전
});

test("늦게 돌아와 갈아타면 오늘 시작한다. 같은 것이나 다른 결심으로는 못 간다", async () => {
  await day("2027-01-05");
  const t = await start("read");
  await call("punch($1)", [t]);
  await day("2027-01-12");
  const read = picks.filter((p) => p.resolution === "read");
  await assert.rejects(call("decide($1,'switch',$2)", [t, read[0].id]), /bad_pick/);
  await assert.rejects(call("decide($1,'switch',$2)", [t, picks.find((p) => p.resolution === "move").id]), /bad_pick/);
  const j = await call("decide($1,'switch',$2)", [t, read[1].id]);
  assert.equal(j.tickets[1].start_date, "2027-01-12");
  assert.equal(j.tickets[0].outcome, "switch");
});

test("공유 자료에는 토큰이 없다", async () => {
  const t = await start("lang");
  const { share_id } = await call("get_journey($1)", [t]);
  assert.ok(!JSON.stringify(await call("get_share($1)", [share_id])).includes(t));
});

test("연장률: 안 찍은 표는 빼고, 표본이 적으면 숨긴다", async () => {
  await db.exec("delete from journeys");
  await day("2027-02-01");
  const [a, b, c] = [await start("money"), await start("money"), await start("money")];
  await start("money"); // 찍지 않음
  for (const t of [a, b, c]) await call("punch($1)", [t]);
  await day("2027-02-04");
  await call("decide($1,'extend',null)", [a]);
  await day("2027-02-06"); // b, c 는 이틀 넘게 돌아오지 않음
  const shown = await call("board(3)");
  assert.deepEqual(shown.resolutions, [{ resolution: "money", ended: 3, rate: 33 }]);
  assert.equal(shown.picks[0].rate, 33);
  assert.equal((await call("board(30)")).resolutions[0].rate, null);
  assert.deepEqual((await call("board(30)")).picks, []);
});

test("한 곳에서 하루 30장까지만", async () => {
  const id = picks[0].id, res = picks[0].resolution;
  for (let i = 0; i < 30; i++) await call("start_journey($1,$2,'same')", [res, id]);
  await assert.rejects(call("start_journey($1,$2,'same')", [res, id]), /too_many/);
});

test("새 주가 오면 목록은 바뀌고 예전 표는 남는다", async () => {
  const t = await start("move", 3);
  const next = sampleRows.filter((r) => r.resolution === "move").slice(0, 3)
    .map((r) => ({ ...r, week_start: "2027-01-03" }));
  await call("save_picks($1::jsonb)", [JSON.stringify(next)]);
  assert.equal((await call("list_picks()")).filter((p) => p.resolution === "move").length, 3);
  assert.equal((await call("get_journey($1)", [t])).tickets[0].pick.name, "예시 운동 앱 라");
  await call("save_picks($1::jsonb)", [JSON.stringify(next.slice(1))]); // 같은 주에 다시 받아도 빠진 것은 빠진다
  assert.equal((await call("list_picks()")).filter((p) => p.resolution === "move").length, 2);
  assert.equal((await call("list_picks()")).filter((p) => p.resolution === "read").length, 4);
});

test("브라우저 권한으로는 표도 함수도 쓸 수 없다", async () => {
  await db.exec("grant usage on schema public to anon; grant select on journeys to anon; set role anon");
  assert.equal((await db.query("select * from journeys")).rows.length, 0);
  await assert.rejects(call("list_picks()"), /permission denied/);
  await db.exec("reset role");
});
