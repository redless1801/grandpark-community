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

drop trigger if exists grandpark_board_updated_at on public.grandpark_board;
create trigger grandpark_board_updated_at before update on public.grandpark_board
for each row execute function public.grandpark_board_set_updated_at();
