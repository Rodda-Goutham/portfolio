create table if not exists public.client_reviews (
  id uuid primary key default gen_random_uuid(),
  client_name varchar(80) not null,
  business varchar(100) not null default '',
  rating smallint not null check (rating between 1 and 5),
  statement varchar(1200) not null,
  image_path text not null,
  publication_consent boolean not null check (publication_consent),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

alter table public.client_reviews enable row level security;
revoke all on table public.client_reviews from anon, authenticated;
grant all on table public.client_reviews to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'client-reviews',
  'client-reviews',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = 2097152,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
