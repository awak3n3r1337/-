import { useMemo, useState } from 'react';
import { Download, Grid3X3, Layers, Moon, Sun } from 'lucide-react';
import { DESIGN_CODES } from '../config/designCodes';
import { FootingInput, FootingResult } from '../types/footing';
import { describeElements, formatNum } from '../utils/calculations';
import { downloadFootingDxf } from '../utils/dxfExporter';

export type DrawingViewMode = 'all' | 'plan' | 'section' | 'iso';

interface EngineeringDrawingProps {
  input: FootingInput;
  result: FootingResult;
  onExportSuccess?: (fileName: string) => void;
}

interface LayersState {
  dimensions: boolean;
  rebar: boolean;
  hatch: boolean;
  grid: boolean;
}

interface CadPalette {
  bg: string;
  gridMinor: string;
  gridMajor: string;
  frame: string;
  frameInner: string;
  textPrimary: string;
  textMuted: string;
  dimHalo: string;
  pcStroke: string;
  pcFill: string;
  rcStroke: string;
  rcFill: string;
  colStroke: string;
  colFill: string;
  rebarMain: string;
  rebarSec: string;
  centerline: string;
  dimPc: string;
  dimRc: string;
  dimNeutral: string;
  titleBg: string;
}

const LIGHT_PALETTE: CadPalette = {
  bg: '#FFFFFF',
  gridMinor: '#E8EEF5',
  gridMajor: '#CBD5E1',
  frame: '#1E293B',
  frameInner: '#CBD5E1',
  textPrimary: '#0F172A',
  textMuted: '#64748B',
  dimHalo: '#FFFFFF',
  pcStroke: '#475569',
  pcFill: '#64748B',
  rcStroke: '#1D4ED8',
  rcFill: '#1D4ED8',
  colStroke: '#0F172A',
  colFill: '#0F172A',
  rebarMain: '#B45309',
  rebarSec: '#0369A1',
  centerline: '#94A3B8',
  dimPc: '#334155',
  dimRc: '#1D4ED8',
  dimNeutral: '#0F172A',
  titleBg: '#F8FAFC',
};

const AUTOCAD_DARK_PALETTE: CadPalette = {
  bg: '#0B111C',
  gridMinor: '#141E30',
  gridMajor: '#1F2D45',
  frame: '#CBD5E1',
  frameInner: '#334155',
  textPrimary: '#F1F5F9',
  textMuted: '#94A3B8',
  dimHalo: '#0B111C',
  pcStroke: '#94A3B8',
  pcFill: '#64748B',
  rcStroke: '#60A5FA',
  rcFill: '#3B82F6',
  colStroke: '#F8FAFC',
  colFill: '#E2E8F0',
  rebarMain: '#FB923C',
  rebarSec: '#22D3EE',
  centerline: '#64748B',
  dimPc: '#86EFAC',
  dimRc: '#93C5FD',
  dimNeutral: '#E2E8F0',
  titleBg: '#0F172A',
};

function DimLineH({
  x1, x2, y, label, extTop, extBottom, color, haloColor, fontSize = 10.5, bold = false,
}: {
  x1: number; x2: number; y: number; label: string;
  extTop?: number; extBottom?: number; color: string; haloColor: string;
  fontSize?: number; bold?: boolean;
}) {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const midX = (minX + maxX) / 2;
  const width = maxX - minX;
  const textWidth = Math.max(40, label.length * fontSize * 0.6 + 10);
  if (width < 4) return null;

  return (
    <g>
      {extTop !== undefined && (
        <>
          <line x1={x1} y1={extTop} x2={x1} y2={y + 6} stroke={color} strokeWidth={0.7} opacity={0.48} />
          <line x1={x2} y1={extTop} x2={x2} y2={y + 6} stroke={color} strokeWidth={0.7} opacity={0.48} />
        </>
      )}
      {extBottom !== undefined && (
        <>
          <line x1={x1} y1={y - 6} x2={x1} y2={extBottom} stroke={color} strokeWidth={0.7} opacity={0.48} />
          <line x1={x2} y1={y - 6} x2={x2} y2={extBottom} stroke={color} strokeWidth={0.7} opacity={0.48} />
        </>
      )}
      <line x1={minX} y1={y} x2={maxX} y2={y} stroke={color} strokeWidth={1} />
      <line x1={minX - 4} y1={y + 4} x2={minX + 4} y2={y - 4} stroke={color} strokeWidth={1.3} />
      <line x1={maxX - 4} y1={y + 4} x2={maxX + 4} y2={y - 4} stroke={color} strokeWidth={1.3} />
      <rect x={midX - textWidth / 2} y={y - fontSize - 4} width={textWidth} height={fontSize + 4} fill={haloColor} fillOpacity={0.92} rx={2} />
      <text x={midX} y={y - 4} textAnchor="middle" fill={color} fontSize={fontSize} fontWeight={bold ? 600 : 500} fontFamily="IBM Plex Mono, monospace" direction="ltr" style={{ unicodeBidi: 'isolate' }}>
        {label}
      </text>
    </g>
  );
}

function DimLineV({
  y1, y2, x, label, extLeft, extRight, side = 'right', color, haloColor, fontSize = 10.5, bold = false,
}: {
  y1: number; y2: number; x: number; label: string;
  extLeft?: number; extRight?: number; side?: 'left' | 'right';
  color: string; haloColor: string; fontSize?: number; bold?: boolean;
}) {
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  const midY = (minY + maxY) / 2;
  if (maxY - minY < 4) return null;

  const textOffset = side === 'right' ? 10 : -10;
  const textAnchor = side === 'right' ? 'start' : 'end';
  const boxWidth = Math.max(42, label.length * fontSize * 0.62 + 8);
  const boxX = side === 'right' ? x + 6 : x - 6 - boxWidth;

  return (
    <g>
      {extLeft !== undefined && (
        <>
          <line x1={extLeft} y1={y1} x2={x + 6} y2={y1} stroke={color} strokeWidth={0.7} opacity={0.48} />
          <line x1={extLeft} y1={y2} x2={x + 6} y2={y2} stroke={color} strokeWidth={0.7} opacity={0.48} />
        </>
      )}
      {extRight !== undefined && (
        <>
          <line x1={x - 6} y1={y1} x2={extRight} y2={y1} stroke={color} strokeWidth={0.7} opacity={0.48} />
          <line x1={x - 6} y1={y2} x2={extRight} y2={y2} stroke={color} strokeWidth={0.7} opacity={0.48} />
        </>
      )}
      <line x1={x} y1={minY} x2={x} y2={maxY} stroke={color} strokeWidth={1} />
      <line x1={x - 4} y1={minY + 4} x2={x + 4} y2={minY - 4} stroke={color} strokeWidth={1.3} />
      <line x1={x - 4} y1={maxY + 4} x2={x + 4} y2={maxY - 4} stroke={color} strokeWidth={1.3} />
      <rect x={boxX} y={midY - fontSize / 2 - 2} width={boxWidth} height={fontSize + 5} fill={haloColor} fillOpacity={0.92} rx={2} />
      <text x={x + textOffset} y={midY + fontSize * 0.36} textAnchor={textAnchor} fill={color} fontSize={fontSize} fontWeight={bold ? 600 : 500} fontFamily="IBM Plex Mono, monospace" direction="ltr" style={{ unicodeBidi: 'isolate' }}>
        {label}
      </text>
    </g>
  );
}

function SvgPatterns({ p }: { p: CadPalette }) {
  return (
    <defs>
      <pattern id="cad-grid-minor" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M 20 0 L 0 0 0 20" fill="none" stroke={p.gridMinor} strokeWidth="0.6" />
      </pattern>
      <pattern id="cad-grid-major" width="100" height="100" patternUnits="userSpaceOnUse">
        <rect width="100" height="100" fill="url(#cad-grid-minor)" />
        <path d="M 100 0 L 0 0 0 100" fill="none" stroke={p.gridMajor} strokeWidth="0.9" />
      </pattern>
      <pattern id="pc-concrete-hatch" width="28" height="28" patternUnits="userSpaceOnUse">
        <circle cx="5" cy="7" r="0.9" fill={p.pcStroke} opacity="0.55" />
        <circle cx="19" cy="21" r="0.9" fill={p.pcStroke} opacity="0.55" />
        <polygon points="10,16 14,19 9,21" fill="none" stroke={p.pcStroke} strokeWidth="0.7" opacity="0.48" />
        <polygon points="20,11 23,14 19,15" fill="none" stroke={p.pcStroke} strokeWidth="0.65" opacity="0.4" />
      </pattern>
      <pattern id="rc-concrete-hatch" width="24" height="24" patternUnits="userSpaceOnUse">
        <line x1="0" y1="24" x2="24" y2="0" stroke={p.rcStroke} strokeWidth="0.5" opacity="0.18" />
        <circle cx="6" cy="6" r="0.65" fill={p.rcStroke} opacity="0.22" />
        <circle cx="18" cy="18" r="0.65" fill={p.rcStroke} opacity="0.22" />
      </pattern>
      <pattern id="col-hatch" width="8" height="8" patternUnits="userSpaceOnUse">
        <line x1="0" y1="8" x2="8" y2="0" stroke={p.colStroke} strokeWidth="1" opacity="0.45" />
      </pattern>
      <pattern id="soil-hatch" width="14" height="10" patternUnits="userSpaceOnUse">
        <line x1="0" y1="10" x2="6" y2="0" stroke={p.pcStroke} strokeWidth="0.7" opacity="0.5" />
        <line x1="7" y1="10" x2="13" y2="0" stroke={p.pcStroke} strokeWidth="0.7" opacity="0.5" />
      </pattern>
    </defs>
  );
}

function PlanView({ result, input, box, layers, p }: {
  result: FootingResult; input: FootingInput;
  box: { x: number; y: number; w: number; h: number };
  layers: LayersState; p: CadPalette;
}) {
  const maxL = Math.max(result.hasPc ? result.pcLength : 0, result.hasRc ? result.rcLength : 0, 0.5);
  const maxW = Math.max(result.hasPc ? result.pcWidth : 0, result.hasRc ? result.rcWidth : 0, 0.5);

  const padX = layers.dimensions ? 92 : 36;
  const padTop = layers.dimensions ? 62 : 36;
  const padBottom = layers.dimensions ? 88 : 42;
  const availW = Math.max(120, box.w - padX * 2);
  const availH = Math.max(120, box.h - padTop - padBottom);
  const scale = Math.min(availW / maxL, availH / maxW);

  const cx = box.x + box.w / 2;
  const cy = box.y + padTop + availH / 2;

  const outW = maxL * scale;
  const outH = maxW * scale;
  const outX = cx - outW / 2;
  const outY = cy - outH / 2;

  const pcW = result.pcLength * scale;
  const pcH = result.pcWidth * scale;
  const rcW = result.rcLength * scale;
  const rcH = result.rcWidth * scale;
  const colW = result.colLength * scale;
  const colH = result.colWidth * scale;

  const pcX = cx - pcW / 2;
  const pcY = cy - pcH / 2;
  const rcX = cx - rcW / 2;
  const rcY = cy - rcH / 2;
  const colX = cx - colW / 2;
  const colY = cy - colH / 2;

  const coverPx = Math.min(result.coverM * scale, Math.min(rcW, rcH) * 0.14);
  const longSideIsX = result.rcLength >= result.rcWidth;
  const mainLinesCount = Math.min(result.mainRebar.barCount, 17);
  const secLinesCount = Math.min(result.secondaryRebar.barCount, 17);

  return (
    <g>
      <text x={cx} y={box.y + 24} textAnchor="middle" fill={p.textPrimary} fontSize={13} fontWeight={700} fontFamily="IBM Plex Sans Arabic, sans-serif">
        المسقط الأفقي ({input.name || 'ق1'})
      </text>

      {/* Axes */}
      <line x1={outX - 18} y1={cy} x2={outX + outW + 18} y2={cy} stroke={p.centerline} strokeWidth={0.7} strokeDasharray="10 4 2 4" />
      <line x1={cx} y1={outY - 18} x2={cx} y2={outY + outH + 18} stroke={p.centerline} strokeWidth={0.7} strokeDasharray="10 4 2 4" />

      {/* PC */}
      {result.hasPc && (
        <>
          <rect x={pcX} y={pcY} width={pcW} height={pcH} fill={layers.hatch ? 'url(#pc-concrete-hatch)' : p.bg} stroke={p.pcStroke} strokeWidth={1.6} />
          <rect x={pcX} y={pcY} width={pcW} height={pcH} fill={p.pcFill} fillOpacity={0.07} />
        </>
      )}

      {/* RC */}
      {result.hasRc && (
        <>
          <rect x={rcX} y={rcY} width={rcW} height={rcH} fill={layers.hatch ? 'url(#rc-concrete-hatch)' : p.bg} stroke={p.rcStroke} strokeWidth={2} />
          <rect x={rcX} y={rcY} width={rcW} height={rcH} fill={p.rcFill} fillOpacity={0.05} />
          {layers.rebar && (
            <g opacity={0.94}>
              {Array.from({ length: secLinesCount }).map((_, i) => {
                const t = secLinesCount === 1 ? 0.5 : i / (secLinesCount - 1);
                return longSideIsX ? (
                  <line key={`sec-${i}`} x1={rcX + coverPx + t * (rcW - 2 * coverPx)} y1={rcY + coverPx} x2={rcX + coverPx + t * (rcW - 2 * coverPx)} y2={rcY + rcH - coverPx} stroke={p.rebarSec} strokeWidth={0.95} strokeDasharray="5 2.5" />
                ) : (
                  <line key={`sec-${i}`} x1={rcX + coverPx} y1={rcY + coverPx + t * (rcH - 2 * coverPx)} x2={rcX + rcW - coverPx} y2={rcY + coverPx + t * (rcH - 2 * coverPx)} stroke={p.rebarSec} strokeWidth={0.95} strokeDasharray="5 2.5" />
                );
              })}
              {Array.from({ length: mainLinesCount }).map((_, i) => {
                const t = mainLinesCount === 1 ? 0.5 : i / (mainLinesCount - 1);
                return longSideIsX ? (
                  <line key={`main-${i}`} x1={rcX + coverPx} y1={rcY + coverPx + t * (rcH - 2 * coverPx)} x2={rcX + rcW - coverPx} y2={rcY + coverPx + t * (rcH - 2 * coverPx)} stroke={p.rebarMain} strokeWidth={1.15} />
                ) : (
                  <line key={`main-${i}`} x1={rcX + coverPx + t * (rcW - 2 * coverPx)} y1={rcY + coverPx} x2={rcX + coverPx + t * (rcW - 2 * coverPx)} y2={rcY + rcH - coverPx} stroke={p.rebarMain} strokeWidth={1.15} />
                );
              })}
            </g>
          )}
        </>
      )}

      {/* Column */}
      {result.hasColumn && (
        <>
          <rect x={colX} y={colY} width={colW} height={colH} fill={p.bg} stroke={p.colStroke} strokeWidth={2.1} />
          <rect x={colX} y={colY} width={colW} height={colH} fill={layers.hatch ? 'url(#col-hatch)' : p.colFill} fillOpacity={layers.hatch ? 1 : 0.2} />
        </>
      )}

      {/* Section Cut Line A-A */}
      <g>
        <line x1={outX - 28} y1={cy} x2={outX + outW + 28} y2={cy} stroke={p.textPrimary} strokeWidth={1.1} strokeDasharray="12 4 2 4" />
        <path d={`M ${outX - 28} ${cy} L ${outX - 28} ${cy - 18} l -4 7 l 8 0 z`} fill={p.textPrimary} />
        <text x={outX - 28} y={cy - 24} textAnchor="middle" fontSize={12} fontWeight={700} fill={p.textPrimary} fontFamily="IBM Plex Mono, monospace">A</text>
        <path d={`M ${outX + outW + 28} ${cy} L ${outX + outW + 28} ${cy - 18} l -4 7 l 8 0 z`} fill={p.textPrimary} />
        <text x={outX + outW + 28} y={cy - 24} textAnchor="middle" fontSize={12} fontWeight={700} fill={p.textPrimary} fontFamily="IBM Plex Mono, monospace">A</text>
      </g>

      {/* Dimensions */}
      {layers.dimensions && (
        <g>
          {result.hasRc && result.hasPc ? (
            <>
              <DimLineH x1={rcX} x2={rcX + rcW} y={outY + outH + 24} extTop={rcY + rcH} label={`RC ${formatNum(result.rcLength, 2)} m`} color={p.dimRc} haloColor={p.dimHalo} bold />
              <DimLineH x1={pcX} x2={pcX + pcW} y={outY + outH + 50} extTop={pcY + pcH} label={`PC ${formatNum(result.pcLength, 2)} m`} color={p.dimPc} haloColor={p.dimHalo} bold />
              {result.offsetX > 0.01 && rcX - pcX > 22 && (
                <DimLineH x1={pcX} x2={rcX} y={pcY - 18} extBottom={pcY} label={`${formatNum(result.offsetX, 2)}`} color={p.textMuted} haloColor={p.dimHalo} fontSize={9.5} />
              )}
              <DimLineV y1={rcY} y2={rcY + rcH} x={outX + outW + 22} extLeft={rcX + rcW} label={`${formatNum(result.rcWidth, 2)}`} side="right" color={p.dimRc} haloColor={p.dimHalo} bold />
              <DimLineV y1={pcY} y2={pcY + pcH} x={outX + outW + 56} extLeft={pcX + pcW} label={`${formatNum(result.pcWidth, 2)} m`} side="right" color={p.dimPc} haloColor={p.dimHalo} bold />
            </>
          ) : result.hasPc ? (
            <>
              <DimLineH x1={pcX} x2={pcX + pcW} y={outY + outH + 34} extTop={pcY + pcH} label={`PC ${formatNum(result.pcLength, 2)} m`} color={p.dimPc} haloColor={p.dimHalo} bold />
              <DimLineV y1={pcY} y2={pcY + pcH} x={outX + outW + 30} extLeft={pcX + pcW} label={`${formatNum(result.pcWidth, 2)} m`} side="right" color={p.dimPc} haloColor={p.dimHalo} bold />
            </>
          ) : (
            <>
              <DimLineH x1={rcX} x2={rcX + rcW} y={outY + outH + 34} extTop={rcY + rcH} label={`RC ${formatNum(result.rcLength, 2)} m`} color={p.dimRc} haloColor={p.dimHalo} bold />
              <DimLineV y1={rcY} y2={rcY + rcH} x={outX + outW + 30} extLeft={rcX + rcW} label={`${formatNum(result.rcWidth, 2)} m`} side="right" color={p.dimRc} haloColor={p.dimHalo} bold />
            </>
          )}

          {result.hasColumn && (
            <DimLineH x1={colX} x2={colX + colW} y={colY - 14} label={`${formatNum(result.colLength, 2)}×${formatNum(result.colWidth, 2)}`} color={p.dimNeutral} haloColor={p.dimHalo} fontSize={9.5} />
          )}
        </g>
      )}

      <text x={cx} y={box.y + box.h - 14} textAnchor="middle" fontSize={10.5} fill={p.textMuted} fontFamily="IBM Plex Sans Arabic, sans-serif">
        {result.hasRc && layers.rebar ? (
          <>
            <tspan fill={p.rebarMain} fontWeight={600}>الفرش: {result.mainRebar.barCount}Φ{result.mainRebar.diameter}</tspan>
            <tspan fill={p.textMuted}>{'  ·  '}</tspan>
            <tspan fill={p.rebarSec} fontWeight={600}>الغطاء: {result.secondaryRebar.barCount}Φ{result.secondaryRebar.diameter}</tspan>
          </>
        ) : (
          <tspan fill={p.pcStroke} fontWeight={600}>خرسانة عادية فقط (بدون تسليح أو عمود)</tspan>
        )}
      </text>
    </g>
  );
}

function SectionView({ result, box, layers, p }: {
  result: FootingResult;
  box: { x: number; y: number; w: number; h: number };
  layers: LayersState; p: CadPalette;
}) {
  const maxL = Math.max(result.hasPc ? result.pcLength : 0, result.hasRc ? result.rcLength : 0, 0.5);
  const colStubH = result.hasColumn ? 0.55 : 0;
  const totalH = Math.max(0.2, result.pcThickness + result.rcThickness + colStubH);

  const padX = layers.dimensions ? 88 : 36;
  const padTop = 58;
  const padBottom = layers.dimensions ? 84 : 42;
  const availW = Math.max(120, box.w - padX * 2);
  const availH = Math.max(120, box.h - padTop - padBottom);
  const scale = Math.min(availW / maxL, availH / totalH);

  const cx = box.x + box.w / 2;
  const outW = maxL * scale;
  const outX = cx - outW / 2;

  const pcW = result.pcLength * scale;
  const pcH = result.hasPc ? Math.max(20, result.pcThickness * scale) : 0;
  const rcW = result.rcLength * scale;
  const rcH = result.hasRc ? Math.max(30, result.rcThickness * scale) : 0;
  const colW = result.hasColumn ? Math.max(18, result.colLength * scale) : 0;
  const colH = result.hasColumn ? Math.max(36, colStubH * scale) : 0;

  const totalDrawH = pcH + rcH + colH;
  const baseBottomY = box.y + padTop + (availH + totalDrawH) / 2;

  const pcY = baseBottomY - pcH;
  const rcY = pcY - rcH;
  const colY = rcY - colH;

  const pcX = cx - pcW / 2;
  const rcX = cx - rcW / 2;
  const colX = cx - colW / 2;

  const coverPx = result.hasRc ? Math.min(Math.max(4, result.coverM * scale), rcH * 0.22) : 0;
  const hookPx = result.hasRc && result.hookLengthM > 0 ? Math.min(Math.max(8, result.hookLengthM * scale), rcH - coverPx * 2) : 0;

  const longSideIsX = result.rcLength >= result.rcWidth;
  const perpBarCount = result.hasRc ? Math.min(longSideIsX ? result.secondaryRebar.barCount : result.mainRebar.barCount, 18) : 0;
  const barY = rcY + rcH - coverPx;
  const barX1 = rcX + coverPx;
  const barX2 = rcX + rcW - coverPx;

  return (
    <g>
      <text x={cx} y={box.y + 24} textAnchor="middle" fill={p.textPrimary} fontSize={13} fontWeight={700} fontFamily="IBM Plex Sans Arabic, sans-serif">
        القطاع الرأسي (Section A-A)
      </text>

      {/* Ground bed */}
      <rect x={outX - 24} y={baseBottomY} width={outW + 48} height={10} fill={layers.hatch ? 'url(#soil-hatch)' : 'transparent'} />
      <line x1={outX - 28} y1={baseBottomY} x2={outX + outW + 28} y2={baseBottomY} stroke={p.pcStroke} strokeWidth={1.6} />

      {/* PC */}
      {result.hasPc && (
        <>
          <rect x={pcX} y={pcY} width={pcW} height={pcH} fill={layers.hatch ? 'url(#pc-concrete-hatch)' : p.bg} stroke={p.pcStroke} strokeWidth={1.7} />
          <rect x={pcX} y={pcY} width={pcW} height={pcH} fill={p.pcFill} fillOpacity={0.08} />
          <text x={pcX + 10} y={pcY + pcH / 2 + 4} fill={p.textMuted} fontSize={10} fontWeight={600} fontFamily="IBM Plex Sans Arabic, sans-serif">
            PC
          </text>
        </>
      )}

      {/* RC */}
      {result.hasRc && (
        <>
          <rect x={rcX} y={rcY} width={rcW} height={rcH} fill={layers.hatch ? 'url(#rc-concrete-hatch)' : p.bg} stroke={p.rcStroke} strokeWidth={2} />
          <rect x={rcX} y={rcY} width={rcW} height={rcH} fill={p.rcFill} fillOpacity={0.05} />
          {layers.rebar && (
            <g>
              <path d={`M ${barX1} ${barY - hookPx} L ${barX1} ${barY} L ${barX2} ${barY} L ${barX2} ${barY - hookPx}`} fill="none" stroke={p.rebarMain} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" />
              {Array.from({ length: perpBarCount }).map((_, i) => {
                const t = perpBarCount === 1 ? 0.5 : i / (perpBarCount - 1);
                return <circle key={i} cx={barX1 + 3 + t * (barX2 - barX1 - 6)} cy={barY - 4.2} r={2.2} fill={p.rebarSec} />;
              })}
              <text x={rcX + 10} y={rcY + 17} fill={p.rebarMain} fontSize={9.5} fontWeight={600} fontFamily="IBM Plex Mono, monospace" direction="ltr" style={{ unicodeBidi: 'isolate' }}>
                {`cover ${formatNum(result.coverM * 100, 1)}cm`}
              </text>
              {hookPx > 0 && (
                <text x={rcX + rcW - 8} y={barY - hookPx - 5} textAnchor="end" fill={p.rebarMain} fontSize={9.5} fontWeight={600} fontFamily="IBM Plex Mono, monospace" direction="ltr" style={{ unicodeBidi: 'isolate' }}>
                  {`leg ${formatNum(result.hookLengthM * 100, 0)}cm`}
                </text>
              )}
            </g>
          )}
        </>
      )}

      {/* Column neck */}
      {result.hasColumn && (
        <>
          <rect x={colX} y={colY} width={colW} height={colH} fill={p.bg} fillOpacity={0.6} stroke={p.colStroke} strokeWidth={1.9} />
          <line x1={colX} y1={colY} x2={colX + colW} y2={colY} stroke={p.bg} strokeWidth={2.8} />
          <path d={`M ${colX - 8} ${colY} L ${cx - 8} ${colY} L ${cx - 3} ${colY - 7} L ${cx + 3} ${colY + 7} L ${cx + 8} ${colY} L ${colX + colW + 8} ${colY}`} fill="none" stroke={p.colStroke} strokeWidth={1.4} />
          {layers.rebar && (
            <g>
              <path d={`M ${colX + 4} ${colY - 12} L ${colX + 4} ${barY - 5} L ${colX - Math.min(22, (colX - barX1) * 0.6)} ${barY - 5}`} fill="none" stroke={p.colStroke} strokeWidth={1.6} />
              <path d={`M ${colX + colW - 4} ${colY - 12} L ${colX + colW - 4} ${barY - 5} L ${colX + colW + Math.min(22, (barX2 - colX - colW) * 0.6)} ${barY - 5}`} fill="none" stroke={p.colStroke} strokeWidth={1.6} />
              {[0.25, 0.55, 0.85].map((f, idx) => (
                <line key={idx} x1={colX + 3} y1={colY + colH * f} x2={colX + colW - 3} y2={colY + colH * f} stroke={p.textMuted} strokeWidth={1} />
              ))}
            </g>
          )}
        </>
      )}

      {/* Dimensions */}
      {layers.dimensions && (
        <g>
          {result.hasRc && (
            <DimLineV y1={rcY} y2={pcY} x={outX + outW + 24} extLeft={rcX + rcW} label={`${formatNum(result.rcThickness * 100, 0)} cm`} side="right" color={p.dimRc} haloColor={p.dimHalo} bold />
          )}
          {result.hasPc && (
            <DimLineV y1={pcY} y2={baseBottomY} x={outX + outW + 24} extLeft={pcX + pcW} label={`${formatNum(result.pcThickness * 100, 0)} cm`} side="right" color={p.dimPc} haloColor={p.dimHalo} bold />
          )}
          {result.hasPc && result.hasRc && (
            <DimLineV y1={rcY} y2={baseBottomY} x={outX - 24} extRight={outX} label={`${formatNum((result.rcThickness + result.pcThickness) * 100, 0)} cm`} side="left" color={p.dimNeutral} haloColor={p.dimHalo} fontSize={10} />
          )}
          {result.hasColumn && (
            <DimLineH x1={colX} x2={colX + colW} y={colY - 18} label={`${formatNum(result.colLength, 2)} m`} color={p.dimNeutral} haloColor={p.dimHalo} fontSize={9.5} />
          )}
          {result.hasRc && result.hasPc ? (
            <>
              <DimLineH x1={rcX} x2={rcX + rcW} y={baseBottomY + 28} extTop={pcY} label={`RC ${formatNum(result.rcLength, 2)} m`} color={p.dimRc} haloColor={p.dimHalo} bold />
              <DimLineH x1={pcX} x2={pcX + pcW} y={baseBottomY + 54} extTop={baseBottomY} label={`PC ${formatNum(result.pcLength, 2)} m`} color={p.dimPc} haloColor={p.dimHalo} bold />
            </>
          ) : result.hasPc ? (
            <DimLineH x1={pcX} x2={pcX + pcW} y={baseBottomY + 34} extTop={baseBottomY} label={`PC ${formatNum(result.pcLength, 2)} m`} color={p.dimPc} haloColor={p.dimHalo} bold />
          ) : (
            <DimLineH x1={rcX} x2={rcX + rcW} y={baseBottomY + 34} extTop={baseBottomY} label={`RC ${formatNum(result.rcLength, 2)} m`} color={p.dimRc} haloColor={p.dimHalo} bold />
          )}
        </g>
      )}
    </g>
  );
}

function IsometricView({ result, input, box, layers, p, isDark }: {
  result: FootingResult; input: FootingInput;
  box: { x: number; y: number; w: number; h: number };
  layers: LayersState; p: CadPalette; isDark: boolean;
}) {
  const cos30 = Math.cos(Math.PI / 6);
  const sin30 = Math.sin(Math.PI / 6);
  const maxL = Math.max(result.hasPc ? result.pcLength : 0, result.hasRc ? result.rcLength : 0, 0.5);
  const maxW = Math.max(result.hasPc ? result.pcWidth : 0, result.hasRc ? result.rcWidth : 0, 0.5);
  const colH = result.hasColumn ? 0.7 : 0;
  const totalZ = result.pcThickness + result.rcThickness + colH;

  const availW = box.w - 110;
  const availH = box.h - 110;
  const projectedW = (maxL + maxW) * cos30;
  const projectedH = (maxL + maxW) * sin30 + totalZ;
  const scale = Math.min(availW / Math.max(0.5, projectedW), availH / Math.max(0.5, projectedH)) * 0.92;

  const ox = box.x + box.w / 2;
  const oy = box.y + box.h * 0.56 + totalZ * scale * 0.3;

  const iso = (x: number, y: number, z: number): [number, number] => [
    ox + (x - y) * cos30 * scale,
    oy + (x + y) * sin30 * scale - z * scale,
  ];
  const ptStr = (pts: [number, number][]) => pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
  const boxFaces = (lx: number, ly: number, z0: number, z1: number) => {
    const x0 = -lx / 2, x1 = lx / 2, y0 = -ly / 2, y1 = ly / 2;
    return {
      top: [iso(x0, y0, z1), iso(x1, y0, z1), iso(x1, y1, z1), iso(x0, y1, z1)],
      right: [iso(x1, y0, z0), iso(x1, y1, z0), iso(x1, y1, z1), iso(x1, y0, z1)],
      left: [iso(x0, y1, z0), iso(x1, y1, z0), iso(x1, y1, z1), iso(x0, y1, z1)],
    };
  };

  const pc = result.hasPc ? boxFaces(result.pcLength, result.pcWidth, 0, result.pcThickness) : null;
  const rcZ0 = result.hasPc ? result.pcThickness : 0;
  const rcZ1 = rcZ0 + result.rcThickness;
  const rc = result.hasRc ? boxFaces(result.rcLength, result.rcWidth, rcZ0, rcZ1) : null;
  const col = result.hasColumn ? boxFaces(result.colLength, result.colWidth, rcZ1, rcZ1 + colH) : null;

  return (
    <g>
      <text x={box.x + box.w / 2} y={box.y + 26} textAnchor="middle" fill={p.textPrimary} fontSize={14} fontWeight={700} fontFamily="IBM Plex Sans Arabic, sans-serif">
        المجسم الهندسي التوضيحي ({input.name || 'ق1'})
      </text>
      <text x={box.x + box.w / 2} y={box.y + 44} textAnchor="middle" fill={p.textMuted} fontSize={11} fontFamily="IBM Plex Sans Arabic, sans-serif">
        {`${DESIGN_CODES[input.designCode].shortName} · ${describeElements(result.hasPc, result.hasRc, result.hasColumn)}`}
      </text>

      {pc && (
        <>
          <polygon points={ptStr(pc.left)} fill={isDark ? '#334155' : '#CBD5E1'} stroke={p.pcStroke} strokeWidth={1.2} />
          <polygon points={ptStr(pc.right)} fill={isDark ? '#1E293B' : '#94A3B8'} stroke={p.pcStroke} strokeWidth={1.2} />
          <polygon points={ptStr(pc.top)} fill={isDark ? '#475569' : '#E2E8F0'} stroke={p.pcStroke} strokeWidth={1.3} />
        </>
      )}

      {rc && (
        <>
          <polygon points={ptStr(rc.top)} fill={p.rcFill} fillOpacity={0.18} stroke={p.rcStroke} strokeWidth={1} strokeDasharray="4 3" />
          {layers.rebar && (
            <g>
              {(() => {
                const rebarZ = rcZ0 + result.coverM;
                const hookZ = Math.min(rebarZ + result.hookLengthM, rcZ1 - result.coverM);
                const rx0 = -result.rcLength / 2 + result.coverM, rx1 = result.rcLength / 2 - result.coverM;
                const ry0 = -result.rcWidth / 2 + result.coverM, ry1 = result.rcWidth / 2 - result.coverM;
                return (
                  <>
                    {Array.from({ length: Math.min(9, result.secondaryRebar.barCount) }).map((_, i, arr) => {
                      const t = arr.length === 1 ? 0.5 : i / (arr.length - 1);
                      const x = rx0 + t * (rx1 - rx0);
                      return <path key={`s-${i}`} d={`M ${iso(x, ry0, hookZ).join(' ')} L ${iso(x, ry0, rebarZ).join(' ')} L ${iso(x, ry1, rebarZ).join(' ')} L ${iso(x, ry1, hookZ).join(' ')}`} fill="none" stroke={p.rebarSec} strokeWidth={1.35} strokeLinejoin="round" />;
                    })}
                    {Array.from({ length: Math.min(9, result.mainRebar.barCount) }).map((_, i, arr) => {
                      const t = arr.length === 1 ? 0.5 : i / (arr.length - 1);
                      const y = ry0 + t * (ry1 - ry0);
                      return <path key={`m-${i}`} d={`M ${iso(rx0, y, hookZ).join(' ')} L ${iso(rx0, y, rebarZ - 0.015).join(' ')} L ${iso(rx1, y, rebarZ - 0.015).join(' ')} L ${iso(rx1, y, hookZ).join(' ')}`} fill="none" stroke={p.rebarMain} strokeWidth={1.65} strokeLinejoin="round" />;
                    })}
                  </>
                );
              })()}
            </g>
          )}
          <polygon points={ptStr(rc.left)} fill={p.rcFill} fillOpacity={0.14} stroke={p.rcStroke} strokeWidth={1.4} />
          <polygon points={ptStr(rc.right)} fill={p.rcFill} fillOpacity={0.22} stroke={p.rcStroke} strokeWidth={1.4} />
          <polygon points={ptStr(rc.top)} fill={p.rcFill} fillOpacity={0.1} stroke={p.rcStroke} strokeWidth={1.5} />
        </>
      )}

      {col && (
        <>
          <polygon points={ptStr(col.left)} fill={isDark ? '#475569' : '#E2E8F0'} fillOpacity={0.9} stroke={p.colStroke} strokeWidth={1.5} />
          <polygon points={ptStr(col.right)} fill={isDark ? '#334155' : '#CBD5E1'} fillOpacity={0.92} stroke={p.colStroke} strokeWidth={1.5} />
          <polygon points={ptStr(col.top)} fill={isDark ? '#64748B' : '#F8FAFC'} fillOpacity={0.95} stroke={p.colStroke} strokeWidth={1.6} />
        </>
      )}

      {layers.dimensions && (() => {
        const edgeX = iso(0, maxW / 2 + 0.18, 0);
        const edgeY = iso(maxL / 2 + 0.22, 0, 0);
        return (
          <g>
            <text x={edgeX[0]} y={edgeX[1] + 12} textAnchor="middle" fill={result.hasPc ? p.dimPc : p.dimRc} fontSize={11} fontWeight={600} fontFamily="IBM Plex Mono, monospace" direction="ltr" style={{ unicodeBidi: 'isolate' }}>{`L = ${formatNum(maxL, 2)} m`}</text>
            <text x={edgeY[0] + 8} y={edgeY[1] + 10} textAnchor="start" fill={result.hasPc ? p.dimPc : p.dimRc} fontSize={11} fontWeight={600} fontFamily="IBM Plex Mono, monospace" direction="ltr" style={{ unicodeBidi: 'isolate' }}>{`B = ${formatNum(maxW, 2)} m`}</text>
          </g>
        );
      })()}
    </g>
  );
}

export function EngineeringDrawing({ input, result, onExportSuccess }: EngineeringDrawingProps) {
  const [viewMode, setViewMode] = useState<DrawingViewMode>('all');
  const [cadDark, setCadDark] = useState<boolean>(false);
  const [layers, setLayers] = useState<LayersState>({
    dimensions: true,
    rebar: true,
    hatch: true,
    grid: true,
  });

  const palette = cadDark ? AUTOCAD_DARK_PALETTE : LIGHT_PALETTE;
  const code = DESIGN_CODES[input.designCode];
  const canvasDims = useMemo(() => (viewMode === 'all' ? { width: 960, height: 472 } : { width: 800, height: 472 }), [viewMode]);

  const handleExportDxf = () => {
    downloadFootingDxf(input, result);
    onExportSuccess?.(`footing-${input.name || 'F1'}-${code.shortName.replace(/\s+/g, '')}.dxf`);
  };

  return (
    <section id="drawing-section" className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 border-b border-slate-200 bg-[#F8FAFC] no-print">
        <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md overflow-x-auto">
          {([
            { id: 'all', label: 'المسقط + القطاع' },
            { id: 'plan', label: 'المسقط الأفقي' },
            { id: 'section', label: 'القطاع الرأسي' },
            { id: 'iso', label: 'مجسم ثلاثي' },
          ] as { id: DrawingViewMode; label: string }[]).map((tab) => (
            <button key={tab.id} type="button" onClick={() => setViewMode(tab.id)} className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${viewMode === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {([
              { id: 'dimensions', label: 'الأبعاد' },
              { id: 'rebar', label: 'التسليح' },
              { id: 'hatch', label: 'التهشير' },
              { id: 'grid', label: 'الشبكة' },
            ] as { id: keyof LayersState; label: string }[]).map((layer) => (
              <button key={layer.id} type="button" onClick={() => setLayers((prev) => ({ ...prev, [layer.id]: !prev[layer.id] }))} className={`px-2 py-1 rounded text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${layers[layer.id] ? 'border-[#1D4ED8]/35 bg-[#1D4ED8]/10 text-[#1D4ED8] font-medium' : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'}`}>
                {layer.label}
              </button>
            ))}
          </div>

          <button type="button" onClick={() => setCadDark((d) => !d)} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            {cadDark ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5 text-slate-500" />}
            {cadDark ? 'ورقة بيضاء' : 'AutoCAD داكن'}
          </button>

          <button type="button" onClick={handleExportDxf} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            <Download className="w-3.5 h-3.5" />
            تصدير إلى AutoCAD (.DXF)
          </button>
        </div>
      </div>

      <div className={`overflow-x-auto transition-colors ${cadDark ? 'bg-[#0B111C]' : 'bg-white'}`}>
        <svg viewBox={`0 0 ${canvasDims.width} ${canvasDims.height}`} className="w-full h-auto block select-none min-w-[600px]" role="img" aria-label={`رسم هندسي للقاعدة ${input.name}`}>
          <SvgPatterns p={palette} />
          <rect x={0} y={0} width={canvasDims.width} height={canvasDims.height} fill={layers.grid ? 'url(#cad-grid-major)' : palette.bg} />
          <rect x={10} y={10} width={canvasDims.width - 20} height={canvasDims.height - 20} fill="none" stroke={palette.frame} strokeWidth={1.3} />
          <rect x={14} y={14} width={canvasDims.width - 28} height={canvasDims.height - 28} fill="none" stroke={palette.frameInner} strokeWidth={0.7} />

          {viewMode === 'all' && (
            <>
              <PlanView result={result} input={input} box={{ x: 20, y: 20, w: 460, h: 380 }} layers={layers} p={palette} />
              <line x1={484} y1={28} x2={484} y2={394} stroke={palette.frameInner} strokeWidth={1} strokeDasharray="6 4" />
              <SectionView result={result} box={{ x: 488, y: 20, w: 452, h: 380 }} layers={layers} p={palette} />

              <g transform="translate(14, 404)">
                <rect x={0} y={0} width={932} height={54} fill={palette.titleBg} stroke={palette.frame} strokeWidth={1} />
                <line x1={232} y1={0} x2={232} y2={54} stroke={palette.frameInner} strokeWidth={0.9} />
                <line x1={470} y1={0} x2={470} y2={54} stroke={palette.frameInner} strokeWidth={0.9} />
                <line x1={708} y1={0} x2={708} y2={54} stroke={palette.frameInner} strokeWidth={0.9} />

                <text x={116} y={20} textAnchor="middle" fontSize={10} fill={palette.textMuted} fontFamily="IBM Plex Sans Arabic, sans-serif">
                  {code.usePcThicknessAsOffsetRule ? 'القاعدة العادية (PC)' : 'خرسانة النظافة (Blinding)'}
                </text>
                <text x={116} y={40} textAnchor="middle" fontSize={11} fontWeight={600} fill={palette.textPrimary} fontFamily="IBM Plex Mono, monospace" direction="ltr" style={{ unicodeBidi: 'isolate' }}>
                  {result.hasPc ? `${formatNum(result.pcLength, 2)}×${formatNum(result.pcWidth, 2)}×${formatNum(result.pcThickness, 2)} m` : 'غير مضافة'}
                </text>

                <text x={351} y={20} textAnchor="middle" fontSize={10} fill={palette.textMuted} fontFamily="IBM Plex Sans Arabic, sans-serif">
                  القاعدة المسلحة (RC)
                </text>
                <text x={351} y={40} textAnchor="middle" fontSize={11} fontWeight={600} fill={palette.dimRc} fontFamily="IBM Plex Mono, monospace" direction="ltr" style={{ unicodeBidi: 'isolate' }}>
                  {result.hasRc ? `${formatNum(result.rcLength, 2)}×${formatNum(result.rcWidth, 2)}×${formatNum(result.rcThickness, 2)} m` : 'غير مضافة'}
                </text>

                <text x={589} y={20} textAnchor="middle" fontSize={10} fill={palette.textMuted} fontFamily="IBM Plex Sans Arabic, sans-serif">
                  الخرسانة / الحديد (لقاعدة)
                </text>
                <text x={589} y={40} textAnchor="middle" fontSize={11} fontWeight={600} fill={palette.rebarMain} fontFamily="IBM Plex Mono, monospace" direction="ltr" style={{ unicodeBidi: 'isolate' }}>
                  {result.hasRc ? `${formatNum(result.totalConcretePerFooting, 2)} m³ | ${formatNum(result.totalSteelWeightKg, 1)} kg` : `${formatNum(result.pcVolume, 3)} m³ | 0 kg`}
                </text>

                <text x={820} y={20} textAnchor="middle" fontSize={10} fill={palette.textMuted} fontFamily="IBM Plex Sans Arabic, sans-serif">
                  العناصر · العدد · الكود
                </text>
                <text x={820} y={40} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={palette.textPrimary} fontFamily="IBM Plex Sans Arabic, sans-serif">
                  {`${describeElements(result.hasPc, result.hasRc, result.hasColumn)} · ${input.quantity} · ${code.shortName}`}
                </text>
              </g>
            </>
          )}

          {viewMode === 'plan' && <PlanView result={result} input={input} box={{ x: 24, y: 20, w: 752, h: 432 }} layers={layers} p={palette} />}
          {viewMode === 'section' && <SectionView result={result} box={{ x: 24, y: 20, w: 752, h: 432 }} layers={layers} p={palette} />}
          {viewMode === 'iso' && <IsometricView result={result} input={input} box={{ x: 24, y: 20, w: 752, h: 432 }} layers={layers} p={palette} isDark={cadDark} />}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-t border-slate-200 bg-white text-[11px] text-slate-500">
        <span>العناصر الظاهرة في الرسم والتصدير: <strong className="text-slate-800">{describeElements(result.hasPc, result.hasRc, result.hasColumn)}</strong></span>
        <div className="flex items-center gap-2 font-mono tabular-nums text-slate-500" dir="ltr">
          <Grid3X3 className="w-3.5 h-3.5 text-slate-400" />
          <span>1:1 Meter Units · AutoCAD R12 DXF</span>
        </div>
      </div>
    </section>
  );
}
