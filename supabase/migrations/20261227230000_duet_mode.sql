-- ============================================================================
-- Migration: Modo Dupla (2 Jogadores — Cooperativo / Codenames: Duet)
-- ============================================================================

alter table public.room_secrets
  add column if not exists duet_map_a jsonb,
  add column if not exists duet_map_b jsonb;

-- Atualiza `join_room` para limitar a 2 jogadores no Modo Dupla e atribuir lado A/B
create or replace function public.join_room(
  p_code text,
  p_player jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_state jsonb;
  v_players jsonb;
  v_player_id text := p_player ->> 'id';
  v_exists boolean;
  v_mode text;
  v_has_a boolean;
  v_new_player jsonb;
begin
  select state into v_state
  from public.rooms
  where code = v_code
  for update;

  if v_state is null then
    raise exception 'Sala não encontrada. Verifique o código digitado.';
  end if;

  v_mode := v_state -> 'settings' ->> 'mode';
  v_players := coalesce(v_state -> 'players', '[]'::jsonb);

  select exists(
    select 1 from jsonb_array_elements(v_players) elem
    where elem ->> 'id' = v_player_id
  ) into v_exists;

  if v_exists then
    select jsonb_agg(
      case
        when elem ->> 'id' = v_player_id
          then jsonb_set(elem, '{name}', to_jsonb(p_player ->> 'name'))
        else elem
      end
    ) into v_players
    from jsonb_array_elements(v_players) elem;
  else
    if v_mode = 'duet' and jsonb_array_length(v_players) >= 2 then
      raise exception 'Sala do Modo Dupla completa (máximo 2 jogadores).';
    end if;

    v_new_player := jsonb_set(p_player, '{isHost}', to_jsonb(jsonb_array_length(v_players) = 0));

    if v_mode = 'duet' then
      select exists(
        select 1 from jsonb_array_elements(v_players) elem
        where elem ->> 'duetSide' = 'A'
      ) into v_has_a;
      v_new_player := v_new_player || jsonb_build_object(
        'team', 'green',
        'role', null,
        'duetSide', case when v_has_a then 'B' else 'A' end
      );
    end if;

    v_players := v_players || jsonb_build_array(v_new_player);
  end if;

  v_state := jsonb_set(v_state, '{players}', v_players);
  v_state := jsonb_set(v_state, '{updatedAt}', to_jsonb(now()));

  update public.rooms
  set state = v_state, updated_at = now()
  where code = v_code;

  return v_state;
end;
$$;

-- Atualiza `start_game` para gerar os 2 mapas secretos (sideA / sideB) no servidor no Modo Dupla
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
  -- Variáveis Duet
  v_duet_a jsonb;
  v_duet_b jsonb;
  v_duet_starter text;
  v_duet_max_turns integer;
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

  v_round := coalesce((v_state ->> 'roundNumber')::integer, 0) + 1;
  v_players := coalesce(v_state -> 'players', '[]'::jsonb);

  if v_mode = 'duet' then
    if jsonb_array_length(v_players) <> 2 then
      raise exception 'O Modo Dupla exige exatamente 2 jogadores na sala.';
    end if;

    -- Garante lado A para o jogador 1 e lado B para o jogador 2
    select jsonb_agg(
      elem || jsonb_build_object(
        'team', 'green',
        'role', null,
        'duetSide', case when ord = 1 then 'A' else 'B' end
      )
      order by ord
    ) into v_players
    from jsonb_array_elements(v_players) with ordinality as t(elem, ord);

    -- Gera exatamente os 25 pares embaralhados:
    -- 3 G/G, 5 G/N, 5 N/G, 1 G/A, 1 A/G, 1 A/A, 1 A/N, 1 N/A, 7 N/N
    with raw_pairs(a, b) as (
      values
        ('green', 'green'), ('green', 'green'), ('green', 'green'),
        ('green', 'neutral'), ('green', 'neutral'), ('green', 'neutral'), ('green', 'neutral'), ('green', 'neutral'),
        ('neutral', 'green'), ('neutral', 'green'), ('neutral', 'green'), ('neutral', 'green'), ('neutral', 'green'),
        ('green', 'assassin'),
        ('assassin', 'green'),
        ('assassin', 'assassin'),
        ('assassin', 'neutral'),
        ('neutral', 'assassin'),
        ('neutral', 'neutral'), ('neutral', 'neutral'), ('neutral', 'neutral'), ('neutral', 'neutral'),
        ('neutral', 'neutral'), ('neutral', 'neutral'), ('neutral', 'neutral')
    ),
    shuffled as (
      select a, b, row_number() over (order by random()) as rn
      from raw_pairs
    )
    select
      jsonb_agg(a order by rn),
      jsonb_agg(b order by rn)
    into v_duet_a, v_duet_b
    from shuffled;

    v_duet_starter := case when (v_state ->> 'duetStarterSide') = 'A' then 'B' else 'A' end;
    v_duet_max_turns := coalesce(nullif(v_settings ->> 'duetMaxTurns', '')::integer, 9);
    v_turn_ends_at := public._compute_turn_ends_at(v_settings ->> 'timerPreset', 'spymaster', 0);

    insert into public.room_secrets(room_code, round_number, key_map, duet_map_a, duet_map_b, updated_at)
    values (v_code, v_round, '[]'::jsonb, v_duet_a, v_duet_b, now())
    on conflict (room_code) do update
      set round_number = excluded.round_number,
          key_map = '[]'::jsonb,
          duet_map_a = excluded.duet_map_a,
          duet_map_b = excluded.duet_map_b,
          updated_at = now();

    v_state := v_state || jsonb_build_object(
      'status', 'playing',
      'settings', v_settings,
      'players', v_players,
      'words', p_words,
      'revealed', '{}'::jsonb,
      'turnOrder', '["green"]'::jsonb,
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
      'remainingCounts', jsonb_build_object('green', 15),
      'outcome', null,
      'fullKeyMap', null,
      'duetActiveClueSide', v_duet_starter,
      'duetStarterSide', v_duet_starter,
      'duetTurnsRemaining', v_duet_max_turns,
      'duetWordsRemaining', 15,
      'duetNeutralMarks', '{}'::jsonb,
      'duetFullMaps', null,
      'roundNumber', v_round,
      'updatedAt', now()
    );

    update public.rooms
    set state = v_state, updated_at = now()
    where code = v_code;

    return v_state;
  end if;

  -- Modos competitivos (2teams / 3teams)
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

  insert into public.room_secrets(room_code, round_number, key_map, duet_map_a, duet_map_b, updated_at)
  values (v_code, v_round, v_key_map, null, null, now())
  on conflict (room_code) do update
    set round_number = excluded.round_number,
        key_map = excluded.key_map,
        duet_map_a = null,
        duet_map_b = null,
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
    'duetFullMaps', null,
    'roundNumber', v_round,
    'updatedAt', now()
  );

  update public.rooms
  set state = v_state, updated_at = now()
  where code = v_code;

  return v_state;
end;
$$;

-- Atualiza `get_spymaster_key` para retornar APENAS o próprio mapa (A ou B) no Modo Dupla
create or replace function public.get_spymaster_key(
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
  v_mode text;
  v_player jsonb;
  v_key_map jsonb;
begin
  select state into v_state
  from public.rooms
  where code = v_code;

  if v_state is null then
    return null;
  end if;

  v_mode := v_state -> 'settings' ->> 'mode';

  if v_mode = 'duet' then
    select elem into v_player
    from jsonb_array_elements(coalesce(v_state -> 'players', '[]'::jsonb)) elem
    where elem ->> 'id' = p_player_id
    limit 1;

    if v_player is null then
      return null;
    end if;

    if (v_player ->> 'duetSide') = 'A' then
      select duet_map_a into v_key_map from public.room_secrets where room_code = v_code;
      return v_key_map;
    elsif (v_player ->> 'duetSide') = 'B' then
      select duet_map_b into v_key_map from public.room_secrets where room_code = v_code;
      return v_key_map;
    end if;
    return null;
  end if;

  if v_state ->> 'status' = 'finished' then
    select key_map into v_key_map from public.room_secrets where room_code = v_code;
    return v_key_map;
  end if;

  select elem into v_player
  from jsonb_array_elements(coalesce(v_state -> 'players', '[]'::jsonb)) elem
  where elem ->> 'id' = p_player_id
    and elem ->> 'role' = 'spymaster'
  limit 1;

  if v_player is null then
    return null;
  end if;

  select key_map into v_key_map
  from public.room_secrets
  where room_code = v_code;

  return v_key_map;
end;
$$;

-- Atualiza `submit_clue` para aceitar o jogador da vez no Modo Dupla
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
  v_mode text;
  v_active_team text;
  v_active_side text;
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

  v_mode := v_state -> 'settings' ->> 'mode';

  select elem into v_player
  from jsonb_array_elements(coalesce(v_state -> 'players', '[]'::jsonb)) elem
  where elem ->> 'id' = p_player_id
  limit 1;

  if v_mode = 'duet' then
    v_active_side := coalesce(v_state ->> 'duetActiveClueSide', 'A');
    v_active_team := 'green';
    if v_player is null or (v_player ->> 'duetSide') <> v_active_side then
      raise exception 'Apenas o jogador da vez pode enviar uma dica no Modo Dupla.';
    end if;
  else
    v_active_team := (v_state -> 'turnOrder') ->> ((v_state ->> 'currentTurnIndex')::integer);
    if v_player is null or (v_player ->> 'role') <> 'spymaster' or (v_player ->> 'team') <> v_active_team then
      raise exception 'Apenas o Espião Mestre da equipe da vez pode enviar uma dica.';
    end if;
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

-- Atualiza `reveal_card` para suportar Modo Dupla (verde, erro neutro sem travar carta, assassino e limite de turnos)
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
  v_duet_a jsonb;
  v_duet_b jsonb;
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
  -- Variáveis Duet
  v_clue_side text;
  v_guess_side text;
  v_active_map jsonb;
  v_neutral_marks jsonb;
  v_existing_sides jsonb;
  v_words_rem integer;
  v_turns_rem integer;
begin
  select state into v_state
  from public.rooms
  where code = v_code
  for update;

  if v_state is null then
    raise exception 'Sala não encontrada.';
  end if;

  if v_state ->> 'status' <> 'playing' or v_state ->> 'phase' <> 'operative' then
    raise exception 'Aguarde a dica antes de revelar cartas.';
  end if;

  v_mode := v_state -> 'settings' ->> 'mode';
  v_next_turn_num := coalesce((v_state ->> 'turnNumber')::integer, 0) + 1;

  select elem into v_player
  from jsonb_array_elements(coalesce(v_state -> 'players', '[]'::jsonb)) elem
  where elem ->> 'id' = p_player_id
  limit 1;

  -- ===== FLUXO MODO DUPLA =====
  if v_mode = 'duet' then
    v_clue_side := coalesce(v_state ->> 'duetActiveClueSide', 'A');
    v_guess_side := case when v_clue_side = 'A' then 'B' else 'A' end;

    if v_player is null or (v_player ->> 'duetSide') <> v_guess_side then
      raise exception 'Apenas o parceiro que está adivinhando pode tocar nas cartas.';
    end if;

    select duet_map_a, duet_map_b into v_duet_a, v_duet_b
    from public.room_secrets
    where room_code = v_code;

    v_active_map := case when v_clue_side = 'A' then v_duet_a else v_duet_b end;
    if v_active_map is null or p_card_index < 0 or p_card_index >= jsonb_array_length(v_active_map) then
      raise exception 'Carta inválida.';
    end if;

    v_revealed := coalesce(v_state -> 'revealed', '{}'::jsonb);
    if v_revealed ? (p_card_index::text) then
      raise exception 'Esta carta já foi encontrada.';
    end if;

    v_neutral_marks := coalesce(v_state -> 'duetNeutralMarks', '{}'::jsonb);
    v_existing_sides := coalesce(v_neutral_marks -> (p_card_index::text), '[]'::jsonb);
    if v_existing_sides ? v_clue_side then
      raise exception 'Esta carta já foi testada como neutra nesta dica.';
    end if;

    v_card_role := v_active_map ->> p_card_index;
    v_action := jsonb_build_object(
      'id', gen_random_uuid()::text,
      'type', 'card_revealed',
      'actorName', v_player ->> 'name',
      'actorTeam', 'green',
      'word', (v_state -> 'words') ->> p_card_index,
      'cardRole', v_card_role,
      'createdAt', now()
    );

    if v_card_role = 'assassin' then
      v_revealed := v_revealed || jsonb_build_object(
        p_card_index::text,
        jsonb_build_object(
          'index', p_card_index,
          'role', 'assassin',
          'revealedBy', v_player ->> 'name',
          'revealedById', p_player_id,
          'revealedByTeam', 'green',
          'revealedAt', now()
        )
      );
      v_state := v_state || jsonb_build_object(
        'status', 'finished',
        'revealed', v_revealed,
        'currentClue', null,
        'guessesRemaining', null,
        'turnEndsAt', null,
        'lastAction', v_action,
        'outcome', jsonb_build_object(
          'winners', '[]'::jsonb,
          'reason', 'assassin_elimination',
          'summary', (v_player ->> 'name') || ' revelou um Assassino! Fim de jogo para a dupla.'
        ),
        'duetFullMaps', jsonb_build_object('sideA', v_duet_a, 'sideB', v_duet_b),
        'updatedAt', now()
      );
    elsif v_card_role = 'green' then
      v_revealed := v_revealed || jsonb_build_object(
        p_card_index::text,
        jsonb_build_object(
          'index', p_card_index,
          'role', 'green',
          'revealedBy', v_player ->> 'name',
          'revealedById', p_player_id,
          'revealedByTeam', 'green',
          'revealedAt', now()
        )
      );
      v_words_rem := greatest(0, coalesce((v_state ->> 'duetWordsRemaining')::integer, 15) - 1);

      if v_words_rem = 0 then
        v_state := v_state || jsonb_build_object(
          'status', 'finished',
          'revealed', v_revealed,
          'duetWordsRemaining', 0,
          'remainingCounts', jsonb_build_object('green', 0),
          'currentClue', null,
          'guessesRemaining', null,
          'turnEndsAt', null,
          'lastAction', v_action,
          'outcome', jsonb_build_object(
            'winners', '["green"]'::jsonb,
            'reason', 'all_words_found',
            'summary', 'Parabéns! A dupla encontrou todas as 15 palavras!'
          ),
          'duetFullMaps', jsonb_build_object('sideA', v_duet_a, 'sideB', v_duet_b),
          'updatedAt', now()
        );
      elsif (v_state -> 'guessesRemaining') is null or (v_state -> 'guessesRemaining') = 'null'::jsonb then
        v_state := v_state || jsonb_build_object(
          'revealed', v_revealed,
          'duetWordsRemaining', v_words_rem,
          'remainingCounts', jsonb_build_object('green', v_words_rem),
          'lastAction', v_action,
          'updatedAt', now()
        );
      else
        v_guesses := (v_state ->> 'guessesRemaining')::integer - 1;
        if v_guesses <= 0 then
          v_turns_rem := greatest(0, coalesce((v_state ->> 'duetTurnsRemaining')::integer, 1) - 1);
          if v_turns_rem = 0 then
            v_state := v_state || jsonb_build_object(
              'status', 'finished',
              'revealed', v_revealed,
              'duetWordsRemaining', v_words_rem,
              'duetTurnsRemaining', 0,
              'remainingCounts', jsonb_build_object('green', v_words_rem),
              'currentClue', null,
              'guessesRemaining', null,
              'turnEndsAt', null,
              'lastAction', v_action,
              'outcome', jsonb_build_object(
                'winners', '[]'::jsonb,
                'reason', 'duet_out_of_turns',
                'summary', 'Os turnos acabaram! A dupla não conseguiu encontrar todas as 15 palavras a tempo.'
              ),
              'duetFullMaps', jsonb_build_object('sideA', v_duet_a, 'sideB', v_duet_b),
              'updatedAt', now()
            );
          else
            v_next_ends_at := public._compute_turn_ends_at(v_state -> 'settings' ->> 'timerPreset', 'spymaster', v_next_turn_num);
            v_state := v_state || jsonb_build_object(
              'revealed', v_revealed,
              'duetWordsRemaining', v_words_rem,
              'duetTurnsRemaining', v_turns_rem,
              'duetActiveClueSide', v_guess_side,
              'remainingCounts', jsonb_build_object('green', v_words_rem),
              'turnNumber', v_next_turn_num,
              'phase', 'spymaster',
              'currentClue', null,
              'guessesRemaining', null,
              'turnEndsAt', v_next_ends_at,
              'lastAction', v_action,
              'updatedAt', now()
            );
          end if;
        else
          v_state := v_state || jsonb_build_object(
            'revealed', v_revealed,
            'duetWordsRemaining', v_words_rem,
            'remainingCounts', jsonb_build_object('green', v_words_rem),
            'guessesRemaining', v_guesses,
            'lastAction', v_action,
            'updatedAt', now()
          );
        end if;
      end if;
    else
      -- Neutra no mapa de quem deu a dica: marca erro discreto, consome 1 turno e passa a vez
      v_neutral_marks := jsonb_set(
        v_neutral_marks,
        array[p_card_index::text],
        v_existing_sides || jsonb_build_array(v_clue_side)
      );
      v_turns_rem := greatest(0, coalesce((v_state ->> 'duetTurnsRemaining')::integer, 1) - 1);

      if v_turns_rem = 0 then
        v_state := v_state || jsonb_build_object(
          'status', 'finished',
          'duetNeutralMarks', v_neutral_marks,
          'duetTurnsRemaining', 0,
          'currentClue', null,
          'guessesRemaining', null,
          'turnEndsAt', null,
          'lastAction', v_action,
          'outcome', jsonb_build_object(
            'winners', '[]'::jsonb,
            'reason', 'duet_out_of_turns',
            'summary', 'Os turnos acabaram! A dupla não conseguiu encontrar todas as 15 palavras a tempo.'
          ),
          'duetFullMaps', jsonb_build_object('sideA', v_duet_a, 'sideB', v_duet_b),
          'updatedAt', now()
        );
      else
        v_next_ends_at := public._compute_turn_ends_at(v_state -> 'settings' ->> 'timerPreset', 'spymaster', v_next_turn_num);
        v_state := v_state || jsonb_build_object(
          'duetNeutralMarks', v_neutral_marks,
          'duetTurnsRemaining', v_turns_rem,
          'duetActiveClueSide', v_guess_side,
          'turnNumber', v_next_turn_num,
          'phase', 'spymaster',
          'currentClue', null,
          'guessesRemaining', null,
          'turnEndsAt', v_next_ends_at,
          'lastAction', v_action,
          'updatedAt', now()
        );
      end if;
    end if;

    update public.rooms
    set state = v_state, updated_at = now()
    where code = v_code;

    return v_state;
  end if;

  -- ===== FLUXO MODOS COMPETITIVOS (2teams / 3teams) =====
  v_turn_order := v_state -> 'turnOrder';
  v_cur_idx := (v_state ->> 'currentTurnIndex')::integer;
  v_active_team := v_turn_order ->> v_cur_idx;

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
  v_sudden_death := coalesce((v_state -> 'settings' ->> 'suddenDeath3Teams')::boolean, false);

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

-- Atualiza `end_turn` e `timeout_turn` para Modo Dupla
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
  v_mode text;
  v_turn_order jsonb;
  v_cur_idx integer;
  v_active_team text;
  v_player jsonb;
  v_next_idx integer;
  v_next_turn_num integer;
  v_next_ends_at text;
  v_action jsonb;
  v_clue_side text;
  v_guess_side text;
  v_turns_rem integer;
  v_duet_a jsonb;
  v_duet_b jsonb;
begin
  select state into v_state
  from public.rooms
  where code = v_code
  for update;

  if v_state is null then
    raise exception 'Sala não encontrada.';
  end if;

  if v_state ->> 'status' <> 'playing' or v_state ->> 'phase' <> 'operative' then
    raise exception 'Só é possível encerrar o turno durante a fase de palpites.';
  end if;

  v_mode := v_state -> 'settings' ->> 'mode';
  v_next_turn_num := coalesce((v_state ->> 'turnNumber')::integer, 0) + 1;

  select elem into v_player
  from jsonb_array_elements(coalesce(v_state -> 'players', '[]'::jsonb)) elem
  where elem ->> 'id' = p_player_id
  limit 1;

  if v_mode = 'duet' then
    v_clue_side := coalesce(v_state ->> 'duetActiveClueSide', 'A');
    v_guess_side := case when v_clue_side = 'A' then 'B' else 'A' end;

    if v_player is null or (v_player ->> 'duetSide') <> v_guess_side then
      raise exception 'Apenas o parceiro que está adivinhando pode encerrar o turno.';
    end if;

    v_turns_rem := greatest(0, coalesce((v_state ->> 'duetTurnsRemaining')::integer, 1) - 1);
    v_action := jsonb_build_object(
      'id', gen_random_uuid()::text,
      'type', 'turn_ended',
      'actorName', v_player ->> 'name',
      'actorTeam', 'green',
      'nextTeam', 'green',
      'createdAt', now()
    );

    if v_turns_rem = 0 then
      select duet_map_a, duet_map_b into v_duet_a, v_duet_b
      from public.room_secrets
      where room_code = v_code;

      v_state := v_state || jsonb_build_object(
        'status', 'finished',
        'duetTurnsRemaining', 0,
        'currentClue', null,
        'guessesRemaining', null,
        'turnEndsAt', null,
        'lastAction', v_action,
        'outcome', jsonb_build_object(
          'winners', '[]'::jsonb,
          'reason', 'duet_out_of_turns',
          'summary', 'Os turnos acabaram! A dupla não conseguiu encontrar todas as 15 palavras a tempo.'
        ),
        'duetFullMaps', jsonb_build_object('sideA', v_duet_a, 'sideB', v_duet_b),
        'updatedAt', now()
      );
    else
      v_next_ends_at := public._compute_turn_ends_at(v_state -> 'settings' ->> 'timerPreset', 'spymaster', v_next_turn_num);
      v_state := v_state || jsonb_build_object(
        'duetActiveClueSide', v_guess_side,
        'duetTurnsRemaining', v_turns_rem,
        'turnNumber', v_next_turn_num,
        'phase', 'spymaster',
        'currentClue', null,
        'guessesRemaining', null,
        'turnCardsRevealedCount', 0,
        'turnEndsAt', v_next_ends_at,
        'lastAction', v_action,
        'updatedAt', now()
      );
    end if;

    update public.rooms
    set state = v_state, updated_at = now()
    where code = v_code;

    return v_state;
  end if;

  v_turn_order := v_state -> 'turnOrder';
  v_cur_idx := (v_state ->> 'currentTurnIndex')::integer;
  v_active_team := v_turn_order ->> v_cur_idx;

  if v_player is null or (v_player ->> 'role') <> 'operative' or (v_player ->> 'team') <> v_active_team then
    raise exception 'Apenas um Operativo da equipe da vez pode encerrar o turno.';
  end if;

  v_next_idx := public._next_active_turn_index(
    v_turn_order,
    v_cur_idx,
    coalesce(v_state -> 'eliminatedTeams', '[]'::jsonb)
  );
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
  v_mode text;
  v_current_ends_at text;
  v_turn_order jsonb;
  v_cur_idx integer;
  v_active_team text;
  v_next_idx integer;
  v_next_turn_num integer;
  v_next_ends_at text;
  v_action jsonb;
  v_clue_side text;
  v_next_side text;
  v_turns_rem integer;
  v_duet_a jsonb;
  v_duet_b jsonb;
begin
  select state into v_state
  from public.rooms
  where code = v_code
  for update;

  if v_state is null then
    raise exception 'Sala não encontrada.';
  end if;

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

  v_mode := v_state -> 'settings' ->> 'mode';
  v_next_turn_num := coalesce((v_state ->> 'turnNumber')::integer, 0) + 1;

  if v_mode = 'duet' then
    v_clue_side := coalesce(v_state ->> 'duetActiveClueSide', 'A');
    v_next_side := case when v_clue_side = 'A' then 'B' else 'A' end;
    v_turns_rem := greatest(0, coalesce((v_state ->> 'duetTurnsRemaining')::integer, 1) - 1);

    v_action := jsonb_build_object(
      'id', gen_random_uuid()::text,
      'type', 'turn_timeout',
      'actorName', '',
      'actorTeam', 'green',
      'nextTeam', 'green',
      'createdAt', now()
    );

    if v_turns_rem = 0 then
      select duet_map_a, duet_map_b into v_duet_a, v_duet_b
      from public.room_secrets
      where room_code = v_code;

      v_state := v_state || jsonb_build_object(
        'status', 'finished',
        'duetTurnsRemaining', 0,
        'currentClue', null,
        'guessesRemaining', null,
        'turnEndsAt', null,
        'lastAction', v_action,
        'outcome', jsonb_build_object(
          'winners', '[]'::jsonb,
          'reason', 'duet_out_of_turns',
          'summary', 'Tempo esgotado no último turno! A dupla não completou as 15 palavras.'
        ),
        'duetFullMaps', jsonb_build_object('sideA', v_duet_a, 'sideB', v_duet_b),
        'updatedAt', now()
      );
    else
      v_next_ends_at := public._compute_turn_ends_at(v_state -> 'settings' ->> 'timerPreset', 'spymaster', v_next_turn_num);
      v_state := v_state || jsonb_build_object(
        'duetActiveClueSide', v_next_side,
        'duetTurnsRemaining', v_turns_rem,
        'turnNumber', v_next_turn_num,
        'phase', 'spymaster',
        'currentClue', null,
        'guessesRemaining', null,
        'turnCardsRevealedCount', 0,
        'turnEndsAt', v_next_ends_at,
        'lastAction', v_action,
        'updatedAt', now()
      );
    end if;

    update public.rooms
    set state = v_state, updated_at = now()
    where code = v_code;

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
