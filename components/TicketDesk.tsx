"use client";
import { useEffect, useState } from "react";
import { searchUrl } from "@/lib/links";
import { saveMine } from "@/lib/mine";
import { post } from "@/lib/post";
import { findResolution, stock } from "@/lib/resolutions";
import { dateLabel, dayOf, phaseOf, punchCount, punched, seqLabel } from "@/lib/ticket";
import type { Journey, Pick } from "@/lib/types";
import { Holes } from "./Holes";
import { KeepAddress, useInApp } from "./KeepAddress";
import { ShareButton } from "./ShareButton";
import { EntityLink, Source } from "./Source";

export function TicketDesk({ token, initial, picks }: { token: string; initial: Journey; picks: Pick[] }) {
  const [journey, setJourney] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [choosing, setChoosing] = useState(false);
  const inApp = useInApp();
  const r = findResolution(journey.resolution)!;
  const ticket = journey.tickets.at(-1)!;
  const past = journey.tickets.slice(0, -1).reverse();
  const day = dayOf(ticket, journey.today);
  const phase = phaseOf(ticket, journey.today);
  const count = punchCount(ticket);
  const used = new Set(journey.tickets.map((t) => t.pick.id));
  const others = picks.filter((p) => p.id !== ticket.pick.id).sort((a, b) => Number(used.has(a.id)) - Number(used.has(b.id)));

  useEffect(() => saveMine({ token, label: r.label, stock: stock[r.key] }), [token, r]);

  async function send(url: string, body: object) {
    setBusy(true);
    setError("");
    try {
      setJourney(await post<Journey>(url, { token, ...body }));
      setChoosing(false);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  const say = {
    waiting: `${dateLabel(ticket, 1)}부터 쓸 수 있습니다. 오늘은 쉬세요.`,
    open: day === 1 ? "오늘이 1일차입니다. 끝내고 구멍을 뚫으세요." : `${day}일차입니다. 끝내고 구멍을 뚫으세요.`,
    "done-today": `오늘 몫은 끝났습니다. ${dateLabel(ticket, day + 1)}에 다시 오세요.`,
    decide: count === 3 ? "3일을 다 채웠습니다. 계속할까요?"
      : count === 0 ? "한 칸도 못 뚫고 끝났습니다. 다른 걸로 갈아타도 됩니다."
      : `3칸 중 ${count}칸을 뚫고 끝났습니다. 계속할까요?`,
  }[phase];

  return (
    <>
      {inApp && <KeepAddress token={token} inApp />}
      <article className="ticket desk" style={{ background: stock[r.key] }}>
        <header>
          <h1>{r.label} 3일권</h1>
          <p>{seqLabel(ticket.seq)}</p>
        </header>
        <p className="name">{ticket.pick.name}</p>
        <ol className="tasks">
          {r.tasks.map((task, i) => {
            const d = i + 1, out = punched(ticket, d);
            return (
              <li key={task} className={d === day && phase === "open" ? "today" : ""}>
                <span className={out ? "hole out" : "hole"} aria-hidden>{d}</span>
                <span>{task}<small>{dateLabel(ticket, d)}{out ? ", 했음" : d < day ? ", 못 함" : ""}</small></span>
              </li>
            );
          })}
        </ol>
        <p className="say" role="status">{say}</p>
        {phase === "open" && (
          <button className="btn" disabled={busy} onClick={() => send("/api/punch", {})}>{busy ? "뚫는 중" : "오늘 했음"}</button>
        )}
        {phase === "decide" && (
          <div className="row">
            <button className="btn" disabled={busy} onClick={() => send("/api/decide", { action: "extend" })}>3일 연장하기</button>
            <button className="btn quiet" disabled={busy || !others.length} aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>갈아타기</button>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </article>

      {phase === "decide" && choosing && (
        <ul className="others">
          {others.map((p) => (
            <li key={p.id}>
              <div><h3>{p.name}</h3><p>AI {p.ai_count}곳{used.has(p.id) ? ", 전에 써 봄" : ""}{p.quote && <>, “{p.quote}”</>}</p><p><EntityLink pick={p} /></p></div>
              <button className="btn quiet" disabled={busy} onClick={() => send("/api/decide", { action: "switch", pickId: p.id })}>이걸로 갈아타기</button>
            </li>
          ))}
        </ul>
      )}

      <div className="row">
        <a className="btn quiet" href={searchUrl(ticket.pick, r.noun)} target="_blank" rel="noreferrer">{r.noun} 찾아보기</a>
        {phase !== "decide" && <a className="btn quiet" href={`/api/alarm?token=${token}`}>저녁 9시 알림 받기</a>}
        <ShareButton url={`/s/${journey.share_id}`} text={`${r.label} 3일권 ${ticket.seq}장째 쓰는 중`} />
      </div>
      {!inApp && <KeepAddress token={token} inApp={false} />}

      {past.length > 0 && (
        <section>
          <h2 className="sub">지난 표</h2>
          <ul className="stubs">
            {past.map((t) => (
              <li key={t.seq} style={{ background: stock[r.key] }}>
                <span><b>{t.seq}장째</b> {t.pick.name}<small>{t.outcome === "extend" ? "연장함" : "갈아탐"}</small></span>
                <Holes small punches={t.punches} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <Source pick={ticket.pick} />
    </>
  );
}
