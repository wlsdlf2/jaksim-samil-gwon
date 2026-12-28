"use client";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { dropMine } from "@/lib/mine";

/** 서버에 없는 표는 저장 목록에서 지운다. 연결 오류는 이 화면으로 오지 않는다. */
export function ForgetTicket() {
  const { token } = useParams<{ token: string }>();
  useEffect(() => dropMine(token), [token]);
  return null;
}
