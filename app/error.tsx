"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="lead">
      <h1>표를 불러오지 못했습니다</h1>
      <p>기록은 그대로 남아 있습니다. 잠시 뒤 다시 불러오세요.</p>
      <button className="btn" onClick={reset}>다시 불러오기</button>
    </section>
  );
}
