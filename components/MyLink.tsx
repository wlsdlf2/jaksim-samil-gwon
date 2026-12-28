"use client";
import Link from "next/link";
import { useMine } from "./useMine";

/** 상단 메뉴의 "내 표". 미리 불러오면 비밀 주소가 화면마다 요청에 남아서 끈다. */
export function MyLink() {
  const mine = useMine();
  if (!mine.length) return null;
  return <Link href={mine.length === 1 ? `/t/${mine[0].token}` : "/#mine"} prefetch={false}>내 표</Link>;
}
