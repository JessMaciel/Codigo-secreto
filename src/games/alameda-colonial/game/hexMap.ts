import type { BuildingType, HexCell } from '../types';

/**
 * Mapa hexagonal compacto de 19 hexágonos (formato colmeia 3-4-5-4-3, raio 2).
 * - Hexágono central (id = 9, q = 0, r = 0): Praça Inicial (já construída).
 * - 18 hexágonos construíveis divididos em 5 bairros contíguos (distritos 0..4).
 * - Os 6 vizinhos imediatos da Praça Inicial cobrem todos os 6 tipos de construção e todos os dados 1..6.
 * - Cada tipo de construção aparece exatamente 3 vezes no tabuleiro.
 */
export const CENTER_HEX_ID = 9;

export const HEX_CELLS: HexCell[] = [
  // Row 0 (r = -2, 3 hexes)
  { id: 0, q: 0, r: -2, row: 0, col: 0, acceptedType: 'farm', requiredDie: 2, district: 0 },
  { id: 1, q: 1, r: -2, row: 0, col: 1, acceptedType: 'farm', requiredDie: 5, district: 0 },
  { id: 2, q: 2, r: -2, row: 0, col: 2, acceptedType: 'mill', requiredDie: 4, district: 1 },

  // Row 1 (r = -1, 4 hexes)
  { id: 3, q: -1, r: -1, row: 1, col: 0, acceptedType: 'workshop', requiredDie: 6, district: 2 },
  { id: 4, q: 0, r: -1, row: 1, col: 1, acceptedType: 'farm', requiredDie: 1, district: 0 },
  { id: 5, q: 1, r: -1, row: 1, col: 2, acceptedType: 'mill', requiredDie: 2, district: 0 },
  { id: 6, q: 2, r: -1, row: 1, col: 3, acceptedType: 'port', requiredDie: 3, district: 1 },

  // Row 2 (r = 0, 5 hexes — center is id 9)
  { id: 7, q: -2, r: 0, row: 2, col: 0, acceptedType: 'manor', requiredDie: 1, district: 2 },
  { id: 8, q: -1, r: 0, row: 2, col: 1, acceptedType: 'workshop', requiredDie: 3, district: 2 },
  { id: 9, q: 0, r: 0, row: 2, col: 2, acceptedType: 'plaza', requiredDie: 0, district: -1, isCenter: true },
  { id: 10, q: 1, r: 0, row: 2, col: 3, acceptedType: 'manor', requiredDie: 4, district: 1 },
  { id: 11, q: 2, r: 0, row: 2, col: 4, acceptedType: 'chapel', requiredDie: 6, district: 1 },

  // Row 3 (r = 1, 4 hexes)
  { id: 12, q: -2, r: 1, row: 3, col: 0, acceptedType: 'port', requiredDie: 5, district: 2 },
  { id: 13, q: -1, r: 1, row: 3, col: 1, acceptedType: 'chapel', requiredDie: 5, district: 3 },
  { id: 14, q: 0, r: 1, row: 3, col: 2, acceptedType: 'port', requiredDie: 6, district: 4 },
  { id: 15, q: 1, r: 1, row: 3, col: 3, acceptedType: 'workshop', requiredDie: 2, district: 4 },

  // Row 4 (r = 2, 3 hexes)
  { id: 16, q: -2, r: 2, row: 4, col: 0, acceptedType: 'chapel', requiredDie: 4, district: 3 },
  { id: 17, q: -1, r: 2, row: 4, col: 1, acceptedType: 'manor', requiredDie: 3, district: 3 },
  { id: 18, q: 0, r: 2, row: 4, col: 2, acceptedType: 'mill', requiredDie: 1, district: 4 },
];

export const DISTRICT_IDS = [0, 1, 2, 3, 4] as const;

const COORD_TO_ID = new Map<string, number>(HEX_CELLS.map((c) => [`${c.q},${c.r}`, c.id]));

const AXIAL_DIRECTIONS: ReadonlyArray<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [-1, 1],
];

export function getHexCell(hexId: number): HexCell | undefined {
  return HEX_CELLS[hexId];
}

export function getHexNeighbors(hexId: number): number[] {
  const cell = HEX_CELLS[hexId];
  if (!cell) return [];
  const neighbors: number[] = [];
  for (const [dq, dr] of AXIAL_DIRECTIONS) {
    const id = COORD_TO_ID.get(`${cell.q + dq},${cell.r + dr}`);
    if (id !== undefined) {
      neighbors.push(id);
    }
  }
  return neighbors;
}

export function getDistrictCells(district: number): HexCell[] {
  return HEX_CELLS.filter((c) => c.district === district);
}

export function isHexBuilt(board: Record<string, BuildingType>, hexId: number): boolean {
  return hexId === CENTER_HEX_ID || Boolean(board[String(hexId)]);
}

export function isHexAdjacentToBuilt(board: Record<string, BuildingType>, hexId: number): boolean {
  if (isHexBuilt(board, hexId)) return false;
  return getHexNeighbors(hexId).some((nId) => isHexBuilt(board, nId));
}

/**
 * Conta quantas outras construções do mesmo tipo estão conectadas (por adjacência)
 * no mesmo bairro a partir de `startHexId` (usado para o combo da Fazenda).
 */
export function countConnectedSameTypeInDistrict(
  board: Record<string, BuildingType>,
  startHexId: number,
  buildingType: BuildingType,
): number {
  const startCell = HEX_CELLS[startHexId];
  if (!startCell) return 0;

  const visited = new Set<number>([startHexId]);
  const queue: number[] = [startHexId];
  let others = 0;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const nId of getHexNeighbors(cur)) {
      if (visited.has(nId)) continue;
      const nCell = HEX_CELLS[nId];
      if (!nCell || nCell.district !== startCell.district) continue;
      if (board[String(nId)] === buildingType) {
        visited.add(nId);
        others++;
        queue.push(nId);
      }
    }
  }

  return others;
}

/**
 * Retorna o tamanho do maior bairro/grupo conectado de construções do mesmo jogador
 * (excluindo a Praça Inicial) para o bônus de fim de partida.
 */
export function getLargestConnectedBuiltGroup(board: Record<string, BuildingType>): number {
  const builtIds = Object.keys(board)
    .map(Number)
    .filter((id) => id !== CENTER_HEX_ID && Boolean(board[String(id)]));
  const visited = new Set<number>();
  let largest = 0;

  for (const startId of builtIds) {
    if (visited.has(startId)) continue;
    visited.add(startId);
    const queue = [startId];
    let size = 0;
    while (queue.length > 0) {
      const cur = queue.shift()!;
      size++;
      for (const nId of getHexNeighbors(cur)) {
        if (visited.has(nId) || nId === CENTER_HEX_ID) continue;
        if (board[String(nId)]) {
          visited.add(nId);
          queue.push(nId);
        }
      }
    }
    if (size > largest) largest = size;
  }

  return largest;
}

/**
 * Converte coordenadas axiais (q, r) para posição (x, y) em SVG pointy-top.
 */
export function hexToPixel(q: number, r: number, radius: number): { x: number; y: number } {
  const x = radius * Math.sqrt(3) * (q + r / 2);
  const y = radius * 1.5 * r;
  return { x, y };
}
