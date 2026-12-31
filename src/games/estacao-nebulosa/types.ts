export type NebulosaActionId = 'explore' | 'build' | 'produce' | 'sell';

export type NebulosaPhase = 'choose_action' | 'explore' | 'build' | 'produce' | 'sell';

export type CardCategory = 'production' | 'commerce' | 'bonus';

export type NebulosaTimerPreset = 'off' | 'fast' | 'normal'; // off | 45s | 75s

export type NebulosaStatus = 'lobby' | 'playing' | 'finished';

export interface LocalizedText {
  pt: string;
  en: string;
  fr: string;
}

export interface SellRule {
  cargoCost: number;
  vpGain: number;
  cardDraw: number;
}

export type PassiveEffect =
  | 'build_discount'
  | 'explore_extra_draw'
  | 'produce_extra_card'
  | 'sell_extra_vp';

export interface EndGameBonusRule {
  type: 'per_green' | 'per_purple' | 'per_gold' | 'all_3_types' | 'per_2_cards';
  vp: number;
}

export interface CardDefinition {
  id: string;
  category: CardCategory;
  icon: string;
  cost: number;
  vp: number;
  copies: number;
  starter?: boolean;
  title: LocalizedText;
  desc: LocalizedText;
  sellRule?: SellRule;
  passive?: PassiveEffect;
  endGameBonus?: EndGameBonusRule;
}

export interface StationCard {
  instanceId: string;
  cardId: string;
  hasCargo: boolean;
}

export interface HandCard {
  instanceId: string;
  cardId: string;
}

export interface NebulosaSettings {
  maxPlayers: number; // 2..5
  timerPreset: NebulosaTimerPreset;
}

export interface NebulosaScoreBreakdown {
  cardVp: number;
  starTokens: number;
  endBonuses: number;
  total: number;
}

export interface NebulosaPlayer {
  id: string;
  name: string;
  color: string;
  isHost: boolean;
  joinedAt: string;
  hand: HandCard[];
  station: StationCard[];
  starTokens: number;
  /** Escolha secreta da rodada atual (só revelada após todos confirmarem) */
  chosenAction: NebulosaActionId | null;
  /** Se já concluiu sua decisão na fase atual */
  phaseReady: boolean;
  /** Cartas temporárias compradas na fase Explorar */
  pendingExploreCards: HandCard[];
  /** Quantas cartas deve manter na fase Explorar */
  pendingExploreKeep: number;
  /** Se já recebeu o bônus de +1 estrela da ação Vender nesta fase */
  usedSellActionBonus: boolean;
  /** IDs das cartas de comércio já usadas nesta fase Vender */
  usedCommerceIds: string[];
  /** Pontuação final detalhada (preenchida ao terminar) */
  scoreBreakdown?: NebulosaScoreBreakdown;
}

export type NebulosaActionEventType =
  | 'phases_revealed'
  | 'explore_done'
  | 'build_done'
  | 'produce_done'
  | 'sell_done'
  | 'phase_timeout';

export interface NebulosaActionEvent {
  id: string;
  type: NebulosaActionEventType;
  actorName?: string;
  cardId?: string;
  actions?: NebulosaActionId[];
  starsGained?: number;
  cardsDrawn?: number;
  createdAt: string;
}

export interface NebulosaRoomState {
  code: string;
  gameType: 'estacao-nebulosa';
  status: NebulosaStatus;
  hostId: string;
  settings: NebulosaSettings;
  players: NebulosaPlayer[];
  round: number;
  phase: NebulosaPhase;
  /** Ações escolhidas nesta rodada em ordem fixa (explore, build, produce, sell) */
  activeActions: NebulosaActionId[];
  /** Baralho de compras (cardIds) */
  deck: string[];
  /** Pilha de descarte (cardIds) */
  discard: string[];
  /** Reserva compartilhada de Pontos de Estrela (12 × nº de jogadores) */
  starPool: number;
  turnEndsAt: string | null;
  lastAction: NebulosaActionEvent | null;
  version: number;
  roundNumber: number;
  createdAt: string;
  updatedAt: string;
}
