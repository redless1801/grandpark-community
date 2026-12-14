create table if not exists public.grandpark_board (
    id smallint primary key check (id = 1),
    revision integer not null default 0 check (revision >= 0),
    snapshot jsonb check (snapshot is null or jsonb_typeof(snapshot) = 'object'),
    updated_at timestamptz not null default now()
);

alter table public.grandpark_board enable row level security;
revoke all on table public.grandpark_board from public, anon, authenticated;
grant select, update on table public.grandpark_board to service_role;

insert into public.grandpark_board (id) values (1) on conflict (id) do nothing;

create or replace function public.grandpark_board_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

create or replace trigger grandpark_board_updated_at before update on public.grandpark_board
for each row execute function public.grandpark_board_set_updated_at();

create table if not exists public.grandpark_board_history (
    revision integer primary key,
    snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
    author text not null default '',
    updated_at timestamptz not null
);
alter table public.grandpark_board_history enable row level security;
revoke all on table public.grandpark_board_history from public, anon, authenticated;
grant select, insert on table public.grandpark_board_history to service_role;

create or replace function public.grandpark_archive_board()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if old.snapshot is not null and new.revision <> old.revision then
        insert into public.grandpark_board_history (revision, snapshot, author, updated_at)
        values (old.revision, old.snapshot, coalesce(old.snapshot->>'_board_author', ''), old.updated_at)
        on conflict (revision) do nothing;
    end if;
    return new;
end;
$$;

create or replace trigger grandpark_board_archive before update on public.grandpark_board
for each row execute function public.grandpark_archive_board();
