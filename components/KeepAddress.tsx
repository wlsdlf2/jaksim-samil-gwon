"use client";
import { useEffect, useState } from "react";
import { isInApp } from "@/lib/inapp.mjs";

/** 내 표 주소를 챙겨 두는 곳. 앱 안 브라우저면 표 위에, 아니면 아래에 둔다. */
export function KeepAddress({ token, inApp }: { token: string; inApp: boolean }) {
  const [note, setNote] = useState("");
  async function copy() {
    const url = `${location.origin}/t/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setNote("주소를 복사했습니다.");
    } catch {
      setNote(`복사하지 못했습니다. 이 주소를 길게 눌러 복사하세요: ${url}`);
    }
  }
  return (
    <section className="keep">
      {inApp && <p className="say">지금은 앱 안에서 열려 있습니다. 주소를 복사해 두면 크롬이나 사파리에서도 이어서 할 수 있습니다.</p>}
      <button className="btn quiet" onClick={copy}>내 표 주소 복사</button>
      {note && <p className="note" role="status">{note}</p>}
      <p className="note">이 주소가 내 표입니다. 다른 기기에서도 이 주소로 열 수 있습니다. 주소를 아는 사람은 누구나 뚫을 수 있으니 나만 보관하세요.</p>
    </section>
  );
}

export function useInApp() {
  const [inApp, setInApp] = useState(false);
  useEffect(() => setInApp(isInApp(navigator.userAgent)), []);
  return inApp;
}
