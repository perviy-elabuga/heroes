-- Свеча памяти: общий счётчик отметок.
-- Выполнить один раз в Supabase Dashboard -> SQL Editor.

create table if not exists public.memory_dedications (
    id bigint generated always as identity primary key,
    visitor_id uuid not null unique,
    created_at timestamptz not null default now()
);

alter table public.memory_dedications enable row level security;

-- Клиент не получает прямого доступа к таблице.
revoke all on table public.memory_dedications from anon, authenticated;

create or replace function public.memory_dedication_count()
returns bigint
language sql
security definer
set search_path = ''
as $$
    select count(*)::bigint from public.memory_dedications;
$$;

drop function if exists public.dedicate_memory(uuid);

create or replace function public.dedicate_memory(p_visitor_id uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
    total bigint;
begin
    insert into public.memory_dedications (visitor_id)
    values (p_visitor_id)
    on conflict (visitor_id) do nothing;

    select count(*)::bigint into total
    from public.memory_dedications;

    return total;
end;
$$;

revoke all on function public.memory_dedication_count() from public;
revoke all on function public.dedicate_memory(uuid) from public;
grant execute on function public.memory_dedication_count() to anon, authenticated;
grant execute on function public.dedicate_memory(uuid) to anon, authenticated;
