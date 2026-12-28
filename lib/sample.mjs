// 키 없이 화면을 볼 때만 쓰는 가짜 자료. 화면에 "예시 자료"라고 표시된다. 배포본에서는 쓰지 않는다.
const names = {
  move: ["예시 운동 앱 가", "예시 운동 앱 나", "예시 운동 앱 다", "예시 운동 앱 라"],
  money: ["예시 가계부 가", "예시 가계부 나", "예시 가계부 다", "예시 가계부 라"],
  lang: ["예시 외국어 앱 가", "예시 외국어 앱 나", "예시 외국어 앱 다", "예시 외국어 앱 라"],
  read: ["예시 책 가", "예시 책 나", "예시 책 다", "예시 책 라"],
};
export const sampleRows = Object.entries(names).flatMap(([resolution, list]) =>
  list.map((name, i) => ({
    resolution, entity_id: `sample-${resolution}-${i}`, slug: `sample-${i}`, name,
    week_start: "2026-12-27", position: i + 1, ai_count: 6 - i, ai_total: 6,
    question_slug: "sample", question_text: "예시 질문입니다",
    quote: `${name}: AI 답변에서 옮긴 문장이 이 자리에 들어갑니다.`, quote_ai: "예시 AI",
  })),
);
