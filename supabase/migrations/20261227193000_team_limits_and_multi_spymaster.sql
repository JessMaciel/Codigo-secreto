-- Atualiza `update_player_role` para suportar:
--   1) `teamPlayerLimit` opcional (null = equipes livres sem limite)
--   2) `allowMultipleSpymasters` opcional (false = 1 Espião Mestre por equipe)
create or replace function public.update_player_role(
  p_code text,
  p_player_id text,
  p_team text,
  p_role text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_state jsonb;
  v_players jsonb;
  v_status text;
  v_mode text;
  v_current_player jsonb;
  v_other_spymaster boolean;
  v_allow_multi_spy boolean;
  v_team_limit integer;
  v_team_count integer;
begin
  select state into v_state
  from public.rooms
  where code = v_code
  for update;

  if v_state is null then
    raise exception 'Sala não encontrada.';
  end if;

  v_status := v_state ->> 'status';
  v_mode := v_state -> 'settings' ->> 'mode';
  v_allow_multi_spy := coalesce((v_state -> 'settings' ->> 'allowMultipleSpymasters')::boolean, false);
  v_team_limit := nullif(v_state -> 'settings' ->> 'teamPlayerLimit', '')::integer;
  v_players := coalesce(v_state -> 'players', '[]'::jsonb);

  if p_team = 'green' and v_mode <> '3teams' then
    raise exception 'Equipe Verde só existe no modo 3 equipes.';
  end if;

  select elem into v_current_player
  from jsonb_array_elements(v_players) elem
  where elem ->> 'id' = p_player_id
  limit 1;

  if v_current_player is null then
    raise exception 'Jogador não encontrado na sala.';
  end if;

  if v_status = 'playing' and p_role = 'spymaster' then
    if (v_current_player ->> 'role') = 'operative' then
      raise exception 'Você não pode trocar de Operativo para Espião Mestre durante uma partida em andamento.';
    end if;
  end if;

  if p_team is not null and v_team_limit is not null then
    select count(*) into v_team_count
    from jsonb_array_elements(v_players) elem
    where elem ->> 'team' = p_team
      and elem ->> 'id' <> p_player_id;

    if v_team_count >= v_team_limit then
      raise exception 'Esta equipe já atingiu o limite de % jogadores.', v_team_limit;
    end if;
  end if;

  if p_role = 'spymaster' and p_team is not null and not v_allow_multi_spy then
    select exists(
      select 1 from jsonb_array_elements(v_players) elem
      where elem ->> 'team' = p_team
        and elem ->> 'role' = 'spymaster'
        and elem ->> 'id' <> p_player_id
    ) into v_other_spymaster;

    if v_other_spymaster then
      raise exception 'Esta equipe já possui um Espião Mestre.';
    end if;
  end if;

  select jsonb_agg(
    case
      when elem ->> 'id' = p_player_id
        then elem || jsonb_build_object('team', p_team, 'role', p_role)
      else elem
    end
  ) into v_players
  from jsonb_array_elements(v_players) elem;

  v_state := jsonb_set(v_state, '{players}', v_players);
  v_state := jsonb_set(v_state, '{updatedAt}', to_jsonb(now()));

  update public.rooms
  set state = v_state, updated_at = now()
  where code = v_code;

  return v_state;
end;
$$;
