-- 작심삼일권 DB. Supabase SQL Editor에 통째로 붙여 넣고 한 번 실행한다. 다시 실행해도 된다.
-- 테이블은 브라우저에서 읽거나 쓸 수 없고, 서버가 아래 함수로만 다룬다.

create table if not exists picks (
  id            bigint generated always as identity primary key,
  resolution    text not null check (resolution in ('move', 'money', 'lang', 'read')),
  entity_id     text not null,
  slug          text not null,
  name          text not null,
  week_start    date not null,
  position      int  not null,
  ai_count      int  not null,
  ai_total      int  not null,
  question_slug text not null,
  question_text text not null,
  quote         text,
  quote_ai      text,
  listed        boolean not null default true,  -- 이번 목록에 있는가. 빠진 추천도 쓰던 표를 위해 남긴다
  unique (resolution, entity_id)
);
alter table picks add column if not exists listed boolean not null default true;
alter table picks add column if not exists trials_4w int;       -- 4주 동안 물은 횟수
alter table picks add column if not exists mentions_4w int;     -- 그 가운데 이 추천이 나온 횟수
alter table picks add column if not exists week_mentions int;   -- 이번 주 답변 중 이 추천을 말한 수
alter table picks add column if not exists questions jsonb;     -- 집계에 쓴 질문 [{slug, text}]

create table if not exists journeys (
  token      text primary key default replace(gen_random_uuid()::text, '-', ''),
  share_id   text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  resolution text not null,
  created_at timestamptz not null default now()
);

create table if not exists tickets (
  id         bigint generated always as identity primary key,
  token      text not null references journeys (token) on delete cascade,
  seq        int  not null,
  pick_id    bigint not null references picks (id),
  start_date date not null,
  punches    int  not null default 0 check (punches between 0 and 7),  -- 1일차=1, 2일차=2, 3일차=4
  outcome    text check (outcome in ('extend', 'switch')),
  unique (token, seq)
);
create index if not exists tickets_pick_idx on tickets (pick_id);

-- 발급 남용 방지. 그날의 IP 해시와 횟수만 두고 다음 날 지운다.
create table if not exists start_log (
  day     date not null,
  ip_hash text not null,
  n       int  not null default 1,
  primary key (day, ip_hash)
);

alter table picks     enable row level security;
alter table journeys  enable row level security;
alter table tickets   enable row level security;
alter table start_log enable row level security;

-- 한국 날짜. app.today 는 테스트에서만 쓴다.
create or replace function today_kst() returns date language sql stable
set search_path = public as $$
  select coalesce(nullif(current_setting('app.today', true), '')::date,
                  (now() at time zone 'Asia/Seoul')::date)
$$;

create or replace function pick_json(p picks) returns jsonb language sql stable
set search_path = public as $$
  select to_jsonb(p) - 'entity_id' - 'listed'
$$;

-- 수집기가 한 주 치를 저장한다.
create or replace function save_picks(p_rows jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update picks set listed = false
  where resolution in (select x->>'resolution' from jsonb_array_elements(p_rows) x);
  insert into picks (resolution, entity_id, slug, name, week_start, position, ai_count, ai_total,
                     question_slug, question_text, quote, quote_ai,
                     trials_4w, mentions_4w, week_mentions, questions)
  select r.resolution, r.entity_id, r.slug, r.name, r.week_start, r.position, r.ai_count, r.ai_total,
         r.question_slug, r.question_text, r.quote, r.quote_ai,
         r.trials_4w, r.mentions_4w, r.week_mentions, r.questions
  from jsonb_populate_recordset(null::picks, p_rows) r
  on conflict (resolution, entity_id) do update set
    slug = excluded.slug, name = excluded.name, week_start = excluded.week_start,
    position = excluded.position, ai_count = excluded.ai_count, ai_total = excluded.ai_total,
    question_slug = excluded.question_slug, question_text = excluded.question_text,
    quote = excluded.quote, quote_ai = excluded.quote_ai,
    trials_4w = excluded.trials_4w, mentions_4w = excluded.mentions_4w,
    week_mentions = excluded.week_mentions, questions = excluded.questions, listed = true;
  get diagnostics n = row_count;
  return n;
end $$;

-- 결심마다 가장 최근에 받은 목록만
create or replace function list_picks() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(pick_json(p) order by p.resolution, p.position), '[]')
  from picks p where p.listed
$$;

create or replace function get_pick(p_id bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select pick_json(p) from picks p where p.id = p_id
$$;

create or replace function get_journey(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'share_id', j.share_id, 'resolution', j.resolution, 'today', today_kst(),
    'tickets', (select jsonb_agg(jsonb_build_object(
                  'seq', t.seq, 'start_date', t.start_date, 'punches', t.punches,
                  'outcome', t.outcome, 'pick', pick_json(p)) order by t.seq)
                from tickets t join picks p on p.id = t.pick_id where t.token = j.token))
  from journeys j where j.token = p_token
$$;

-- 공유 화면용. 토큰은 내보내지 않는다.
create or replace function get_share(p_share text) returns jsonb
language sql stable security definer set search_path = public as $$
  select get_journey(j.token) from journeys j where j.share_id = p_share
$$;

create or replace function start_journey(p_resolution text, p_pick_id bigint, p_ip_hash text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_token text; v_n int; v_day date := today_kst();
begin
  if not exists (select 1 from picks where id = p_pick_id and resolution = p_resolution) then
    raise exception 'bad_pick';
  end if;
  delete from start_log where day < v_day;
  insert into start_log (day, ip_hash) values (v_day, p_ip_hash)
    on conflict (day, ip_hash) do update set n = start_log.n + 1 returning n into v_n;
  if v_n > 30 then raise exception 'too_many'; end if;

  insert into journeys (resolution) values (p_resolution) returning token into v_token;
  insert into tickets (token, seq, pick_id, start_date) values (v_token, 1, p_pick_id, v_day);
  return jsonb_build_object('token', v_token);
end $$;

-- 오늘 칸에 구멍을 낸다. 여러 번 눌러도 결과가 같다.
create or replace function punch(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  update tickets t set punches = t.punches | (1 << (today_kst() - t.start_date))
  where t.token = p_token and t.outcome is null
    and t.seq = (select max(seq) from tickets where token = p_token)
    and today_kst() - t.start_date between 0 and 2;
  return get_journey(p_token);
end $$;

-- 3일차를 찍었거나 3일이 지난 표를 연장하거나 갈아탄다.
create or replace function decide(p_token text, p_action text, p_pick_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare j journeys; t tickets; v_day int; v_pick bigint;
begin
  select * into j from journeys where token = p_token for update;  -- 동시에 두 번 눌러도 한 장만
  if not found then return null; end if;
  select * into t from tickets where token = p_token order by seq desc limit 1;
  v_day := today_kst() - t.start_date + 1;
  if not (v_day > 3 or (v_day = 3 and t.punches & 4 = 4)) then return get_journey(p_token); end if;

  if p_action = 'extend' then v_pick := t.pick_id;
  elsif p_action = 'switch' and p_pick_id is distinct from t.pick_id
    and exists (select 1 from picks where id = p_pick_id and resolution = j.resolution)
    then v_pick := p_pick_id;
  else raise exception 'bad_pick';
  end if;

  update tickets set outcome = p_action where id = t.id;
  insert into tickets (token, seq, pick_id, start_date)
  values (p_token, t.seq + 1, v_pick, greatest(today_kst(), t.start_date + 3));
  return get_journey(p_token);
end $$;

-- 연장률. 한 번이라도 찍은 표만 세고, 3일이 끝난 뒤 이틀 안에 정하지 않으면 그만둔 것으로 본다.
-- 표본이 p_min 장보다 적으면 비율 대신 null 을 준다.
create or replace function board(p_min int) returns jsonb
language sql stable security definer set search_path = public as $$
  with used as (
    select t.*, p.resolution, p.name, today_kst() - t.start_date + 1 as day
    from tickets t join picks p on p.id = t.pick_id where t.punches > 0
  ), done as (
    select *, coalesce(outcome = 'extend', false)::int as kept from used where outcome is not null or day > 5
  )
  select jsonb_build_object(
    'active', (select count(*) from used where outcome is null and day <= 5),
    'issued', (select count(*) from used),
    'resolutions', coalesce((select jsonb_agg(x) from (
        select resolution, count(*) as ended,
               case when count(*) >= p_min then round(100.0 * sum(kept) / count(*)) end as rate
        from done group by resolution order by resolution) x), '[]'),
    'picks', coalesce((select jsonb_agg(x) from (
        select pick_id, resolution, name, count(*) as ended,
               round(100.0 * sum(kept) / count(*)) as rate
        from done group by pick_id, resolution, name having count(*) >= p_min
        order by rate desc, ended desc) x), '[]'))
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'today_kst()', 'pick_json(picks)', 'save_picks(jsonb)', 'list_picks()', 'get_pick(bigint)',
    'get_journey(text)', 'get_share(text)', 'start_journey(text,bigint,text)', 'punch(text)',
    'decide(text,text,bigint)', 'board(int)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- Supabase API가 새 함수를 바로 알아보게 한다.
notify pgrst, 'reload schema';
