-- ============================================================================
-- Migration: Timer sincronizado por turno (`turnEndsAt`, `timeout_turn`)
--            + Feed de última ação ao vivo (`lastAction`)
-- ============================================================================

create or replace function public._compute_turn_ends_at(
  p_preset text,
  p_phase text,
  p_turn_number integer
) returns text
language plpgsql
volatile
as $$
declare
  v_preset text := coalesce(nullif(p_preset, ''), 'normal');
  v_secs integer;
begin
  if v_preset = 'off' then
    return null;
  end if;

  if p_phase = 'operative' then
    v_secs := case when v_preset = 'fast' then 45 else 60 end;
  else
    if coalesce(p_turn_number, 0) <= 0 then
      v_secs := case when v_preset = 'fast' then 90 else 150 end;
    else
      v_secs := case when v_preset = 'fast' then 60 else 90 end;
    end if;
  end if;

  return to_char((now() + make_interval(secs => v_secs)) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
end;
$$;

create or replace function public.start_game(
  p_code text,
  p_host_id text,
  p_words jsonb,
  p_settings jsonb default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_state jsonb;
  v_settings jsonb;
  v_mode text;
  v_symmetric boolean;
  v_expected_size integer;
  v_turn_order text[];
  v_roles text[] := array[]::text[];
  v_key_map jsonb;
  v_remaining jsonb := '{}'::jsonb;
  v_round integer;
  v_players jsonb;
  v_turn_ends_at text;
begin
  select state into v_state
  from public.rooms
  where code = v_code
  for update;

  if v_state is null then
    raise exception 'Sala não encontrada.';
  end if;

  if v_state ->> 'hostId' <> p_host_id then
    raise exception 'Apenas o anfitrião pode iniciar a partida.';
  end if;

  v_settings := coalesce(p_settings, v_state -> 'settings');
  v_mode := v_settings ->> 'mode';
  v_symmetric := coalesce((v_settings ->> 'symmetric3Teams')::boolean, false);
  v_expected_size := case when v_mode = '3teams' then 36 else 25 end;

  if jsonb_array_length(p_words) <> v_expected_size then
    raise exception 'Quantidade de palavras inválida para o modo escolhido.';
  end if;

  if v_mode = '3teams' then
    select array_agg(t order by random()) into v_turn_order
    from unnest(array['red', 'blue', 'green']) as t;

    if v_symmetric then
      v_remaining := jsonb_build_object(
        v_turn_order[1], 9,
        v_turn_order[2], 9,
        v_turn_order[3], 9
      );
      v_roles := array_cat(v_roles, array_fill(v_turn_order[1], array[9]));
      v_roles := array_cat(v_roles, array_fill(v_turn_order[2], array[9]));
      v_roles := array_cat(v_roles, array_fill(v_turn_order[3], array[9]));
      v_roles := array_cat(v_roles, array_fill('neutral'::text, array[8]));
      v_roles := array_append(v_roles, 'assassin');
    else
      v_remaining := jsonb_build_object(
        v_turn_order[1], 10,
        v_turn_order[2], 9,
        v_turn_order[3], 9
      );
      v_roles := array_cat(v_roles, array_fill(v_turn_order[1], array[10]));
      v_roles := array_cat(v_roles, array_fill(v_turn_order[2], array[9]));
      v_roles := array_cat(v_roles, array_fill(v_turn_order[3], array[9]));
      v_roles := array_cat(v_roles, array_fill('neutral'::text, array[7]));
      v_roles := array_append(v_roles, 'assassin');
    end if;
  else
    select array_agg(t order by random()) into v_turn_order
    from unnest(array['red', 'blue']) as t;

    v_remaining := jsonb_build_object(
      v_turn_order[1], 9,
      v_turn_order[2], 8
    );
    v_roles := array_cat(v_roles, array_fill(v_turn_order[1], array[9]));
    v_roles := array_cat(v_roles, array_fill(v_turn_order[2], array[8]));
    v_roles := array_cat(v_roles, array_fill('neutral'::text, array[7]));
    v_roles := array_append(v_roles, 'assassin');
  end if;

  select jsonb_agg(r order by random()) into v_key_map
  from unnest(v_roles) as r;

  v_round := coalesce((v_state ->> 'roundNumber')::integer, 0) + 1;

  v_players := coalesce(v_state -> 'players', '[]'::jsonb);
  if v_mode = '2teams' then
    select jsonb_agg(
      case
        when elem ->> 'team' = 'green'
          then elem || jsonb_build_object('team', null, 'role', null)
        else elem
      end
    ) into v_players
    from jsonb_array_elements(v_players) elem;
  end if;

  insert into public.room_secrets(room_code, round_number, key_map, updated_at)
  values (v_code, v_round, v_key_map, now())
  on conflict (room_code) do update
    set round_number = excluded.round_number,
        key_map = excluded.key_map,
        updated_at = now();

  v_turn_ends_at := public._compute_turn_ends_at(v_settings ->> 'timerPreset', 'spymaster', 0);

  v_state := v_state || jsonb_build_object(
    'status', 'playing',
    'settings', v_settings,
    'players', v_players,
    'words', p_words,
    'revealed', '{}'::jsonb,
    'turnOrder', to_jsonb(v_turn_order),
    'currentTurnIndex', 0,
    'turnNumber', 0,
    'eliminatedTeams', '[]'::jsonb,
    'phase', 'spymaster',
    'currentClue', null,
    'guessesRemaining', null,
    'turnCardsRevealedCount', 0,
    'turnEndsAt', v_turn_ends_at,
    'lastAction', null,
    'hiddenBets', '[]'::jsonb,
    'clueHistory', '[]'::jsonb,
    'remainingCounts', v_remaining,
    'outcome', null,
    'fullKeyMap', null,
    'roundNumber', v_round,
    'updatedAt', now()
  );

  update public.rooms
  set state = v_state, updated_at = now()
  where code = v_code;

  return v_state;
end;
$$;

create or replace function public.submit_clue(
  p_code text,
  p_player_id text,
  p_word text,
  p_count integer default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_state jsonb;
  v_active_team text;
  v_player jsonb;
  v_clean_word text := upper(trim(p_word));
  v_clue jsonb;
  v_guesses jsonb;
  v_history jsonb;
  v_turn_num integer;
  v_turn_ends_at text;
  v_action jsonb;
begin
  select state into v_state
  from public.rooms
  where code = v_code
  for update;

  if v_state is null then
    raise exception 'Sala não encontrada.';
  end if;

  if v_state ->> 'status' <> 'playing' or v_state ->> 'phase' <> 'spymaster' then
    raise exception 'Não é o momento de enviar uma dica.';
  end if;

  v_active_team := (v_state -> 'turnOrder') ->> ((v_state ->> 'currentTurnIndex')::integer);

  select elem into v_player
  from jsonb_array_elements(coalesce(v_state -> 'players', '[]'::jsonb)) elem
  where elem ->> 'id' = p_player_id
  limit 1;

  if v_player is null or (v_player ->> 'role') <> 'spymaster' or (v_player ->> 'team') <> v_active_team then
    raise exception 'Apenas o Espião Mestre da equipe da vez pode enviar uma dica.';
  end if;

  if v_clean_word = '' or v_clean_word ~ '\s' then
    raise exception 'A dica deve ter apenas 1 palavra, sem espaços.';
  end if;

  if p_count is not null and (p_count < 0 or p_count > 9) then
    raise exception 'Número da dica inválido (use 0 a 9 ou ilimitado).';
  end if;

  v_clue := jsonb_build_object(
    'id', gen_random_uuid()::text,
    'team', v_active_team,
    'word', v_clean_word,
    'count', p_count,
    'givenBy', v_player ->> 'name',
    'spymasterId', p_player_id,
    'createdAt', now()
  );

  if p_count is null or p_count = 0 then
    v_guesses := 'null'::jsonb;
  else
    v_guesses := to_jsonb(p_count + 1);
  end if;

  v_turn_num := coalesce((v_state ->> 'turnNumber')::integer, 0);
  v_turn_ends_at := public._compute_turn_ends_at(v_state -> 'settings' ->> 'timerPreset', 'operative', v_turn_num);

  v_action := jsonb_build_object(
    'id', gen_random_uuid()::text,
    'type', 'clue_sent',
    'actorName', v_player ->> 'name',
    'actorTeam', v_active_team,
    'word', v_clean_word,
    'clueCount', p_count,
    'createdAt', now()
  );

  v_history := jsonb_build_array(v_clue) || coalesce(v_state -> 'clueHistory', '[]'::jsonb);

  v_state := v_state || jsonb_build_object(
    'phase', 'operative',
    'currentClue', v_clue,
    'guessesRemaining', v_guesses,
    'turnCardsRevealedCount', 0,
    'turnEndsAt', v_turn_ends_at,
    'lastAction', v_action,
    'clueHistory', v_history,
    'updatedAt', now()
  );

  update public.rooms
  set state = v_state, updated_at = now()
  where code = v_code;

  return v_state;
end;
$$;

create or replace function public.reveal_card(
  p_code text,
  p_player_id text,
  p_card_index integer
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_state jsonb;
  v_key_map jsonb;
  v_active_team text;
  v_player jsonb;
  v_card_role text;
  v_revealed jsonb;
  v_remaining jsonb;
  v_eliminated jsonb;
  v_turn_order jsonb;
  v_cur_idx integer;
  v_next_idx integer;
  v_next_turn_num integer;
  v_mode text;
  v_sudden_death boolean;
  v_surviving text[];
  v_min_rem integer;
  v_winners text[];
  v_guesses integer;
  v_outcome jsonb;
  v_turn_revealed integer;
  v_action jsonb;
  v_next_ends_at text;
begin
  select state into v_state
  from public.rooms
  where code = v_code
  for update;

  if v_state is null then
    raise exception 'Sala não encontrada.';
  end if;

  if v_state ->> 'status' <> 'playing' or v_state ->> 'phase' <> 'operative' then
    raise exception 'Aguarde a dica do Espião Mestre para revelar cartas.';
  end if;

  v_turn_order := v_state -> 'turnOrder';
  v_cur_idx := (v_state ->> 'currentTurnIndex')::integer;
  v_active_team := v_turn_order ->> v_cur_idx;

  select elem into v_player
  from jsonb_array_elements(coalesce(v_state -> 'players', '[]'::jsonb)) elem
  where elem ->> 'id' = p_player_id
  limit 1;

  if v_player is null or (v_player ->> 'role') <> 'operative' or (v_player ->> 'team') <> v_active_team then
    raise exception 'Apenas um Operativo da equipe da vez pode revelar cartas.';
  end if;

  select key_map into v_key_map
  from public.room_secrets
  where room_code = v_code;

  if v_key_map is null or p_card_index < 0 or p_card_index >= jsonb_array_length(v_key_map) then
    raise exception 'Carta inválida.';
  end if;

  v_revealed := coalesce(v_state -> 'revealed', '{}'::jsonb);
  if v_revealed ? (p_card_index::text) then
    raise exception 'Esta carta já foi revelada.';
  end if;

  v_card_role := v_key_map ->> p_card_index;
  v_turn_revealed := coalesce((v_state ->> 'turnCardsRevealedCount')::integer, 0) + 1;

  v_action := jsonb_build_object(
    'id', gen_random_uuid()::text,
    'type', 'card_revealed',
    'actorName', v_player ->> 'name',
    'actorTeam', v_active_team,
    'word', (v_state -> 'words') ->> p_card_index,
    'cardRole', v_card_role,
    'createdAt', now()
  );

  v_revealed := v_revealed || jsonb_build_object(
    p_card_index::text,
    jsonb_build_object(
      'index', p_card_index,
      'role', v_card_role,
      'revealedBy', v_player ->> 'name',
      'revealedById', p_player_id,
      'revealedByTeam', v_active_team,
      'clueId', v_state -> 'currentClue' ->> 'id',
      'spymasterId', v_state -> 'currentClue' ->> 'spymasterId',
      'revealedAt', now()
    )
  );

  v_remaining := coalesce(v_state -> 'remainingCounts', '{}'::jsonb);
  if v_card_role in ('red', 'blue', 'green') then
    v_remaining := jsonb_set(
      v_remaining,
      array[v_card_role],
      to_jsonb(greatest(0, coalesce((v_remaining ->> v_card_role)::integer, 0) - 1))
    );
  end if;

  v_eliminated := coalesce(v_state -> 'eliminatedTeams', '[]'::jsonb);
  v_mode := v_state -> 'settings' ->> 'mode';
  v_sudden_death := coalesce((v_state -> 'settings' ->> 'suddenDeath3Teams')::boolean, false);
  v_next_turn_num := coalesce((v_state ->> 'turnNumber')::integer, 0) + 1;

  if v_card_role = 'assassin' then
    if not (v_eliminated ? v_active_team) then
      v_eliminated := v_eliminated || jsonb_build_array(v_active_team);
    end if;

    select array_agg(elem) into v_surviving
    from jsonb_array_elements_text(v_turn_order) elem
    where not (v_eliminated ? elem);

    if v_mode = '2teams' or coalesce(array_length(v_surviving, 1), 0) <= 1 then
      v_outcome := jsonb_build_object(
        'winners', to_jsonb(coalesce(v_surviving, array[]::text[])),
        'reason', 'assassin_elimination',
        'triggeredByTeam', v_active_team,
        'summary',
          case
            when coalesce(array_length(v_surviving, 1), 0) = 1
              then public._team_label(v_active_team) || ' revelou o Assassino! ' || public._team_label(v_surviving[1]) || ' venceu a partida.'
            else public._team_label(v_active_team) || ' revelou o Assassino!'
          end
      );

      v_state := v_state || jsonb_build_object(
        'status', 'finished',
        'revealed', v_revealed,
        'remainingCounts', v_remaining,
        'eliminatedTeams', v_eliminated,
        'currentClue', null,
        'guessesRemaining', null,
        'turnCardsRevealedCount', v_turn_revealed,
        'turnEndsAt', null,
        'lastAction', v_action,
        'outcome', v_outcome,
        'fullKeyMap', v_key_map,
        'updatedAt', now()
      );
    elsif v_sudden_death then
      select min(coalesce((v_remaining ->> t)::integer, 99)) into v_min_rem
      from unnest(v_surviving) t;

      select array_agg(t) into v_winners
      from unnest(v_surviving) t
      where coalesce((v_remaining ->> t)::integer, 99) = v_min_rem;

      v_outcome := jsonb_build_object(
        'winners', to_jsonb(coalesce(v_winners, array[]::text[])),
        'reason', 'assassin_sudden_death',
        'triggeredByTeam', v_active_team,
        'summary',
          case
            when array_length(v_winners, 1) = 1
              then 'Morte súbita! ' || public._team_label(v_active_team) || ' revelou o Assassino. ' || public._team_label(v_winners[1]) || ' venceu com menos palavras restantes.'
            else 'Morte súbita! ' || public._team_label(v_active_team) || ' revelou o Assassino. Empate entre as equipes sobreviventes.'
          end
      );

      v_state := v_state || jsonb_build_object(
        'status', 'finished',
        'revealed', v_revealed,
        'remainingCounts', v_remaining,
        'eliminatedTeams', v_eliminated,
        'currentClue', null,
        'guessesRemaining', null,
        'turnCardsRevealedCount', v_turn_revealed,
        'turnEndsAt', null,
        'lastAction', v_action,
        'outcome', v_outcome,
        'fullKeyMap', v_key_map,
        'updatedAt', now()
      );
    else
      v_next_idx := public._next_active_turn_index(v_turn_order, v_cur_idx, v_eliminated);
      v_next_ends_at := public._compute_turn_ends_at(v_state -> 'settings' ->> 'timerPreset', 'spymaster', v_next_turn_num);
      v_state := v_state || jsonb_build_object(
        'revealed', v_revealed,
        'remainingCounts', v_remaining,
        'eliminatedTeams', v_eliminated,
        'currentTurnIndex', v_next_idx,
        'turnNumber', v_next_turn_num,
        'phase', 'spymaster',
        'currentClue', null,
        'guessesRemaining', null,
        'turnCardsRevealedCount', 0,
        'turnEndsAt', v_next_ends_at,
        'lastAction', v_action || jsonb_build_object('nextTeam', v_turn_order ->> v_next_idx),
        'updatedAt', now()
      );
    end if;

  elsif v_card_role in ('red', 'blue', 'green')
    and not (v_eliminated ? v_card_role)
    and coalesce((v_remaining ->> v_card_role)::integer, 0) = 0 then

    v_outcome := jsonb_build_object(
      'winners', jsonb_build_array(v_card_role),
      'reason', 'all_words_found',
      'triggeredByTeam', v_active_team,
      'summary', public._team_label(v_card_role) || ' revelou todas as suas palavras e venceu!'
    );

    v_state := v_state || jsonb_build_object(
      'status', 'finished',
      'revealed', v_revealed,
      'remainingCounts', v_remaining,
      'currentClue', null,
      'guessesRemaining', null,
      'turnCardsRevealedCount', v_turn_revealed,
      'turnEndsAt', null,
      'lastAction', v_action,
      'outcome', v_outcome,
      'fullKeyMap', v_key_map,
      'updatedAt', now()
    );

  elsif v_card_role = v_active_team then
    if (v_state -> 'guessesRemaining') is null or (v_state -> 'guessesRemaining') = 'null'::jsonb then
      v_state := v_state || jsonb_build_object(
        'revealed', v_revealed,
        'remainingCounts', v_remaining,
        'turnCardsRevealedCount', v_turn_revealed,
        'lastAction', v_action,
        'updatedAt', now()
      );
    else
      v_guesses := (v_state ->> 'guessesRemaining')::integer - 1;
      if v_guesses <= 0 then
        v_next_idx := public._next_active_turn_index(v_turn_order, v_cur_idx, v_eliminated);
        v_next_ends_at := public._compute_turn_ends_at(v_state -> 'settings' ->> 'timerPreset', 'spymaster', v_next_turn_num);
        v_state := v_state || jsonb_build_object(
          'revealed', v_revealed,
          'remainingCounts', v_remaining,
          'currentTurnIndex', v_next_idx,
          'turnNumber', v_next_turn_num,
          'phase', 'spymaster',
          'currentClue', null,
          'guessesRemaining', null,
          'turnCardsRevealedCount', 0,
          'turnEndsAt', v_next_ends_at,
          'lastAction', v_action || jsonb_build_object('nextTeam', v_turn_order ->> v_next_idx),
          'updatedAt', now()
        );
      else
        v_state := v_state || jsonb_build_object(
          'revealed', v_revealed,
          'remainingCounts', v_remaining,
          'guessesRemaining', v_guesses,
          'turnCardsRevealedCount', v_turn_revealed,
          'lastAction', v_action,
          'updatedAt', now()
        );
      end if;
    end if;

  else
    v_next_idx := public._next_active_turn_index(v_turn_order, v_cur_idx, v_eliminated);
    v_next_ends_at := public._compute_turn_ends_at(v_state -> 'settings' ->> 'timerPreset', 'spymaster', v_next_turn_num);
    v_state := v_state || jsonb_build_object(
      'revealed', v_revealed,
      'remainingCounts', v_remaining,
      'currentTurnIndex', v_next_idx,
      'turnNumber', v_next_turn_num,
      'phase', 'spymaster',
      'currentClue', null,
      'guessesRemaining', null,
      'turnCardsRevealedCount', 0,
      'turnEndsAt', v_next_ends_at,
      'lastAction', v_action || jsonb_build_object('nextTeam', v_turn_order ->> v_next_idx),
      'updatedAt', now()
    );
  end if;

  update public.rooms
  set state = v_state, updated_at = now()
  where code = v_code;

  return v_state;
end;
$$;

create or replace function public.end_turn(
  p_code text,
  p_player_id text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_state jsonb;
  v_turn_order jsonb;
  v_cur_idx integer;
  v_active_team text;
  v_player jsonb;
  v_next_idx integer;
  v_next_turn_num integer;
  v_next_ends_at text;
  v_action jsonb;
begin
  select state into v_state
  from public.rooms
  where code = v_code
  for update;

  if v_state is null then
    raise exception 'Sala não encontrada.';
  end if;

  if v_state ->> 'status' <> 'playing' or v_state ->> 'phase' <> 'operative' then
    raise exception 'Só é possível encerrar o turno durante a fase dos Operativos.';
  end if;

  v_turn_order := v_state -> 'turnOrder';
  v_cur_idx := (v_state ->> 'currentTurnIndex')::integer;
  v_active_team := v_turn_order ->> v_cur_idx;

  select elem into v_player
  from jsonb_array_elements(coalesce(v_state -> 'players', '[]'::jsonb)) elem
  where elem ->> 'id' = p_player_id
  limit 1;

  if v_player is null or (v_player ->> 'role') <> 'operative' or (v_player ->> 'team') <> v_active_team then
    raise exception 'Apenas um Operativo da equipe da vez pode encerrar o turno.';
  end if;

  v_next_idx := public._next_active_turn_index(
    v_turn_order,
    v_cur_idx,
    coalesce(v_state -> 'eliminatedTeams', '[]'::jsonb)
  );
  v_next_turn_num := coalesce((v_state ->> 'turnNumber')::integer, 0) + 1;
  v_next_ends_at := public._compute_turn_ends_at(v_state -> 'settings' ->> 'timerPreset', 'spymaster', v_next_turn_num);

  v_action := jsonb_build_object(
    'id', gen_random_uuid()::text,
    'type', 'turn_ended',
    'actorName', v_player ->> 'name',
    'actorTeam', v_active_team,
    'nextTeam', v_turn_order ->> v_next_idx,
    'createdAt', now()
  );

  v_state := v_state || jsonb_build_object(
    'currentTurnIndex', v_next_idx,
    'turnNumber', v_next_turn_num,
    'phase', 'spymaster',
    'currentClue', null,
    'guessesRemaining', null,
    'turnCardsRevealedCount', 0,
    'turnEndsAt', v_next_ends_at,
    'lastAction', v_action,
    'updatedAt', now()
  );

  update public.rooms
  set state = v_state, updated_at = now()
  where code = v_code;

  return v_state;
end;
$$;

create or replace function public.return_to_lobby(
  p_code text,
  p_host_id text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_state jsonb;
begin
  select state into v_state
  from public.rooms
  where code = v_code
  for update;

  if v_state is null then
    raise exception 'Sala não encontrada.';
  end if;

  if v_state ->> 'hostId' <> p_host_id then
    raise exception 'Apenas o anfitrião pode configurar uma nova partida.';
  end if;

  update public.room_secrets
  set key_map = '[]'::jsonb, updated_at = now()
  where room_code = v_code;

  v_state := v_state || jsonb_build_object(
    'status', 'lobby',
    'words', '[]'::jsonb,
    'revealed', '{}'::jsonb,
    'eliminatedTeams', '[]'::jsonb,
    'phase', 'spymaster',
    'currentClue', null,
    'guessesRemaining', null,
    'turnCardsRevealedCount', 0,
    'turnNumber', 0,
    'turnEndsAt', null,
    'lastAction', null,
    'hiddenBets', '[]'::jsonb,
    'clueHistory', '[]'::jsonb,
    'remainingCounts', '{}'::jsonb,
    'outcome', null,
    'fullKeyMap', null,
    'updatedAt', now()
  );

  update public.rooms
  set state = v_state, updated_at = now()
  where code = v_code;

  return v_state;
end;
$$;

-- Nova RPC 15: Passar turno por tempo esgotado (100% idempotente com lock FOR UPDATE)
create or replace function public.timeout_turn(
  p_code text,
  p_expected_turn_ends_at text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_state jsonb;
  v_current_ends_at text;
  v_turn_order jsonb;
  v_cur_idx integer;
  v_active_team text;
  v_next_idx integer;
  v_next_turn_num integer;
  v_next_ends_at text;
  v_action jsonb;
begin
  select state into v_state
  from public.rooms
  where code = v_code
  for update;

  if v_state is null then
    raise exception 'Sala não encontrada.';
  end if;

  -- Idempotência: se não estiver jogando ou se outro cliente já avançou o turno, retorna sem alterar
  if v_state ->> 'status' <> 'playing' then
    return v_state;
  end if;

  v_current_ends_at := v_state ->> 'turnEndsAt';
  if v_current_ends_at is null or v_current_ends_at <> p_expected_turn_ends_at then
    return v_state;
  end if;

  if now() < (v_current_ends_at)::timestamptz then
    return v_state;
  end if;

  v_turn_order := v_state -> 'turnOrder';
  v_cur_idx := (v_state ->> 'currentTurnIndex')::integer;
  v_active_team := v_turn_order ->> v_cur_idx;

  v_next_idx := public._next_active_turn_index(
    v_turn_order,
    v_cur_idx,
    coalesce(v_state -> 'eliminatedTeams', '[]'::jsonb)
  );
  v_next_turn_num := coalesce((v_state ->> 'turnNumber')::integer, 0) + 1;
  v_next_ends_at := public._compute_turn_ends_at(v_state -> 'settings' ->> 'timerPreset', 'spymaster', v_next_turn_num);

  v_action := jsonb_build_object(
    'id', gen_random_uuid()::text,
    'type', 'turn_timeout',
    'actorName', '',
    'actorTeam', v_active_team,
    'nextTeam', v_turn_order ->> v_next_idx,
    'createdAt', now()
  );

  v_state := v_state || jsonb_build_object(
    'currentTurnIndex', v_next_idx,
    'turnNumber', v_next_turn_num,
    'phase', 'spymaster',
    'currentClue', null,
    'guessesRemaining', null,
    'turnCardsRevealedCount', 0,
    'turnEndsAt', v_next_ends_at,
    'lastAction', v_action,
    'updatedAt', now()
  );

  update public.rooms
  set state = v_state, updated_at = now()
  where code = v_code;

  return v_state;
end;
$$;

grant execute on function public.timeout_turn(text, text) to anon, authenticated;
