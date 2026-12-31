-- =========================================================
-- Hub Multi-Jogos: suporte a `game_type` ('codigo-secreto' | 'alameda-colonial')
-- Mantém 100% de compatibilidade com salas antigas do Código Secreto
-- =========================================================

alter table public.rooms
  add column if not exists game_type text not null default 'codigo-secreto';

create index if not exists idx_rooms_game_type
  on public.rooms (game_type);

-- Retorna tipo do jogo + estado da sala para roteamento automático por ?sala=CODIGO
create or replace function public.get_room_info(
  p_code text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_row record;
begin
  select code, game_type, state
  into v_row
  from public.rooms
  where code = v_code;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'code', v_row.code,
    'gameType', coalesce(v_row.game_type, 'codigo-secreto'),
    'state', v_row.state
  );
end;
$$;

-- Cria uma nova sala para Alameda Colonial
create or replace function public.create_alameda_room(
  p_code text,
  p_state jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_state jsonb;
begin
  v_state := p_state || jsonb_build_object(
    'code', v_code,
    'gameType', 'alameda-colonial',
    'version', coalesce((p_state ->> 'version')::integer, 1),
    'updatedAt', now()
  );

  insert into public.rooms (code, game_type, state, created_at, updated_at)
  values (v_code, 'alameda-colonial', v_state, now(), now());

  return v_state;
end;
$$;

-- Atualiza o estado de uma sala de Alameda Colonial com controle de concorrência (for update)
create or replace function public.update_alameda_state(
  p_code text,
  p_state jsonb,
  p_expected_version integer default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_existing jsonb;
  v_game_type text;
  v_cur_version integer;
  v_next_state jsonb;
begin
  select state, game_type
  into v_existing, v_game_type
  from public.rooms
  where code = v_code
  for update;

  if v_existing is null then
    raise exception 'Sala não encontrada.';
  end if;

  if coalesce(v_game_type, 'codigo-secreto') <> 'alameda-colonial' then
    raise exception 'Esta sala pertence a outro jogo.';
  end if;

  v_cur_version := coalesce((v_existing ->> 'version')::integer, 1);
  if p_expected_version is not null and v_cur_version <> p_expected_version then
    return v_existing;
  end if;

  v_next_state := p_state || jsonb_build_object(
    'code', v_code,
    'gameType', 'alameda-colonial',
    'version', v_cur_version + 1,
    'updatedAt', now()
  );

  update public.rooms
  set state = v_next_state, updated_at = now()
  where code = v_code;

  return v_next_state;
end;
$$;

grant execute on function public.get_room_info(text) to anon, authenticated;
grant execute on function public.create_alameda_room(text, jsonb) to anon, authenticated;
grant execute on function public.update_alameda_state(text, jsonb, integer) to anon, authenticated;
