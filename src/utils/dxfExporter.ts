import { FootingInput, FootingResult } from '../types/footing';
import { DESIGN_CODES } from '../config/designCodes';
import { formatNum } from './calculations';

/**
 * Generates a standards-compliant ASCII AutoCAD DXF (AC1009 / R12) file
 * drawn at true 1:1 scale in meters, organized on proper structural layers.
 * Respects enabled/disabled elements (PC, RC, Column).
 */

interface LayerDef {
  name: string;
  color: number;
  linetype: string;
}

const DXF_LAYERS: LayerDef[] = [
  { name: 'FRAME', color: 7, linetype: 'CONTINUOUS' },
  { name: 'PC_CONCRETE', color: 8, linetype: 'CONTINUOUS' },
  { name: 'RC_CONCRETE', color: 5, linetype: 'CONTINUOUS' },
  { name: 'COLUMN', color: 7, linetype: 'CONTINUOUS' },
  { name: 'REBAR_MAIN', color: 30, linetype: 'CONTINUOUS' },
  { name: 'REBAR_SEC', color: 4, linetype: 'DASHED' },
  { name: 'CENTERLINES', color: 8, linetype: 'CENTER' },
  { name: 'DIMENSIONS', color: 3, linetype: 'CONTINUOUS' },
  { name: 'TEXT_NOTES', color: 7, linetype: 'CONTINUOUS' },
];

const CRLF = '\r\n';

function num(v: number): string {
  return Number.isFinite(v) ? v.toFixed(4) : '0.0000';
}

function safeAsciiText(text: string): string {
  return text.replace(/[^\x20-\x7E]/g, '').trim() || 'F1';
}

class DxfBuilder {
  private entities: string[] = [];

  line(layer: string, x1: number, y1: number, x2: number, y2: number, linetype?: string) {
    this.entities.push(
      '0', 'LINE',
      '8', layer,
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
    this.entities.push(
      '0', 'CIRCLE',
      '8', layer,
      '10', num(cx), '20', num(cy), '30', '0.0',
      '40', num(r)
    );
  }

  text(layer: string, x: number, y: number, height: number, content: string, align: 'left' | 'center' | 'right' = 'left') {
    const hJust = align === 'center' ? 1 : align === 'right' ? 2 : 0;
    this.entities.push(
      '0', 'TEXT',
      '8', layer,
      '10', num(x), '20', num(y), '30', '0.0',
      '40', num(height),
      '1', content,
      ...(hJust !== 0 ? ['72', String(hJust), '11', num(x), '21', num(y), '31', '0.0'] : [])
    );
  }

  dimH(x1: number, x2: number, y: number, label: string, extStartY: number, textHeight: number) {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const tick = textHeight * 0.45;
    this.line('DIMENSIONS', x1, extStartY, x1, y + (y >= extStartY ? tick : -tick));
    this.line('DIMENSIONS', x2, extStartY, x2, y + (y >= extStartY ? tick : -tick));
    this.line('DIMENSIONS', minX, y, maxX, y);
    this.line('DIMENSIONS', minX - tick, y - tick, minX + tick, y + tick);
    this.line('DIMENSIONS', maxX - tick, y - tick, maxX + tick, y + tick);
    this.text('DIMENSIONS', (minX + maxX) / 2, y + tick * 0.65, textHeight, label, 'center');
  }

  dimV(y1: number, y2: number, x: number, label: string, extStartX: number, textHeight: number, side: 'right' | 'left' = 'right') {
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    const tick = textHeight * 0.45;
    this.line('DIMENSIONS', extStartX, y1, x + (x >= extStartX ? tick : -tick), y1);
    this.line('DIMENSIONS', extStartX, y2, x + (x >= extStartX ? tick : -tick), y2);
    this.line('DIMENSIONS', x, minY, x, maxY);
    this.line('DIMENSIONS', x - tick, minY - tick, x + tick, minY + tick);
    this.line('DIMENSIONS', x - tick, maxY - tick, x + tick, maxY + tick);
    const tx = side === 'right' ? x + tick * 1.15 : x - tick * 1.15;
    this.text('DIMENSIONS', tx, (minY + maxY) / 2 - textHeight * 0.35, textHeight, label, side === 'right' ? 'left' : 'right');
  }

  hatchDiag(layer: string, x: number, y: number, w: number, h: number, step: number) {
    const maxD = w + h;
    for (let d = step; d < maxD; d += step) {
      const x1 = x + Math.max(0, d - h);
      const y1 = y + Math.min(h, d);
      const x2 = x + Math.min(w, d);
      const y2 = y + Math.max(0, d - w);
      this.line(layer, x1, y1, x2, y2);
    }
  }

  toDxfString(): string {
    const header = [
      '0', 'SECTION', '2', 'HEADER',
      '9', '$ACADVER', '1', 'AC1009',
      '9', '$INSUNITS', '70', '6',
      '0', 'ENDSEC',
    ];
    const linetypes = [
      '0', 'TABLE', '2', 'LTYPE', '70', '3',
      '0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0.0',
      '0', 'LTYPE', '2', 'DASHED', '70', '0', '3', 'Dashed __ __', '72', '65', '73', '2', '40', '0.24', '49', '0.16', '49', '-0.08',
      '0', 'LTYPE', '2', 'CENTER', '70', '0', '3', 'Center ____ _', '72', '65', '73', '4', '40', '0.50', '49', '0.30', '49', '-0.06', '49', '0.08', '49', '-0.06',
      '0', 'ENDTAB',
    ];
    const layers = [
      '0', 'TABLE', '2', 'LAYER', '70', String(DXF_LAYERS.length),
      ...DXF_LAYERS.flatMap((l) => ['0', 'LAYER', '2', l.name, '70', '0', '62', String(l.color), '6', l.linetype]),
      '0', 'ENDTAB',
    ];
    return [
      ...header,
      '0', 'SECTION', '2', 'TABLES', ...linetypes, ...layers, '0', 'ENDSEC',
      '0', 'SECTION', '2', 'ENTITIES', ...this.entities, '0', 'ENDSEC',
      '0', 'EOF',
    ].join(CRLF) + CRLF;
  }
}

export function generateFootingDxf(input: FootingInput, result: FootingResult): string {
  const dxf = new DxfBuilder();
  const code = DESIGN_CODES[input.designCode];
  const footingId = safeAsciiText(input.name || 'F1');

  const outerL = Math.max(result.hasPc ? result.pcLength : 0, result.hasRc ? result.rcLength : 0, 0.5);
  const outerW = Math.max(result.hasPc ? result.pcWidth : 0, result.hasRc ? result.rcWidth : 0, 0.5);

  const th = Math.max(0.06, Math.min(0.14, Math.max(outerL, outerW) * 0.036));
  const thTitle = th * 1.35;
  const thSmall = th * 0.85;

  // --- PLAN VIEW ---
  const planCx = outerL / 2 + 0.8;
  const planCy = outerW / 2 + 1.5;

  const outX = planCx - outerL / 2;
  const outY = planCy - outerW / 2;
  const pcX = planCx - result.pcLength / 2;
  const pcY = planCy - result.pcWidth / 2;
  const rcX = planCx - result.rcLength / 2;
  const rcY = planCy - result.rcWidth / 2;
  const colX = planCx - result.colLength / 2;
  const colY = planCy - result.colWidth / 2;

  dxf.text('TEXT_NOTES', planCx, outY + outerW + 0.55, thTitle, `PLAN VIEW - FOOTING ${footingId}`, 'center');
  dxf.line('CENTERLINES', outX - 0.35, planCy, outX + outerL + 0.35, planCy, 'CENTER');
  dxf.line('CENTERLINES', planCx, outY - 0.35, planCx, outY + outerW + 0.35, 'CENTER');
  dxf.text('TEXT_NOTES', outX - 0.42, planCy + 0.08, th, 'A', 'center');
  dxf.text('TEXT_NOTES', outX + outerL + 0.42, planCy + 0.08, th, 'A', 'center');

  if (result.hasPc) {
    dxf.rect('PC_CONCRETE', pcX, pcY, result.pcLength, result.pcWidth);
  }
  if (result.hasRc) {
    dxf.rect('RC_CONCRETE', rcX, rcY, result.rcLength, result.rcWidth);
    const cov = result.coverM;
    const longSideIsX = result.rcLength >= result.rcWidth;
    const drawMainN = Math.min(result.mainRebar.barCount, 24);
    const drawSecN = Math.min(result.secondaryRebar.barCount, 24);

    for (let i = 0; i < drawMainN; i++) {
      const t = drawMainN === 1 ? 0.5 : i / (drawMainN - 1);
      if (longSideIsX) {
        const y = rcY + cov + t * (result.rcWidth - 2 * cov);
        dxf.line('REBAR_MAIN', rcX + cov, y, rcX + result.rcLength - cov, y);
      } else {
        const x = rcX + cov + t * (result.rcLength - 2 * cov);
        dxf.line('REBAR_MAIN', x, rcY + cov, x, rcY + result.rcWidth - cov);
      }
    }
    for (let i = 0; i < drawSecN; i++) {
      const t = drawSecN === 1 ? 0.5 : i / (drawSecN - 1);
      if (longSideIsX) {
        const x = rcX + cov + t * (result.rcLength - 2 * cov);
        dxf.line('REBAR_SEC', x, rcY + cov, x, rcY + result.rcWidth - cov, 'DASHED');
      } else {
        const y = rcY + cov + t * (result.rcWidth - 2 * cov);
        dxf.line('REBAR_SEC', rcX + cov, y, rcX + result.rcLength - cov, y, 'DASHED');
      }
    }
  }
  if (result.hasColumn) {
    dxf.rect('COLUMN', colX, colY, result.colLength, result.colWidth);
    dxf.hatchDiag('COLUMN', colX, colY, result.colLength, result.colWidth, Math.max(0.06, Math.min(result.colLength, result.colWidth) / 5));
    dxf.dimH(colX, colX + result.colLength, colY + result.colWidth + 0.14, `${formatNum(result.colLength, 2)}x${formatNum(result.colWidth, 2)}`, colY + result.colWidth, thSmall);
  }

  // Plan Dimensions
  if (result.hasRc && result.hasPc) {
    dxf.dimH(rcX, rcX + result.rcLength, outY - 0.35, `RC ${formatNum(result.rcLength, 2)} m`, rcY, th);
    dxf.dimH(pcX, pcX + result.pcLength, outY - 0.72, `PC ${formatNum(result.pcLength, 2)} m`, pcY, th);
    dxf.dimV(rcY, rcY + result.rcWidth, outX + outerL + 0.32, `${formatNum(result.rcWidth, 2)}`, rcX + result.rcLength, th, 'right');
    dxf.dimV(pcY, pcY + result.pcWidth, outX + outerL + 0.72, `${formatNum(result.pcWidth, 2)} m`, pcX + result.pcLength, th, 'right');
    if (result.offsetX > 0.01) {
      dxf.dimH(pcX, rcX, outY + outerW + 0.24, `${formatNum(result.offsetX, 2)}`, pcY + result.pcWidth, thSmall);
    }
  } else if (result.hasPc) {
    dxf.dimH(pcX, pcX + result.pcLength, outY - 0.45, `PC ${formatNum(result.pcLength, 2)} m`, pcY, th);
    dxf.dimV(pcY, pcY + result.pcWidth, outX + outerL + 0.45, `${formatNum(result.pcWidth, 2)} m`, pcX + result.pcLength, th, 'right');
  } else {
    dxf.dimH(rcX, rcX + result.rcLength, outY - 0.45, `RC ${formatNum(result.rcLength, 2)} m`, rcY, th);
    dxf.dimV(rcY, rcY + result.rcWidth, outX + outerL + 0.45, `${formatNum(result.rcWidth, 2)} m`, rcX + result.rcLength, th, 'right');
  }

  // --- SECTION A-A ---
  const gap = Math.max(1.5, outerL * 0.55);
  const secX0 = outX + outerL + gap;
  const secCx = secX0 + outerL / 2;
  const totalSecH = result.pcThickness + result.rcThickness;
  const secBaseY = planCy - totalSecH / 2;

  const sOutX = secX0;
  const sPcX = secCx - result.pcLength / 2;
  const sPcY = secBaseY;
  const sRcX = secCx - result.rcLength / 2;
  const sRcY = sPcY + (result.hasPc ? result.pcThickness : 0);
  const sColX = secCx - result.colLength / 2;
  const sColY = sRcY + result.rcThickness;
  const colStubH = 0.65;

  dxf.text('TEXT_NOTES', secCx, outY + outerW + 0.55, thTitle, 'SECTION A-A', 'center');

  // Soil reference line
  dxf.line('PC_CONCRETE', sOutX - 0.3, secBaseY, sOutX + outerL + 0.3, secBaseY);

  if (result.hasPc) {
    dxf.rect('PC_CONCRETE', sPcX, sPcY, result.pcLength, result.pcThickness);
    dxf.dimV(sPcY, sPcY + result.pcThickness, sOutX + outerL + 0.32, `${formatNum(result.pcThickness * 100, 0)} cm`, sPcX + result.pcLength, th, 'right');
  }

  if (result.hasRc) {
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
      const dx = barX1 + 0.02 + t * Math.max(0.05, barX2 - barX1 - 0.04);
      dxf.circle('REBAR_SEC', dx, barY + dotR * 1.5, dotR);
    }

    dxf.dimV(sRcY, sRcY + result.rcThickness, sOutX + outerL + 0.32, `${formatNum(result.rcThickness * 100, 0)} cm`, sRcX + result.rcLength, th, 'right');

    if (result.hasColumn) {
      dxf.line('COLUMN', sColX, sColY, sColX, sColY + colStubH);
      dxf.line('COLUMN', sColX + result.colLength, sColY, sColX + result.colLength, sColY + colStubH);
      const brY = sColY + colStubH;
      dxf.line('COLUMN', sColX - 0.08, brY, secCx - 0.08, brY);
      dxf.line('COLUMN', secCx - 0.08, brY, secCx - 0.03, brY + 0.07);
      dxf.line('COLUMN', secCx - 0.03, brY + 0.07, secCx + 0.03, brY - 0.07);
      dxf.line('COLUMN', secCx + 0.03, brY - 0.07, secCx + 0.08, brY);
      dxf.line('COLUMN', secCx + 0.08, brY, sColX + result.colLength + 0.08, brY);

      const dOff = Math.min(0.05, result.colLength * 0.14);
      dxf.line('COLUMN', sColX + dOff, brY + 0.15, sColX + dOff, barY + 0.04);
      dxf.line('COLUMN', sColX + dOff, barY + 0.04, sColX - 0.2, barY + 0.04);
      dxf.line('COLUMN', sColX + result.colLength - dOff, brY + 0.15, sColX + result.colLength - dOff, barY + 0.04);
      dxf.line('COLUMN', sColX + result.colLength - dOff, barY + 0.04, sColX + result.colLength + 0.2, barY + 0.04);
      dxf.dimH(sColX, sColX + result.colLength, brY + 0.22, `${formatNum(result.colLength, 2)} m`, brY, thSmall);
    }

    dxf.text(
      'TEXT_NOTES',
      secCx,
      secBaseY - 1.08,
      thSmall,
      `MAIN: ${result.mainRebar.barCount} T${result.mainRebar.diameter} (L=${formatNum(result.mainRebar.singleBarLength, 2)}m)  |  SEC: ${result.secondaryRebar.barCount} T${result.secondaryRebar.diameter} (L=${formatNum(result.secondaryRebar.singleBarLength, 2)}m)`,
      'center'
    );
  }

  // Section horizontal + total vertical dimensions
  if (result.hasPc && result.hasRc) {
    dxf.dimH(sRcX, sRcX + result.rcLength, secBaseY - 0.35, `RC ${formatNum(result.rcLength, 2)} m`, sRcY, th);
    dxf.dimH(sPcX, sPcX + result.pcLength, secBaseY - 0.72, `PC ${formatNum(result.pcLength, 2)} m`, sPcY, th);
    dxf.dimV(secBaseY, secBaseY + totalSecH, sOutX - 0.28, `H=${formatNum(totalSecH * 100, 0)} cm`, sOutX, th, 'left');
  } else if (result.hasPc) {
    dxf.dimH(sPcX, sPcX + result.pcLength, secBaseY - 0.45, `PC ${formatNum(result.pcLength, 2)} m`, sPcY, th);
    dxf.text('TEXT_NOTES', secCx, secBaseY - 0.92, thSmall, 'PLAIN CONCRETE ONLY (NO RC / NO COLUMN)', 'center');
  } else {
    dxf.dimH(sRcX, sRcX + result.rcLength, secBaseY - 0.45, `RC ${formatNum(result.rcLength, 2)} m`, sRcY, th);
  }

  // --- OUTER SHEET FRAME & TITLE BLOCK ---
  const frameX = 0.0;
  const frameY = -0.3;
  const frameW = secX0 + outerL + 1.3;
  const frameH = outY + outerW + 1.2;

  dxf.rect('FRAME', frameX, frameY, frameW, frameH);
  dxf.rect('FRAME', frameX + 0.06, frameY + 0.06, frameW - 0.12, frameH - 0.12);

  const tbH = 0.56;
  dxf.rect('FRAME', frameX + 0.06, frameY + 0.06, frameW - 0.12, tbH);
  const c1 = frameX + 0.06 + (frameW - 0.12) * 0.25;
  const c2 = frameX + 0.06 + (frameW - 0.12) * 0.5;
  const c3 = frameX + 0.06 + (frameW - 0.12) * 0.75;
  dxf.line('FRAME', c1, frameY + 0.06, c1, frameY + 0.06 + tbH);
  dxf.line('FRAME', c2, frameY + 0.06, c2, frameY + 0.06 + tbH);
  dxf.line('FRAME', c3, frameY + 0.06, c3, frameY + 0.06 + tbH);

  const labelY = frameY + 0.42;
  const valueY = frameY + 0.2;
  const mid = (a: number, b: number) => (a + b) / 2;

  const elemTag = [
    result.hasPc ? 'PC' : '',
    result.hasRc ? 'RC' : '',
    result.hasColumn ? 'COL' : '',
  ]
    .filter(Boolean)
    .join('+');

  dxf.text('TEXT_NOTES', mid(frameX + 0.06, c1), labelY, thSmall * 0.85, 'FOOTING / ELEMENTS / CODE', 'center');
  dxf.text('TEXT_NOTES', mid(frameX + 0.06, c1), valueY, thSmall, `${footingId} | ${elemTag} | ${code.shortName}`, 'center');

  dxf.text('TEXT_NOTES', mid(c1, c2), labelY, thSmall * 0.85, 'PC DIMENSIONS (m)', 'center');
  dxf.text(
    'TEXT_NOTES',
    mid(c1, c2),
    valueY,
    thSmall,
    result.hasPc ? `${formatNum(result.pcLength, 2)}x${formatNum(result.pcWidth, 2)}x${formatNum(result.pcThickness, 2)} (${formatNum(result.pcVolume, 3)} m3)` : 'NOT INCLUDED',
    'center'
  );

  dxf.text('TEXT_NOTES', mid(c2, c3), labelY, thSmall * 0.85, 'RC DIMENSIONS (m)', 'center');
  dxf.text(
    'TEXT_NOTES',
    mid(c2, c3),
    valueY,
    thSmall,
    result.hasRc ? `${formatNum(result.rcLength, 2)}x${formatNum(result.rcWidth, 2)}x${formatNum(result.rcThickness, 2)} (${formatNum(result.rcVolume, 3)} m3)` : 'NOT INCLUDED',
    'center'
  );

  dxf.text('TEXT_NOTES', mid(c3, frameX + frameW - 0.06), labelY, thSmall * 0.85, 'STEEL (WEIGHT / VOLUME)', 'center');
  dxf.text(
    'TEXT_NOTES',
    mid(c3, frameX + frameW - 0.06),
    valueY,
    thSmall,
    result.hasRc ? `${formatNum(result.totalSteelWeightKg, 1)} kg | ${formatNum(result.totalSteelVolumeCm3, 0)} cm3` : 'NONE (0 kg)',
    'center'
  );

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
