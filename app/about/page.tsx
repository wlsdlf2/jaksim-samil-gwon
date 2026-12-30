import type { Metadata } from "next";
import { listPicks } from "@/lib/db";
import { askedText } from "@/lib/record.mjs";
import { resolutions } from "@/lib/resolutions";

export const revalidate = 300;

export const metadata: Metadata = { title: "데이터와 개인정보", description: "추천이 어디서 왔고, 무엇을 저장하는지 적었습니다.", alternates: { canonical: "/about" } };

export default async function About() {
  const asked = askedText(await listPicks());
  return (
    <div className="prose">
      <h1>데이터와 개인정보</h1>
      <h2>추천은 어디서 오나요</h2>
      <p>GenRank.com은 매주 AI 서비스 여섯 곳(ChatGPT, Claude, Gemini, 구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭)에 같은 질문을 하고 답을 모읍니다. 이 사이트는 그 답을 <a href="https://www.genrank.com/data/api">GenRank.com API</a>로 받아, 더 많은 AI가 말한 순서로, 수가 같으면 4주 동안 더 자주 나온 순서로 앱과 책을 보여 줍니다. 월요일마다 새로 받습니다.</p>
      <p>자주 나왔다는 뜻이지 더 좋다는 뜻은 아닙니다. 따옴표 안의 문장은 AI 답변에서 한 문장만 옮긴 것이고, 전체 답은 출처 링크에서 볼 수 있습니다. 3일 동안 할 일은 이 사이트에서 정했습니다.</p>
      {resolutions.some((r) => r.skip.length > 0) && (
        <p>3일 동안 해 보기 어려운 것은 목록에서 뺐습니다. {resolutions.flatMap((r) => r.skip).map((x) => `${x.name}: ${x.why}.`).join(" ")}</p>
      )}
      <p>로그인한 사람이 AI에게 직접 물었을 때의 답과는 다를 수 있습니다.</p>
      <h2>4주 숫자는 어떻게 세나요</h2>
      <p>“4주 동안 n번 중 m번 나옴”의 n은 그 결심의 질문마다, AI마다, 최근 4주 동안 물은 횟수를 모두 더한 값입니다. m은 그 가운데 그 앱이나 책이 답에 나온 횟수입니다. 질문이 두 개인 결심은 둘을 합칩니다. 값을 확인할 수 없으면 적지 않습니다.</p>
      <p>{asked && `${asked} `}많이 나왔다고 더 좋다는 뜻은 아닙니다.</p>
      <h2>무엇을 저장하나요</h2>
      <p>이름, 연락처, 계정은 받지 않습니다. 어떤 3일권을 언제 끊었고 어느 칸을 뚫었는지만 저장합니다. 이 기록은 연장률을 셀 때도 씁니다.</p>
      <p>한 사람이 표를 지나치게 많이 끊는 것을 막으려고, 인터넷 주소를 알아볼 수 없게 바꾼 값과 그날 끊은 횟수를 둡니다. 다음 날 누군가 표를 끊을 때 지워집니다. 표로 돌아가는 주소는 쓰고 있는 브라우저에도 저장합니다.</p>
      <p>방문 수를 보려고 Vercel Web Analytics를 씁니다. 쿠키 없이, 본 페이지와 들어온 경로, 나라, 기기와 브라우저 종류를 모읍니다. 3일권 주소의 개인 부분은 가리고 보냅니다.</p>
      <h2>누가 만들었나요</h2>
      <p>GenRank.com 개발·영상 공모전 2027 개발 트랙 출품작입니다. GenRank.com의 공식 서비스가 아닙니다.</p>
    </div>
  );
}
