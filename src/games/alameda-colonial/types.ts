export type GameType = 'codigo-secreto' | 'alameda-colonial' | 'estacao-nebulosa';

export type BuildingType = 'farm' | 'mill' | 'workshop' | 'manor' | 'port' | 'chapel';

export type GoodsType = 'coffee' | 'sugar' | 'cocoa';

export type AlamedaDuration = 'fast' | 'classic';

export type AlamedaTimerPreset = 'off' | 'fast' | 'normal';

export type AlamedaStatus = 'lobby' | 'playing' | 'finished';

export interface HexCell {
  id: number;
  q: number;
  r: number;
  row: number;
  col: number;
  acceptedType: BuildingType | 'plaza';
  requiredDie: number; // 0 for center plaza, 1..6 for buildable hexes
  district: number; // -1 for center plaza, 0..4 for the 5 districts
  isCenter?: boolean;
}

export interface AlamedaSettings {
  duration: AlamedaDuration; // fast = 3 epochs x 3 rounds, classic = 4 epochs x 3 rounds
  timerPreset: AlamedaTimerPreset; // off | fast (60s) | normal (90s)
  maxPlayers: number; // 2..6
}

export interface AlamedaScoreBreakdown {
  buildings: number;
  farmCombos: number;
  districts: number;
  goodsDelivered: number;
  endCoins: number;
  endGoods: number;
  endLargestGroup: number;
}

export interface AlamedaPlayer {
  id: string;
  name: string;
  color: string;
  isHost: boolean;
  joinedAt: string;
  /** Hex ID -> built BuildingType (center hex 9 is always 'plaza' implicitly) */
  board: Record<string, BuildingType>;
  /** Up to 3 unbuilt tiles in personal stock */
  stock: BuildingType[];
  /** Warehouse goods sacks */
  goods: Record<GoodsType, number>;
  /** ±1 die adjustment tokens */
  adjustTokens: number;
  /** Colonial coins (2 coins = buy 1 extra tile from any bay, 1x/turn) */
  coins: number;
  /** Current total score */
  score: number;
  /** District IDs (0..4) already completed by this player */
  completedDistricts: number[];
  /** Personal 2 dice values (1..6) for the current round */
  dice: [number, number];
  /** Whether each die was used this turn */
  diceUsed: [boolean, boolean];
  /** True right after building a Manor (Sobrado) — allows 1 free extra build from stock */
  freeBuildPending: boolean;
  /** True if player already used the 2-coin bonus purchase this turn */
  boughtWithCoinsThisTurn: boolean;
  /** Port/Road track: higher value goes earlier in next round's turn order */
  turnOrderTrack: number;
  /** Detailed score breakdown */
  scoreBreakdown: AlamedaScoreBreakdown;
}

export type AlamedaActionType =
  | 'take_market'
  | 'build_tile'
  | 'build_combo'
  | 'dispatch_goods'
  | 'rest_tokens'
  | 'buy_coins'
  | 'district_bonus'
  | 'turn_timeout';

export interface AlamedaActionEvent {
  id: string;
  type: AlamedaActionType;
  actorId: string;
  actorName: string;
  actorColor: string;
  building?: BuildingType;
  goods?: GoodsType;
  bay?: number;
  points?: number;
  sacks?: number;
  district?: number;
  createdAt: string;
}

export interface AlamedaRoomState {
  code: string;
  gameType: 'alameda-colonial';
  status: AlamedaStatus;
  hostId: string;
  settings: AlamedaSettings;
  players: AlamedaPlayer[];
  /** Current epoch (1..3 for fast, 1..4 for classic) */
  epoch: number;
  /** Total epochs in this match */
  totalEpochs: number;
  /** Current round within the epoch (1..3) */
  round: number;
  /** Player IDs in turn order for the current round */
  turnOrder: string[];
  /** Index into turnOrder for the active player */
  currentTurnIndex: number;
  /** Global monotonic turn counter */
  turnNumber: number;
  /** Synchronized ISO timestamp when current turn expires (null if timer off) */
  turnEndsAt: string | null;
  /** Central Market: 6 bays numbered '1'..'6', each holding BuildingType[] */
  market: Record<string, BuildingType[]>;
  /** Last action for live feed */
  lastAction: AlamedaActionEvent | null;
  /** Optimistic concurrency version */
  version: number;
  /** Match counter in this room */
  roundNumber: number;
  createdAt: string;
  updatedAt: string;
}
