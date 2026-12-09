-- TASKLINK DATABASE SETUP (chạy toàn bộ trong Supabase > SQL Editor)
create extension if not exists pgcrypto;

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 80),
  platform text not null check (platform in ('youtube','telegram','tiktok','other')),
  target_url text not null check (target_url ~ '^https?://'),
  description text not null default '' check (char_length(description) <= 300),
  clicks bigint not null default 0 check (clicks >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.campaigns enable row level security;

drop policy if exists "Public can view active campaigns" on public.campaigns;
create policy "Public can view active campaigns"
on public.campaigns for select using (is_active = true or auth.uid() = owner_id);

drop policy if exists "Users create own campaigns" on public.campaigns;
create policy "Users create own campaigns"
on public.campaigns for insert to authenticated
with check (auth.uid() = owner_id);

drop policy if exists "Owners delete own campaigns" on public.campaigns;
create policy "Owners delete own campaigns"
on public.campaigns for delete to authenticated
using (auth.uid() = owner_id);

-- Lượt mở chỉ tăng qua hàm này; người xem không được sửa trực tiếp cột clicks.
create or replace function public.increment_campaign_click(campaign_id uuid)
returns void language sql security definer
set search_path = public
as $$
  update public.campaigns
  set clicks = clicks + 1
  where id = $1 and is_active = true;
$$;

revoke all on function public.increment_campaign_click(uuid) from public;
grant execute on function public.increment_campaign_click(uuid) to anon, authenticated;

grant select, insert, delete on public.campaigns to anon, authenticated;
revoke update on public.campaigns from anon, authenticated;

create index if not exists campaigns_created_at_idx on public.campaigns(created_at desc);
create index if not exists campaigns_owner_id_idx on public.campaigns(owner_id);
