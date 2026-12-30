-- 사용 지표. Supabase SQL Editor에 붙여 넣고 실행하면 끊은 날(한국 날짜)마다 한 줄씩 나온다. 읽기만 한다.
-- 방문 수는 Vercel 대시보드의 Analytics 탭에서 본다. 여기 숫자는 사람이 아니라 표를 센 것이다.
with t as (
  select t.*, (j.created_at at time zone 'Asia/Seoul')::date as issued_on
  from tickets t join journeys j on j.token = t.token
)
select
  issued_on                                        as "처음 끊은 날",
  count(distinct token)                            as "표 묶음",
  count(*)                                         as "표(연장·갈아타기 포함)",
  count(*) filter (where punches > 0)              as "한 칸 이상",
  count(*) filter (where punches = 7)              as "세 칸 모두",
  count(*) filter (where outcome = 'extend')       as "연장",
  count(*) filter (where outcome = 'switch')       as "갈아타기"
from t
group by issued_on
order by issued_on desc;
