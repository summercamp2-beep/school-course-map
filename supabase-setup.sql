-- 台灣資訊教育發展協會｜國小地圖雲端資料庫（Supabase / PostgreSQL）
-- 請在 Supabase Dashboard → SQL Editor 執行；RLS 預設拒絕匿名讀寫。
create table if not exists public.school_map_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','editor','viewer')),
  added_at timestamptz not null default now()
);
create table if not exists public.school_map_records (
  school_key text primary key,
  status text not null check (status in ('尚未聯繫','已聯繫','洽談中','試辦中','已合作','暫緩')),
  notes jsonb not null default '[]'::jsonb check (jsonb_typeof(notes) = 'array'),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
create index if not exists school_map_records_updated_at_idx on public.school_map_records(updated_at desc);
alter table public.school_map_members enable row level security;
alter table public.school_map_records enable row level security;

-- SECURITY DEFINER 避免 members 的 RLS 政策遞迴查自己；只能回傳「登入者自己的角色」。
create or replace function public.school_map_my_role()
returns text
language sql
stable
security definer
set search_path=''
as $$
  select role from public.school_map_members
  where user_id = (select auth.uid())
  limit 1
$$;
revoke all on function public.school_map_my_role() from public, anon;
grant execute on function public.school_map_my_role() to authenticated;

drop policy if exists "school_map_members_select" on public.school_map_members;
create policy "school_map_members_select" on public.school_map_members
for select to authenticated using (
  user_id = (select auth.uid()) or public.school_map_my_role() = 'admin'
);
drop policy if exists "school_map_members_admin_insert" on public.school_map_members;
create policy "school_map_members_admin_insert" on public.school_map_members
for insert to authenticated with check(public.school_map_my_role() = 'admin');
drop policy if exists "school_map_members_admin_update" on public.school_map_members;
create policy "school_map_members_admin_update" on public.school_map_members
for update to authenticated using(public.school_map_my_role() = 'admin')
with check(public.school_map_my_role() = 'admin');
drop policy if exists "school_map_members_admin_delete" on public.school_map_members;
create policy "school_map_members_admin_delete" on public.school_map_members
for delete to authenticated using(public.school_map_my_role() = 'admin');

drop policy if exists "school_map_records_read" on public.school_map_records;
create policy "school_map_records_read" on public.school_map_records
for select to authenticated using (
  public.school_map_my_role() in ('admin','editor','viewer')
);
drop policy if exists "school_map_records_insert" on public.school_map_records;
create policy "school_map_records_insert" on public.school_map_records
for insert to authenticated with check (
  public.school_map_my_role() in ('admin','editor')
  and updated_by = (select auth.uid())
);
drop policy if exists "school_map_records_update" on public.school_map_records;
create policy "school_map_records_update" on public.school_map_records
for update to authenticated using (
  public.school_map_my_role() in ('admin','editor')
) with check (
  public.school_map_my_role() in ('admin','editor')
  and updated_by = (select auth.uid())
);

revoke all on public.school_map_members,public.school_map_records from anon;
grant select,insert,update,delete on public.school_map_members to authenticated;
grant select,insert,update on public.school_map_records to authenticated;

-- 先用 Supabase → Authentication → Users 建立/邀請協會第一個管理員，
-- 再到 SQL Editor 執行下列語句（將 EMAIL 換成該管理員實際 email）：
-- insert into public.school_map_members(user_id,role)
-- select id,'admin' from auth.users where email='EMAIL'
-- on conflict(user_id) do update set role='admin';
--
-- 其他協會同仁：邀請 Auth 帳號後，由管理員在 SQL Editor 加入：
-- insert into public.school_map_members(user_id,role)
-- select id,'editor' from auth.users where email='COLLEAGUE_EMAIL'
-- on conflict(user_id) do update set role='editor';
-- 只讀權限：角色改為 viewer；請勿在公開 GitHub 填寫同仁帳號。
