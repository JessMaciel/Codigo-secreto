import { HEX_CELLS, hexToPixel } from '../game/hexMap';
import { BUILDING_VISUALS, DISTRICT_STROKES } from '../game/theme';
import type { AlamedaTranslations } from '../i18n/translations';
import type { BuildingType } from '../types';

interface HexBoardProps {
  board: Record<string, BuildingType>;
  completedDistricts: number[];
  highlightedHexIds: number[];
  t: AlamedaTranslations;
  onHexClick?: (hexId: number) => void;
}

const HEX_RADIUS = 38;
const VIEW_CENTER_X = 200;
const VIEW_CENTER_Y = 175;

function getHexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export function HexBoard({
  board,
  completedDistricts,
  highlightedHexIds,
  t,
  onHexClick,
}: HexBoardProps) {
  const highlightSet = new Set(highlightedHexIds);

  return (
    <div className="w-full max-w-[400px] mx-auto select-none">
      <svg
        viewBox="0 0 400 350"
        className="w-full h-auto drop-shadow-xl"
        role="img"
        aria-label={t.yourMapTitle}
      >
        {HEX_CELLS.map((cell) => {
          const { x, y } = hexToPixel(cell.q, cell.r, HEX_RADIUS);
          const cx = VIEW_CENTER_X + x;
          const cy = VIEW_CENTER_Y + y;
          const builtType = board[String(cell.id)];
          const isBuilt = Boolean(builtType) || Boolean(cell.isCenter);
          const isHighlighted = highlightSet.has(cell.id);
          const isDistrictDone = cell.district >= 0 && completedDistricts.includes(cell.district);

          const vis =
            cell.acceptedType !== 'plaza' ? BUILDING_VISUALS[cell.acceptedType] : null;
          const fill = cell.isCenter
            ? '#334155'
            : isBuilt && vis
              ? vis.builtFillHex
              : vis
                ? vis.fillHex
                : '#1e293b';

          const stroke = isHighlighted
            ? '#fbbf24'
            : cell.isCenter
              ? '#f59e0b'
              : isDistrictDone
                ? '#fde047'
                : DISTRICT_STROKES[cell.district] ?? '#475569';

          const strokeWidth = isHighlighted ? 4 : isDistrictDone ? 3 : isBuilt ? 2.5 : 1.75;

          return (
            <g
              key={cell.id}
              onClick={() => isHighlighted && onHexClick?.(cell.id)}
              className={isHighlighted ? 'cursor-pointer' : 'cursor-default'}
            >
              <polygon
                points={getHexPoints(cx, cy, HEX_RADIUS - 2)}
                fill={fill}
                fillOpacity={isBuilt ? 0.96 : 0.65}
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeDasharray={!isBuilt && !isHighlighted ? '4 2' : undefined}
              />

              {/* Pulso sutil quando o hexágono é um destino válido */}
              {isHighlighted && (
                <polygon
                  points={getHexPoints(cx, cy, HEX_RADIUS - 6)}
                  fill="#fbbf24"
                  fillOpacity={0.22}
                  stroke="#fef08a"
                  strokeWidth={1.5}
                />
              )}

              {cell.isCenter ? (
                <>
                  <text
                    x={cx}
                    y={cy - 4}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="18"
                  >
                    🏰
                  </text>
                  <text
                    x={cx}
                    y={cy + 15}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#fde68a"
                    fontSize="7.5"
                    fontWeight="800"
                  >
                    {t.plazaName.split(' ')[0].toUpperCase()}
                  </text>
                </>
              ) : (
                <>
                  {/* Ícone do tipo de construção */}
                  <text
                    x={cx}
                    y={cy - (isBuilt ? 3 : 8)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={isBuilt ? '18' : '15'}
                    opacity={isBuilt ? 1 : 0.85}
                  >
                    {vis?.symbol}
                  </text>

                  {/* Se construído: rótulo curto; se vazio: número do dado exigido (1-6) */}
                  {isBuilt ? (
                    <text
                      x={cx}
                      y={cy + 14}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#ffffff"
                      fontSize="7.5"
                      fontWeight="900"
                    >
                      ✓ {t.buildings[cell.acceptedType as BuildingType].short.toUpperCase()}
                    </text>
                  ) : (
                    <g>
                      <circle
                        cx={cx}
                        cy={cy + 12}
                        r={9.5}
                        fill={isHighlighted ? '#fbbf24' : '#0f172a'}
                        stroke={isHighlighted ? '#ffffff' : stroke}
                        strokeWidth={1.3}
                      />
                      <text
                        x={cx}
                        y={cy + 12.5}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={isHighlighted ? '#0f172a' : '#f8fafc'}
                        fontSize="10.5"
                        fontWeight="900"
                      >
                        {cell.requiredDie}
                      </text>
                    </g>
                  )}
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
