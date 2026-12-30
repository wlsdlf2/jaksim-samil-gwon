import "@fontsource/do-hyeon/400.css";
import "@fontsource/ibm-plex-sans-kr/400.css";
import "@fontsource/ibm-plex-sans-kr/600.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { MyLink } from "@/components/MyLink";
import { Visits } from "@/components/Visits";
import { isSample } from "@/lib/db";
import { siteUrl } from "@/lib/links";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "작심삼일권: 새해 결심, 3일치만 끊으세요", template: "%s | 작심삼일권" },
  description: "운동, 가계부, 외국어, 독서. AI가 이번 주 추천한 앱이나 책으로 3일만 해 보고, 3일 뒤에 연장하거나 갈아탑니다.",
  openGraph: { type: "website", locale: "ko_KR", siteName: "작심삼일권" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {isSample && <p className="sample">예시 자료로 보는 화면입니다. 실제 추천이 아닙니다.</p>}
        <header className="top">
          <Link href="/" className="brand">작심삼일권</Link>
          <nav>
            <MyLink />
            <Link href="/board">연장률</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>
          <p>추천은 AI 6곳의 답변에 자주 나온 순서입니다. 품질이나 판매 순위가 아닙니다.</p>
          <p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> <Link href="/about">데이터와 개인정보</Link></p>
        </footer>
        <Visits />
      </body>
    </html>
  );
}
