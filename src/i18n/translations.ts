export type UILanguage = 'pt' | 'en' | 'fr';

export const UI_LANGUAGE_STORAGE_KEY = 'codigo_secreto_ui_lang';

export const UI_LANGUAGE_OPTIONS: readonly {
  id: UILanguage;
  label: string;
  short: string;
  flag: string;
}[] = [
  { id: 'pt', label: 'Português', short: 'PT', flag: '🇧🇷' },
  { id: 'en', label: 'English', short: 'EN', flag: '🇺🇸' },
  { id: 'fr', label: 'Français', short: 'FR', flag: '🇫🇷' },
];

export function getSavedUILanguage(): UILanguage {
  try {
    const saved = localStorage.getItem(UI_LANGUAGE_STORAGE_KEY);
    if (saved === 'pt' || saved === 'en' || saved === 'fr') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'pt';
}

export function saveUILanguage(lang: UILanguage): void {
  try {
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // ignore
  }
}

export interface Translations {
  appTitle: string;
  appTagline: string;
  uiLanguageTitle: string;
  uiLanguageNote: string;
  deckLanguageLabel: string;
  // Connection
  connected: string;
  reconnecting: string;
  disconnected: string;
  connectionStatusTitle: string;
  currentState: string;
  onlineModeTitle: string;
  onlineModeDesc: string;
  demoModeTitle: string;
  demoModeDesc: string;
  reconnectNow: string;
  reconnectingBtn: string;
  onlineBanner: string;
  demoBanner: string;
  // Home
  yourNickname: string;
  nicknamePlaceholder: string;
  createRoom: string;
  join: string;
  gameMode: string;
  twoTeams: string;
  twoTeamsDesc: string;
  threeTeams: string;
  threeTeamsDesc: string;
  symmetricMode: string;
  symmetricModeDesc: string;
  suddenDeath: string;
  suddenDeathDesc: string;
  teamSettings: string;
  freeTeams: string;
  freeTeamsDesc: string;
  teamLimitLabel: string;
  noLimit: string;
  playersPerTeam: (n: number) => string;
  roomCode: string;
  roomCodePlaceholder: string;
  createAndInvite: string;
  enterRoom: string;
  connecting: string;
  footerNote: string;
  errNickname: string;
  errRoomCode: string;
  // Lobby
  playersCount: (n: number) => string;
  leaveRoom: string;
  copyLink: string;
  linkCopied: string;
  inviteFriends: string;
  inviteShort: string;
  roomRules: string;
  youAreHost: string;
  chooseTeamAndRole: string;
  leaveTeam: string;
  spymaster: string;
  operatives: string;
  noSpymasterYet: string;
  noOperativeYet: string;
  joinAsSpymaster: string;
  joinAsOperative: string;
  waitingChoice: string;
  incompleteTeams: string;
  missing: string;
  shuffle: string;
  startGame: string;
  starting: string;
  waitingHost: string;
  youTag: string;
  // Board & Turn
  yourTurnSpy: string;
  turnOfSpy: (team: string) => string;
  mapActive: string;
  cluePlaceholder: string;
  send: string;
  qty: string;
  tapToMarkConfirm: string;
  guesses: string;
  unlimited: string;
  remaining: (n: number) => string;
  bonusSuffix: (n: number) => string;
  endTurn: string;
  revealPrompt: (word: string) => string;
  markPrompt: (word: string) => string;
  cancel: string;
  confirmReveal: string;
  gameOver: string;
  newRound: string;
  spymasterView: string;
  operativeView: string;
  smallWordsHint: string;
  compact: string;
  zoom: string;
  // Modals
  clueHistoryTitle: string;
  accessibilityLegend: string;
  cluesInMatch: (n: number) => string;
  noCluesYet: string;
  playersInRoom: (n: number) => string;
  newRoundDesc: string;
  shuffleTeamsAuto: string;
  startNewBoardNow: string;
  backToLobby: string;
  demoInviteTitle: string;
  demoInviteDesc1: string;
  demoInviteDesc2: string;
  copyLinkAnyway: string;
  gotIt: string;
  clueSpotlightTitle: string;
  tapToContinue: string;
  turnChangedTo: (team: string) => string;
  onlineStatus: string;
  reconnectingStatus: string;
  roomClosedNotice: string;
  spymasterKeyFailedNotice: string;
  // Hidden bets & ranking
  hiddenBetBanner: (max: number) => string;
  hiddenBetSelected: (count: number, max: number) => string;
  confirmHiddenBet: string;
  hiddenBetLocked: (count: number) => string;
  hiddenBetClosedTurnStarted: string;
  hiddenBetClear: string;
  rankingTitle: string;
  tabGeneral: string;
  tabSpymaster: string;
  tabOperative: string;
  thisMatch: string;
  roomScoreboard: string;
  resetScoreboard: string;
  resetScoreboardConfirm: string;
  ptsShort: string;
  scoreOwnHits: (n: number) => string;
  scoreSpyHits: (n: number) => string;
  scoreBetHits: (n: number) => string;
  scoreSpyDecoys: (n: number) => string;
  scoreAssassinOp: (n: number) => string;
  scoreAssassinSpy: (n: number) => string;
  scoreVictoryBonus: string;
  noScoreDetails: string;
  // Timer, New Round Modes & Live Action Feed
  timerLabel: string;
  timerOff: string;
  timerFast: string;
  timerNormal: string;
  timerNormalDesc: string;
  timerFastDesc: string;
  newRoundSameTeams: string;
  newRoundSameTeamsDesc: string;
  newRoundRotateSpy: string;
  newRoundRotateSpyDesc: string;
  newRoundShuffleTeams: string;
  newRoundShuffleTeamsDesc: string;
  liveActionLabel: string;
  actionClueSent: (actor: string, word: string, count: string) => string;
  actionCardOwn: (actor: string, word: string, team: string) => string;
  actionCardOther: (actor: string, word: string, roleLabel: string) => string;
  actionCardAssassin: (actor: string, word: string) => string;
  actionTurnEnded: (actor: string, nextTeam: string) => string;
  actionTurnTimeout: (nextTeam: string) => string;
  // Duet mode & How to Play
  duetMode: string;
  duetModeDesc: string;
  duetTurnsLabel: string;
  duetTurns9: string;
  duetTurns11: string;
  duetLobbyInfo: string;
  duetSideLabel: (side: 'A' | 'B') => string;
  duetNeedTwoPlayers: string;
  duetRoomFull: string;
  duetWordsLabel: string;
  duetTurnsRemainingLabel: string;
  actionDuetCardFound: (actor: string, word: string) => string;
  actionDuetTurnEnded: (actor: string) => string;
  actionDuetTurnTimeout: string;
  duetYourTurnClue: string;
  duetPartnerTurnClue: (name: string) => string;
  duetYourTurnGuess: string;
  duetPartnerTurnGuess: (name: string) => string;
  duetMapViewHint: (side: 'A' | 'B') => string;
  duetNewRoundSamePair: string;
  duetNewRoundSamePairDesc: string;
  duetMapA: string;
  duetMapB: string;
  duetShowMyMap: string;
  duetHideMyMap: string;
  duetMapHiddenNotice: string;
  howToPlay: string;
  htpTabSummary: string;
  htpTabTeams: string;
  htpTabDuet: string;
  htpTabRules: string;
  htpSummaryP1: string;
  htpSummarySpy: string;
  htpSummaryOp: string;
  htpTeamsP1: string;
  htpTeamsP2: string;
  htpTeamsP3: string;
  htpDuetP1: string;
  htpDuetP2: string;
  htpDuetP3: string;
  htpRulesHit: string;
  htpRulesNeutral: string;
  htpRulesRival: string;
  htpRulesAssassin: string;
  htpRulesTimer: string;
  // Teams & roles
  teamRed: string;
  teamBlue: string;
  teamGreen: string;
  teamRedShort: string;
  teamBlueShort: string;
  teamGreenShort: string;
  neutral: string;
  neutralShort: string;
  assassin: string;
  assassinShort: string;
  teamPrefix: (label: string) => string;
  // Localized game outcomes
  outcomeDuetVictory: string;
  outcomeDuetOutOfTurns: string;
  outcomeDuetAssassin: string;
  outcomeTeamVictory: (winnerTeam: string) => string;
  outcomeAssassinWin: (triggeredTeam: string, winnerTeam: string) => string;
  outcomeAssassinSuddenDeathWin: (triggeredTeam: string, winnerTeam: string) => string;
  outcomeAssassinSuddenDeathTie: (triggeredTeam: string) => string;
}

const PT: Translations = {
  appTitle: 'CÓDIGO SECRETO',
  appTagline: 'Crie uma sala, compartilhe o link e jogue no celular em 2 ou 3 equipes — sem cadastro.',
  uiLanguageTitle: 'Idioma da sua tela',
  uiLanguageNote: 'Traduz a interface e as palavras das cartas apenas para você.',
  deckLanguageLabel: 'Idioma das Cartas (Baralho)',
  connected: 'Conectado',
  reconnecting: 'Reconectando...',
  disconnected: 'Desconectado',
  connectionStatusTitle: 'Status da Conexão',
  currentState: 'Estado atual',
  onlineModeTitle: 'Modo Online (Supabase Realtime)',
  onlineModeDesc: 'Sua sessão fica salva automaticamente. Se você sair para outro app e voltar, o jogo reconecta sem perder sua equipe ou papel.',
  demoModeTitle: 'Modo Demo Local (sem servidor online)',
  demoModeDesc: 'As variáveis de ambiente do Supabase não foram encontradas nesta hospedagem. Outros celulares não conseguirão entrar até configurá-las:',
  reconnectNow: 'Reconectar agora',
  reconnectingBtn: 'Reconectando...',
  onlineBanner: 'Servidor Online (Supabase Realtime) conectado. Qualquer jogador com o código ou link entra em tempo real.',
  demoBanner: 'Modo Demo Local: variáveis do Supabase não configuradas. Teste abrindo 2 abas neste mesmo navegador.',
  yourNickname: 'Seu Apelido',
  nicknamePlaceholder: 'Ex.: Agente Ana',
  createRoom: 'Criar Sala',
  join: 'Entrar',
  gameMode: 'Modo da Partida',
  twoTeams: '2 Equipes',
  twoTeamsDesc: 'Clássico 5×5 (25 palavras) • 9/8 + 7 neutras + 1 assassino',
  threeTeams: '3 Equipes',
  threeTeamsDesc: '6×6 (36 palavras) • Vermelha, Azul e Verde',
  symmetricMode: 'Modo simétrico (9/9/9)',
  symmetricModeDesc: '9 palavras para cada equipe + 8 neutras + 1 assassino.',
  suddenDeath: 'Morte súbita no assassino',
  suddenDeathDesc: 'Se ligado, revelar o assassino encerra a partida na hora.',
  teamSettings: 'Tamanho das Equipes',
  freeTeams: 'Equipes Livres',
  freeTeamsDesc: 'Qualquer quantidade de jogadores por equipe',
  teamLimitLabel: 'Limite por equipe',
  noLimit: 'Livre',
  playersPerTeam: (n) => `Máx ${n}`,
  roomCode: 'Código da Sala',
  roomCodePlaceholder: 'Ex.: K7M4',
  createAndInvite: 'Criar Sala e Convidar',
  enterRoom: 'Entrar na Sala',
  connecting: 'Conectando...',
  footerNote: '300+ palavras em PT/EN/FR • Acessível • Mobile-first',
  errNickname: 'Escolha um apelido com pelo menos 2 caracteres.',
  errRoomCode: 'Digite o código da sala (ex.: K7M4).',
  playersCount: (n) => `${n} ${n === 1 ? 'jogador' : 'jogadores'}`,
  leaveRoom: 'Sair da sala',
  copyLink: 'Copiar Link',
  linkCopied: 'Link Copiado!',
  inviteFriends: 'Convidar Amigos',
  inviteShort: 'Convidar',
  roomRules: 'Regras da Partida',
  youAreHost: 'Você é o Anfitrião',
  chooseTeamAndRole: 'Escolha sua Equipe e Papel',
  leaveTeam: 'Ficar sem equipe',
  spymaster: 'Espião Mestre',
  operatives: 'Operativos',
  noSpymasterYet: 'Nenhum Espião ainda',
  noOperativeYet: 'Nenhum Operativo ainda',
  joinAsSpymaster: 'Entrar como Espião',
  joinAsOperative: 'Entrar como Operativo',
  waitingChoice: 'Aguardando escolha',
  incompleteTeams: 'Equipes incompletas:',
  missing: 'falta',
  shuffle: 'Embaralhar',
  startGame: 'Iniciar Partida',
  starting: 'Iniciando...',
  waitingHost: 'Aguardando o anfitrião iniciar a partida...',
  youTag: '(Você)',
  yourTurnSpy: 'Sua vez! Envie uma dica para seus Operativos',
  turnOfSpy: (team) => `Vez do Espião Mestre (${team})`,
  mapActive: 'MAPA ATIVO',
  cluePlaceholder: '1 palavra (sem espaços)',
  send: 'Enviar',
  qty: 'Qtd:',
  tapToMarkConfirm: 'Toque para marcar • 2º toque revela',
  guesses: 'Palpites:',
  unlimited: '∞ (ilimitado)',
  remaining: (n) => `${n} restante(s)`,
  bonusSuffix: (n) => ` (dica ${n} + 1 bônus)`,
  endTurn: 'Encerrar turno',
  revealPrompt: (word) => `Revelar ${word}?`,
  markPrompt: (word) => `${word} marcada pela equipe`,
  cancel: 'Cancelar',
  confirmReveal: 'Revelar Carta',
  gameOver: 'Fim de Partida',
  newRound: 'Nova Partida',
  spymasterView: 'Visão do Espião Mestre (mapa secreto protegido)',
  operativeView: 'Visão do Operativo (mapa oculto)',
  smallWordsHint: 'Palavras pequenas? Use a Lupa',
  compact: 'Compacto',
  zoom: 'Lupa',
  clueHistoryTitle: 'Histórico de Dicas & Legenda',
  accessibilityLegend: 'Legenda de Acessibilidade',
  cluesInMatch: (n) => `Dicas desta partida (${n})`,
  noCluesYet: 'Nenhuma dica enviada ainda nesta partida.',
  playersInRoom: (n) => `Jogadores na Sala (${n})`,
  newRoundDesc: 'Todos os jogadores continuam na mesma sala. Inicie um novo tabuleiro agora ou volte ao lobby para trocar papéis.',
  shuffleTeamsAuto: 'Embaralhar equipes e sortear novos Espiões Mestres automaticamente',
  startNewBoardNow: 'Sortear Novo Tabuleiro Agora',
  backToLobby: 'Voltar ao Lobby (Escolher Equipes)',
  demoInviteTitle: 'Modo Demo Local Ativo',
  demoInviteDesc1: 'Você está no Modo Demo Local. Salas criadas aqui só funcionam dentro deste mesmo navegador.',
  demoInviteDesc2: 'Para convidar amigos em outros celulares, cadastre as variáveis do Supabase na hospedagem:',
  copyLinkAnyway: 'Copiar link mesmo assim',
  gotIt: 'Entendi',
  clueSpotlightTitle: 'Nova Dica do Espião!',
  tapToContinue: 'Toque para continuar',
  turnChangedTo: (team) => `Vez da ${team}!`,
  onlineStatus: 'online',
  reconnectingStatus: 'reconectando',
  roomClosedNotice: 'A sala não existe mais ou foi encerrada.',
  spymasterKeyFailedNotice: 'Não foi possível carregar o mapa secreto. Toque em "Reconectar agora".',
  hiddenBetBanner: (max) => `Aposta escondida: escolha até ${max} carta(s) da dica adversária (zero spoiler)`,
  hiddenBetSelected: (count, max) => `${count}/${max} selecionada(s)`,
  confirmHiddenBet: 'Confirmar palpite',
  hiddenBetLocked: (count) => `Palpite travado (${count} carta(s)) • resultado no fim da partida`,
  hiddenBetClosedTurnStarted: 'Apostas travadas: equipe ativa já virou carta neste turno',
  hiddenBetClear: 'Limpar',
  rankingTitle: 'Ranking da Partida',
  tabGeneral: 'Geral',
  tabSpymaster: 'Espião',
  tabOperative: 'Operativo',
  thisMatch: 'Esta partida',
  roomScoreboard: 'Placar da sala',
  resetScoreboard: 'Zerar placar',
  resetScoreboardConfirm: 'Zerar placar acumulado da sala?',
  ptsShort: 'pts',
  scoreOwnHits: (n) => `${n} acerto(s) na vez (+${n})`,
  scoreSpyHits: (n) => `${n} acerto(s) com sua dica (+${n})`,
  scoreBetHits: (n) => `${n} aposta(s) certa(s) (+${n})`,
  scoreSpyDecoys: (n) => `${n} despiste(s) como espião (+${n})`,
  scoreAssassinOp: (n) => `Assassino revelado (-${n * 2})`,
  scoreAssassinSpy: (n) => `Time no assassino (-${n})`,
  scoreVictoryBonus: 'Bônus de vitória (+3)',
  noScoreDetails: 'Sem pontos registrados ainda.',
  timerLabel: 'Timer por Turno',
  timerOff: 'Desligado',
  timerFast: 'Rápido',
  timerNormal: 'Normal',
  timerNormalDesc: 'Espião 2m30 / 1m30 • Operativos 1m',
  timerFastDesc: 'Espião 1m30 / 1m • Operativos 45s',
  newRoundSameTeams: 'Novas cartas (mesmas equipes)',
  newRoundSameTeamsDesc: 'Mantém exatamente os mesmos times e Espiões Mestres.',
  newRoundRotateSpy: 'Inverter papéis (mesmas equipes)',
  newRoundRotateSpyDesc: 'Mantém os times e faz rotação do Espião Mestre com um Operativo.',
  newRoundShuffleTeams: 'Sortear novas equipes',
  newRoundShuffleTeamsDesc: 'Embaralha todos os jogadores em equipes e papéis novos.',
  liveActionLabel: 'Última ação',
  actionClueSent: (actor, word, count) => `${actor} enviou a dica ${word} • ${count}`,
  actionCardOwn: (actor, word, team) => `${actor} revelou ${word} (${team} • +1)`,
  actionCardOther: (actor, word, roleLabel) => `${actor} revelou ${word} (${roleLabel})`,
  actionCardAssassin: (actor, word) => `${actor} revelou ${word} (Assassino!)`,
  actionTurnEnded: (actor, nextTeam) => `${actor} encerrou o turno • Vez da ${nextTeam}`,
  actionTurnTimeout: (nextTeam) => `Tempo esgotado! Vez passou para a ${nextTeam}`,
  duetMode: 'Dupla (2P)',
  duetModeDesc: 'Cooperativo 5×5 • 15 palavras em 9 turnos',
  duetTurnsLabel: 'Limite de turnos (Dupla)',
  duetTurns9: '9 turnos (Padrão)',
  duetTurns11: '11 turnos (Tranquilo)',
  duetLobbyInfo: 'Modo Cooperativo (2 jogadores): ambos jogam juntos contra o jogo, cada um vendo um mapa secreto diferente.',
  duetSideLabel: (side) => `Mapa ${side}`,
  duetNeedTwoPlayers: 'Aguardando o 2º jogador entrar na sala para começar o Modo Dupla.',
  duetRoomFull: 'Sala do Modo Dupla completa (máximo 2 jogadores).',
  duetWordsLabel: 'Encontradas',
  duetTurnsRemainingLabel: 'Turnos',
  actionDuetCardFound: (actor, word) => `${actor} revelou ${word} (Encontrado! +1)`,
  actionDuetTurnEnded: (actor) => `${actor} encerrou o turno (-1 turno)`,
  actionDuetTurnTimeout: 'Tempo esgotado! (-1 turno)',
  duetYourTurnClue: 'Sua vez! Dê uma dica olhando o seu mapa',
  duetPartnerTurnClue: (name) => `Aguardando dica de ${name}...`,
  duetYourTurnGuess: 'Sua vez de adivinhar! Toque 2× para revelar',
  duetPartnerTurnGuess: (name) => `${name} está adivinhando sua dica...`,
  duetMapViewHint: (side) => `Seu mapa secreto (${side}) • 9 verdes, 3 assassinos`,
  duetNewRoundSamePair: 'Nova partida (mesma dupla)',
  duetNewRoundSamePairDesc: 'Novas 25 cartas invertendo quem começa dando a dica.',
  duetMapA: 'Mapa A',
  duetMapB: 'Mapa B',
  duetShowMyMap: 'Ver meu mapa',
  duetHideMyMap: 'Ocultar meu mapa',
  duetMapHiddenNotice: 'Seu mapa está oculto para não te confundir — uma carta preta ou neutra para você pode ser verde para o seu parceiro.',
  howToPlay: 'Como Jogar',
  htpTabSummary: 'Resumo',
  htpTabTeams: '2 e 3 Equipes',
  htpTabDuet: 'Modo Dupla',
  htpTabRules: 'Regras rápidas',
  htpSummaryP1: 'Código Secreto é um jogo de associação de palavras! O objetivo é encontrar todas as palavras da sua equipe antes dos adversários (ou juntos, no Modo Dupla).',
  htpSummarySpy: 'Espião Mestre: vê o mapa secreto de cores e envia uma dica de 1 palavra (sem espaços) + um número indicando quantas cartas se relacionam a ela.',
  htpSummaryOp: 'Operativo: vê apenas as palavras. Toca nas cartas para marcar e confirma com 2º toque para revelar (até N + 1 palpites por turno).',
  htpTeamsP1: '2 Equipes (5×5 = 25 cartas): 1ª equipe tem 9 palavras, 2ª tem 8, 7 neutras e 1 assassino. 3 Equipes (6×6 = 36 cartas): Vermelha, Azul e Verde (10/9/9 ou simétrico 9/9/9).',
  htpTeamsP2: 'Sempre existe no máximo 1 Espião Mestre por equipe e quantos Operativos quiserem jogar juntos.',
  htpTeamsP3: 'Apostas escondidas (zero spoiler): fora da sua vez, Operativos podem apostar em até N cartas da dica adversária antes da 1ª carta ser virada. Tudo só é apurado no ranking final!',
  htpDuetP1: '2 jogadores cooperativos (5×5 = 25 cartas): cada jogador recebe um mapa secreto diferente (9 verdes, 3 assassinos e 13 neutras), somando 15 palavras verdes únicas.',
  htpDuetP2: 'Vocês se alternam dando dicas e adivinhando em até 9 turnos (ou 11 no modo tranquilo). Encontrem as 15 palavras antes dos turnos acabarem!',
  htpDuetP3: 'Carta neutra no mapa do parceiro marca um aviso discreto desse lado e consome 1 turno, mas NÃO bloqueia a carta (ela ainda pode ser verde no outro mapa!). Assassino encerra em derrota.',
  htpRulesHit: 'Acerto da sua equipe: revela a carta, ganha +1 ponto e pode continuar chutando ou encerrar o turno.',
  htpRulesNeutral: 'Carta neutra: revela a carta e encerra o turno imediatamente.',
  htpRulesRival: 'Carta rival: revela, conta ponto/progresso para a equipe dona da carta e encerra seu turno.',
  htpRulesAssassin: 'Assassino: elimina sua equipe imediatamente (em 2 equipes ou Dupla, encerra o jogo na hora).',
  htpRulesTimer: 'Timer zerado: passa a vez automaticamente para a próxima equipe (e trava apostas escondidas do turno).',
  teamRed: 'Vermelha',
  teamBlue: 'Azul',
  teamGreen: 'Verde',
  teamRedShort: 'VERM',
  teamBlueShort: 'AZUL',
  teamGreenShort: 'VERD',
  neutral: 'Neutra',
  neutralShort: 'NEUT',
  assassin: 'Assassino',
  assassinShort: 'ASSA',
  teamPrefix: (label) => `Equipe ${label}`,
  outcomeDuetVictory: 'Parabéns! A dupla encontrou todas as 15 palavras!',
  outcomeDuetOutOfTurns: 'Os turnos acabaram! A dupla não conseguiu encontrar todas as 15 palavras a tempo.',
  outcomeDuetAssassin: 'Um Assassino foi revelado! Fim de jogo para a dupla.',
  outcomeTeamVictory: (winnerTeam) => `${winnerTeam} revelou todas as suas palavras e venceu!`,
  outcomeAssassinWin: (triggeredTeam, winnerTeam) => `${triggeredTeam} revelou o Assassino! ${winnerTeam} venceu a partida.`,
  outcomeAssassinSuddenDeathWin: (triggeredTeam, winnerTeam) => `Morte súbita! ${triggeredTeam} revelou o Assassino. ${winnerTeam} venceu com menos palavras restantes.`,
  outcomeAssassinSuddenDeathTie: (triggeredTeam) => `Morte súbita! ${triggeredTeam} revelou o Assassino. Empate entre as equipes sobreviventes.`,
};

const EN: Translations = {
  appTitle: 'CODENAMES',
  appTagline: 'Create a room, share the link, and play on mobile in 2 or 3 teams — no sign-up required.',
  uiLanguageTitle: 'Your language',
  uiLanguageNote: 'Translates the interface and card words only for you.',
  deckLanguageLabel: 'Card Deck Language',
  connected: 'Connected',
  reconnecting: 'Reconnecting...',
  disconnected: 'Disconnected',
  connectionStatusTitle: 'Connection Status',
  currentState: 'Current state',
  onlineModeTitle: 'Online Mode (Supabase Realtime)',
  onlineModeDesc: 'Your session is saved automatically. If you switch apps and come back, the game reconnects with your team and role intact.',
  demoModeTitle: 'Local Demo Mode (no online server)',
  demoModeDesc: 'Supabase environment variables were not found on this host. Other phones cannot join until configured:',
  reconnectNow: 'Reconnect now',
  reconnectingBtn: 'Reconnecting...',
  onlineBanner: 'Online Server (Supabase Realtime) connected. Anyone with the code or link can join live.',
  demoBanner: 'Local Demo Mode: Supabase env vars missing. Test by opening 2 tabs in this browser.',
  yourNickname: 'Your Nickname',
  nicknamePlaceholder: 'e.g. Agent Alex',
  createRoom: 'Create Room',
  join: 'Join',
  gameMode: 'Game Mode',
  twoTeams: '2 Teams',
  twoTeamsDesc: 'Classic 5×5 (25 words) • 9/8 + 7 neutral + 1 assassin',
  threeTeams: '3 Teams',
  threeTeamsDesc: '6×6 (36 words) • Red, Blue, and Green',
  symmetricMode: 'Symmetric mode (9/9/9)',
  symmetricModeDesc: '9 words per team + 8 neutral + 1 assassin.',
  suddenDeath: 'Sudden death on assassin',
  suddenDeathDesc: 'If enabled, revealing the assassin ends the match immediately.',
  teamSettings: 'Team Size',
  freeTeams: 'Open Teams',
  freeTeamsDesc: 'Any number of players per team',
  teamLimitLabel: 'Limit per team',
  noLimit: 'Open',
  playersPerTeam: (n) => `Max ${n}`,
  roomCode: 'Room Code',
  roomCodePlaceholder: 'e.g. K7M4',
  createAndInvite: 'Create Room & Invite',
  enterRoom: 'Join Room',
  connecting: 'Connecting...',
  footerNote: '300+ words in PT/EN/FR • Accessible • Mobile-first',
  errNickname: 'Choose a nickname with at least 2 characters.',
  errRoomCode: 'Enter the room code (e.g. K7M4).',
  playersCount: (n) => `${n} ${n === 1 ? 'player' : 'players'}`,
  leaveRoom: 'Leave room',
  copyLink: 'Copy Link',
  linkCopied: 'Link Copied!',
  inviteFriends: 'Invite Friends',
  inviteShort: 'Invite',
  roomRules: 'Match Rules',
  youAreHost: 'You are the Host',
  chooseTeamAndRole: 'Choose Your Team & Role',
  leaveTeam: 'Leave team',
  spymaster: 'Spymaster',
  operatives: 'Operatives',
  noSpymasterYet: 'No Spymaster yet',
  noOperativeYet: 'No Operative yet',
  joinAsSpymaster: 'Join as Spymaster',
  joinAsOperative: 'Join as Operative',
  waitingChoice: 'Waiting to pick',
  incompleteTeams: 'Incomplete teams:',
  missing: 'missing',
  shuffle: 'Shuffle',
  startGame: 'Start Match',
  starting: 'Starting...',
  waitingHost: 'Waiting for the host to start the match...',
  youTag: '(You)',
  yourTurnSpy: 'Your turn! Send a clue to your Operatives',
  turnOfSpy: (team) => `${team} Spymaster's turn`,
  mapActive: 'MAP ACTIVE',
  cluePlaceholder: '1 word (no spaces)',
  send: 'Send',
  qty: 'Count:',
  tapToMarkConfirm: 'Tap to mark • 2nd tap reveals',
  guesses: 'Guesses:',
  unlimited: '∞ (unlimited)',
  remaining: (n) => `${n} left`,
  bonusSuffix: (n) => ` (clue ${n} + 1 bonus)`,
  endTurn: 'End turn',
  revealPrompt: (word) => `Reveal ${word}?`,
  markPrompt: (word) => `${word} marked`,
  cancel: 'Cancel',
  confirmReveal: 'Reveal Card',
  gameOver: 'Game Over',
  newRound: 'New Match',
  spymasterView: 'Spymaster View (secret key protected)',
  operativeView: 'Operative View (secret key hidden)',
  smallWordsHint: 'Small words? Use Zoom',
  compact: 'Compact',
  zoom: 'Zoom',
  clueHistoryTitle: 'Clue History & Legend',
  accessibilityLegend: 'Accessibility Legend',
  cluesInMatch: (n) => `Clues in this match (${n})`,
  noCluesYet: 'No clues sent yet in this match.',
  playersInRoom: (n) => `Players in Room (${n})`,
  newRoundDesc: 'All players stay in the same room. Start a new board now or return to the lobby to switch roles.',
  shuffleTeamsAuto: 'Shuffle teams and assign new Spymasters automatically',
  startNewBoardNow: 'Deal New Board Now',
  backToLobby: 'Back to Lobby (Pick Teams)',
  demoInviteTitle: 'Local Demo Mode Active',
  demoInviteDesc1: 'You are in Local Demo Mode. Rooms created here only work inside this browser.',
  demoInviteDesc2: 'To invite friends on other phones, configure the Supabase env vars on your host:',
  copyLinkAnyway: 'Copy link anyway',
  gotIt: 'Got it',
  clueSpotlightTitle: 'New Spymaster Clue!',
  tapToContinue: 'Tap to continue',
  turnChangedTo: (team) => `${team}'s Turn!`,
  onlineStatus: 'online',
  reconnectingStatus: 'reconnecting',
  roomClosedNotice: 'This room no longer exists or has been closed.',
  spymasterKeyFailedNotice: 'Could not load the secret key map. Tap "Reconnect now".',
  hiddenBetBanner: (max) => `Hidden bet: pick up to ${max} card(s) for the opponent's clue (zero spoiler)`,
  hiddenBetSelected: (count, max) => `${count}/${max} selected`,
  confirmHiddenBet: 'Confirm guess',
  hiddenBetLocked: (count) => `Guess locked (${count} card(s)) • scored at game end`,
  hiddenBetClosedTurnStarted: 'Bets locked: active team already revealed a card this turn',
  hiddenBetClear: 'Clear',
  rankingTitle: 'Match Ranking',
  tabGeneral: 'Overall',
  tabSpymaster: 'Spymaster',
  tabOperative: 'Operative',
  thisMatch: 'This match',
  roomScoreboard: 'Room total',
  resetScoreboard: 'Reset scores',
  resetScoreboardConfirm: 'Reset accumulated room scores?',
  ptsShort: 'pts',
  scoreOwnHits: (n) => `${n} own-turn hit(s) (+${n})`,
  scoreSpyHits: (n) => `${n} clue hit(s) (+${n})`,
  scoreBetHits: (n) => `${n} hidden bet hit(s) (+${n})`,
  scoreSpyDecoys: (n) => `${n} spy decoy(s) (+${n})`,
  scoreAssassinOp: (n) => `Revealed assassin (-${n * 2})`,
  scoreAssassinSpy: (n) => `Team hit assassin (-${n})`,
  scoreVictoryBonus: 'Victory bonus (+3)',
  noScoreDetails: 'No points scored yet.',
  timerLabel: 'Turn Timer',
  timerOff: 'Off',
  timerFast: 'Fast',
  timerNormal: 'Normal',
  timerNormalDesc: 'Spy 2m30 / 1m30 • Operatives 1m',
  timerFastDesc: 'Spy 1m30 / 1m • Operatives 45s',
  newRoundSameTeams: 'New cards (same teams & roles)',
  newRoundSameTeamsDesc: 'Keep the exact same teams and Spymasters.',
  newRoundRotateSpy: 'Rotate roles (same teams)',
  newRoundRotateSpyDesc: 'Keep teams and rotate Spymaster with an Operative.',
  newRoundShuffleTeams: 'Shuffle new teams',
  newRoundShuffleTeamsDesc: 'Randomize everyone into fresh teams and roles.',
  liveActionLabel: 'Last action',
  actionClueSent: (actor, word, count) => `${actor} gave clue ${word} • ${count}`,
  actionCardOwn: (actor, word, team) => `${actor} revealed ${word} (${team} • +1)`,
  actionCardOther: (actor, word, roleLabel) => `${actor} revealed ${word} (${roleLabel})`,
  actionCardAssassin: (actor, word) => `${actor} revealed ${word} (Assassin!)`,
  actionTurnEnded: (actor, nextTeam) => `${actor} ended turn • ${nextTeam}'s turn`,
  actionTurnTimeout: (nextTeam) => `Time's up! Turn passed to ${nextTeam}`,
  duetMode: 'Duet (2P)',
  duetModeDesc: 'Co-op 5×5 • 15 words in 9 turns',
  duetTurnsLabel: 'Turn limit (Duet)',
  duetTurns9: '9 turns (Standard)',
  duetTurns11: '11 turns (Relaxed)',
  duetLobbyInfo: 'Co-op Mode (2 players): work together against the game, each seeing a different secret key map.',
  duetSideLabel: (side) => `Map ${side}`,
  duetNeedTwoPlayers: 'Waiting for the 2nd player to join before starting Duet Mode.',
  duetRoomFull: 'Duet Mode room is full (max 2 players).',
  duetWordsLabel: 'Found',
  duetTurnsRemainingLabel: 'Turns left',
  actionDuetCardFound: (actor, word) => `${actor} revealed ${word} (Found! +1)`,
  actionDuetTurnEnded: (actor) => `${actor} ended the turn (-1 turn)`,
  actionDuetTurnTimeout: "Time's up! (-1 turn)",
  duetYourTurnClue: 'Your turn! Give a clue using your secret map',
  duetPartnerTurnClue: (name) => `Waiting for ${name}'s clue...`,
  duetYourTurnGuess: 'Your turn to guess! Tap twice to reveal',
  duetPartnerTurnGuess: (name) => `${name} is guessing your clue...`,
  duetMapViewHint: (side) => `Your secret map (${side}) • 9 green, 3 assassins`,
  duetNewRoundSamePair: 'New match (same duo)',
  duetNewRoundSamePairDesc: 'Deal 25 new cards and swap who gives the first clue.',
  duetMapA: 'Map A',
  duetMapB: 'Map B',
  duetShowMyMap: 'Show my map',
  duetHideMyMap: 'Hide my map',
  duetMapHiddenNotice: 'Your map is hidden so it won’t confuse you — a black or neutral card for you may be green for your partner.',
  howToPlay: 'How to Play',
  htpTabSummary: 'Summary',
  htpTabTeams: '2 & 3 Teams',
  htpTabDuet: 'Duet Mode',
  htpTabRules: 'Quick Rules',
  htpSummaryP1: 'Codenames is a word association game! Find all of your team’s secret words before the other teams (or together in Duet Mode).',
  htpSummarySpy: 'Spymaster: sees the secret color key and gives a 1-word clue (no spaces) + a number showing how many cards relate to it.',
  htpSummaryOp: 'Operative: sees only the words. Tap to mark cards and tap again to reveal (up to N + 1 guesses per turn).',
  htpTeamsP1: '2 Teams (5×5 = 25 cards): 9/8 team cards, 7 neutral, 1 assassin. 3 Teams (6×6 = 36 cards): Red, Blue, and Green (10/9/9 or symmetric 9/9/9).',
  htpTeamsP2: 'Always at most 1 Spymaster per team and as many Operatives as you want.',
  htpTeamsP3: 'Hidden bets (zero spoiler): off-turn Operatives can lock up to N secret guesses on the opponent’s clue before the 1st card is flipped. Scored only at game end!',
  htpDuetP1: '2-player co-op (5×5 = 25 cards): each player sees a different secret map (9 green, 3 assassins, 13 neutral), totaling 15 unique green words.',
  htpDuetP2: 'Take turns giving clues and guessing within 9 turns (or 11 in relaxed mode). Find all 15 words before turns run out!',
  htpDuetP3: 'A neutral guess adds a subtle mark for that side and uses 1 turn, but does NOT lock the card (it may still be green on the other map!). Hitting an assassin ends in defeat.',
  htpRulesHit: 'Your team’s card: reveals it, scores +1 point, and lets you keep guessing or end your turn.',
  htpRulesNeutral: 'Neutral card: reveals it and ends your turn immediately.',
  htpRulesRival: 'Opponent’s card: reveals it, counts toward that opponent’s team, and ends your turn.',
  htpRulesAssassin: 'Assassin: eliminates your team immediately (instant game over in 2 Teams or Duet).',
  htpRulesTimer: 'Timer expires: automatically passes the turn to the next team (and locks open hidden bets).',
  teamRed: 'Red',
  teamBlue: 'Blue',
  teamGreen: 'Green',
  teamRedShort: 'RED',
  teamBlueShort: 'BLUE',
  teamGreenShort: 'GRN',
  neutral: 'Neutral',
  neutralShort: 'NEU',
  assassin: 'Assassin',
  assassinShort: 'ASSN',
  teamPrefix: (label) => `${label} Team`,
  outcomeDuetVictory: 'Congratulations! The duo found all 15 words!',
  outcomeDuetOutOfTurns: 'Out of turns! The duo could not find all 15 words in time.',
  outcomeDuetAssassin: 'An Assassin was revealed! Game over for the duo.',
  outcomeTeamVictory: (winnerTeam) => `${winnerTeam} revealed all of their words and won!`,
  outcomeAssassinWin: (triggeredTeam, winnerTeam) => `${triggeredTeam} revealed the Assassin! ${winnerTeam} won the match.`,
  outcomeAssassinSuddenDeathWin: (triggeredTeam, winnerTeam) => `Sudden death! ${triggeredTeam} revealed the Assassin. ${winnerTeam} won with fewer words remaining.`,
  outcomeAssassinSuddenDeathTie: (triggeredTeam) => `Sudden death! ${triggeredTeam} revealed the Assassin. Tie between the surviving teams.`,
};

const FR: Translations = {
  appTitle: 'CODE SECRET',
  appTagline: 'Créez un salon, partagez le lien et jouez sur mobile en 2 ou 3 équipes — sans inscription.',
  uiLanguageTitle: 'Votre langue',
  uiLanguageNote: 'Traduit l’interface et les mots des cartes uniquement pour vous.',
  deckLanguageLabel: 'Langue des Cartes (Paquet)',
  connected: 'Connecté',
  reconnecting: 'Reconnexion...',
  disconnected: 'Déconnecté',
  connectionStatusTitle: 'État de la Connexion',
  currentState: 'État actuel',
  onlineModeTitle: 'Mode En Ligne (Supabase Realtime)',
  onlineModeDesc: 'Votre session est sauvegardée automatiquement. Si vous changez d’app et revenez, le jeu se reconnecte avec votre équipe et votre rôle.',
  demoModeTitle: 'Mode Démo Local (sans serveur en ligne)',
  demoModeDesc: 'Les variables d’environnement Supabase sont absentes sur cet hébergement. Les autres téléphones ne pourront pas rejoindre :',
  reconnectNow: 'Reconnecter maintenant',
  reconnectingBtn: 'Reconnexion...',
  onlineBanner: 'Serveur En Ligne (Supabase Realtime) connecté. Tout joueur avec le code ou le lien peut rejoindre en direct.',
  demoBanner: 'Mode Démo Local : variables Supabase manquantes. Testez avec 2 onglets dans ce navigateur.',
  yourNickname: 'Votre Pseudo',
  nicknamePlaceholder: 'Ex. : Agent Camille',
  createRoom: 'Créer un Salon',
  join: 'Rejoindre',
  gameMode: 'Mode de Jeu',
  twoTeams: '2 Équipes',
  twoTeamsDesc: 'Classique 5×5 (25 mots) • 9/8 + 7 neutres + 1 assassin',
  threeTeams: '3 Équipes',
  threeTeamsDesc: '6×6 (36 mots) • Rouge, Bleue et Verte',
  symmetricMode: 'Mode symétrique (9/9/9)',
  symmetricModeDesc: '9 mots par équipe + 8 neutres + 1 assassin.',
  suddenDeath: 'Mort subite sur l’assassin',
  suddenDeathDesc: 'Si activé, révéler l’assassin termine immédiatement la partie.',
  teamSettings: 'Taille des Équipes',
  freeTeams: 'Équipes Libres',
  freeTeamsDesc: 'Nombre illimité de joueurs par équipe',
  teamLimitLabel: 'Limite par équipe',
  noLimit: 'Libre',
  playersPerTeam: (n) => `Max ${n}`,
  roomCode: 'Code du Salon',
  roomCodePlaceholder: 'Ex. : K7M4',
  createAndInvite: 'Créer et Inviter',
  enterRoom: 'Rejoindre le Salon',
  connecting: 'Connexion...',
  footerNote: '300+ mots en PT/EN/FR • Accessible • Mobile-first',
  errNickname: 'Choisissez un pseudo d’au moins 2 caractères.',
  errRoomCode: 'Entrez le code du salon (ex. : K7M4).',
  playersCount: (n) => `${n} ${n === 1 ? 'joueur' : 'joueurs'}`,
  leaveRoom: 'Quitter le salon',
  copyLink: 'Copier le Lien',
  linkCopied: 'Lien Copié !',
  inviteFriends: 'Inviter des Amis',
  inviteShort: 'Inviter',
  roomRules: 'Règles de la Partie',
  youAreHost: 'Vous êtes l’Hôte',
  chooseTeamAndRole: 'Choisissez votre Équipe et Rôle',
  leaveTeam: 'Quitter l’équipe',
  spymaster: 'Maître-Espion',
  operatives: 'Agents',
  noSpymasterYet: 'Aucun Maître-Espion',
  noOperativeYet: 'Aucun Agent',
  joinAsSpymaster: 'Devenir Maître-Espion',
  joinAsOperative: 'Devenir Agent',
  waitingChoice: 'En attente',
  incompleteTeams: 'Équipes incomplètes :',
  missing: 'manque',
  shuffle: 'Mélanger',
  startGame: 'Lancer la Partie',
  starting: 'Lancement...',
  waitingHost: 'En attente de l’hôte pour démarrer la partie...',
  youTag: '(Vous)',
  yourTurnSpy: 'À vous ! Envoyez un indice à vos Agents',
  turnOfSpy: (team) => `Tour du Maître-Espion (${team})`,
  mapActive: 'CARTE ACTIVE',
  cluePlaceholder: '1 mot (sans espaces)',
  send: 'Envoyer',
  qty: 'Nb :',
  tapToMarkConfirm: 'Touchez pour marquer • 2e touche révèle',
  guesses: 'Essais :',
  unlimited: '∞ (illimité)',
  remaining: (n) => `${n} restant(s)`,
  bonusSuffix: (n) => ` (indice ${n} + 1 bonus)`,
  endTurn: 'Fin du tour',
  revealPrompt: (word) => `Révéler ${word} ?`,
  markPrompt: (word) => `${word} marqué`,
  cancel: 'Annuler',
  confirmReveal: 'Révéler',
  gameOver: 'Fin de Partie',
  newRound: 'Nouvelle Partie',
  spymasterView: 'Vue Maître-Espion (clé secrète protégée)',
  operativeView: 'Vue Agent (clé secrète cachée)',
  smallWordsHint: 'Mots petits ? Utilisez la Loupe',
  compact: 'Compact',
  zoom: 'Loupe',
  clueHistoryTitle: 'Historique & Légende',
  accessibilityLegend: 'Légende d’Accessibilité',
  cluesInMatch: (n) => `Indices de cette partie (${n})`,
  noCluesYet: 'Aucun indice envoyé pour le moment.',
  playersInRoom: (n) => `Joueurs dans le Salon (${n})`,
  newRoundDesc: 'Tous les joueurs restent dans le même salon. Lancez une nouvelle grille ou retournez au lobby.',
  shuffleTeamsAuto: 'Mélanger les équipes et tirer de nouveaux Maîtres-Espions',
  startNewBoardNow: 'Nouvelle Grille Maintenant',
  backToLobby: 'Retour au Lobby (Équipes)',
  demoInviteTitle: 'Mode Démo Local Actif',
  demoInviteDesc1: 'Vous êtes en Mode Démo Local. Les salons créés ici ne fonctionnent que dans ce navigateur.',
  demoInviteDesc2: 'Pour inviter des amis sur d’autres téléphones, configurez les variables Supabase :',
  copyLinkAnyway: 'Copier le lien quand même',
  gotIt: 'Compris',
  clueSpotlightTitle: 'Nouvel Indice !',
  tapToContinue: 'Touchez pour continuer',
  turnChangedTo: (team) => `Tour : ${team} !`,
  onlineStatus: 'en ligne',
  reconnectingStatus: 'reconnexion',
  roomClosedNotice: 'Ce salon n’existe plus ou a été fermé.',
  spymasterKeyFailedNotice: 'Impossible de charger la carte secrète. Touchez « Reconnecter maintenant ».',
  hiddenBetBanner: (max) => `Pari caché : choisissez jusqu’à ${max} carte(s) (zéro spoiler)`,
  hiddenBetSelected: (count, max) => `${count}/${max} sélectionnée(s)`,
  confirmHiddenBet: 'Confirmer le pari',
  hiddenBetLocked: (count) => `Pari verrouillé (${count} carte(s)) • score en fin de partie`,
  hiddenBetClosedTurnStarted: 'Paris verrouillés : l’équipe active a déjà révélé une carte',
  hiddenBetClear: 'Effacer',
  rankingTitle: 'Classement',
  tabGeneral: 'Général',
  tabSpymaster: 'Espion',
  tabOperative: 'Agent',
  thisMatch: 'Cette partie',
  roomScoreboard: 'Score du salon',
  resetScoreboard: 'Réinitialiser',
  resetScoreboardConfirm: 'Réinitialiser le score cumulé du salon ?',
  ptsShort: 'pts',
  scoreOwnHits: (n) => `${n} bonne(s) carte(s) (+${n})`,
  scoreSpyHits: (n) => `${n} carte(s) sur votre indice (+${n})`,
  scoreBetHits: (n) => `${n} pari(s) réussi(s) (+${n})`,
  scoreSpyDecoys: (n) => `${n} piège(s) d’espion (+${n})`,
  scoreAssassinOp: (n) => `Assassin révélé (-${n * 2})`,
  scoreAssassinSpy: (n) => `Équipe sur l’assassin (-${n})`,
  scoreVictoryBonus: 'Bonus victoire (+3)',
  noScoreDetails: 'Aucun point pour le moment.',
  timerLabel: 'Chrono par Tour',
  timerOff: 'Désactivé',
  timerFast: 'Rapide',
  timerNormal: 'Normal',
  timerNormalDesc: 'Espion 2m30 / 1m30 • Agents 1m',
  timerFastDesc: 'Espion 1m30 / 1m • Agents 45s',
  newRoundSameTeams: 'Nouvelles cartes (mêmes équipes)',
  newRoundSameTeamsDesc: 'Garde exactement les mêmes équipes et Maîtres-Espions.',
  newRoundRotateSpy: 'Inverser les rôles (mêmes équipes)',
  newRoundRotateSpyDesc: 'Garde les équipes et fait tourner le rôle de Maître-Espion.',
  newRoundShuffleTeams: 'Tirer de nouvelles équipes',
  newRoundShuffleTeamsDesc: 'Mélange tous les joueurs dans de nouvelles équipes.',
  liveActionLabel: 'Dernière action',
  actionClueSent: (actor, word, count) => `${actor} a donné l’indice ${word} • ${count}`,
  actionCardOwn: (actor, word, team) => `${actor} a révélé ${word} (${team} • +1)`,
  actionCardOther: (actor, word, roleLabel) => `${actor} a révélé ${word} (${roleLabel})`,
  actionCardAssassin: (actor, word) => `${actor} a révélé ${word} (Assassin !)`,
  actionTurnEnded: (actor, nextTeam) => `${actor} a fini son tour • Tour : ${nextTeam}`,
  actionTurnTimeout: (nextTeam) => `Temps écoulé ! Tour passé à : ${nextTeam}`,
  duetMode: 'Duo (2J)',
  duetModeDesc: 'Coop 5×5 • 15 mots en 9 tours',
  duetTurnsLabel: 'Limite de tours (Duo)',
  duetTurns9: '9 tours (Standard)',
  duetTurns11: '11 tours (Détendu)',
  duetLobbyInfo: 'Mode Coopératif (2 joueurs) : jouez ensemble contre le jeu, chacun voyant une carte secrète différente.',
  duetSideLabel: (side) => `Carte ${side}`,
  duetNeedTwoPlayers: 'En attente du 2e joueur pour lancer le Mode Duo.',
  duetRoomFull: 'Salon Mode Duo complet (max 2 joueurs).',
  duetWordsLabel: 'Trouvés',
  duetTurnsRemainingLabel: 'Tours restants',
  actionDuetCardFound: (actor, word) => `${actor} a révélé ${word} (Trouvé ! +1)`,
  actionDuetTurnEnded: (actor) => `${actor} a terminé le tour (-1 tour)`,
  actionDuetTurnTimeout: 'Temps écoulé ! (-1 tour)',
  duetYourTurnClue: 'À vous ! Donnez un indice selon votre carte',
  duetPartnerTurnClue: (name) => `En attente de l’indice de ${name}...`,
  duetYourTurnGuess: 'À vous de deviner ! Touchez 2× pour révéler',
  duetPartnerTurnGuess: (name) => `${name} devine votre indice...`,
  duetMapViewHint: (side) => `Votre carte secrète (${side}) • 9 verts, 3 assassins`,
  duetNewRoundSamePair: 'Nouvelle partie (même duo)',
  duetNewRoundSamePairDesc: '25 nouvelles cartes en inversant qui commence.',
  duetMapA: 'Carte A',
  duetMapB: 'Carte B',
  duetShowMyMap: 'Voir ma carte',
  duetHideMyMap: 'Masquer ma carte',
  duetMapHiddenNotice: 'Votre carte est masquée pour ne pas vous tromper — une carte noire ou neutre pour vous peut être verte pour votre partenaire.',
  howToPlay: 'Comment Jouer',
  htpTabSummary: 'Résumé',
  htpTabTeams: '2 & 3 Équipes',
  htpTabDuet: 'Mode Duo',
  htpTabRules: 'Règles rapides',
  htpSummaryP1: 'Code Secret est un jeu d’association de mots ! Trouvez tous les mots de votre équipe avant les adversaires (ou ensemble en Mode Duo).',
  htpSummarySpy: 'Maître-Espion : voit la grille secrète et donne un indice de 1 mot (sans espaces) + un chiffre indiquant combien de cartes y sont liées.',
  htpSummaryOp: 'Agent : ne voit que les mots. Touchez pour marquer et retouchez pour révéler (jusqu’à N + 1 essais par tour).',
  htpTeamsP1: '2 Équipes (5×5 = 25 cartes) : 9/8 mots, 7 neutres, 1 assassin. 3 Équipes (6×6 = 36 cartes) : Rouge, Bleue et Verte (10/9/9 ou 9/9/9).',
  htpTeamsP2: 'Toujours au maximum 1 Maître-Espion par équipe et autant d’Agents que souhaité.',
  htpTeamsP3: 'Paris cachés (zéro spoiler) : hors de leur tour, les Agents peuvent parier sur jusqu’à N cartes avant la 1re révélation. Calculés uniquement en fin de partie !',
  htpDuetP1: 'Coop à 2 joueurs (5×5 = 25 cartes) : chacun voit une grille différente (9 verts, 3 assassins, 13 neutres), soit 15 mots verts uniques à trouver.',
  htpDuetP2: 'Alternez indices et essais en 9 tours max (ou 11 en mode détendu). Trouvez les 15 mots avant la fin des tours !',
  htpDuetP3: 'Une carte neutre ajoute un marqueur discret de ce côté et consomme 1 tour, sans bloquer la carte (elle peut être verte chez l’autre !). Un assassin fait perdre immédiatement.',
  htpRulesHit: 'Bonne carte : révélée, +1 point, vous pouvez continuer ou finir le tour.',
  htpRulesNeutral: 'Carte neutre : révélée et termine votre tour immédiatement.',
  htpRulesRival: 'Carte adverse : révélée, compte pour l’équipe adverse et termine votre tour.',
  htpRulesAssassin: 'Assassin : élimine votre équipe immédiatement (défaite directe en 2 Équipes ou Duo).',
  htpRulesTimer: 'Chrono écoulé : passe automatiquement le tour à l’équipe suivante (et verrouille les paris).',
  teamRed: 'Rouge',
  teamBlue: 'Bleue',
  teamGreen: 'Verte',
  teamRedShort: 'ROUGE',
  teamBlueShort: 'BLEU',
  teamGreenShort: 'VERT',
  neutral: 'Neutre',
  neutralShort: 'NEUTRE',
  assassin: 'Assassin',
  assassinShort: 'ASSA',
  teamPrefix: (label) => `Équipe ${label}`,
  outcomeDuetVictory: 'Bravo ! Le duo a trouvé les 15 mots !',
  outcomeDuetOutOfTurns: "Les tours sont épuisés ! Le duo n'a pas réussi à trouver les 15 mots à temps.",
  outcomeDuetAssassin: 'Un Assassin a été révélé ! Fin de partie pour le duo.',
  outcomeTeamVictory: (winnerTeam) => `${winnerTeam} a révélé tous ses mots et a gagné !`,
  outcomeAssassinWin: (triggeredTeam, winnerTeam) => `${triggeredTeam} a révélé l'Assassin ! ${winnerTeam} remporte la partie.`,
  outcomeAssassinSuddenDeathWin: (triggeredTeam, winnerTeam) => `Mort subite ! ${triggeredTeam} a révélé l'Assassin. ${winnerTeam} gagne avec moins de mots restants.`,
  outcomeAssassinSuddenDeathTie: (triggeredTeam) => `Mort subite ! ${triggeredTeam} a révélé l'Assassin. Égalité entre les équipes survivantes.`,
};

export const TRANSLATIONS: Record<UILanguage, Translations> = {
  pt: PT,
  en: EN,
  fr: FR,
};

export function getTranslations(lang: UILanguage): Translations {
  return TRANSLATIONS[lang] ?? PT;
}
