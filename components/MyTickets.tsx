"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { readMine, type Mine } from "@/lib/mine";

/** 이 기기에서 끊은 표로 돌아가는 길 */
export function MyTickets() {
  const [mine, setMine] = useState<Mine[]>([]);
  useEffect(() => setMine(readMine()), []);
  if (!mine.length) return null;
  return (
    <nav className="mine" aria-label="쓰고 있는 표">
      {mine.map((m) => (
        <Link key={m.token} href={`/t/${m.token}`} style={{ background: m.stock }}>쓰던 {m.label} 3일권 열기</Link>
      ))}
    </nav>
  );
}
