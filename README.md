# 작심삼일권

새해 결심을 3일치만 끊는 웹 서비스입니다. AI가 이번 주 추천한 앱이나 책으로 3일만 해 보고, 3일 뒤에 연장하거나 다른 추천으로 갈아탑니다.

- 배포 주소: https://jaksim-3day-gwon.vercel.app/
- 시연 영상: (올린 뒤 적기)
- 데이터 출처: GenRank.com. GenRank.com 개발·영상 공모전 2027 개발 트랙 출품작이며 공식 서비스가 아닙니다.

## 바로 실행

```bash
npm install
npm run dev     # http://localhost:3000, 키가 없으면 예시 자료로 열립니다
npm test        # DB 규칙과 수집기 테스트
```

## 어떻게 움직이나

1. 매주 월·화 GitHub Actions가 GenRank.com API에서 결심별 질문의 답을 받습니다.
2. AI 몇 곳이 말했는지 세어 많은 순서로(같으면 4주 동안 자주 나온 순서로) 8개까지 Supabase에 저장합니다. 4주 동안 물은 횟수와 나온 횟수, 집계에 쓴 질문도 함께 저장합니다.
3. 이용자가 결심을 고르면 3일권을 한 장 발급합니다. 하루 한 칸만 뚫을 수 있습니다.
4. 3일이 끝나면 연장하거나 갈아탑니다. 이 선택을 모아 추천별 3일 뒤 연장률을 냅니다. 30장이 모이기 전에는 비율을 숨깁니다.

브라우저는 DB에 직접 닿지 않습니다. 서버가 `supabase/schema.sql`의 함수로만 읽고 씁니다. 날짜 계산, 하루 한 번 제한, 중복 발급 방지는 모두 이 함수 안에 있습니다.

## 지표 보기

- 방문 수, 본 페이지, 들어온 경로: Vercel 프로젝트의 Analytics 탭. 3일권 주소의 토큰은 `/t/[token]`으로 가리고 보냅니다.
- 끊은 표, 뚫은 칸, 연장과 갈아타기: Supabase SQL Editor에서 `supabase/stats.sql` 실행.

## 쓰는 GenRank.com API 경로

| 경로 | 쓰는 곳 | 호출하는 코드 |
| --- | --- | --- |
| `GET /api/v2/questions/{slug}/results?language=ko` | 추천 목록, 말한 AI 수, 인용문 한 문장, 측정 주, 4주 언급 기록(`cells_4w`) | `scripts/collect.mjs` |

`cells_4w`의 `cells`는 AI·추천별 `trials`(물은 횟수)와 `mentions`(나온 횟수)입니다. `trials`는 질문·AI마다 가장 큰 값을 한 번만 더합니다. `cells_4w`가 없거나 `mentions` 합이 이번 주 언급보다 작으면 추정하지 않고 비워 둡니다.

질문은 `config/resolutions.json`에 있고 한 번 수집에 7건을 씁니다. 3일 동안 할 일은 직접 정한 문구입니다.

## 무료로 배포하기

| 하는 일 | 서비스 | 요금제 |
| --- | --- | --- |
| 화면과 서버 | Vercel | Hobby |
| DB | Supabase | Free |
| 주간 수집 | GitHub Actions | 공개 저장소 |

1. **Supabase**: 새 프로젝트를 만들고(지역은 Seoul) SQL Editor에 `supabase/schema.sql`을 붙여 넣어 실행합니다. 프로젝트 주소와 비밀 키(`sb_secret_...`, 또는 예전 방식의 `service_role`)를 복사합니다.
2. **내 컴퓨터**: `.env.example`을 `.env.local`로 복사해 값을 채웁니다. `npm run collect -- --dry`로 추천을 먼저 보고, 괜찮으면 `npm run collect`로 저장합니다.
3. **GitHub**: 공개 저장소에 올리고 Settings > Secrets and variables > Actions에 `GENRANK_API_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`를 넣습니다. Actions 탭에서 collect를 한 번 실행해 봅니다.
4. **Vercel**: 저장소를 불러오고 환경변수 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`를 넣어 배포합니다. 주소가 정해지면 `SITE_URL`에 넣고 다시 배포합니다. `GENRANK_API_KEY`는 Vercel에 넣지 않아도 됩니다.

비밀 키 이름 앞에 `NEXT_PUBLIC_`을 붙이지 마세요. 붙이면 브라우저에 공개됩니다.

## 쓴 도구와 남의 자료

- 설계와 코드 작성에 Claude(Anthropic)를 썼습니다.
- Next.js, React, PGlite(테스트와 로컬 실행용), Vercel Web Analytics(방문 수)
- 글꼴: Do Hyeon, IBM Plex Sans KR (SIL Open Font License)
