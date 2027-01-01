import { DESIGN_CODES } from '../config/designCodes';
import {
  DesignCodeId,
  EngineeringCheck,
  FootingInput,
  FootingResult,
  RebarDirectionResult,
  RebarSpec,
  ReplacementLayer,
  ReplacementLayerResult,
  SurfaceLevelPoint,
} from '../types/footing';
import { AppLang } from './i18n';

const STEEL_DENSITY_KG_M3 = 7850;
const G_KN_PER_TON = 9.80665;
const KPA_PER_KG_CM2 = 98.0665;

export function createReplacementLayer(
  index: number,
  overrides?: Partial<ReplacementLayer>
): ReplacementLayer {
  return {
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: index === 0 ? 'طبقة إحلال 1 / Sand' : `طبقة إحلال ${index + 1}`,
    material: index === 0 ? 'sand' : 'gravel',
    thickness: 0.25,
    offset: 0.3 + index * 0.2,
    ...overrides,
  };
}

export const DEFAULT_FOOTING_INPUT: FootingInput = {
  designCode: 'ECP203',
  name: 'ق1',
  quantity: 1,
  mode: 'direct',

  includePc: true,
  includeRc: true,
  includeColumn: true,
  includeSlab: false,
  includeReplacement: true,
  showLevels: true,

  benchmarkLevel: 0,
  footingTopOffset: -1.2,
  manualLevels: {},

  autoDesignByWeight: false,
  isEquipmentLoad: true,

  replacementLayers: [
    {
      id: 'rep-default-1',
      name: 'طبقة إحلال / Soil Replacement',
      material: 'sand',
      thickness: 0.3,
      offset: 0.3,
    },
  ],

  columnLoad: 10,
  loadType: 'working',
  loadUnit: 'ton',
  soilBearing: 150,
  soilUnit: 'kN/m2',

  pcLength: 2.6,
  pcWidth: 2.2,
  pcThickness: 0.3,
  pcOffset: 0.3,

  autoRcFromOffset: true,
  rcLength: 2.0,
  rcWidth: 1.6,
  rcThickness: 0.6,

  colLength: 0.6,
  colWidth: 0.3,

  slabLength: 2.8,
  slabWidth: 2.4,
  slabThickness: 0.16,
  slabRebarDiameter: 12,
  slabBarsPerMeter: 6,
  slabDoubleMesh: false,

  coverCm: 7,
  hookType: 'both',
  customHookCm: 45,

  mainRebar: {
    diameter: 16,
    countMode: 'per_meter',
    barsPerMeter: 7,
    totalBars: 11,
  },
  secondaryRebar: {
    diameter: 16,
    countMode: 'per_meter',
    barsPerMeter: 6,
    totalBars: 12,
  },
};

function clampPositive(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function roundUpToStep(value: number, step = 0.05): number {
  return Math.ceil(value / step - 1e-9) * step;
}

export function describeElements(
  hasPc: boolean,
  hasRc: boolean,
  hasColumn: boolean,
  repCount = 0,
  lang: AppLang = 'ar',
  hasSlab = false
): string {
  const parts: string[] = [];
  if (lang === 'en') {
    if (hasPc) parts.push('PC');
    if (hasRc) parts.push('RC');
    if (hasColumn) parts.push('Col');
    if (hasSlab) parts.push('Slab');
    if (repCount > 0) parts.push(`${repCount} Fill`);
    return parts.length > 0 ? parts.join(' + ') : 'PC';
  }
  if (hasPc) parts.push('عادية');
  if (hasRc) parts.push('مسلحة');
  if (hasColumn) parts.push('عمود');
  if (hasSlab) parts.push('سقف');
  if (repCount > 0) parts.push(`إحلال(${repCount})`);
  return parts.length > 0 ? parts.join(' + ') : 'عادية';
}

export function applyCodeDefaults(current: FootingInput, codeId: DesignCodeId): FootingInput {
  const cfg = DESIGN_CODES[codeId];
  return {
    ...current,
    designCode: codeId,
    coverCm: cfg.defaultCoverCm,
    pcThickness: cfg.defaultPcThickness,
    pcOffset: cfg.defaultPcOffset,
    rcThickness: cfg.defaultRcThickness,
  };
}

export function convertLoadToWorkingKn(
  load: number,
  loadType: FootingInput['loadType'],
  loadUnit: FootingInput['loadUnit'],
  loadFactor: number
): number {
  const safeLoad = clampPositive(load, 0);
  const inKn = loadUnit === 'ton' ? safeLoad * G_KN_PER_TON : safeLoad;
  return loadType === 'ultimate' ? inKn / loadFactor : inKn;
}

export function convertSoilBearingToKpa(
  bearing: number,
  soilUnit: FootingInput['soilUnit']
): number {
  const safe = clampPositive(bearing, 1);
  if (soilUnit === 'kg/cm2') return safe * KPA_PER_KG_CM2;
  if (soilUnit === 't/m2') return safe * G_KN_PER_TON;
  return safe;
}

function emptyRebarDirection(label: string, diameter: number): RebarDirectionResult {
  return {
    label,
    diameter,
    barCount: 0,
    spacingCm: 0,
    distributionSpan: 0,
    straightLength: 0,
    hookLengthEach: 0,
    singleBarLength: 0,
    totalLength: 0,
    unitWeightKgPerM: 0,
    areaMm2Total: 0,
    grossRatioRho: 0,
    volumeM3: 0,
    volumeCm3: 0,
    weightKg: 0,
  };
}

function calculateRebarDirection(
  label: string,
  spec: RebarSpec,
  barSpanLength: number,
  distributionSpan: number,
  rcThickness: number,
  coverM: number,
  hookLengthM: number
): RebarDirectionResult {
  const diameter = clampPositive(spec.diameter, 12);
  const effectiveDistSpan = Math.max(0.1, distributionSpan - 2 * coverM);
  const straightLength = Math.max(0.1, barSpanLength - 2 * coverM);

  const barCount =
    spec.countMode === 'per_meter'
      ? Math.max(2, Math.ceil(clampPositive(spec.barsPerMeter, 5) * effectiveDistSpan - 1e-9) + 1)
      : Math.max(2, Math.round(clampPositive(spec.totalBars, 2)));

  const spacingM = barCount > 1 ? effectiveDistSpan / (barCount - 1) : effectiveDistSpan;
  const spacingCm = spacingM * 100;

  const singleBarLength = straightLength + 2 * hookLengthM;
  const totalLength = barCount * singleBarLength;

  const dMeters = diameter / 1000;
  const areaM2OneBar = (Math.PI * dMeters * dMeters) / 4;
  const areaMm2Total = areaM2OneBar * 1_000_000 * barCount;

  const grossAreaMm2 = distributionSpan * 1000 * (rcThickness * 1000);
  const grossRatioRho = grossAreaMm2 > 0 ? areaMm2Total / grossAreaMm2 : 0;

  const volumeM3 = areaM2OneBar * totalLength;
  const volumeCm3 = volumeM3 * 1_000_000;
  const weightKg = volumeM3 * STEEL_DENSITY_KG_M3;
  const unitWeightKgPerM = areaM2OneBar * STEEL_DENSITY_KG_M3;

  return {
    label,
    diameter,
    barCount,
    spacingCm,
    distributionSpan: effectiveDistSpan,
    straightLength,
    hookLengthEach: hookLengthM,
    singleBarLength,
    totalLength,
    unitWeightKgPerM,
    areaMm2Total,
    grossRatioRho,
    volumeM3,
    volumeCm3,
    weightKg,
  };
}

function pickOptimalRebar(requiredAsMm2PerM: number): { diameter: number; barsPerMeter: number } {
  const candidates = [12, 16, 18, 20];
  for (const d of candidates) {
    const areaOneBar = (Math.PI * d * d) / 4;
    const needed = Math.max(5, Math.ceil(requiredAsMm2PerM / areaOneBar - 1e-9));
    if (needed <= 8) {
      return { diameter: d, barsPerMeter: needed };
    }
  }
  const area20 = (Math.PI * 20 * 20) / 4;
  return {
    diameter: 20,
    barsPerMeter: Math.min(10, Math.max(5, Math.ceil(requiredAsMm2PerM / area20 - 1e-9))),
  };
}

export function calculateFooting(input: FootingInput, lang: AppLang = 'ar'): FootingResult {
  const codeId: DesignCodeId =
    input.designCode && DESIGN_CODES[input.designCode] ? input.designCode : 'ECP203';
  const code = DESIGN_CODES[codeId];

  const rawIncludePc = input.includePc !== false;
  const rawIncludeRc = input.includeRc !== false;
  const hasPc = rawIncludePc || !rawIncludeRc;
  const hasRc = rawIncludeRc;
  const hasColumn = hasRc && input.includeColumn !== false;
  const hasSlab = Boolean(input.includeSlab);
  const rawLayers = Array.isArray(input.replacementLayers) ? input.replacementLayers : [];
  const hasReplacement = Boolean(input.includeReplacement && rawLayers.length > 0);
  const autoDesignActive = Boolean(input.autoDesignByWeight);
  const dynamicFactorUsed = autoDesignActive && input.isEquipmentLoad !== false ? 1.25 : 1.0;

  const quantity = Math.max(1, Math.round(clampPositive(input.quantity, 1)));
  let rawPcThickness = clampPositive(input.pcThickness, code.defaultPcThickness);
  let rawRcThickness = clampPositive(input.rcThickness, code.defaultRcThickness);
  let pcOffset = hasPc && hasRc ? Math.max(0, Number.isFinite(input.pcOffset) ? input.pcOffset : 0) : 0;
  let colLength = hasColumn ? clampPositive(input.colLength, 0.3) : 0;
  let colWidth = hasColumn ? clampPositive(input.colWidth, 0.3) : 0;

  let pcLength = 0;
  let pcWidth = 0;
  let rcLength = 0;
  let rcWidth = 0;

  let slabLength = hasSlab ? clampPositive(input.slabLength, 2.8) : 0;
  let slabWidth = hasSlab ? clampPositive(input.slabWidth, 2.4) : 0;
  let slabThickness = hasSlab ? clampPositive(input.slabThickness, 0.16) : 0;
  let slabRebarDiameter = clampPositive(input.slabRebarDiameter, 12);
  let slabBarsPerMeter = Math.max(5, Math.round(clampPositive(input.slabBarsPerMeter, 6)));
  let slabDoubleMesh = Boolean(input.slabDoubleMesh);

  let effectiveCoverCm = clampPositive(input.coverCm, code.defaultCoverCm);
  let effectiveMainSpec: RebarSpec = input.mainRebar;
  let effectiveSecondarySpec: RebarSpec = input.secondaryRebar;

  let workingLoadKn: number | null = null;
  let soilBearingKpa: number | null = null;
  let requiredPcArea: number | null = null;
  let actualSoilStressKpa: number | null = null;

  if (autoDesignActive) {
    // Base working load (applying dynamic factor for machinery/equipment if enabled)
    const rawWorkingKn = convertLoadToWorkingKn(
      input.columnLoad,
      input.loadType,
      input.loadUnit,
      code.loadFactor
    );
    workingLoadKn = rawWorkingKn * dynamicFactorUsed;
    const ultimateKn = workingLoadKn * code.loadFactor;
    soilBearingKpa = convertSoilBearingToKpa(input.soilBearing, input.soilUnit);
    requiredPcArea = (workingLoadKn * code.selfWeightFactor) / soilBearingKpa;
    effectiveCoverCm = code.defaultCoverCm;
    const covM = effectiveCoverCm / 100;

    // 1. Auto-size PC / Blinding thickness & overhang per code
    if (hasPc) {
      if (code.usePcThicknessAsOffsetRule) {
        rawPcThickness = workingLoadKn < 250 ? 0.25 : workingLoadKn < 1000 ? 0.3 : workingLoadKn < 2000 ? 0.35 : 0.4;
        pcOffset = hasRc ? rawPcThickness : 0;
      } else {
        rawPcThickness = workingLoadKn > 1500 ? 0.15 : 0.1;
        pcOffset = hasRc ? code.defaultPcOffset : 0;
      }
    } else {
      rawPcThickness = 0;
      pcOffset = 0;
    }

    // 2. Auto-size Column section from axial ultimate load
    if (hasColumn) {
      // ECP203: fcu=25, fy=360, mu=1% => 11.16 N/mm2 | ACI/SBC: f'c=25, fy=420, rho=1% => 13.12 N/mm2
      const stressCap = codeId === 'ECP203' ? 11.16 : 13.12;
      const reqAcMm2 = (ultimateKn * 1000) / stressCap;
      const reqAcM2 = reqAcMm2 / 1_000_000;
      const minCol = codeId === 'ACI318' ? 0.25 : 0.3;
      const side = roundUpToStep(Math.max(minCol, Math.sqrt(reqAcM2)), 0.05);
      colWidth = side;
      colLength = roundUpToStep(Math.max(side, reqAcM2 / side), 0.05);
    } else {
      colLength = 0;
      colWidth = 0;
    }

    // 3. Auto-size Bearing Footprint (PC if included, otherwise RC)
    const minRcSide = hasColumn ? Math.max(colLength + 0.5, 1.0) : 1.0;
    const minBaseSide = hasPc && hasRc ? minRcSide + 2 * pcOffset : minRcSide;
    const aspect = hasColumn ? Math.max(1.0, Math.min(1.35, colLength / Math.max(0.2, colWidth))) : 1.15;

    const rawB = Math.max(minBaseSide, Math.sqrt(requiredPcArea / aspect));
    const rawL = Math.max(rawB, requiredPcArea / rawB);

    if (hasPc && hasRc) {
      pcWidth = roundUpToStep(rawB, 0.05);
      pcLength = roundUpToStep(Math.max(rawL, pcWidth * 1.0), 0.05);
      rcWidth = Math.max(colWidth + 0.4, +(pcWidth - 2 * pcOffset).toFixed(3));
      rcLength = Math.max(colLength + 0.4, +(pcLength - 2 * pcOffset).toFixed(3));
    } else if (hasPc && !hasRc) {
      pcWidth = roundUpToStep(Math.max(rawB, 0.8), 0.05);
      pcLength = roundUpToStep(Math.max(rawL, pcWidth), 0.05);
    } else {
      rcWidth = roundUpToStep(rawB, 0.05);
      rcLength = roundUpToStep(Math.max(rawL, rcWidth), 0.05);
    }

    // 4. Auto-size RC thickness & rebar from flexure + minimum code steel ratio
    if (hasRc) {
      const rcAreaCalc = Math.max(0.25, rcLength * rcWidth);
      const qUltKpa = ultimateKn / rcAreaCalc;
      const projX = Math.max(0.15, (rcLength - (hasColumn ? colLength : 0.25)) / 2);
      const projY = Math.max(0.15, (rcWidth - (hasColumn ? colWidth : 0.25)) / 2);
      const maxProj = Math.max(projX, projY);

      const mUltMainKnM = (qUltKpa * projX * projX) / 2; // kN·m per meter width
      const mUltSecKnM = (qUltKpa * projY * projY) / 2;
      const mUltMax = Math.max(mUltMainKnM, mUltSecKnM);

      // Flexural effective depth (mm) + punching allowance
      const rFactor = codeId === 'ECP203' ? 3.0 : 3.2;
      const dFlexMm = Math.sqrt((mUltMax * 1_000_000) / (rFactor * 1000));
      const dPunchMm = Math.sqrt(ultimateKn * 210); // conservative empirical shear depth
      const rawThickM = Math.max(dFlexMm, dPunchMm, maxProj * 420) / 1000 + covM + 0.03;

      rawRcThickness = Math.max(code.minRcThicknessM, roundUpToStep(rawThickM, 0.05));

      const dEffMm = Math.max(150, (rawRcThickness - covM - 0.016) * 1000);
      const fy = codeId === 'ECP203' ? 360 : 420;
      const asMinMm2PerM =
        codeId === 'ECP203'
          ? Math.max(code.minSteelRatioGross * 1000 * (rawRcThickness * 1000), 5 * 113.1)
          : code.minSteelRatioGross * 1000 * (rawRcThickness * 1000);

      const asFlexMain = (mUltMainKnM * 1_000_000) / (0.87 * fy * 0.86 * dEffMm);
      const asFlexSec = (mUltSecKnM * 1_000_000) / (0.87 * fy * 0.86 * dEffMm);

      const mainPick = pickOptimalRebar(Math.max(asMinMm2PerM, asFlexMain));
      const secPick = pickOptimalRebar(Math.max(asMinMm2PerM, asFlexSec));

      effectiveMainSpec = {
        diameter: mainPick.diameter,
        countMode: 'per_meter',
        barsPerMeter: mainPick.barsPerMeter,
        totalBars: Math.max(4, Math.ceil(mainPick.barsPerMeter * rcWidth)),
      };
      effectiveSecondarySpec = {
        diameter: secPick.diameter,
        countMode: 'per_meter',
        barsPerMeter: secPick.barsPerMeter,
        totalBars: Math.max(4, Math.ceil(secPick.barsPerMeter * rcLength)),
      };
    }

    // 5. Auto-size Optional Top Slab / Roof Slab
    if (hasSlab) {
      const baseRefL = hasRc ? rcLength : hasPc ? pcLength : 2.0;
      const baseRefW = hasRc ? rcWidth : hasPc ? pcWidth : 1.8;
      slabLength = roundUpToStep(Math.max(baseRefL + 0.6, colLength + 1.6, 2.2), 0.1);
      slabWidth = roundUpToStep(Math.max(baseRefW + 0.6, colWidth + 1.6, 2.0), 0.1);
      const shortSpan = Math.min(slabLength, slabWidth);
      const rawSlabT = Math.max(0.12, shortSpan / 22 + (workingLoadKn > 300 ? 0.04 : 0));
      slabThickness = Math.min(0.35, roundUpToStep(rawSlabT, 0.02));
      slabDoubleMesh = slabThickness >= 0.16 || workingLoadKn > 250;
      slabRebarDiameter = slabThickness >= 0.2 ? 12 : 10;
      slabBarsPerMeter = workingLoadKn > 400 ? 7 : 6;
    }
  } else if (input.mode === 'design') {
    workingLoadKn = convertLoadToWorkingKn(
      input.columnLoad,
      input.loadType,
      input.loadUnit,
      code.loadFactor
    );
    soilBearingKpa = convertSoilBearingToKpa(input.soilBearing, input.soilUnit);
    requiredPcArea = (workingLoadKn * code.selfWeightFactor) / soilBearingKpa;

    const delta = hasColumn ? colLength - colWidth : 0;
    const rawB = (-delta + Math.sqrt(delta * delta + 4 * requiredPcArea)) / 2;
    const rawL = rawB + delta;
    const baseColW = hasColumn ? colWidth : 0;
    const baseColL = hasColumn ? colLength : 0;

    if (hasPc && hasRc) {
      pcWidth = roundUpToStep(Math.max(rawB, baseColW + 2 * pcOffset + 0.4), 0.05);
      pcLength = roundUpToStep(Math.max(rawL, baseColL + 2 * pcOffset + 0.4), 0.05);
      rcLength = Math.max(baseColL + 0.2, +(pcLength - 2 * pcOffset).toFixed(3));
      rcWidth = Math.max(baseColW + 0.2, +(pcWidth - 2 * pcOffset).toFixed(3));
    } else if (hasPc && !hasRc) {
      pcWidth = roundUpToStep(Math.max(rawB, 0.5), 0.05);
      pcLength = roundUpToStep(Math.max(rawL, 0.5), 0.05);
    } else {
      rcWidth = roundUpToStep(Math.max(rawB, baseColW + 0.4), 0.05);
      rcLength = roundUpToStep(Math.max(rawL, baseColL + 0.4), 0.05);
    }
  } else {
    if (hasPc && hasRc) {
      pcLength = clampPositive(input.pcLength, 2.0);
      pcWidth = clampPositive(input.pcWidth, 1.6);
      if (input.autoRcFromOffset) {
        rcLength = Math.max(0.2, +(pcLength - 2 * pcOffset).toFixed(3));
        rcWidth = Math.max(0.2, +(pcWidth - 2 * pcOffset).toFixed(3));
      } else {
        rcLength = clampPositive(input.rcLength, 1.4);
        rcWidth = clampPositive(input.rcWidth, 1.0);
      }
    } else if (hasPc && !hasRc) {
      pcLength = clampPositive(input.pcLength, 2.0);
      pcWidth = clampPositive(input.pcWidth, 1.6);
    } else {
      rcLength = clampPositive(input.rcLength, 2.0);
      rcWidth = clampPositive(input.rcWidth, 1.6);
    }
  }

  const pcThickness = hasPc ? rawPcThickness : 0;
  const rcThickness = hasRc ? rawRcThickness : 0;

  const pcArea = hasPc ? pcLength * pcWidth : 0;
  const pcVolume = hasPc ? pcArea * pcThickness : 0;

  const rcArea = hasRc ? rcLength * rcWidth : 0;
  const rcVolume = hasRc ? rcArea * rcThickness : 0;

  const slabArea = hasSlab ? slabLength * slabWidth : 0;
  const slabVolume = hasSlab ? slabArea * slabThickness : 0;
  const slabVolumeAll = slabVolume * quantity;

  // Slab steel calculation (two orthogonal directions × single or double mesh)
  let slabSteelWeightKg = 0;
  let slabSteelVolumeCm3 = 0;
  if (hasSlab) {
    const dM = slabRebarDiameter / 1000;
    const areaOneM2 = (Math.PI * dM * dM) / 4;
    const barsX = Math.max(2, Math.ceil(slabWidth * slabBarsPerMeter) + 1);
    const barsY = Math.max(2, Math.ceil(slabLength * slabBarsPerMeter) + 1);
    const meshFactor = slabDoubleMesh ? 2 : 1;
    const totalLenSlab = (barsX * Math.max(0.2, slabLength - 0.05) + barsY * Math.max(0.2, slabWidth - 0.05)) * meshFactor;
    const slabVolM3 = areaOneM2 * totalLenSlab;
    slabSteelVolumeCm3 = slabVolM3 * 1_000_000;
    slabSteelWeightKg = slabVolM3 * STEEL_DENSITY_KG_M3;
  }

  const offsetX = hasPc && hasRc ? (pcLength - rcLength) / 2 : 0;
  const offsetY = hasPc && hasRc ? (pcWidth - rcWidth) / 2 : 0;

  const baseLengthForFill = hasPc ? pcLength : rcLength;
  const baseWidthForFill = hasPc ? pcWidth : rcWidth;

  // Soil replacement layers calculation (ordered top -> bottom)
  const replacementLayers: ReplacementLayerResult[] = hasReplacement
    ? rawLayers.map((layer) => {
        const thick = clampPositive(layer.thickness, 0.25);
        const off = Math.max(0, Number.isFinite(layer.offset) ? layer.offset : 0);
        const length = baseLengthForFill + 2 * off;
        const width = baseWidthForFill + 2 * off;
        const area = length * width;
        const volume = area * thick;
        return {
          id: layer.id,
          name: layer.name,
          material: layer.material,
          thickness: thick,
          offset: off,
          length,
          width,
          area,
          volume,
          volumeAll: volume * quantity,
        };
      })
    : [];

  const totalReplacementThickness = replacementLayers.reduce((s, l) => s + l.thickness, 0);
  const totalReplacementVolume = replacementLayers.reduce((s, l) => s + l.volume, 0);
  const totalReplacementVolumeAll = totalReplacementVolume * quantity;
  const maxReplacementLength = replacementLayers.reduce((m, l) => Math.max(m, l.length), baseLengthForFill);
  const maxReplacementWidth = replacementLayers.reduce((m, l) => Math.max(m, l.width), baseWidthForFill);

  const totalFoundationDepth = rcThickness + pcThickness + totalReplacementThickness;

  const bearingArea = hasPc ? pcArea : rcArea;
  if (workingLoadKn !== null && bearingArea > 0) {
    actualSoilStressKpa = (workingLoadKn * code.selfWeightFactor) / bearingArea;
  }

  const coverM = hasRc
    ? Math.max(0.02, Math.min(0.15, effectiveCoverCm / 100))
    : 0;

  let hookLengthM = 0;
  if (hasRc) {
    if (input.hookType === 'both') hookLengthM = Math.max(0, rcThickness - 2 * coverM);
    else if (input.hookType === 'custom') {
      hookLengthM = Math.max(0, (Number.isFinite(input.customHookCm) ? input.customHookCm : 0) / 100);
    }
  }

  const longSideIsX = rcLength >= rcWidth;
  const mainLabel = lang === 'en' ? 'Main Bars (Long Dir.)' : 'الفرش (الاتجاه الطويل)';
  const secLabel = lang === 'en' ? 'Secondary Bars (Short Dir.)' : 'الغطاء (الاتجاه القصير)';

  const mainRebar = hasRc
    ? calculateRebarDirection(
        mainLabel,
        effectiveMainSpec,
        longSideIsX ? rcLength : rcWidth,
        longSideIsX ? rcWidth : rcLength,
        rcThickness,
        coverM,
        hookLengthM
      )
    : emptyRebarDirection(mainLabel, effectiveMainSpec.diameter);

  const secondaryRebar = hasRc
    ? calculateRebarDirection(
        secLabel,
        effectiveSecondarySpec,
        longSideIsX ? rcWidth : rcLength,
        longSideIsX ? rcLength : rcWidth,
        rcThickness,
        coverM,
        hookLengthM
      )
    : emptyRebarDirection(secLabel, effectiveSecondarySpec.diameter);

  const totalSteelLength = mainRebar.totalLength + secondaryRebar.totalLength;
  const totalSteelVolumeM3 = mainRebar.volumeM3 + secondaryRebar.volumeM3 + slabSteelVolumeCm3 / 1_000_000;
  const totalSteelVolumeCm3 = mainRebar.volumeCm3 + secondaryRebar.volumeCm3 + slabSteelVolumeCm3;
  const totalSteelWeightKg = mainRebar.weightKg + secondaryRebar.weightKg + slabSteelWeightKg;
  const totalSteelWeightTon = totalSteelWeightKg / 1000;

  const rcSteelOnlyKg = mainRebar.weightKg + secondaryRebar.weightKg;
  const steelRatioKgPerM3 = hasRc && rcVolume > 0 ? rcSteelOnlyKg / rcVolume : 0;
  const minRhoDirection = hasRc ? Math.min(mainRebar.grossRatioRho, secondaryRebar.grossRatioRho) : 0;

  const totalConcretePerFooting = pcVolume + rcVolume + slabVolume;
  const totalPcVolumeAll = pcVolume * quantity;
  const totalRcVolumeAll = rcVolume * quantity;
  const totalConcreteAll = totalConcretePerFooting * quantity;

  const totalSteelLengthAll = totalSteelLength * quantity;
  const totalSteelVolumeM3All = totalSteelVolumeM3 * quantity;
  const totalSteelWeightKgAll = totalSteelWeightKg * quantity;
  const totalSteelWeightTonAll = totalSteelWeightKgAll / 1000;

  // Bilingual Engineering Checks
  const checks: EngineeringCheck[] = [];
  let hasGeometryError = false;
  const en = lang === 'en';

  if (hasPc && hasRc) {
    if (pcLength < rcLength - 1e-6 || pcWidth < rcWidth - 1e-6) {
      hasGeometryError = true;
      checks.push({
        id: 'pc-vs-rc',
        label: en ? 'Dimension Overlap' : 'تداخل الأبعاد',
        detail: en
          ? 'PC / blinding dimensions must be greater than or equal to RC dimensions.'
          : 'أبعاد القاعدة العادية/النظافة يجب أن تكون أكبر من أو تساوي أبعاد المسلحة.',
        status: 'error',
      });
    } else if (code.usePcThicknessAsOffsetRule) {
      if (pcThickness >= 0.2 && (Math.abs(offsetX - pcThickness) > 0.05 || Math.abs(offsetY - pcThickness) > 0.05)) {
        checks.push({
          id: 'offset-rule',
          label: en ? `PC Overhang (${code.shortName})` : `الرفرفة (${code.shortName})`,
          detail: en
            ? `Overhang (${formatNum(Math.min(offsetX, offsetY), 2)} m) differs from PC thickness (${formatNum(pcThickness, 2)} m).`
            : `الرفرفة (${formatNum(Math.min(offsetX, offsetY), 2)} م) تختلف عن سمك العادية (${formatNum(pcThickness, 2)} م).`,
          status: 'warning',
        });
      } else {
        checks.push({
          id: 'offset-rule',
          label: en ? `PC Overhang (${code.shortName})` : `الرفرفة (${code.shortName})`,
          detail: en
            ? `Overhang (${formatNum(offsetX, 2)} × ${formatNum(offsetY, 2)} m) matches ${code.shortName}.`
            : `الرفرفة (${formatNum(offsetX, 2)} × ${formatNum(offsetY, 2)} م) متوافقة مع ${code.shortName}.`,
          status: 'ok',
        });
      }
    }
  } else if (hasPc && !hasRc) {
    checks.push({
      id: 'pc-only',
      label: en ? 'PC Only Mode' : 'حصر قاعدة عادية فقط',
      detail: en
        ? `RC and column excluded — PC volume is ${formatNum(pcVolume, 3)} m³ per unit.`
        : `تم إلغاء المسلحة والعمود — حجم العادية ${formatNum(pcVolume, 3)} م³ للقاعدة.`,
      status: 'ok',
    });
  }

  if (hasRc && hasColumn && (rcLength <= colLength || rcWidth <= colWidth)) {
    hasGeometryError = true;
    checks.push({
      id: 'rc-vs-col',
      label: en ? 'Column Size' : 'أبعاد العمود',
      detail: en
        ? 'RC footing must be larger than the column section in both directions.'
        : 'القاعدة المسلحة يجب أن تكون أكبر من مقطع العمود في الاتجاهين.',
      status: 'error',
    });
  }

  if (hasRc) {
    if (effectiveCoverCm < 5) {
      checks.push({
        id: 'cover-check',
        label: en ? `Concrete Cover (${code.shortName})` : `الغطاء الخرساني (${code.shortName})`,
        detail: en
          ? `Cover (${formatNum(effectiveCoverCm, 1)} cm) is below recommended (${code.defaultCoverCm} cm).`
          : `الغطاء (${formatNum(effectiveCoverCm, 1)} سم) أقل من الموصى به (${code.defaultCoverCm} سم).`,
        status: 'warning',
      });
    } else {
      checks.push({
        id: 'cover-check',
        label: en ? `Concrete Cover (${code.shortName})` : `الغطاء الخرساني (${code.shortName})`,
        detail: en
          ? `Cover (${formatNum(effectiveCoverCm, 1)} cm) satisfies ${code.shortName}.`
          : `الغطاء (${formatNum(effectiveCoverCm, 1)} سم) مناسب وفق ${code.shortName}.`,
        status: 'ok',
      });
    }

    if (rcThickness < code.minRcThicknessM) {
      checks.push({
        id: 'rc-thickness',
        label: en ? `RC Thickness (${code.shortName})` : `سمك المسلحة (${code.shortName})`,
        detail: en
          ? `Thickness (${formatNum(rcThickness * 100, 0)} cm) is below practical min (${formatNum(code.minRcThicknessM * 100, 0)} cm).`
          : `السمك (${formatNum(rcThickness * 100, 0)} سم) أقل من الحد العملي (${formatNum(code.minRcThicknessM * 100, 0)} سم).`,
        status: 'warning',
      });
    }

    if (codeId === 'ECP203') {
      const ok = steelRatioKgPerM3 >= code.idealKgPerM3Min && steelRatioKgPerM3 <= code.idealKgPerM3Max + 20;
      checks.push({
        id: 'steel-ratio',
        label: en ? 'Steel Ratio (ECP 203)' : 'نسبة التسليح (ECP 203)',
        detail: en
          ? `${formatNum(steelRatioKgPerM3, 1)} kg/m³ (typical ${code.idealKgPerM3Min}–${code.idealKgPerM3Max} kg/m³).`
          : `${formatNum(steelRatioKgPerM3, 1)} كجم/م³ (الشائع ${code.idealKgPerM3Min}–${code.idealKgPerM3Max} كجم/م³).`,
        status: ok || autoDesignActive ? 'ok' : 'warning',
      });
    } else {
      const ok = minRhoDirection >= code.minSteelRatioGross;
      checks.push({
        id: 'steel-ratio',
        label: en ? `Min Steel Ratio (${code.shortName})` : `أقل نسبة حديد (${code.shortName})`,
        detail: `ρ = ${formatNum(minRhoDirection, 5)} ${ok ? '≥' : '<'} ${code.minSteelRatioGross} (${formatNum(steelRatioKgPerM3, 1)} kg/m³)`,
        status: ok ? 'ok' : 'warning',
      });
    }
  }

  if (autoDesignActive && workingLoadKn !== null) {
    checks.push({
      id: 'auto-weight',
      label: en ? `Auto-Sized from Weight (${code.shortName})` : `تصميم تلقائي من الوزن (${code.shortName})`,
      detail: en
        ? `Design service load ${formatNum(workingLoadKn, 1)} kN (dynamic factor ×${dynamicFactorUsed}).`
        : `الحمل التصميمي التشغيلي ${formatNum(workingLoadKn, 1)} kN (معامل ديناميكي ×${dynamicFactorUsed}).`,
      status: 'ok',
    });
  }

  if (hasSlab) {
    checks.push({
      id: 'slab-summary',
      label: en ? 'Top Slab / Roof' : 'السقف / البلاطة العلوية',
      detail: en
        ? `${formatNum(slabLength, 2)}×${formatNum(slabWidth, 2)}×${formatNum(slabThickness * 100, 0)} cm (${formatNum(slabVolume, 3)} m³, ${slabBarsPerMeter}Φ${slabRebarDiameter}/m${slabDoubleMesh ? ' ×2' : ''}).`
        : `${formatNum(slabLength, 2)}×${formatNum(slabWidth, 2)}×${formatNum(slabThickness * 100, 0)} سم (${formatNum(slabVolume, 3)} م³، ${slabBarsPerMeter}Φ${slabRebarDiameter}/م${slabDoubleMesh ? ' شبكتين' : ''}).`,
      status: 'ok',
    });
  }

  // Soil replacement compaction lift check
  if (hasReplacement) {
    const thickLift = replacementLayers.find((l) => l.thickness > 0.35);
    if (thickLift) {
      checks.push({
        id: 'rep-lift',
        label: en ? 'Replacement Lift Thickness' : 'سمك طبقة الدمك للإحلال',
        detail: en
          ? `Layer "${thickLift.name}" (${formatNum(thickLift.thickness * 100, 0)} cm) should be compacted in sub-lifts ≤ 25–30 cm.`
          : `الطبقة «${thickLift.name}» بسمك ${formatNum(thickLift.thickness * 100, 0)} سم — يُفضل دمكها على دفعات ≤ 25–30 سم.`,
        status: 'warning',
      });
    } else {
      checks.push({
        id: 'rep-lift',
        label: en ? 'Soil Replacement Layers' : 'طبقات الإحلال',
        detail: en
          ? `${replacementLayers.length} layer(s), total depth ${formatNum(totalReplacementThickness * 100, 0)} cm (${formatNum(totalReplacementVolume, 3)} m³/unit).`
          : `${replacementLayers.length} طبقات بسمك كلي ${formatNum(totalReplacementThickness * 100, 0)} سم (${formatNum(totalReplacementVolume, 3)} م³/قاعدة).`,
        status: 'ok',
      });
    }
  }

  if (actualSoilStressKpa !== null && soilBearingKpa !== null) {
    const safe = actualSoilStressKpa <= soilBearingKpa + 0.1;
    checks.push({
      id: 'soil-stress',
      label: en ? 'Soil Bearing Check' : 'إجهاد التربة الفعلي',
      detail: `${formatNum(actualSoilStressKpa, 1)} kN/m² ${safe ? '≤' : '>'} ${formatNum(soilBearingKpa, 1)} kN/m²`,
      status: safe ? 'ok' : 'error',
    });
  }

  // Surface & layer elevations relative to Benchmark (supports manual per-layer overrides)
  const hasLevels = input.showLevels !== false;
  const rawBm = Number.isFinite(input.benchmarkLevel) ? input.benchmarkLevel : 0;
  const manualMap = input.manualLevels ?? {};
  const hasManual = (id: string) => typeof manualMap[id] === 'number' && Number.isFinite(manualMap[id]);
  const benchmarkLevel = hasManual('bm-ref') ? manualMap['bm-ref'] : rawBm;
  const footingTopOffset = Number.isFinite(input.footingTopOffset) ? input.footingTopOffset : -1.2;
  const surfaceLevels: SurfaceLevelPoint[] = [];

  const pushLevel = (
    id: string,
    label: string,
    autoOffsetFromBm: number,
    kind: SurfaceLevelPoint['kind']
  ) => {
    const manual = hasManual(id);
    const elevation = manual ? manualMap[id] : benchmarkLevel + autoOffsetFromBm;
    surfaceLevels.push({
      id,
      label,
      elevation,
      offsetFromBm: elevation - benchmarkLevel,
      kind,
      isManual: manual,
    });
  };

  // Reference Benchmark entry
  surfaceLevels.push({
    id: 'bm-ref',
    label: en ? 'Benchmark (BM)' : 'نقطة الشيرب (BM)',
    elevation: benchmarkLevel,
    offsetFromBm: 0,
    kind: 'benchmark',
    isManual: hasManual('bm-ref'),
  });

  // Walk downward from top of footing through PC and each replacement layer
  let curOffset = footingTopOffset;
  if (hasRc) {
    pushLevel('top-rc', en ? 'Top of RC Footing' : 'ظهر القاعدة المسلحة (RC)', curOffset, 'rc');
    curOffset -= rcThickness;
  }
  if (hasPc) {
    pushLevel(
      'top-pc',
      code.id === 'ECP203' ? (en ? 'Top of PC Footing' : 'ظهر القاعدة العادية (PC)') : (en ? 'Top of Blinding' : 'ظهر خرسانة النظافة'),
      curOffset,
      'pc'
    );
    curOffset -= pcThickness;
  }
  if (hasReplacement) {
    replacementLayers.forEach((layer, idx) => {
      pushLevel(
        `top-rep-${layer.id}`,
        en ? `Top of L${idx + 1} (${layer.name})` : `ظهر الإحلال L${idx + 1} (${layer.name})`,
        curOffset,
        'replacement'
      );
      curOffset -= layer.thickness;
    });
  }
  pushLevel(
    'bottom-excav',
    hasReplacement
      ? (en ? 'Excavation Bottom (Under Fill)' : 'منسوب التأسيس / قاع الإحلال')
      : (en ? 'Foundation Bottom' : 'قاع الأساس'),
    curOffset,
    'bottom'
  );

  return {
    designCode: codeId,
    loadFactorUsed: code.loadFactor,
    hasPc,
    hasRc,
    hasColumn,
    hasSlab,
    hasReplacement,
    hasLevels,
    benchmarkLevel,
    surfaceLevels,
    autoDesignActive,
    dynamicFactorUsed,
    effectiveMainSpec,
    effectiveSecondarySpec,
    replacementLayers,
    totalReplacementThickness,
    totalReplacementVolume,
    totalReplacementVolumeAll,
    maxReplacementLength,
    maxReplacementWidth,
    pcLength,
    pcWidth,
    pcThickness,
    pcArea,
    pcVolume,
    rcLength,
    rcWidth,
    rcThickness,
    rcArea,
    rcVolume,
    offsetX,
    offsetY,
    colLength,
    colWidth,
    slabLength,
    slabWidth,
    slabThickness,
    slabArea,
    slabVolume,
    slabVolumeAll,
    slabRebarDiameter,
    slabBarsPerMeter,
    slabDoubleMesh,
    slabSteelWeightKg,
    slabSteelVolumeCm3,
    totalFoundationDepth,
    workingLoadKn,
    soilBearingKpa,
    requiredPcArea,
    actualSoilStressKpa,
    totalConcretePerFooting,
    totalPcVolumeAll,
    totalRcVolumeAll,
    totalConcreteAll,
    coverM,
    hookLengthM,
    mainRebar,
    secondaryRebar,
    totalSteelLength,
    totalSteelVolumeM3,
    totalSteelVolumeCm3,
    totalSteelWeightKg,
    totalSteelWeightTon,
    steelRatioKgPerM3,
    minRhoDirection,
    totalSteelLengthAll,
    totalSteelVolumeM3All,
    totalSteelWeightKgAll,
    totalSteelWeightTonAll,
    checks,
    hasGeometryError,
  };
}

export function formatNum(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatElevation(value: number): string {
  if (!Number.isFinite(value) || Math.abs(value) < 0.0005) return '±0.00';
  return (value > 0 ? '+' : '') + value.toFixed(2);
}
