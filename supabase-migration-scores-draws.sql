-- ============================================================
-- MIGRATION: Scores, Draws, Winners + Profile/Charity updates
-- Run this AFTER the initial supabase-schema.sql
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- 1. ALTER profiles: charity selection + donation percentage
-- ────────────────────────────────────────────────────────────
alter table public.profiles
  add column if not exists selected_charity_id uuid references public.charities(id) on delete set null,
  add column if not exists donation_percentage int default 10
    check (donation_percentage >= 1 and donation_percentage <= 100);

-- ────────────────────────────────────────────────────────────
-- 2. ALTER charities: active flag + website
-- ────────────────────────────────────────────────────────────
alter table public.charities
  add column if not exists website_url text,
  add column if not exists is_active boolean default true;

-- ────────────────────────────────────────────────────────────
-- 3. SCORES — range 1-45, only latest 5 kept per user
-- ────────────────────────────────────────────────────────────
create table public.scores (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  score int not null check (score >= 1 and score <= 45),
  played_at timestamptz default now() not null,
  course_name text,
  notes text,
  created_at timestamptz default now()
);

create index idx_scores_user_played on public.scores (user_id, played_at desc);

alter table public.scores enable row level security;

create policy "Users can view own scores"
  on public.scores for select using (auth.uid() = user_id);

create policy "Users can insert own scores"
  on public.scores for insert with check (auth.uid() = user_id);

create policy "Users can delete own scores"
  on public.scores for delete using (auth.uid() = user_id);

-- Trigger: auto-prune to keep only latest 5 scores per user
create or replace function public.prune_old_scores()
returns trigger as $$
begin
  delete from public.scores
  where id in (
    select id from public.scores
    where user_id = NEW.user_id
    order by played_at desc
    offset 5
  );
  return NEW;
end;
$$ language plpgsql security definer;

create trigger trg_prune_scores
  after insert on public.scores
  for each row execute function public.prune_old_scores();

-- ────────────────────────────────────────────────────────────
-- 4. DRAWS — lottery/raffle events
-- ────────────────────────────────────────────────────────────
create table public.draws (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  draw_date timestamptz not null,
  status text check (status in ('upcoming', 'open', 'closed', 'completed')) default 'upcoming',
  prize_description text,
  prize_value numeric default 0,
  max_entries int,
  entry_fee numeric default 0 check (entry_fee >= 0),
  charity_id uuid references public.charities(id),
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

create index idx_draws_status on public.draws (status, draw_date);

alter table public.draws enable row level security;

create policy "Draws are viewable by everyone"
  on public.draws for select using (true);

create policy "Admins can manage draws"
  on public.draws for all using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Draw entries (who entered which draw)
create table public.draw_entries (
  id uuid default gen_random_uuid() primary key,
  draw_id uuid references public.draws(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  entry_number int not null,
  created_at timestamptz default now(),
  unique(draw_id, user_id)
);

alter table public.draw_entries enable row level security;

create policy "Users can view own entries"
  on public.draw_entries for select using (auth.uid() = user_id);

create policy "Users can enter draws"
  on public.draw_entries for insert with check (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────
-- 5. WINNERS — draw results
-- ────────────────────────────────────────────────────────────
create table public.winners (
  id uuid default gen_random_uuid() primary key,
  draw_id uuid references public.draws(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  prize_amount numeric default 0,
  charity_donation numeric default 0,
  position int default 1 check (position >= 1),
  claimed boolean default false,
  claimed_at timestamptz,
  created_at timestamptz default now(),
  unique(draw_id, position)
);

create index idx_winners_user on public.winners (user_id);

alter table public.winners enable row level security;

create policy "Winners are viewable by everyone"
  on public.winners for select using (true);

create policy "Admins can manage winners"
  on public.winners for all using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- ────────────────────────────────────────────────────────────
-- 6. HELPER VIEWS
-- ────────────────────────────────────────────────────────────

-- User's latest 5 scores with average
create or replace view public.user_score_summary as
select
  user_id,
  count(*)::int as total_scores,
  round(avg(score), 1) as avg_score,
  min(score) as best_score,
  max(score) as worst_score,
  array_agg(score order by played_at desc) as recent_scores
from public.scores
group by user_id;

-- Draw leaderboard: winners + charity impact
create or replace view public.draw_leaderboard as
select
  w.user_id,
  p.full_name,
  count(w.id)::int as total_wins,
  coalesce(sum(w.prize_amount), 0) as total_prize,
  coalesce(sum(w.charity_donation), 0) as total_donated
from public.winners w
join public.profiles p on p.id = w.user_id
group by w.user_id, p.full_name
order by total_wins desc;
