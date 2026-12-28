// 키 없이 화면을 볼 때만 쓰는 가짜 자료. 화면에 "예시 자료"라고 표시된다. 배포본에서는 쓰지 않는다.
const names = {
  move: ["예시 운동 앱 가", "예시 운동 앱 나", "예시 운동 앱 다", "예시 운동 앱 라"],
  money: ["예시 가계부 가", "예시 가계부 나", "예시 가계부 다", "예시 가계부 라"],
  lang: ["예시 외국어 앱 가", "예시 외국어 앱 나", "예시 외국어 앱 다", "예시 외국어 앱 라"],
  read: ["예시 책 가", "예시 책 나", "예시 책 다", "예시 책 라"],
};
const question = { slug: "sample", text: "예시 질문입니다" };
// [4주 언급 수, 이번 주 언급 수]. 첫째는 매번 나온 것, 넷째는 이번 주에 처음 나온 것.
const counts = [[24, 6], [17, 5], [9, 4], [3, 3]];

export const sampleRows = Object.entries(names).flatMap(([resolution, list]) =>
  list.map((name, i) => ({
    resolution, entity_id: `sample-${resolution}-${i}`, slug: `sample-${i}`, name,
    week_start: "2026-12-27", position: i + 1, ai_count: 6 - i, ai_total: 6,
    question_slug: question.slug, question_text: question.text, questions: [question],
    trials_4w: 24, mentions_4w: counts[i][0], week_mentions: counts[i][1],
    quote: `${name}: AI 답변에서 옮긴 문장이 이 자리에 들어갑니다.`, quote_ai: "예시 AI",
  })),
);
