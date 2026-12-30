"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

// /t/ 뒤의 토큰을 아는 사람은 그 표를 뚫을 수 있다. 방문 통계에는 가린 주소만 보낸다.
function hideToken(event: BeforeSendEvent) {
  return { ...event, url: event.url.replace(/\/t\/[^/?#]+/, "/t/[token]") };
}

export function Visits() {
  return <Analytics beforeSend={hideToken} />;
}
