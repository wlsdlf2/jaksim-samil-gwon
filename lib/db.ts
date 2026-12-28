import "server-only";
import type { Board, Journey, Pick } from "./types";

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
const connected = Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY);

// 키가 없으면 내 컴퓨터에서만 메모리 DB와 예시 자료로 돈다.
export const isSample = !connected;

export class DbError extends Error {}

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!connected) return local<T>(fn, args);
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_SECRET_KEY!,
      Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(8000),
  });
  const body = await res.json();
  if (!res.ok) throw new DbError(body?.message ?? `db ${res.status}`);
  return body as T;
}

type Local = { query: (sql: string, args: unknown[]) => Promise<{ rows: { r: unknown }[] }> };
const store = globalThis as unknown as { __localDb?: Promise<Local> };

async function openLocal(): Promise<Local> {
  if (process.env.VERCEL) {
    throw new Error("Vercel 환경변수에 SUPABASE_URL 과 SUPABASE_SECRET_KEY 를 넣어 주세요.");
  }
  const [{ PGlite }, { readFile }, { sampleRows }] = await Promise.all([
    import("@electric-sql/pglite"), import("node:fs/promises"), import("./sample.mjs"),
  ]);
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role;");
  await db.exec(await readFile("supabase/schema.sql", "utf8"));
  await db.query("select save_picks($1::jsonb)", [JSON.stringify(sampleRows)]);
  return db as unknown as Local;
}

async function local<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const db = await (store.__localDb ??= openLocal());
  const names = Object.keys(args);
  const list = names.map((n, i) => `${n} => $${i + 1}`).join(", ");
  try {
    return (await db.query(`select ${fn}(${list}) as r`, Object.values(args))).rows[0].r as T;
  } catch (e) {
    throw new DbError((e as Error).message);
  }
}

/** 비율은 표본이 이만큼 모였을 때만 보여 준다. */
export const MIN_SAMPLE = 30;

export const listPicks = () => rpc<Pick[]>("list_picks");
export const getPick = (id: number) => rpc<Pick | null>("get_pick", { p_id: id });
export const getJourney = (token: string) => rpc<Journey | null>("get_journey", { p_token: token });
export const getShare = (share: string) => rpc<Journey | null>("get_share", { p_share: share });
export const getBoard = () => rpc<Board>("board", { p_min: MIN_SAMPLE });
export const punch = (token: string) => rpc<Journey | null>("punch", { p_token: token });
export const startJourney = (resolution: string, pickId: number, ipHash: string) =>
  rpc<{ token: string }>("start_journey", { p_resolution: resolution, p_pick_id: pickId, p_ip_hash: ipHash });
export const decide = (token: string, action: string, pickId: number | null) =>
  rpc<Journey | null>("decide", { p_token: token, p_action: action, p_pick_id: pickId });
