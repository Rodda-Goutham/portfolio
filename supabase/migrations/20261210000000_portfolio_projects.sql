create table if not exists public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  title varchar(100) not null,
  category varchar(80) not null,
  description varchar(1200) not null,
  highlights text[] not null default '{}'::text[],
  website_url text not null default '',
  image_url text not null default '',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists portfolio_projects_published_updated_idx
  on public.portfolio_projects (is_published, updated_at desc);

alter table public.portfolio_projects enable row level security;
revoke all on table public.portfolio_projects from anon, authenticated;
grant all on table public.portfolio_projects to service_role;
