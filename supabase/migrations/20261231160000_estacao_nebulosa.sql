-- =========================================================
-- Estação Nebulosa — RPCs dedicadas na tabela `public.rooms`
-- Sem alterar tabelas ou RPCs de Código Secreto e Alameda Colonial
-- =========================================================

create or replace function public.create_nebulosa_room(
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
    'gameType', 'estacao-nebulosa',
    'version', coalesce((p_state ->> 'version')::integer, 1),
    'updatedAt', now()
  );

  insert into public.rooms (code, game_type, state, updated_at)
  values (v_code, 'estacao-nebulosa', v_state, now());

  return v_state;
end;
$$;

create or replace function public.update_nebulosa_state(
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

  if coalesce(v_game_type, 'codigo-secreto') <> 'estacao-nebulosa' then
    raise exception 'Esta sala pertence a outro jogo.';
  end if;

  v_cur_version := coalesce((v_existing ->> 'version')::integer, 1);
  if p_expected_version is not null and v_cur_version <> p_expected_version then
    return v_existing;
  end if;

  v_next_state := p_state || jsonb_build_object(
    'code', v_code,
    'gameType', 'estacao-nebulosa',
    'version', v_cur_version + 1,
    'updatedAt', now()
  );

  update public.rooms
  set state = v_next_state, updated_at = now()
  where code = v_code;

  return v_next_state;
end;
$$;

grant execute on function public.create_nebulosa_room(text, jsonb) to anon, authenticated;
grant execute on function public.update_nebulosa_state(text, jsonb, integer) to anon, authenticated;
