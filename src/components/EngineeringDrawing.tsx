import { useMemo, useState } from 'react';
import { Download, Eye, EyeOff, Grid3X3, Moon, Sun, Triangle } from 'lucide-react';
import { FootingInput, FootingResult, ReplacementMaterial } from '../types/footing';
import { DESIGN_CODES } from '../config/designCodes';
import { formatElevation, formatNum } from '../utils/calculations';
import { downloadFootingDxf } from '../utils/dxfExporter';
import { AppLang, TEXT } from '../utils/i18n';

interface EngineeringDrawingProps {
  input: FootingInput;
  result: FootingResult;
  lang: AppLang;
  onToggleLevels?: () => void;
}

type DrawingView = 'all' | 'plan' | 'section' | 'iso';

interface Palette {
  bg: string;
  surface: string;
  gridMinor: string;
  gridMajor: string;
  frame: string;
  pcFill: string;
  pcStroke: string;
  rcFill: string;
  rcStroke: string;
  colFill: string;
  colStroke: string;
  mainRebar: string;
  secRebar: string;
  dim: string;
  center: string;
  text: string;
  textMuted: string;
  titleBg: string;
  hatchPc: string;
  hatchCol: string;
  repStroke: string;
}

const LIGHT_PALETTE: Palette = {
  bg: '#FFFFFF',
  surface: '#F8FAFC',
  gridMinor: '#F1F5F9',
  gridMajor: '#E2E8F0',
  frame: '#CBD5E1',
  pcFill: '#ECEEF2',
  pcStroke: '#475569',
  rcFill: '#DBEAFE',
  rcStroke: '#1D4ED8',
  colFill: '#334155',
  colStroke: '#0F172A',
  mainRebar: '#C2410C',
  secRebar: '#0F766E',
  dim: '#0F172A',
  center: '#94A3B8',
  text: '#0F172A',
  textMuted: '#64748B',
  titleBg: '#F8FAFC',
  hatchPc: '#94A3B8',
  hatchCol: '#CBD5E1',
  repStroke: '#B45309',
};

const DARK_PALETTE: Palette = {
  bg: '#0C1322',
  surface: '#111A2E',
  gridMinor: '#162038',
  gridMajor: '#1F2E4D',
  frame: '#2B3E63',
  pcFill: '#1E293B',
  pcStroke: '#94A3B8',
  rcFill: '#172A4D',
  rcStroke: '#60A5FA',
  colFill: '#475569',
  colStroke: '#E2E8F0',
  mainRebar: '#FB923C',
  secRebar: '#2DD4BF',
  dim: '#4ADE80',
  center: '#475569',
  text: '#F1F5F9',
  textMuted: '#94A3B8',
  titleBg: '#090F1B',
  hatchPc: '#475569',
  hatchCol: '#CBD5E1',
  repStroke: '#F59E0B',
};

function getMaterialColors(mat: ReplacementMaterial, dark: boolean) {
  if (dark) {
    switch (mat) {
      case 'sand':
        return { fill: '#3A2E1A', stroke: '#F59E0B', hatch: '#D97706' };
      case 'gravel':
        return { fill: '#292524', stroke: '#A8A29E', hatch: '#78716C' };
      case 'crushed_stone':
        return { fill: '#262930', stroke: '#94A3B8', hatch: '#64748B' };
      case 'subbase':
        return { fill: '#3B2817', stroke: '#FB923C', hatch: '#C2410C' };
      default:
        return { fill: '#222F1C', stroke: '#84CC16', hatch: '#65A30D' };
    }
  }
  switch (mat) {
    case 'sand':
      return { fill: '#FEF3C7', stroke: '#D97706', hatch: '#B45309' };
    case 'gravel':
      return { fill: '#E7E5E4', stroke: '#78716C', hatch: '#57534E' };
    case 'crushed_stone':
      return { fill: '#E2E8F0', stroke: '#475569', hatch: '#334155' };
    case 'subbase':
      return { fill: '#FFEDD5', stroke: '#C2410C', hatch: '#9A3412' };
    default:
      return { fill: '#ECFCCB', stroke: '#4D7C0F', hatch: '#3F6212' };
  }
}

function getMaterialShortLabel(mat: ReplacementMaterial, lang: AppLang) {
  const t = TEXT[lang];
  switch (mat) {
    case 'sand':
      return lang === 'en' ? 'Sand' : t.matSand.split(' (')[0];
    case 'gravel':
      return lang === 'en' ? 'Gravel' : t.matGravel.split(' (')[0];
    case 'crushed_stone':
      return lang === 'en' ? 'Crushed Stone' : t.matCrushed.split(' (')[0];
    case 'subbase':
      return lang === 'en' ? 'Subbase' : t.matSubbase.split(' (')[0];
    default:
      return lang === 'en' ? 'Fill' : t.matCustom.split(' (')[0];
  }
}

function HDim({
  x1,
  x2,
  y,
  label,
  extY,
  color,
  fontSize = 11,
  labelOffset = -6,
}: {
  x1: number;
  x2: number;
  y: number;
  label: string;
  extY: number;
  color: string;
  fontSize?: number;
  labelOffset?: number;
}) {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const tick = 4;
  return (
    <g stroke={color} strokeWidth={1}>
      <line x1={x1} y1={extY} x2={x1} y2={y + (y >= extY ? 5 : -5)} opacity={0.45} />
      <line x1={x2} y1={extY} x2={x2} y2={y + (y >= extY ? 5 : -5)} opacity={0.45} />
      <line x1={minX} y1={y} x2={maxX} y2={y} />
      <line x1={minX - tick} y1={y + tick} x2={minX + tick} y2={y - tick} strokeWidth={1.3} />
      <line x1={maxX - tick} y1={y + tick} x2={maxX + tick} y2={y - tick} strokeWidth={1.3} />
      <text
        x={(minX + maxX) / 2}
        y={y + labelOffset}
        fill={color}
        stroke="none"
        fontSize={fontSize}
        fontFamily="IBM Plex Mono, monospace"
        fontWeight={500}
        textAnchor="middle"
        direction="ltr"
      >
        {label}
      </text>
    </g>
  );
}

function VDim({
  y1,
  y2,
  x,
  label,
  extX,
  color,
  side = 'right',
  fontSize = 10.5,
}: {
  y1: number;
  y2: number;
  x: number;
  label: string;
  extX: number;
  color: string;
  side?: 'left' | 'right';
  fontSize?: number;
}) {
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  const tick = 4;
  const textX = side === 'right' ? x + 8 : x - 8;
  return (
    <g stroke={color} strokeWidth={1}>
      <line x1={extX} y1={y1} x2={x + (x >= extX ? 5 : -5)} y2={y1} opacity={0.45} />
      <line x1={extX} y1={y2} x2={x + (x >= extX ? 5 : -5)} y2={y2} opacity={0.45} />
      <line x1={x} y1={minY} x2={x} y2={maxY} />
      <line x1={x - tick} y1={minY + tick} x2={x + tick} y2={minY - tick} strokeWidth={1.3} />
      <line x1={x - tick} y1={maxY + tick} x2={x + tick} y2={maxY - tick} strokeWidth={1.3} />
      <text
        x={textX}
        y={(minY + maxY) / 2 + 3.5}
        fill={color}
        stroke="none"
        fontSize={fontSize}
        fontFamily="IBM Plex Mono, monospace"
        fontWeight={500}
        textAnchor={side === 'right' ? 'start' : 'end'}
        direction="ltr"
      >
        {label}
      </text>
    </g>
  );
}

function SharedDefs({ p, dark }: { p: Palette; dark: boolean }) {
  return (
    <defs>
      <pattern id={`grid-minor-${dark ? 'd' : 'l'}`} width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M 20 0 L 0 0 0 20" fill="none" stroke={p.gridMinor} strokeWidth="0.7" />
      </pattern>
      <pattern id={`grid-major-${dark ? 'd' : 'l'}`} width="100" height="100" patternUnits="userSpaceOnUse">
        <rect width="100" height="100" fill={`url(#grid-minor-${dark ? 'd' : 'l'})`} />
        <path d="M 100 0 L 0 0 0 100" fill="none" stroke={p.gridMajor} strokeWidth="1" />
      </pattern>
      <pattern id="pc-concrete-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="12" stroke={p.hatchPc} strokeWidth="0.9" opacity="0.5" />
        <circle cx="6" cy="4" r="0.8" fill={p.hatchPc} opacity="0.65" />
      </pattern>
      <pattern id="col-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <line x1="0" y1="0" x2="0" y2="8" stroke={p.hatchCol} strokeWidth="1.2" opacity="0.4" />
      </pattern>
      <pattern id="rep-sand-hatch" width="10" height="10" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="3" r="0.9" fill={getMaterialColors('sand', dark).hatch} opacity="0.65" />
        <circle cx="7" cy="6" r="0.8" fill={getMaterialColors('sand', dark).hatch} opacity="0.55" />
        <circle cx="5" cy="9" r="0.7" fill={getMaterialColors('sand', dark).hatch} opacity="0.6" />
      </pattern>
      <pattern id="rep-gravel-hatch" width="14" height="14" patternUnits="userSpaceOnUse">
        <ellipse cx="4" cy="4" rx="2.2" ry="1.4" fill="none" stroke={getMaterialColors('gravel', dark).hatch} strokeWidth="0.85" opacity="0.65" />
        <ellipse cx="10" cy="10" rx="2.4" ry="1.5" fill="none" stroke={getMaterialColors('gravel', dark).hatch} strokeWidth="0.85" opacity="0.65" />
      </pattern>
      <pattern id="rep-crushed-hatch" width="14" height="14" patternUnits="userSpaceOnUse">
        <polygon points="3,6 6,2 9,6" fill="none" stroke={getMaterialColors('crushed_stone', dark).hatch} strokeWidth="0.85" opacity="0.65" />
        <polygon points="8,12 11,8 13,12" fill="none" stroke={getMaterialColors('crushed_stone', dark).hatch} strokeWidth="0.85" opacity="0.65" />
      </pattern>
      <pattern id="rep-subbase-hatch" width="14" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
        <line x1="0" y1="5" x2="14" y2="5" stroke={getMaterialColors('subbase', dark).hatch} strokeWidth="0.85" opacity="0.5" />
        <circle cx="7" cy="2.5" r="0.7" fill={getMaterialColors('subbase', dark).hatch} opacity="0.6" />
      </pattern>
      <pattern id="rep-custom-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
        <line x1="0" y1="0" x2="0" y2="12" stroke={getMaterialColors('custom', dark).hatch} strokeWidth="0.9" opacity="0.45" />
      </pattern>
    </defs>
  );
}

function getHatchPatternId(mat: ReplacementMaterial): string {
  switch (mat) {
    case 'sand':
      return 'url(#rep-sand-hatch)';
    case 'gravel':
      return 'url(#rep-gravel-hatch)';
    case 'crushed_stone':
      return 'url(#rep-crushed-hatch)';
    case 'subbase':
      return 'url(#rep-subbase-hatch)';
    default:
      return 'url(#rep-custom-hatch)';
  }
}

function PlanView({
  cx,
  cy,
  maxW,
  maxH,
  result,
  p,
  dark,
  showDims,
  showRebar,
  showHatch,
  lang,
}: {
  cx: number;
  cy: number;
  maxW: number;
  maxH: number;
  result: FootingResult;
  p: Palette;
  dark: boolean;
  showDims: boolean;
  showRebar: boolean;
  showHatch: boolean;
  lang: AppLang;
}) {
  const outerL = Math.max(
    result.hasReplacement ? result.maxReplacementLength : 0,
    result.hasPc ? result.pcLength : 0,
    result.hasRc ? result.rcLength : 0,
    0.6
  );
  const outerW = Math.max(
    result.hasReplacement ? result.maxReplacementWidth : 0,
    result.hasPc ? result.pcWidth : 0,
    result.hasRc ? result.rcWidth : 0,
    0.6
  );
  const scale = Math.min(maxW / outerL, maxH / outerW);

  const outWpx = outerL * scale;
  const outHpx = outerW * scale;
  const outX = cx - outWpx / 2;
  const outY = cy - outHpx / 2;

  const pcW = result.pcLength * scale;
  const pcH = result.pcWidth * scale;
  const pcX = cx - pcW / 2;
  const pcY = cy - pcH / 2;

  const rcW = result.rcLength * scale;
  const rcH = result.rcWidth * scale;
  const rcX = cx - rcW / 2;
  const rcY = cy - rcH / 2;

  const colW = result.colLength * scale;
  const colH = result.colWidth * scale;
  const colX = cx - colW / 2;
  const colY = cy - colH / 2;

  const longSideIsX = result.rcLength >= result.rcWidth;
  const covPx = Math.max(4, result.coverM * scale);

  const mainLines = useMemo(() => {
    if (!result.hasRc) return [];
    const n = Math.min(result.mainRebar.barCount, 20);
    const out: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      if (longSideIsX) {
        const y = rcY + covPx + t * Math.max(4, rcH - 2 * covPx);
        out.push({ x1: rcX + covPx, y1: y, x2: rcX + rcW - covPx, y2: y });
      } else {
        const x = rcX + covPx + t * Math.max(4, rcW - 2 * covPx);
        out.push({ x1: x, y1: rcY + covPx, x2: x, y2: rcY + rcH - covPx });
      }
    }
    return out;
  }, [result.hasRc, result.mainRebar.barCount, longSideIsX, rcX, rcY, rcW, rcH, covPx]);

  const secLines = useMemo(() => {
    if (!result.hasRc) return [];
    const n = Math.min(result.secondaryRebar.barCount, 20);
    const out: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      if (longSideIsX) {
        const x = rcX + covPx + t * Math.max(4, rcW - 2 * covPx);
        out.push({ x1: x, y1: rcY + covPx, x2: x, y2: rcY + rcH - covPx });
      } else {
        const y = rcY + covPx + t * Math.max(4, rcH - 2 * covPx);
        out.push({ x1: rcX + covPx, y1: y, x2: rcX + rcW - covPx, y2: y });
      }
    }
    return out;
  }, [result.hasRc, result.secondaryRebar.barCount, longSideIsX, rcX, rcY, rcW, rcH, covPx]);

  // Sort replacement layers largest-first so smaller layers draw on top
  const sortedRepLayers = useMemo(() => {
    return [...result.replacementLayers].sort((a, b) => b.area - a.area);
  }, [result.replacementLayers]);

  const t = TEXT[lang];

  return (
    <g>
      <text
        x={cx}
        y={outY - 26}
        fill={p.text}
        fontSize={12.5}
        fontWeight={700}
        textAnchor="middle"
      >
        {t.planTitle}
      </text>

      {/* Centerlines */}
      <g stroke={p.center} strokeWidth={0.9} strokeDasharray="10 4 2 4" opacity={0.85}>
        <line x1={outX - 24} y1={cy} x2={outX + outWpx + 24} y2={cy} />
        <line x1={cx} y1={outY - 14} x2={cx} y2={outY + outHpx + 14} />
      </g>

      {/* Section A-A cut marker */}
      <g fill={p.text} fontFamily="IBM Plex Mono, monospace" fontSize={10.5} fontWeight={600}>
        <text x={outX - 36} y={cy + 3} textAnchor="middle">A</text>
        <text x={outX + outWpx + 36} y={cy + 3} textAnchor="middle">A</text>
      </g>

      {/* Soil Replacement outlines */}
      {result.hasReplacement &&
        sortedRepLayers.map((layer) => {
          const w = layer.length * scale;
          const h = layer.width * scale;
          const x = cx - w / 2;
          const y = cy - h / 2;
          const mc = getMaterialColors(layer.material, dark);
          return (
            <g key={layer.id}>
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                fill={mc.fill}
                fillOpacity={dark ? 0.35 : 0.45}
                stroke={mc.stroke}
                strokeWidth={1.2}
                strokeDasharray="6 3"
              />
              {showHatch && (
                <rect x={x} y={y} width={w} height={h} fill={getHatchPatternId(layer.material)} opacity={0.4} />
              )}
            </g>
          );
        })}

      {/* PC / Blinding */}
      {result.hasPc && (
        <g>
          <rect x={pcX} y={pcY} width={pcW} height={pcH} fill={p.pcFill} stroke={p.pcStroke} strokeWidth={1.6} />
          {showHatch && <rect x={pcX} y={pcY} width={pcW} height={pcH} fill="url(#pc-concrete-hatch)" opacity={0.5} />}
        </g>
      )}

      {/* RC Footing */}
      {result.hasRc && (
        <g>
          <rect x={rcX} y={rcY} width={rcW} height={rcH} fill={p.rcFill} stroke={p.rcStroke} strokeWidth={2} />
          {showRebar && (
            <g>
              {mainLines.map((l, i) => (
                <line key={`m-${i}`} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={p.mainRebar} strokeWidth={1.15} opacity={0.85} />
              ))}
              {secLines.map((l, i) => (
                <line key={`s-${i}`} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={p.secRebar} strokeWidth={1.05} strokeDasharray="5 2.5" opacity={0.82} />
              ))}
            </g>
          )}
        </g>
      )}

      {/* Column */}
      {result.hasColumn && (
        <g>
          <rect x={colX} y={colY} width={colW} height={colH} fill={p.colFill} stroke={p.colStroke} strokeWidth={1.8} />
          {showHatch && <rect x={colX} y={colY} width={colW} height={colH} fill="url(#col-hatch)" />}
        </g>
      )}

      {/* Dimensions */}
      {showDims && (
        <g>
          {result.hasColumn && (
            <HDim
              x1={colX}
              x2={colX + colW}
              y={colY - 12}
              label={`${formatNum(result.colLength, 2)}×${formatNum(result.colWidth, 2)}`}
              extY={colY}
              color={p.text}
              fontSize={9.5}
              labelOffset={-5}
            />
          )}

          {/* Stacked bottom dimensions */}
          {(() => {
            let yCur = outY + outHpx + 20;
            const els = [];
            if (result.hasRc) {
              els.push(
                <HDim
                  key="d-rc-x"
                  x1={rcX}
                  x2={rcX + rcW}
                  y={yCur}
                  label={`RC ${formatNum(result.rcLength, 2)}m`}
                  extY={rcY + rcH}
                  color={p.rcStroke}
                  fontSize={10}
                  labelOffset={13}
                />
              );
              yCur += 24;
            }
            if (result.hasPc) {
              els.push(
                <HDim
                  key="d-pc-x"
                  x1={pcX}
                  x2={pcX + pcW}
                  y={yCur}
                  label={`PC ${formatNum(result.pcLength, 2)}m`}
                  extY={pcY + pcH}
                  color={p.pcStroke}
                  fontSize={10}
                  labelOffset={13}
                />
              );
              yCur += 24;
            }
            if (result.hasReplacement) {
              els.push(
                <HDim
                  key="d-fill-x"
                  x1={outX}
                  x2={outX + outWpx}
                  y={yCur}
                  label={`FILL ${formatNum(result.maxReplacementLength, 2)}m`}
                  extY={outY + outHpx}
                  color={p.repStroke}
                  fontSize={10}
                  labelOffset={13}
                />
              );
            }
            return els;
          })()}

          {/* Stacked right dimensions */}
          {(() => {
            let xCur = outX + outWpx + 18;
            const els = [];
            if (result.hasRc) {
              els.push(
                <VDim
                  key="d-rc-y"
                  y1={rcY}
                  y2={rcY + rcH}
                  x={xCur}
                  label={`${formatNum(result.rcWidth, 2)}`}
                  extX={rcX + rcW}
                  color={p.rcStroke}
                  side="right"
                  fontSize={9.5}
                />
              );
              xCur += 36;
            }
            if (result.hasPc) {
              els.push(
                <VDim
                  key="d-pc-y"
                  y1={pcY}
                  y2={pcY + pcH}
                  x={xCur}
                  label={`${formatNum(result.pcWidth, 2)}`}
                  extX={pcX + pcW}
                  color={p.pcStroke}
                  side="right"
                  fontSize={9.5}
                />
              );
              xCur += 36;
            }
            if (result.hasReplacement) {
              els.push(
                <VDim
                  key="d-fill-y"
                  y1={outY}
                  y2={outY + outHpx}
                  x={xCur}
                  label={`${formatNum(result.maxReplacementWidth, 2)}`}
                  extX={outX + outWpx}
                  color={p.repStroke}
                  side="right"
                  fontSize={9.5}
                />
              );
            }
            return els;
          })()}
        </g>
      )}
    </g>
  );
}

function LevelMarker({
  x,
  y,
  edgeX,
  label,
  color,
  guideColor,
  isBenchmark = false,
}: {
  x: number;
  y: number;
  edgeX: number;
  label: string;
  color: string;
  guideColor: string;
  isBenchmark?: boolean;
}) {
  const triH = 7.5;
  const triW = 5.5;
  const lineStart = x - 46;
  return (
    <g>
      {/* Subtle dashed horizontal reference guide to layer edge */}
      <line
        x1={x}
        y1={y}
        x2={edgeX}
        y2={y}
        stroke={guideColor}
        strokeWidth={0.85}
        strokeDasharray={isBenchmark ? '4 2' : '2 2'}
        opacity={isBenchmark ? 0.75 : 0.45}
      />
      {/* Datum bar */}
      <line x1={lineStart} y1={y} x2={x + 6} y2={y} stroke={color} strokeWidth={isBenchmark ? 1.4 : 1.1} />
      {/* Classic CAD half-filled inverted elevation triangle (شيرب) */}
      <polygon
        points={`${x},${y} ${x - triW},${y - triH} ${x + triW},${y - triH}`}
        fill="none"
        stroke={color}
        strokeWidth={1.15}
      />
      <polygon
        points={`${x},${y} ${x - triW},${y - triH} ${x},${y - triH}`}
        fill={color}
      />
      {/* Elevation label */}
      <text
        x={x - triW - 4}
        y={y - 2.5}
        fill={color}
        fontSize={isBenchmark ? 9.5 : 9}
        fontFamily="IBM Plex Mono, monospace"
        fontWeight={isBenchmark ? 700 : 600}
        textAnchor="end"
        direction="ltr"
      >
        {label}
      </text>
    </g>
  );
}

function SectionView({
  cx,
  baseY,
  maxW,
  maxH,
  result,
  p,
  dark,
  showDims,
  showRebar,
  showHatch,
  lang,
}: {
  cx: number;
  baseY: number;
  maxW: number;
  maxH: number;
  result: FootingResult;
  p: Palette;
  dark: boolean;
  showDims: boolean;
  showRebar: boolean;
  showHatch: boolean;
  lang: AppLang;
}) {
  const outerL = Math.max(
    result.hasReplacement ? result.maxReplacementLength : 0,
    result.hasPc ? result.pcLength : 0,
    result.hasRc ? result.rcLength : 0,
    0.6
  );
  const colStubM = result.hasColumn ? 0.5 : 0;
  const totalDepthM = Math.max(0.25, result.totalFoundationDepth);
  const scaleX = maxW / outerL;
  const scaleY = maxH / (totalDepthM + colStubM);
  const scale = Math.min(scaleX, Math.max(scaleY, scaleX * 0.55));
  const vScale = Math.min(scale * 1.15, maxH / (totalDepthM + colStubM));

  // Stack bottom-to-top starting at baseY (deepest soil surface)
  let cursorY = baseY;

  const repBlocks: {
    id: string;
    idx: number;
    name: string;
    material: ReplacementMaterial;
    x: number;
    y: number;
    w: number;
    h: number;
    thickCm: number;
  }[] = [];

  if (result.hasReplacement) {
    for (let i = result.replacementLayers.length - 1; i >= 0; i--) {
      const layer = result.replacementLayers[i];
      const h = Math.max(18, layer.thickness * vScale);
      const w = layer.length * scale;
      cursorY -= h;
      repBlocks.push({
        id: layer.id,
        idx: i + 1,
        name: layer.name,
        material: layer.material,
        x: cx - w / 2,
        y: cursorY,
        w,
        h,
        thickCm: layer.thickness * 100,
      });
    }
  }

  let pcBlock: { x: number; y: number; w: number; h: number } | null = null;
  if (result.hasPc) {
    const h = Math.max(14, result.pcThickness * vScale);
    const w = result.pcLength * scale;
    cursorY -= h;
    pcBlock = { x: cx - w / 2, y: cursorY, w, h };
  }

  let rcBlock: { x: number; y: number; w: number; h: number } | null = null;
  if (result.hasRc) {
    const h = Math.max(24, result.rcThickness * vScale);
    const w = result.rcLength * scale;
    cursorY -= h;
    rcBlock = { x: cx - w / 2, y: cursorY, w, h };
  }

  let colBlock: { x: number; y: number; w: number; h: number } | null = null;
  if (result.hasColumn && rcBlock) {
    const h = Math.max(result.hasSlab ? 44 : 36, colStubM * vScale);
    const w = Math.max(16, result.colLength * scale);
    cursorY -= h;
    colBlock = { x: cx - w / 2, y: cursorY, w, h };
  }

  let slabBlock: { x: number; y: number; w: number; h: number } | null = null;
  if (result.hasSlab) {
    const h = Math.max(14, result.slabThickness * vScale);
    const w = Math.min(maxW + 24, result.slabLength * scale);
    cursorY -= h;
    slabBlock = { x: cx - w / 2, y: cursorY, w, h };
  }

  const topTitleY = cursorY - 26;
  const maxOutX = cx + (outerL * scale) / 2;
  const minOutX = cx - (outerL * scale) / 2;
  const dimRightX = maxOutX + 18;
  const dimLeftX = minOutX - 18;
  const t = TEXT[lang];

  return (
    <g>
      <text x={cx} y={topTitleY} fill={p.text} fontSize={12.5} fontWeight={700} textAnchor="middle">
        {t.sectionTitle}
      </text>

      {/* Natural soil ground line below deepest layer */}
      <line x1={minOutX - 24} y1={baseY} x2={maxOutX + 24} y2={baseY} stroke={p.repStroke} strokeWidth={1.6} />

      {/* Soil Replacement layers */}
      {repBlocks.map((b) => {
        const mc = getMaterialColors(b.material, dark);
        const labelShort = getMaterialShortLabel(b.material, lang);
        return (
          <g key={b.id}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={mc.fill} stroke={mc.stroke} strokeWidth={1.3} />
            {showHatch && <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={getHatchPatternId(b.material)} opacity={0.6} />}
            <text
              x={cx}
              y={b.y + b.h / 2 + 3.5}
              fill={dark ? '#F8FAFC' : '#1C1917'}
              fontSize={9.5}
              fontWeight={600}
              textAnchor="middle"
            >
              {`L${b.idx}: ${labelShort} (${formatNum(b.thickCm, 0)} cm)`}
            </text>
            {showDims && (
              <VDim
                y1={b.y}
                y2={b.y + b.h}
                x={dimRightX}
                label={`${formatNum(b.thickCm, 0)}cm`}
                extX={b.x + b.w}
                color={mc.stroke}
                side="right"
                fontSize={9.5}
              />
            )}
          </g>
        );
      })}

      {/* PC / Blinding */}
      {pcBlock && (
        <g>
          <rect x={pcBlock.x} y={pcBlock.y} width={pcBlock.w} height={pcBlock.h} fill={p.pcFill} stroke={p.pcStroke} strokeWidth={1.6} />
          {showHatch && <rect x={pcBlock.x} y={pcBlock.y} width={pcBlock.w} height={pcBlock.h} fill="url(#pc-concrete-hatch)" opacity={0.6} />}
          {showDims && (
            <VDim
              y1={pcBlock.y}
              y2={pcBlock.y + pcBlock.h}
              x={dimRightX}
              label={`PC ${formatNum(result.pcThickness * 100, 0)}cm`}
              extX={pcBlock.x + pcBlock.w}
              color={p.pcStroke}
              side="right"
              fontSize={9.5}
            />
          )}
        </g>
      )}

      {/* RC */}
      {rcBlock && (
        <g>
          <rect x={rcBlock.x} y={rcBlock.y} width={rcBlock.w} height={rcBlock.h} fill={p.rcFill} stroke={p.rcStroke} strokeWidth={2} />
          {showRebar && (
            <g>
              {(() => {
                const cov = Math.max(5, Math.min(12, result.coverM * vScale));
                const bx1 = rcBlock.x + cov;
                const bx2 = rcBlock.x + rcBlock.w - cov;
                const by = rcBlock.y + rcBlock.h - cov;
                const hookH = Math.min(rcBlock.h - cov * 1.9, Math.max(0, result.hookLengthM * vScale));
                const dots = Math.min(result.secondaryRebar.barCount, 18);
                return (
                  <>
                    <path
                      d={`M ${bx1} ${by - hookH} L ${bx1} ${by} L ${bx2} ${by} L ${bx2} ${by - hookH}`}
                      fill="none"
                      stroke={p.mainRebar}
                      strokeWidth={2.2}
                      strokeLinejoin="round"
                    />
                    {Array.from({ length: dots }).map((_, i) => {
                      const tPos = dots === 1 ? 0.5 : i / (dots - 1);
                      const dx = bx1 + 5 + tPos * Math.max(6, bx2 - bx1 - 10);
                      return <circle key={i} cx={dx} cy={by - 4} r={2.2} fill={p.secRebar} />;
                    })}
                  </>
                );
              })()}
            </g>
          )}
          {showDims && (
            <VDim
              y1={rcBlock.y}
              y2={rcBlock.y + rcBlock.h}
              x={dimRightX}
              label={`RC ${formatNum(result.rcThickness * 100, 0)}cm`}
              extX={rcBlock.x + rcBlock.w}
              color={p.rcStroke}
              side="right"
              fontSize={9.5}
            />
          )}
        </g>
      )}

      {/* Column */}
      {colBlock && (
        <g>
          <rect x={colBlock.x} y={colBlock.y} width={colBlock.w} height={colBlock.h} fill={p.colFill} stroke={p.colStroke} strokeWidth={1.7} />
          {showHatch && <rect x={colBlock.x} y={colBlock.y} width={colBlock.w} height={colBlock.h} fill="url(#col-hatch)" />}
          {!slabBlock && (
            <path
              d={`M ${colBlock.x - 6} ${colBlock.y} L ${cx - 6} ${colBlock.y} L ${cx - 2} ${colBlock.y - 6} L ${cx + 2} ${colBlock.y + 6} L ${cx + 6} ${colBlock.y} L ${colBlock.x + colBlock.w + 6} ${colBlock.y}`}
              fill="none"
              stroke={p.colStroke}
              strokeWidth={1.3}
            />
          )}
          {showDims && !slabBlock && (
            <HDim
              x1={colBlock.x}
              x2={colBlock.x + colBlock.w}
              y={colBlock.y - 11}
              label={`${formatNum(result.colLength, 2)}m`}
              extY={colBlock.y}
              color={p.text}
              fontSize={9.5}
              labelOffset={-4}
            />
          )}
        </g>
      )}

      {/* Optional Top Slab / Roof */}
      {slabBlock && (
        <g>
          <rect
            x={slabBlock.x}
            y={slabBlock.y}
            width={slabBlock.w}
            height={slabBlock.h}
            fill={dark ? '#312E81' : '#EDE9FE'}
            stroke={dark ? '#A78BFA' : '#6D28D9'}
            strokeWidth={1.6}
          />
          {showRebar && (
            <line
              x1={slabBlock.x + 4}
              y1={slabBlock.y + slabBlock.h - 4}
              x2={slabBlock.x + slabBlock.w - 4}
              y2={slabBlock.y + slabBlock.h - 4}
              stroke={dark ? '#C4B5FD' : '#5B21B6'}
              strokeWidth={1.4}
            />
          )}
          <text
            x={cx}
            y={slabBlock.y + slabBlock.h / 2 + 3.2}
            fill={dark ? '#EDE9FE' : '#4C1D95'}
            fontSize={9}
            fontWeight={600}
            textAnchor="middle"
          >
            {`${lang === 'en' ? 'SLAB' : 'السقف'} ${formatNum(result.slabLength, 2)}×${formatNum(result.slabWidth, 2)}×${formatNum(result.slabThickness * 100, 0)}cm`}
          </text>
          {showDims && (
            <VDim
              y1={slabBlock.y}
              y2={slabBlock.y + slabBlock.h}
              x={dimRightX}
              label={`${formatNum(result.slabThickness * 100, 0)}cm`}
              extX={slabBlock.x + slabBlock.w}
              color={dark ? '#A78BFA' : '#6D28D9'}
              side="right"
              fontSize={9.5}
            />
          )}
        </g>
      )}

      {/* Total Foundation Depth (left side) */}
      {showDims && (
        <VDim
          y1={rcBlock ? rcBlock.y : pcBlock ? pcBlock.y : repBlocks[repBlocks.length - 1]?.y ?? baseY}
          y2={baseY}
          x={dimLeftX}
          label={`H=${formatNum(result.totalFoundationDepth * 100, 0)}cm`}
          extX={minOutX}
          color={p.dim}
          side="left"
          fontSize={10}
        />
      )}

      {/* Benchmark / Level Markers (رمز الشيرب / المنسوب) */}
      {result.hasLevels && (() => {
        const bmColor = dark ? '#FACC15' : '#0F766E';
        const markerX = minOutX - (showDims ? 62 : 20);
        const guideC = dark ? '#94A3B8' : '#64748B';
        const levelsByKind = result.surfaceLevels;
        const rcLvl = levelsByKind.find((l) => l.kind === 'rc');
        const pcLvl = levelsByKind.find((l) => l.kind === 'pc');
        const repLvls = levelsByKind.filter((l) => l.kind === 'replacement');
        const botLvl = levelsByKind.find((l) => l.kind === 'bottom');
        const bmRef = levelsByKind.find((l) => l.kind === 'benchmark');
        const bmY = Math.max(46, (colBlock ? colBlock.y : rcBlock ? rcBlock.y : pcBlock ? pcBlock.y : baseY) - 6);

        return (
          <g>
            {/* Benchmark Reference Level */}
            {bmRef && (
              <LevelMarker
                x={markerX}
                y={bmY}
                edgeX={maxOutX + 18}
                label={`BM ${formatElevation(bmRef.elevation)}`}
                color={bmColor}
                guideColor={bmColor}
                isBenchmark
              />
            )}
            {rcBlock && rcLvl && (
              <LevelMarker
                x={markerX}
                y={rcBlock.y}
                edgeX={rcBlock.x}
                label={formatElevation(rcLvl.elevation)}
                color={bmColor}
                guideColor={guideC}
              />
            )}
            {pcBlock && pcLvl && (
              <LevelMarker
                x={markerX}
                y={pcBlock.y}
                edgeX={pcBlock.x}
                label={formatElevation(pcLvl.elevation)}
                color={bmColor}
                guideColor={guideC}
              />
            )}
            {repBlocks
              .slice()
              .reverse()
              .map((b, idx) => {
                const lv = repLvls[idx];
                if (!lv) return null;
                return (
                  <LevelMarker
                    key={`lm-${b.id}`}
                    x={markerX}
                    y={b.y}
                    edgeX={b.x}
                    label={formatElevation(lv.elevation)}
                    color={bmColor}
                    guideColor={guideC}
                  />
                );
              })}
            {botLvl && (
              <LevelMarker
                x={markerX}
                y={baseY}
                edgeX={minOutX}
                label={formatElevation(botLvl.elevation)}
                color={bmColor}
                guideColor={guideC}
              />
            )}
          </g>
        );
      })()}
    </g>
  );
}

function IsometricView({
  cx,
  baseY,
  result,
  p,
  dark,
  lang,
}: {
  cx: number;
  baseY: number;
  result: FootingResult;
  p: Palette;
  dark: boolean;
  lang: AppLang;
}) {
  const outerL = Math.max(
    result.hasReplacement ? result.maxReplacementLength : 0,
    result.hasPc ? result.pcLength : 0,
    result.hasRc ? result.rcLength : 0,
    0.8
  );
  const scale = Math.min(95, 220 / outerL);

  const isoPt = (x: number, y: number, z: number) => ({
    sx: cx + (x - y) * 0.866 * scale,
    sy: baseY + (x + y) * 0.42 * scale - z * scale,
  });

  const drawSlab = (
    l: number,
    w: number,
    z0: number,
    h: number,
    topColor: string,
    leftColor: string,
    rightColor: string,
    stroke: string,
    key: string
  ) => {
    const x = l / 2;
    const y = w / 2;
    const b1 = isoPt(-x, y, z0);
    const b2 = isoPt(x, y, z0);
    const b3 = isoPt(x, -y, z0);
    const t0 = isoPt(-x, -y, z0 + h);
    const t1 = isoPt(-x, y, z0 + h);
    const t2 = isoPt(x, y, z0 + h);
    const t3 = isoPt(x, -y, z0 + h);
    const pts = (arr: { sx: number; sy: number }[]) => arr.map((pt) => `${pt.sx},${pt.sy}`).join(' ');
    return (
      <g key={key} stroke={stroke} strokeWidth={1.1} strokeLinejoin="round">
        <polygon points={pts([b1, b2, t2, t1])} fill={leftColor} />
        <polygon points={pts([b2, b3, t3, t2])} fill={rightColor} />
        <polygon points={pts([t0, t1, t2, t3])} fill={topColor} />
      </g>
    );
  };

  let z = 0;
  const slabs = [];

  if (result.hasReplacement) {
    for (let i = result.replacementLayers.length - 1; i >= 0; i--) {
      const layer = result.replacementLayers[i];
      const mc = getMaterialColors(layer.material, dark);
      const h = Math.max(0.18, layer.thickness * 0.85);
      slabs.push(
        drawSlab(layer.length, layer.width, z, h, mc.fill, mc.fill, mc.stroke, mc.stroke, `iso-rep-${layer.id}`)
      );
      z += h;
    }
  }
  if (result.hasPc) {
    const h = Math.max(0.18, result.pcThickness * 0.85);
    slabs.push(
      drawSlab(
        result.pcLength,
        result.pcWidth,
        z,
        h,
        p.pcFill,
        dark ? '#334155' : '#CBD5E1',
        dark ? '#1E293B' : '#94A3B8',
        p.pcStroke,
        'iso-pc'
      )
    );
    z += h;
  }
  if (result.hasRc) {
    const h = Math.max(0.28, result.rcThickness * 0.85);
    slabs.push(
      drawSlab(
        result.rcLength,
        result.rcWidth,
        z,
        h,
        p.rcFill,
        dark ? '#1E40AF' : '#93C5FD',
        dark ? '#172554' : '#60A5FA',
        p.rcStroke,
        'iso-rc'
      )
    );
    z += h;
  }
  if (result.hasColumn) {
    slabs.push(
      drawSlab(
        result.colLength,
        result.colWidth,
        z,
        0.75,
        p.colFill,
        dark ? '#334155' : '#475569',
        dark ? '#0F172A' : '#1E293B',
        p.colStroke,
        'iso-col'
      )
    );
    z += 0.75;
  }
  if (result.hasSlab) {
    slabs.push(
      drawSlab(
        Math.min(outerL * 1.15, result.slabLength),
        Math.min(outerL * 1.05, result.slabWidth),
        z,
        Math.max(0.18, result.slabThickness * 0.9),
        dark ? '#4C1D95' : '#EDE9FE',
        dark ? '#3B0764' : '#C4B5FD',
        dark ? '#2E1065' : '#A78BFA',
        dark ? '#A78BFA' : '#6D28D9',
        'iso-slab'
      )
    );
  }

  return (
    <g>
      <text x={cx} y={36} fill={p.text} fontSize={13} fontWeight={700} textAnchor="middle">
        {TEXT[lang].isoTitle}
      </text>
      {slabs}
    </g>
  );
}

export function EngineeringDrawing({ input, result, lang, onToggleLevels }: EngineeringDrawingProps) {
  const [view, setView] = useState<DrawingView>('all');
  const [dark, setDark] = useState(false);
  const [showDims, setShowDims] = useState(true);
  const [showRebar, setShowRebar] = useState(true);
  const [showHatch, setShowHatch] = useState(true);
  const [showGrid, setShowGrid] = useState(true);

  const p = dark ? DARK_PALETTE : LIGHT_PALETTE;
  const t = TEXT[lang];
  const code = DESIGN_CODES[input.designCode];

  const viewBox = view === 'all' ? '0 0 1000 500' : '0 0 760 440';

  return (
    <section
      id="drawing"
      className="bg-white border border-[#D4DCE6] rounded-lg overflow-hidden"
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
        {/* Left: View tabs */}
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'all', label: t.viewAll },
              { id: 'plan', label: t.viewPlan },
              { id: 'section', label: t.viewSection },
              { id: 'iso', label: t.viewIso },
            ] as { id: DrawingView; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                view === item.id
                  ? 'bg-[#0C1322] text-white'
                  : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Right: Layer toggles + theme + exclusive DXF export */}
        <div className="flex flex-wrap items-center gap-1.5 no-print">
          <button
            type="button"
            onClick={() => setShowDims((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors whitespace-nowrap ${
              showDims ? 'border-slate-300 bg-white text-slate-800' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            {showDims ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            {t.layerDimsToggle}
          </button>
          {result.hasRc && (
            <button
              type="button"
              onClick={() => setShowRebar((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors whitespace-nowrap ${
                showRebar ? 'border-slate-300 bg-white text-slate-800' : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              {showRebar ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              {t.layerRebarToggle}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowHatch((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors whitespace-nowrap ${
              showHatch ? 'border-slate-300 bg-white text-slate-800' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            {t.layerHatchToggle}
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors whitespace-nowrap ${
              showGrid ? 'border-slate-300 bg-white text-slate-800' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Grid3X3 className="w-3 h-3" />
            {t.layerGridToggle}
          </button>
          {onToggleLevels && (
            <button
              type="button"
              onClick={onToggleLevels}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors whitespace-nowrap ${
                result.hasLevels
                  ? 'border-[#0F766E] bg-teal-50 text-[#0F766E]'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <Triangle className="w-2.5 h-2.5 rotate-180 fill-current" />
              {t.levelsLayerToggle}
            </button>
          )}

          <button
            type="button"
            onClick={() => setDark((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            {dark ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
            {dark ? t.cadLight : t.cadDark}
          </button>

          <button
            type="button"
            onClick={() => downloadFootingDxf(input, result)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {t.exportDxf}
          </button>
        </div>
      </div>

      {/* SVG Viewport */}
      <div className="w-full overflow-x-auto" style={{ backgroundColor: p.bg }} dir="ltr">
        <svg
          viewBox={viewBox}
          className="w-full h-auto block min-w-[640px]"
          style={{ maxHeight: 540, direction: 'ltr' }}
        >
          <SharedDefs p={p} dark={dark} />
          <rect x="0" y="0" width={view === 'all' ? 1000 : 760} height={view === 'all' ? 500 : 440} fill={p.bg} />
          {showGrid && (
            <rect
              x="0"
              y="0"
              width={view === 'all' ? 1000 : 760}
              height={view === 'all' ? 500 : 440}
              fill={`url(#grid-major-${dark ? 'd' : 'l'})`}
            />
          )}

          {view === 'all' && (
            <>
              <rect x="10" y="10" width="980" height="480" fill="none" stroke={p.frame} strokeWidth="1.2" />
              <line x1="500" y1="10" x2="500" y2="430" stroke={p.frame} strokeWidth="1" strokeDasharray="4 4" />
              <PlanView
                cx={248}
                cy={196}
                maxW={290}
                maxH={215}
                result={result}
                p={p}
                dark={dark}
                showDims={showDims}
                showRebar={showRebar}
                showHatch={showHatch}
                lang={lang}
              />
              <SectionView
                cx={762}
                baseY={385}
                maxW={250}
                maxH={250}
                result={result}
                p={p}
                dark={dark}
                showDims={showDims}
                showRebar={showRebar}
                showHatch={showHatch}
                lang={lang}
              />

              {/* Engineering Title Block */}
              <g>
                <rect x="10" y="430" width="980" height="60" fill={p.titleBg} stroke={p.frame} strokeWidth="1.2" />
                {[255, 500, 745].map((x) => (
                  <line key={x} x1={x} y1="430" x2={x} y2="490" stroke={p.frame} strokeWidth="1" />
                ))}
                <text x="132" y="451" fill={p.textMuted} fontSize={9.5} textAnchor="middle">
                  {lang === 'en' ? 'FOOTING / CODE / QTY' : 'الرمز / الكود / العدد'}
                </text>
                <text x="132" y="472" fill={p.text} fontSize={11.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600} textAnchor="middle">
                  {`${input.name || 'F1'} | ${code.shortName} | ×${input.quantity}`}
                </text>

                <text x="377" y="451" fill={p.textMuted} fontSize={9.5} textAnchor="middle">
                  {lang === 'en' ? 'SOIL REPLACEMENT' : 'طبقات الإحلال'}
                </text>
                <text x="377" y="472" fill={result.hasReplacement ? p.repStroke : p.textMuted} fontSize={11.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600} textAnchor="middle">
                  {result.hasReplacement
                    ? `${result.replacementLayers.length}L | ${formatNum(result.totalReplacementThickness * 100, 0)}cm | ${formatNum(result.totalReplacementVolume, 2)} m³`
                    : lang === 'en' ? 'NONE' : 'غير مضافة'}
                </text>

                <text x="622" y="451" fill={p.textMuted} fontSize={9.5} textAnchor="middle">
                  {result.hasSlab
                    ? (lang === 'en' ? 'CONCRETE (PC/RC/SLAB)' : 'الخرسانة (PC/RC/سقف)')
                    : (lang === 'en' ? 'CONCRETE (PC / RC)' : 'الخرسانة (PC / RC)')}
                </text>
                <text x="622" y="472" fill={p.text} fontSize={11} fontFamily="IBM Plex Mono, monospace" fontWeight={600} textAnchor="middle">
                  {result.hasSlab
                    ? `PC ${formatNum(result.pcVolume, 2)} | RC ${formatNum(result.rcVolume, 2)} | S ${formatNum(result.slabVolume, 2)}`
                    : `PC ${formatNum(result.pcVolume, 2)} | RC ${formatNum(result.rcVolume, 2)} m³`}
                </text>

                <text x="867" y="451" fill={p.textMuted} fontSize={9.5} textAnchor="middle">
                  {lang === 'en' ? 'STEEL (WEIGHT / VOL)' : 'الحديد (الوزن / الحجم)'}
                </text>
                <text x="867" y="472" fill={result.hasRc || result.hasSlab ? p.mainRebar : p.textMuted} fontSize={11.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600} textAnchor="middle">
                  {result.hasRc || result.hasSlab
                    ? `${formatNum(result.totalSteelWeightKg, 1)} kg | ${formatNum(result.totalSteelVolumeCm3, 0)} cm³`
                    : '0 kg'}
                </text>
              </g>
            </>
          )}

          {view === 'plan' && (
            <PlanView
              cx={370}
              cy={200}
              maxW={420}
              maxH={250}
              result={result}
              p={p}
              dark={dark}
              showDims={showDims}
              showRebar={showRebar}
              showHatch={showHatch}
              lang={lang}
            />
          )}

          {view === 'section' && (
            <SectionView
              cx={370}
              baseY={385}
              maxW={440}
              maxH={280}
              result={result}
              p={p}
              dark={dark}
              showDims={showDims}
              showRebar={showRebar}
              showHatch={showHatch}
              lang={lang}
            />
          )}

          {view === 'iso' && (
            <IsometricView cx={380} baseY={275} result={result} p={p} dark={dark} lang={lang} />
          )}
        </svg>
      </div>

      {/* Compact Legend Strip */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-4 py-2 border-t border-[#E2E8F0] bg-[#F8FAFC] text-[11px] text-slate-600">
        {result.hasReplacement && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2.5 border border-dashed border-[#B45309] bg-[#FEF3C7] inline-block" />
            {t.replaceLegend} ({result.replacementLayers.length})
          </span>
        )}
        {result.hasPc && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2.5 border border-[#475569] bg-[#ECEEF2] inline-block" />
            {result.hasRc ? t.elemPc : t.elemPc}
          </span>
        )}
        {result.hasRc && (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 border border-[#1D4ED8] bg-[#DBEAFE] inline-block" />
              {t.elemRc}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#C2410C] inline-block" />
              {t.mainLegend}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-t border-dashed border-[#0F766E] inline-block" />
              {t.secLegend}
            </span>
          </>
        )}
        {result.hasColumn && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2.5 bg-[#334155] inline-block" />
            {t.elemCol}
          </span>
        )}
        {result.hasSlab && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2.5 border border-[#6D28D9] bg-[#EDE9FE] inline-block" />
            {t.slabLegend}
          </span>
        )}
        {result.hasLevels && (
          <span className="inline-flex items-center gap-1.5 text-[#0F766E]">
            <Triangle className="w-2.5 h-2.5 rotate-180 fill-current" />
            {`${t.elemLevels} (${formatElevation(result.benchmarkLevel)})`}
          </span>
        )}
      </div>
    </section>
  );
}
