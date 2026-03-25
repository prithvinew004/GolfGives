-- ============================================================
-- MIGRATION: Draw Results table for monthly draw engine
-- Run this AFTER supabase-migration-scores-draws.sql
-- ============================================================

-- Store the 5 generated numbers + execution metadata per draw
create table public.draw_results (
  id uuid default gen_random_uuid() primary key,
  draw_id uuid references public.draws(id) on delete cascade not null unique,
  winning_numbers int[] not null check (array_length(winning_numbers, 1) = 5),
  total_participants int default 0,
  five_match_count int default 0,
  four_match_count int default 0,
  three_match_count int default 0,
  executed_at timestamptz default now(),
  created_at timestamptz default now()
);

alter table public.draw_results enable row level security;

create policy "Draw results are viewable by everyone"
  on public.draw_results for select using (true);

create policy "Admins can manage draw results"
  on public.draw_results for all using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Add match_count + matched_numbers to winners for transparency
alter table public.winners
  add column if not exists match_count int check (match_count >= 0 and match_count <= 5),
  add column if not exists matched_numbers int[],
  add column if not exists tier text check (tier in ('five_match', 'four_match', 'three_match'));

-- RPC: atomically increment a charity's total_raised
create or replace function public.increment_charity_total(cid uuid, amount numeric)
returns void as $$
begin
  update public.charities
  set total_raised = total_raised + amount
  where id = cid;
end;
$$ language plpgsql security definer;
