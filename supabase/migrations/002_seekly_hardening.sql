-- Safe incremental hardening migration. It does not delete or reset records.
create extension if not exists pgcrypto;

alter table if exists application_images
  add column if not exists is_public boolean not null default false;

alter table if exists conversation_participants
  add column if not exists role text;

create or replace view seekly_public_applications as
select
  a.id,
  a.public_id,
  a.type,
  a.item_name,
  a.description,
  c.name as category,
  a.public_location_name as location_name,
  a.event_date,
  a.created_at,
  (
    select ai.storage_path
    from application_images ai
    where ai.application_id = a.id
      and ai.is_public = true
    order by ai.created_at asc
    limit 1
  ) as public_reference_image_path
from applications a
left join categories c on c.id = a.category_id
where a.status = 'approved';

revoke all on seekly_public_applications from public, anon, authenticated;
grant select on seekly_public_applications to service_role;

alter table if exists applications enable row level security;
alter table if exists "user" enable row level security;
alter table if exists session enable row level security;
alter table if exists account enable row level security;
alter table if exists verification enable row level security;
alter table if exists application_images enable row level security;
alter table if exists application_status_history enable row level security;
alter table if exists matches enable row level security;
alter table if exists match_history enable row level security;
alter table if exists conversations enable row level security;
alter table if exists conversation_participants enable row level security;
alter table if exists messages enable row level security;
alter table if exists notifications enable row level security;
alter table if exists profiles enable row level security;
alter table if exists reports enable row level security;
alter table if exists fraud_flags enable row level security;
alter table if exists fraud_evidence enable row level security;
alter table if exists admin_audit_logs enable row level security;

insert into storage.buckets (id, name, public)
values ('seekly-images', 'seekly-images', false)
on conflict (id) do update set name = excluded.name, public = false;
