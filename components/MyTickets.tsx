"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { dropMine } from "@/lib/mine";
import { post } from "@/lib/post";
import type { Phase } from "@/lib/ticket";
import { useMine } from "./useMine";

const STATE: Record<Phase, string> = {
  open: "오늘 뚫을 차례", "done-today": "오늘은 끝남", decide: "연장할지 정할 차례", waiting: "내일부터",
};

/** 이 기기에서 끊은 표로 돌아가는 길 */
export function MyTickets() {
  const mine = useMine();
  const [phases, setPhases] = useState<Record<string, Phase>>({});
  const tokens = mine.map((m) => m.token).join();

  useEffect(() => {
    if (!tokens) return;
    const list = tokens.split(",");
    post<{ tickets: ({ phase: Phase } | null)[] }>("/api/mine", { tokens: list })
      .then(({ tickets }) => {
        setPhases(Object.fromEntries(tickets.flatMap((t, i) => (t ? [[list[i], t.phase]] : []))));
        tickets.forEach((t, i) => t === null && dropMine(list[i])); // 서버에 없다고 답한 표만 지운다
      })
      .catch(() => {}); // 연결 오류면 이름만 보여 주고 그대로 둔다
  }, [tokens]);

  if (!mine.length) return null;
  return (
    <nav id="mine" className="mine" aria-label="쓰고 있는 표">
      {mine.map((m) => (
        <Link key={m.token} href={`/t/${m.token}`} prefetch={false} style={{ background: m.stock }}>
          {m.label} 3일권{phases[m.token] && <small>{STATE[phases[m.token]]}</small>}
        </Link>
      ))}
    </nav>
  );
}
