create extension if not exists "pgcrypto";

create type application_type as enum ('lost', 'found');
create type application_status as enum ('pending_review', 'approved', 'matched', 'resolved', 'rejected', 'withdrawn');
create type match_status as enum ('potential', 'accepted', 'rejected', 'confirmed');

create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text,
  role text not null default 'user',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table applications (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  user_id uuid not null references users(id) on delete cascade,
  type application_type not null,
  item_name text not null,
  description text not null,
  location text not null,
  event_date timestamptz not null,
  identifying_details text,
  status application_status not null default 'pending_review',
  duplicate_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index applications_status_idx on applications(status);
create index applications_location_idx on applications(location);

insert into storage.buckets (id, name, public)
values ('seekly-images', 'seekly-images', false)
on conflict (id) do update
set name = excluded.name,
    public = false;
