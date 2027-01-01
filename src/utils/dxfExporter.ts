import { FootingInput, FootingResult } from '../types/footing';
import { DESIGN_CODES } from '../config/designCodes';
import { formatElevation, formatNum } from './calculations';

/**
 * Generates a standards-compliant ASCII AutoCAD DXF (AC1009 / R12) file
 * drawn at true 1:1 scale in meters, organized on proper structural layers
 * including multi-layer SOIL_REPLACEMENT envelopes.
 */

interface LayerDef {
  name: string;
  color: number;
  linetype: string;
}

const DXF_LAYERS: LayerDef[] = [
  { name: 'FRAME', color: 7, linetype: 'CONTINUOUS' },
  { name: 'SOIL_REPLACEMENT', color: 42, linetype: 'DASHED' },
  { name: 'PC_CONCRETE', color: 8, linetype: 'CONTINUOUS' },
  { name: 'RC_CONCRETE', color: 5, linetype: 'CONTINUOUS' },
  { name: 'COLUMN', color: 7, linetype: 'CONTINUOUS' },
  { name: 'SLAB', color: 6, linetype: 'CONTINUOUS' },
  { name: 'REBAR_MAIN', color: 30, linetype: 'CONTINUOUS' },
  { name: 'REBAR_SEC', color: 4, linetype: 'DASHED' },
  { name: 'CENTERLINES', color: 8, linetype: 'CENTER' },
  { name: 'DIMENSIONS', color: 3, linetype: 'CONTINUOUS' },
  { name: 'LEVELS_BM', color: 2, linetype: 'CONTINUOUS' },
  { name: 'TEXT_NOTES', color: 7, linetype: 'CONTINUOUS' },
];

const CRLF = '\r\n';
const num = (v: number) => (Number.isFinite(v) ? v.toFixed(4) : '0.0000');
const safeAsciiText = (text: string) => text.replace(/[^\x20-\x7E]/g, '').trim() || 'F1';

class DxfBuilder {
  private entities: string[] = [];

  line(layer: string, x1: number, y1: number, x2: number, y2: number, linetype?: string) {
    this.entities.push(
      '0', 'LINE', '8', layer,
      ...(linetype ? ['6', linetype] : []),
      '10', num(x1), '20', num(y1), '30', '0.0',
      '11', num(x2), '21', num(y2), '31', '0.0'
    );
  }

  rect(layer: string, x: number, y: number, w: number, h: number, linetype?: string) {
    this.line(layer, x, y, x + w, y, linetype);
    this.line(layer, x + w, y, x + w, y + h, linetype);
    this.line(layer, x + w, y + h, x, y + h, linetype);
    this.line(layer, x, y + h, x, y, linetype);
  }

  circle(layer: string, cx: number, cy: number, r: number) {
    this.entities.push('0', 'CIRCLE', '8', layer, '10', num(cx), '20', num(cy), '30', '0.0', '40', num(r));
  }

  text(layer: string, x: number, y: number, height: number, content: string, align: 'left' | 'center' | 'right' = 'left') {
    const hJust = align === 'center' ? 1 : align === 'right' ? 2 : 0;
    this.entities.push(
      '0', 'TEXT', '8', layer, '10', num(x), '20', num(y), '30', '0.0', '40', num(height), '1', content,
      ...(hJust !== 0 ? ['72', String(hJust), '11', num(x), '21', num(y), '31', '0.0'] : [])
    );
  }

  dimH(x1: number, x2: number, y: number, label: string, extStartY: number, th: number) {
    const minX = Math.min(x1, x2), maxX = Math.max(x1, x2), tick = th * 0.45;
    this.line('DIMENSIONS', x1, extStartY, x1, y + (y >= extStartY ? tick : -tick));
    this.line('DIMENSIONS', x2, extStartY, x2, y + (y >= extStartY ? tick : -tick));
    this.line('DIMENSIONS', minX, y, maxX, y);
    this.line('DIMENSIONS', minX - tick, y - tick, minX + tick, y + tick);
    this.line('DIMENSIONS', maxX - tick, y - tick, maxX + tick, y + tick);
    this.text('DIMENSIONS', (minX + maxX) / 2, y + tick * 0.65, th, label, 'center');
  }

  dimV(y1: number, y2: number, x: number, label: string, extStartX: number, th: number, side: 'right' | 'left' = 'right') {
    const minY = Math.min(y1, y2), maxY = Math.max(y1, y2), tick = th * 0.45;
    this.line('DIMENSIONS', extStartX, y1, x + (x >= extStartX ? tick : -tick), y1);
    this.line('DIMENSIONS', extStartX, y2, x + (x >= extStartX ? tick : -tick), y2);
    this.line('DIMENSIONS', x, minY, x, maxY);
    this.line('DIMENSIONS', x - tick, minY - tick, x + tick, minY + tick);
    this.line('DIMENSIONS', x - tick, maxY - tick, x + tick, maxY + tick);
    const tx = side === 'right' ? x + tick * 1.15 : x - tick * 1.15;
    this.text('DIMENSIONS', tx, (minY + maxY) / 2 - th * 0.35, th, label, side === 'right' ? 'left' : 'right');
  }

  hatchDiag(layer: string, x: number, y: number, w: number, h: number, step: number) {
    for (let d = step; d < w + h; d += step) {
      this.line(layer, x + Math.max(0, d - h), y + Math.min(h, d), x + Math.min(w, d), y + Math.max(0, d - w));
    }
  }

  levelMarker(x: number, y: number, label: string, th: number) {
    const tri = th * 1.05;
    const len = th * 7.5;
    this.line('LEVELS_BM', x - len, y, x + tri * 0.8, y);
    this.line('LEVELS_BM', x, y, x - tri * 0.65, y + tri);
    this.line('LEVELS_BM', x, y, x + tri * 0.65, y + tri);
    this.line('LEVELS_BM', x - tri * 0.65, y + tri, x + tri * 0.65, y + tri);
    this.text('LEVELS_BM', x - tri * 0.9, y + tri * 0.28, th * 0.9, label, 'right');
  }

  toDxfString(): string {
    return [
      '0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC',
      '0', 'SECTION', '2', 'TABLES',
      '0', 'TABLE', '2', 'LTYPE', '70', '3',
      '0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0.0',
      '0', 'LTYPE', '2', 'DASHED', '70', '0', '3', 'Dashed', '72', '65', '73', '2', '40', '0.24', '49', '0.16', '49', '-0.08',
      '0', 'LTYPE', '2', 'CENTER', '70', '0', '3', 'Center', '72', '65', '73', '4', '40', '0.50', '49', '0.30', '49', '-0.06', '49', '0.08', '49', '-0.06',
      '0', 'ENDTAB',
      '0', 'TABLE', '2', 'LAYER', '70', String(DXF_LAYERS.length),
      ...DXF_LAYERS.flatMap((l) => ['0', 'LAYER', '2', l.name, '70', '0', '62', String(l.color), '6', l.linetype]),
      '0', 'ENDTAB',
      '0', 'ENDSEC',
      '0', 'SECTION', '2', 'ENTITIES', ...this.entities, '0', 'ENDSEC',
      '0', 'EOF',
    ].join(CRLF) + CRLF;
  }
}

export function generateFootingDxf(input: FootingInput, result: FootingResult): string {
  const dxf = new DxfBuilder();
  const code = DESIGN_CODES[input.designCode];
  const footingId = safeAsciiText(input.name || 'F1');

  const outerL = Math.max(
    result.hasReplacement ? result.maxReplacementLength : 0,
    result.hasPc ? result.pcLength : 0,
    result.hasRc ? result.rcLength : 0,
    0.5
  );
  const outerW = Math.max(
    result.hasReplacement ? result.maxReplacementWidth : 0,
    result.hasPc ? result.pcWidth : 0,
    result.hasRc ? result.rcWidth : 0,
    0.5
  );

  const th = Math.max(0.06, Math.min(0.14, Math.max(outerL, outerW) * 0.034));
  const thTitle = th * 1.32;
  const thSmall = th * 0.82;

  // --- PLAN VIEW ---
  const planCx = outerL / 2 + 0.9;
  const planCy = outerW / 2 + 1.8;
  const outX = planCx - outerL / 2;
  const outY = planCy - outerW / 2;

  dxf.text('TEXT_NOTES', planCx, outY + outerW + 0.55, thTitle, `PLAN VIEW - ${footingId}`, 'center');
  dxf.line('CENTERLINES', outX - 0.35, planCy, outX + outerL + 0.35, planCy, 'CENTER');
  dxf.line('CENTERLINES', planCx, outY - 0.35, planCx, outY + outerW + 0.35, 'CENTER');
  dxf.text('TEXT_NOTES', outX - 0.42, planCy + 0.08, th, 'A', 'center');
  dxf.text('TEXT_NOTES', outX + outerL + 0.42, planCy + 0.08, th, 'A', 'center');

  // Soil replacement outlines in Plan
  if (result.hasReplacement) {
    result.replacementLayers.forEach((layer) => {
      dxf.rect('SOIL_REPLACEMENT', planCx - layer.length / 2, planCy - layer.width / 2, layer.length, layer.width, 'DASHED');
    });
  }

  const pcX = planCx - result.pcLength / 2, pcY = planCy - result.pcWidth / 2;
  const rcX = planCx - result.rcLength / 2, rcY = planCy - result.rcWidth / 2;
  const colX = planCx - result.colLength / 2, colY = planCy - result.colWidth / 2;

  if (result.hasPc) dxf.rect('PC_CONCRETE', pcX, pcY, result.pcLength, result.pcWidth);
  if (result.hasRc) {
    dxf.rect('RC_CONCRETE', rcX, rcY, result.rcLength, result.rcWidth);
    const cov = result.coverM;
    const longSideIsX = result.rcLength >= result.rcWidth;
    for (let i = 0; i < Math.min(result.mainRebar.barCount, 24); i++) {
      const n = Math.min(result.mainRebar.barCount, 24);
      const t = n === 1 ? 0.5 : i / (n - 1);
      if (longSideIsX) dxf.line('REBAR_MAIN', rcX + cov, rcY + cov + t * (result.rcWidth - 2 * cov), rcX + result.rcLength - cov, rcY + cov + t * (result.rcWidth - 2 * cov));
      else dxf.line('REBAR_MAIN', rcX + cov + t * (result.rcLength - 2 * cov), rcY + cov, rcX + cov + t * (result.rcLength - 2 * cov), rcY + result.rcWidth - cov);
    }
    for (let i = 0; i < Math.min(result.secondaryRebar.barCount, 24); i++) {
      const n = Math.min(result.secondaryRebar.barCount, 24);
      const t = n === 1 ? 0.5 : i / (n - 1);
      if (longSideIsX) dxf.line('REBAR_SEC', rcX + cov + t * (result.rcLength - 2 * cov), rcY + cov, rcX + cov + t * (result.rcLength - 2 * cov), rcY + result.rcWidth - cov, 'DASHED');
      else dxf.line('REBAR_SEC', rcX + cov, rcY + cov + t * (result.rcWidth - 2 * cov), rcX + result.rcLength - cov, rcY + cov + t * (result.rcWidth - 2 * cov), 'DASHED');
    }
  }
  if (result.hasColumn) {
    dxf.rect('COLUMN', colX, colY, result.colLength, result.colWidth);
    dxf.hatchDiag('COLUMN', colX, colY, result.colLength, result.colWidth, Math.max(0.06, Math.min(result.colLength, result.colWidth) / 5));
    dxf.dimH(colX, colX + result.colLength, colY + result.colWidth + 0.14, `${formatNum(result.colLength, 2)}x${formatNum(result.colWidth, 2)}`, colY + result.colWidth, thSmall);
  }

  let dimOffsetY = outY - 0.35;
  if (result.hasRc) {
    dxf.dimH(rcX, rcX + result.rcLength, dimOffsetY, `RC ${formatNum(result.rcLength, 2)} m`, rcY, th);
    dimOffsetY -= 0.38;
  }
  if (result.hasPc) {
    dxf.dimH(pcX, pcX + result.pcLength, dimOffsetY, `PC ${formatNum(result.pcLength, 2)} m`, pcY, th);
    dimOffsetY -= 0.38;
  }
  if (result.hasReplacement) {
    dxf.dimH(planCx - result.maxReplacementLength / 2, planCx + result.maxReplacementLength / 2, dimOffsetY, `FILL ${formatNum(result.maxReplacementLength, 2)} m`, outY, th);
  }

  let dimOffsetX = outX + outerL + 0.32;
  if (result.hasRc) {
    dxf.dimV(rcY, rcY + result.rcWidth, dimOffsetX, `RC ${formatNum(result.rcWidth, 2)}`, rcX + result.rcLength, th, 'right');
    dimOffsetX += 0.42;
  }
  if (result.hasPc) {
    dxf.dimV(pcY, pcY + result.pcWidth, dimOffsetX, `PC ${formatNum(result.pcWidth, 2)}`, pcX + result.pcLength, th, 'right');
    dimOffsetX += 0.42;
  }
  if (result.hasReplacement) {
    dxf.dimV(planCy - result.maxReplacementWidth / 2, planCy + result.maxReplacementWidth / 2, dimOffsetX, `FILL ${formatNum(result.maxReplacementWidth, 2)}`, outX + outerL, th, 'right');
  }

  // --- SECTION A-A ---
  const gap = Math.max(1.8, outerL * 0.55);
  const secX0 = outX + outerL + gap;
  const secCx = secX0 + outerL / 2;
  const totalSecH = result.totalFoundationDepth;
  const secBaseY = planCy - totalSecH / 2;

  dxf.text('TEXT_NOTES', secCx, outY + outerW + 0.55, thTitle, 'SECTION A-A', 'center');

  // Soil bed line at very bottom of replacement or footing
  dxf.line('SOIL_REPLACEMENT', secX0 - 0.3, secBaseY, secX0 + outerL + 0.3, secBaseY);

  // Stack replacement layers bottom-to-top so Layer 1 is directly beneath footing
  let cursorY = secBaseY;
  if (result.hasReplacement) {
    for (let idx = result.replacementLayers.length - 1; idx >= 0; idx--) {
      const layer = result.replacementLayers[idx];
      const lx = secCx - layer.length / 2;
      dxf.rect('SOIL_REPLACEMENT', lx, cursorY, layer.length, layer.thickness);
      dxf.text('TEXT_NOTES', secCx, cursorY + layer.thickness / 2 - thSmall * 0.35, thSmall * 0.85, `L${idx + 1}: ${safeAsciiText(layer.material.toUpperCase())} ${formatNum(layer.thickness * 100, 0)}cm`, 'center');
      dxf.dimV(cursorY, cursorY + layer.thickness, secX0 + outerL + 0.3, `${formatNum(layer.thickness * 100, 0)} cm`, lx + layer.length, thSmall, 'right');
      cursorY += layer.thickness;
    }
  }

  // PC layer
  if (result.hasPc) {
    const sPcX = secCx - result.pcLength / 2;
    dxf.rect('PC_CONCRETE', sPcX, cursorY, result.pcLength, result.pcThickness);
    dxf.dimV(cursorY, cursorY + result.pcThickness, secX0 + outerL + 0.3, `PC ${formatNum(result.pcThickness * 100, 0)}cm`, sPcX + result.pcLength, thSmall, 'right');
    cursorY += result.pcThickness;
  }

  // RC layer
  if (result.hasRc) {
    const sRcX = secCx - result.rcLength / 2;
    const sRcY = cursorY;
    dxf.rect('RC_CONCRETE', sRcX, sRcY, result.rcLength, result.rcThickness);
    const cov = result.coverM;
    const barY = sRcY + cov;
    const barX1 = sRcX + cov;
    const barX2 = sRcX + result.rcLength - cov;
    const hookH = Math.min(result.hookLengthM, result.rcThickness - cov * 2);
    dxf.line('REBAR_MAIN', barX1, barY, barX2, barY);
    if (hookH > 0.01) {
      dxf.line('REBAR_MAIN', barX1, barY, barX1, barY + hookH);
      dxf.line('REBAR_MAIN', barX2, barY, barX2, barY + hookH);
    }
    const longSideIsX = result.rcLength >= result.rcWidth;
    const perpN = Math.min(longSideIsX ? result.secondaryRebar.barCount : result.mainRebar.barCount, 24);
    const dotR = Math.max(0.012, Math.min(0.025, (result.secondaryRebar.diameter / 1000) * 1.1));
    for (let i = 0; i < perpN; i++) {
      const t = perpN === 1 ? 0.5 : i / (perpN - 1);
      dxf.circle('REBAR_SEC', barX1 + 0.02 + t * Math.max(0.05, barX2 - barX1 - 0.04), barY + dotR * 1.5, dotR);
    }
    dxf.dimV(sRcY, sRcY + result.rcThickness, secX0 + outerL + 0.3, `RC ${formatNum(result.rcThickness * 100, 0)}cm`, sRcX + result.rcLength, thSmall, 'right');
    cursorY += result.rcThickness;

    if (result.hasColumn) {
      const sColX = secCx - result.colLength / 2;
      const brY = cursorY + (result.hasSlab ? 0.9 : 0.65);
      dxf.line('COLUMN', sColX, cursorY, sColX, brY);
      dxf.line('COLUMN', sColX + result.colLength, cursorY, sColX + result.colLength, brY);
      if (result.hasSlab) {
        const sSlabX = secCx - result.slabLength / 2;
        dxf.rect('SLAB', sSlabX, brY, result.slabLength, result.slabThickness);
        dxf.dimV(brY, brY + result.slabThickness, sSlabX + result.slabLength + 0.25, `SLAB ${formatNum(result.slabThickness * 100, 0)}cm`, sSlabX + result.slabLength, thSmall, 'right');
        dxf.dimH(sSlabX, sSlabX + result.slabLength, brY + result.slabThickness + 0.22, `SLAB ${formatNum(result.slabLength, 2)} m`, brY + result.slabThickness, thSmall);
      } else {
        dxf.line('COLUMN', sColX - 0.08, brY, secCx - 0.08, brY);
        dxf.line('COLUMN', secCx - 0.08, brY, secCx - 0.03, brY + 0.07);
        dxf.line('COLUMN', secCx - 0.03, brY + 0.07, secCx + 0.03, brY - 0.07);
        dxf.line('COLUMN', secCx + 0.03, brY - 0.07, secCx + 0.08, brY);
        dxf.line('COLUMN', secCx + 0.08, brY, sColX + result.colLength + 0.08, brY);
        dxf.dimH(sColX, sColX + result.colLength, brY + 0.2, `${formatNum(result.colLength, 2)} m`, brY, thSmall);
      }
    } else if (result.hasSlab) {
      const sSlabX = secCx - result.slabLength / 2;
      dxf.rect('SLAB', sSlabX, cursorY, result.slabLength, result.slabThickness);
      dxf.dimV(cursorY, cursorY + result.slabThickness, sSlabX + result.slabLength + 0.25, `SLAB ${formatNum(result.slabThickness * 100, 0)}cm`, sSlabX + result.slabLength, thSmall, 'right');
    }
  }

  dxf.dimV(secBaseY, secBaseY + totalSecH, secX0 - 0.32, `H=${formatNum(totalSecH * 100, 0)}cm`, secX0, th, 'left');

  // --- ELEVATION / BENCHMARK LEVEL MARKERS (شيرب / منسوب) ---
  if (result.hasLevels) {
    const bmX = secX0 - 0.72;
    const bmRef = result.surfaceLevels.find((l) => l.kind === 'benchmark');
    const rcLvl = result.surfaceLevels.find((l) => l.kind === 'rc');
    const pcLvl = result.surfaceLevels.find((l) => l.kind === 'pc');
    const repLvls = result.surfaceLevels.filter((l) => l.kind === 'replacement');
    const botLvl = result.surfaceLevels.find((l) => l.kind === 'bottom');

    let levelY = secBaseY + totalSecH;
    if (result.hasRc) {
      if (rcLvl) {
        dxf.levelMarker(bmX, levelY, `RC ${formatElevation(rcLvl.elevation)}`, thSmall);
      }
      levelY -= result.rcThickness;
    }
    if (result.hasPc) {
      if (pcLvl) {
        dxf.levelMarker(bmX, levelY, `PC ${formatElevation(pcLvl.elevation)}`, thSmall);
      }
      levelY -= result.pcThickness;
    }
    if (result.hasReplacement) {
      result.replacementLayers.forEach((layer, idx) => {
        const repLvl = repLvls[idx];
        if (repLvl) {
          dxf.levelMarker(bmX, levelY, `L${idx + 1} ${formatElevation(repLvl.elevation)}`, thSmall);
        }
        levelY -= layer.thickness;
      });
    }
    if (botLvl) {
      dxf.levelMarker(bmX, secBaseY, `BOT ${formatElevation(botLvl.elevation)}`, thSmall);
    }
    dxf.levelMarker(
      bmX,
      secBaseY + totalSecH + 0.75,
      `BM ${formatElevation(bmRef ? bmRef.elevation : result.benchmarkLevel)}`,
      thSmall
    );
  }

  // --- OUTER SHEET FRAME & TITLE BLOCK ---
  const frameX = 0.0, frameY = -0.35;
  const frameW = secX0 + outerL + 1.45;
  const frameH = outY + outerW + 1.3;
  dxf.rect('FRAME', frameX, frameY, frameW, frameH);
  dxf.rect('FRAME', frameX + 0.06, frameY + 0.06, frameW - 0.12, frameH - 0.12);
  const tbH = 0.56;
  dxf.rect('FRAME', frameX + 0.06, frameY + 0.06, frameW - 0.12, tbH);
  const w4 = (frameW - 0.12) / 4;
  for (let i = 1; i <= 3; i++) dxf.line('FRAME', frameX + 0.06 + w4 * i, frameY + 0.06, frameX + 0.06 + w4 * i, frameY + 0.06 + tbH);

  const lY = frameY + 0.42, vY = frameY + 0.2;
  const mid = (i: number) => frameX + 0.06 + w4 * (i + 0.5);

  dxf.text('TEXT_NOTES', mid(0), lY, thSmall * 0.85, 'FOOTING / QTY / CODE', 'center');
  dxf.text('TEXT_NOTES', mid(0), vY, thSmall, `${footingId} | QTY ${input.quantity} | ${code.shortName}`, 'center');
  dxf.text('TEXT_NOTES', mid(1), lY, thSmall * 0.85, 'SOIL REPLACEMENT', 'center');
  dxf.text('TEXT_NOTES', mid(1), vY, thSmall, result.hasReplacement ? `${result.replacementLayers.length}L | ${formatNum(result.totalReplacementThickness * 100, 0)}cm | ${formatNum(result.totalReplacementVolume, 2)} m3` : 'NONE', 'center');
  dxf.text('TEXT_NOTES', mid(2), lY, thSmall * 0.85, result.hasSlab ? 'CONCRETE (PC/RC/SLAB)' : 'CONCRETE (PC / RC)', 'center');
  dxf.text('TEXT_NOTES', mid(2), vY, thSmall, result.hasSlab ? `PC ${formatNum(result.pcVolume, 2)} | RC ${formatNum(result.rcVolume, 2)} | SL ${formatNum(result.slabVolume, 2)}` : `PC ${formatNum(result.pcVolume, 2)} | RC ${formatNum(result.rcVolume, 2)} m3`, 'center');
  dxf.text('TEXT_NOTES', mid(3), lY, thSmall * 0.85, 'STEEL (WEIGHT / VOL)', 'center');
  dxf.text('TEXT_NOTES', mid(3), vY, thSmall, result.hasRc || result.hasSlab ? `${formatNum(result.totalSteelWeightKg, 1)} kg | ${formatNum(result.totalSteelVolumeCm3, 0)} cm3` : '0 kg', 'center');

  return dxf.toDxfString();
}

export function downloadFootingDxf(input: FootingInput, result: FootingResult): void {
  const dxfContent = generateFootingDxf(input, result);
  const blob = new Blob([dxfContent], { type: 'application/dxf;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const codeTag = DESIGN_CODES[input.designCode].shortName.replace(/\s+/g, '');
  const safeName = (input.name || 'F1').trim().replace(/[\\/:*?"<>|]/g, '-');
  const a = document.createElement('a');
  a.href = url;
  a.download = `footing-${safeName}-${codeTag}.dxf`;
  a.click();
  URL.revokeObjectURL(url);
}
