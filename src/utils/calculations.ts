import { DESIGN_CODES } from '../config/designCodes';
import {
  DesignCodeId,
  EngineeringCheck,
  FootingInput,
  FootingResult,
  RebarDirectionResult,
  RebarSpec,
} from '../types/footing';

const STEEL_DENSITY_KG_M3 = 7850;
const G_KN_PER_TON = 9.80665;
const KPA_PER_KG_CM2 = 98.0665;

export const DEFAULT_FOOTING_INPUT: FootingInput = {
  designCode: 'ECP203',
  name: 'ق1',
  quantity: 1,
  mode: 'direct',

  includePc: true,
  includeRc: true,
  includeColumn: true,

  columnLoad: 900,
  loadType: 'working',
  loadUnit: 'kN',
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

export function describeElements(hasPc: boolean, hasRc: boolean, hasColumn: boolean): string {
  const parts: string[] = [];
  if (hasPc) parts.push('عادية');
  if (hasRc) parts.push('مسلحة');
  if (hasColumn) parts.push('عمود');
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

export function calculateFooting(input: FootingInput): FootingResult {
  const codeId: DesignCodeId =
    input.designCode && DESIGN_CODES[input.designCode] ? input.designCode : 'ECP203';
  const code = DESIGN_CODES[codeId];

  // Ensure at least one footing layer exists (PC or RC)
  const rawIncludePc = input.includePc !== false;
  const rawIncludeRc = input.includeRc !== false;
  const hasPc = rawIncludePc || !rawIncludeRc;
  const hasRc = rawIncludeRc;
  const hasColumn = hasRc && input.includeColumn !== false;

  const quantity = Math.max(1, Math.round(clampPositive(input.quantity, 1)));
  const rawPcThickness = clampPositive(input.pcThickness, code.defaultPcThickness);
  const rawRcThickness = clampPositive(input.rcThickness, code.defaultRcThickness);
  const pcOffset = hasPc && hasRc ? Math.max(0, Number.isFinite(input.pcOffset) ? input.pcOffset : 0) : 0;
  const colLength = hasColumn ? clampPositive(input.colLength, 0.3) : 0;
  const colWidth = hasColumn ? clampPositive(input.colWidth, 0.3) : 0;

  let pcLength = 0;
  let pcWidth = 0;
  let rcLength = 0;
  let rcWidth = 0;

  let workingLoadKn: number | null = null;
  let soilBearingKpa: number | null = null;
  let requiredPcArea: number | null = null;
  let actualSoilStressKpa: number | null = null;

  if (input.mode === 'design') {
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
      const minWidth = baseColW + 2 * pcOffset + 0.4;
      const minLength = baseColL + 2 * pcOffset + 0.4;
      pcWidth = roundUpToStep(Math.max(rawB, minWidth), 0.05);
      pcLength = roundUpToStep(Math.max(rawL, minLength), 0.05);
      rcLength = Math.max(baseColL + 0.2, +(pcLength - 2 * pcOffset).toFixed(3));
      rcWidth = Math.max(baseColW + 0.2, +(pcWidth - 2 * pcOffset).toFixed(3));
    } else if (hasPc && !hasRc) {
      pcWidth = roundUpToStep(Math.max(rawB, 0.5), 0.05);
      pcLength = roundUpToStep(Math.max(rawL, 0.5), 0.05);
    } else {
      // RC only
      const minW = baseColW + 0.4;
      const minL = baseColL + 0.4;
      rcWidth = roundUpToStep(Math.max(rawB, minW), 0.05);
      rcLength = roundUpToStep(Math.max(rawL, minL), 0.05);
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
      // RC only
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

  const offsetX = hasPc && hasRc ? (pcLength - rcLength) / 2 : 0;
  const offsetY = hasPc && hasRc ? (pcWidth - rcWidth) / 2 : 0;

  const bearingArea = hasPc ? pcArea : rcArea;
  if (workingLoadKn !== null && bearingArea > 0) {
    actualSoilStressKpa = (workingLoadKn * code.selfWeightFactor) / bearingArea;
  }

  // Steel calculations (zero when RC is excluded!)
  const coverM = hasRc
    ? Math.max(0.02, Math.min(0.15, clampPositive(input.coverCm, code.defaultCoverCm) / 100))
    : 0;

  let hookLengthM = 0;
  if (hasRc) {
    if (input.hookType === 'both') {
      hookLengthM = Math.max(0, rcThickness - 2 * coverM);
    } else if (input.hookType === 'custom') {
      hookLengthM = Math.max(0, (Number.isFinite(input.customHookCm) ? input.customHookCm : 0) / 100);
    }
  }

  const longSideIsX = rcLength >= rcWidth;
  const mainSpanLength = longSideIsX ? rcLength : rcWidth;
  const mainDistSpan = longSideIsX ? rcWidth : rcLength;
  const secSpanLength = longSideIsX ? rcWidth : rcLength;
  const secDistSpan = longSideIsX ? rcLength : rcWidth;

  const mainRebar = hasRc
    ? calculateRebarDirection(
        'الفرش (الاتجاه الطويل)',
        input.mainRebar,
        mainSpanLength,
        mainDistSpan,
        rcThickness,
        coverM,
        hookLengthM
      )
    : emptyRebarDirection('الفرش (الاتجاه الطويل)', input.mainRebar.diameter);

  const secondaryRebar = hasRc
    ? calculateRebarDirection(
        'الغطاء (الاتجاه القصير)',
        input.secondaryRebar,
        secSpanLength,
        secDistSpan,
        rcThickness,
        coverM,
        hookLengthM
      )
    : emptyRebarDirection('الغطاء (الاتجاه القصير)', input.secondaryRebar.diameter);

  const totalSteelLength = mainRebar.totalLength + secondaryRebar.totalLength;
  const totalSteelVolumeM3 = mainRebar.volumeM3 + secondaryRebar.volumeM3;
  const totalSteelVolumeCm3 = mainRebar.volumeCm3 + secondaryRebar.volumeCm3;
  const totalSteelWeightKg = mainRebar.weightKg + secondaryRebar.weightKg;
  const totalSteelWeightTon = totalSteelWeightKg / 1000;

  const steelRatioKgPerM3 = hasRc && rcVolume > 0 ? totalSteelWeightKg / rcVolume : 0;
  const minRhoDirection = hasRc
    ? Math.min(mainRebar.grossRatioRho, secondaryRebar.grossRatioRho)
    : 0;

  const totalConcretePerFooting = pcVolume + rcVolume;
  const totalPcVolumeAll = pcVolume * quantity;
  const totalRcVolumeAll = rcVolume * quantity;
  const totalConcreteAll = totalConcretePerFooting * quantity;

  const totalSteelLengthAll = totalSteelLength * quantity;
  const totalSteelVolumeM3All = totalSteelVolumeM3 * quantity;
  const totalSteelWeightKgAll = totalSteelWeightKg * quantity;
  const totalSteelWeightTonAll = totalSteelWeightKgAll / 1000;

  // Engineering Checks adapted cleanly to included elements
  const checks: EngineeringCheck[] = [];
  let hasGeometryError = false;

  if (hasPc && hasRc) {
    if (pcLength < rcLength - 1e-6 || pcWidth < rcWidth - 1e-6) {
      hasGeometryError = true;
      checks.push({
        id: 'pc-vs-rc',
        label: 'تداخل الأبعاد',
        detail: 'أبعاد القاعدة العادية/النظافة يجب أن تكون أكبر من أو تساوي أبعاد المسلحة.',
        status: 'error',
      });
    } else if (code.usePcThicknessAsOffsetRule) {
      if (
        pcThickness >= 0.2 &&
        (Math.abs(offsetX - pcThickness) > 0.05 || Math.abs(offsetY - pcThickness) > 0.05)
      ) {
        checks.push({
          id: 'offset-rule',
          label: `الرفرفة (${code.shortName})`,
          detail: `الرفرفة (${formatNum(Math.min(offsetX, offsetY), 2)} م) تختلف عن سمك العادية (${formatNum(pcThickness, 2)} م) — في الكود المصري يُفضل تساويهما عندما ≥ 20 سم.`,
          status: 'warning',
        });
      } else {
        checks.push({
          id: 'offset-rule',
          label: `الرفرفة (${code.shortName})`,
          detail: `الرفرفة (${formatNum(offsetX, 2)} × ${formatNum(offsetY, 2)} م) متوافقة مع ${code.shortName}.`,
          status: 'ok',
        });
      }
    } else {
      checks.push({
        id: 'offset-rule',
        label: `طبقة النظافة (${code.shortName})`,
        detail: `بسمك ${formatNum(pcThickness * 100, 0)} سم ورفرفة ${formatNum(offsetX, 2)} م أسفل المسلحة.`,
        status: 'ok',
      });
    }
  } else if (hasPc && !hasRc) {
    checks.push({
      id: 'pc-only-mode',
      label: 'حصر قاعدة عادية فقط',
      detail: `تم إلغاء القاعدة المسلحة والعمود — الحصر يشمل خرسانة عادية بمساحة ${formatNum(pcArea, 2)} م² وحجم ${formatNum(pcVolume, 3)} م³ للقاعدة.`,
      status: 'ok',
    });
  } else if (!hasPc && hasRc) {
    checks.push({
      id: 'rc-only-mode',
      label: 'قاعدة مسلحة بدون عادية',
      detail: 'تُصب القاعدة المسلحة مباشرة (يُوصى بالالتزام بالغطاء الخرساني الملامس للتربة).',
      status: 'ok',
    });
  }

  if (hasRc && hasColumn) {
    if (rcLength <= colLength || rcWidth <= colWidth) {
      hasGeometryError = true;
      checks.push({
        id: 'rc-vs-col',
        label: 'أبعاد العمود',
        detail: 'القاعدة المسلحة يجب أن تكون أكبر من مقطع العمود في الاتجاهين.',
        status: 'error',
      });
    }
  }

  if (hasRc) {
    if (input.coverCm < 5) {
      checks.push({
        id: 'cover-check',
        label: `الغطاء الخرساني (${code.shortName})`,
        detail: `الغطاء (${formatNum(input.coverCm, 1)} سم) أقل من الحد الأدنى الموصى به (${code.defaultCoverCm} سم).`,
        status: 'warning',
      });
    } else if (!hasPc && codeId !== 'ECP203' && input.coverCm < 7.5) {
      checks.push({
        id: 'cover-check',
        label: `الغطاء الخرساني (${code.shortName})`,
        detail: `بدون طبقة نظافة يتطلب ${code.shortName} غطاءً لا يقل عن 7.5 سم (75 مم).`,
        status: 'warning',
      });
    } else {
      checks.push({
        id: 'cover-check',
        label: `الغطاء الخرساني (${code.shortName})`,
        detail: `الغطاء (${formatNum(input.coverCm, 1)} سم) مناسب وفق ${code.shortName}.`,
        status: 'ok',
      });
    }

    if (rcThickness < code.minRcThicknessM) {
      checks.push({
        id: 'rc-thickness',
        label: `سمك المسلحة (${code.shortName})`,
        detail: `السمك (${formatNum(rcThickness * 100, 0)} سم) أقل من الحد العملي الموصى به (${formatNum(code.minRcThicknessM * 100, 0)} سم).`,
        status: 'warning',
      });
    } else {
      checks.push({
        id: 'rc-thickness',
        label: `سمك المسلحة (${code.shortName})`,
        detail: `سمك المسلحة (${formatNum(rcThickness * 100, 0)} سم) ضمن النطاق المعتاد.`,
        status: 'ok',
      });
    }

    if (codeId === 'ECP203') {
      if (steelRatioKgPerM3 < code.idealKgPerM3Min) {
        checks.push({
          id: 'steel-ratio',
          label: 'نسبة التسليح (ECP 203)',
          detail: `نسبة الحديد (${formatNum(steelRatioKgPerM3, 1)} كجم/م³) منخفضة عن الشائع (${code.idealKgPerM3Min}–${code.idealKgPerM3Max}).`,
          status: 'warning',
        });
      } else if (steelRatioKgPerM3 > code.idealKgPerM3Max + 20) {
        checks.push({
          id: 'steel-ratio',
          label: 'نسبة التسليح (ECP 203)',
          detail: `نسبة الحديد (${formatNum(steelRatioKgPerM3, 1)} كجم/م³) مرتفعة نسبياً.`,
          status: 'warning',
        });
      } else {
        checks.push({
          id: 'steel-ratio',
          label: 'نسبة التسليح (ECP 203)',
          detail: `${formatNum(steelRatioKgPerM3, 1)} كجم/م³ — ضمن النطاق الاقتصادي الآمن.`,
          status: 'ok',
        });
      }
    } else {
      if (minRhoDirection < code.minSteelRatioGross) {
        checks.push({
          id: 'steel-ratio',
          label: `أقل نسبة حديد (${code.shortName})`,
          detail: `أقل نسبة تسليح كلية ρ = ${formatNum(minRhoDirection, 5)} أقل من (${code.minSteelRatioGross}).`,
          status: 'warning',
        });
      } else {
        checks.push({
          id: 'steel-ratio',
          label: `نسبة التسليح (${code.shortName})`,
          detail: `ρ = ${formatNum(minRhoDirection, 5)} ≥ ${code.minSteelRatioGross} (${formatNum(steelRatioKgPerM3, 1)} كجم/م³).`,
          status: 'ok',
        });
      }
    }
  }

  if (actualSoilStressKpa !== null && soilBearingKpa !== null) {
    if (actualSoilStressKpa <= soilBearingKpa + 0.1) {
      checks.push({
        id: 'soil-stress',
        label: 'إجهاد التربة الفعلي',
        detail: `${formatNum(actualSoilStressKpa, 1)} kN/m² ≤ ${formatNum(soilBearingKpa, 1)} kN/m² (آمن).`,
        status: 'ok',
      });
    } else {
      checks.push({
        id: 'soil-stress',
        label: 'إجهاد التربة الفعلي',
        detail: `${formatNum(actualSoilStressKpa, 1)} kN/m² يتجاوز جهد التربة المسموح (${formatNum(soilBearingKpa, 1)} kN/m²).`,
        status: 'error',
      });
    }
  }

  return {
    designCode: codeId,
    loadFactorUsed: code.loadFactor,

    hasPc,
    hasRc,
    hasColumn,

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
