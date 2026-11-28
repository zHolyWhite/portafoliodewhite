create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  category text not null default '' check (char_length(category) <= 40),
  description text not null default '' check (char_length(description) <= 600),
  technologies text[] not null default '{}',
  href text check (href is null or href ~* '^https?://'),
  image_url text,
  position integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_position_idx on public.projects (position);

alter table public.projects enable row level security;

drop policy if exists "projects_public_read" on public.projects;
create policy "projects_public_read" on public.projects
  for select using (published or public.is_admin());

drop policy if exists "projects_admin_insert" on public.projects;
create policy "projects_admin_insert" on public.projects
  for insert to authenticated with check (public.is_admin());

drop policy if exists "projects_admin_update" on public.projects;
create policy "projects_admin_update" on public.projects
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "projects_admin_delete" on public.projects;
create policy "projects_admin_delete" on public.projects
  for delete to authenticated using (public.is_admin());

create or replace function public.touch_project()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_touch on public.projects;
create trigger projects_touch
  before update on public.projects
  for each row execute function public.touch_project();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'projects',
  'projects',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

drop policy if exists "projects_images_read" on storage.objects;
create policy "projects_images_read" on storage.objects
  for select using (bucket_id = 'projects');

drop policy if exists "projects_images_insert" on storage.objects;
create policy "projects_images_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'projects' and public.is_admin());

drop policy if exists "projects_images_update" on storage.objects;
create policy "projects_images_update" on storage.objects
  for update to authenticated using (bucket_id = 'projects' and public.is_admin());

drop policy if exists "projects_images_delete" on storage.objects;
create policy "projects_images_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'projects' and public.is_admin());
