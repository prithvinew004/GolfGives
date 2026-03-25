-- Run this in your Supabase SQL Editor to set up the database

-- Profiles (extends Supabase auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  avatar_url text,
  role text check (role in ('member', 'admin', 'organizer')) default 'member',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Charities
create table public.charities (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  logo_url text,
  total_raised numeric default 0,
  created_at timestamptz default now()
);

alter table public.charities enable row level security;
create policy "Charities are viewable by everyone" on public.charities for select using (true);

-- Events
create table public.events (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  date timestamptz not null,
  location text not null,
  image_url text,
  max_participants int not null,
  current_participants int default 0,
  charity_id uuid references public.charities(id),
  created_at timestamptz default now()
);

alter table public.events enable row level security;
create policy "Events are viewable by everyone" on public.events for select using (true);

-- Event Registrations
create table public.event_registrations (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  event_id uuid references public.events(id) on delete cascade,
  created_at timestamptz default now(),
  unique(user_id, event_id)
);

alter table public.event_registrations enable row level security;
create policy "Users can view own registrations" on public.event_registrations for select using (auth.uid() = user_id);
create policy "Users can register for events" on public.event_registrations for insert with check (auth.uid() = user_id);

-- Subscriptions
create table public.subscriptions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade unique,
  plan text check (plan in ('birdie', 'eagle', 'albatross')) not null,
  status text check (status in ('active', 'cancelled', 'past_due')) default 'active',
  current_period_end timestamptz not null,
  created_at timestamptz default now()
);

alter table public.subscriptions enable row level security;
create policy "Users can view own subscription" on public.subscriptions for select using (auth.uid() = user_id);

-- Donations
create table public.donations (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  charity_id uuid references public.charities(id),
  amount numeric not null check (amount > 0),
  message text,
  created_at timestamptz default now()
);

alter table public.donations enable row level security;
create policy "Users can view own donations" on public.donations for select using (auth.uid() = user_id);
create policy "Users can create donations" on public.donations for insert with check (auth.uid() = user_id);
