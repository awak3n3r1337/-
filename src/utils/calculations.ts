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
  const codeId: DesignCodeId = input.designCode && DESIGN_CODES[input.designCode] ? input.designCode : 'ECP203';
  const code = DESIGN_CODES[codeId];

  const quantity = Math.max(1, Math.round(clampPositive(input.quantity, 1)));
  const pcThickness = clampPositive(input.pcThickness, code.defaultPcThickness);
  const rcThickness = clampPositive(input.rcThickness, code.defaultRcThickness);
  const pcOffset = Math.max(0, Number.isFinite(input.pcOffset) ? input.pcOffset : 0);
  const colLength = clampPositive(input.colLength, 0.3);
  const colWidth = clampPositive(input.colWidth, 0.3);

  let pcLength: number;
  let pcWidth: number;
  let rcLength: number;
  let rcWidth: number;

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

    const delta = colLength - colWidth;
    const rawB = (-delta + Math.sqrt(delta * delta + 4 * requiredPcArea)) / 2;
    const rawL = rawB + delta;

    const minWidth = colWidth + 2 * pcOffset + 0.4;
    const minLength = colLength + 2 * pcOffset + 0.4;

    pcWidth = roundUpToStep(Math.max(rawB, minWidth), 0.05);
    pcLength = roundUpToStep(Math.max(rawL, minLength), 0.05);

    rcLength = Math.max(colLength + 0.2, +(pcLength - 2 * pcOffset).toFixed(3));
    rcWidth = Math.max(colWidth + 0.2, +(pcWidth - 2 * pcOffset).toFixed(3));
  } else {
    pcLength = clampPositive(input.pcLength, 2.0);
    pcWidth = clampPositive(input.pcWidth, 1.6);

    if (input.autoRcFromOffset) {
      rcLength = Math.max(0.2, +(pcLength - 2 * pcOffset).toFixed(3));
      rcWidth = Math.max(0.2, +(pcWidth - 2 * pcOffset).toFixed(3));
    } else {
      rcLength = clampPositive(input.rcLength, 1.4);
      rcWidth = clampPositive(input.rcWidth, 1.0);
    }
  }

  const pcArea = pcLength * pcWidth;
  const pcVolume = pcArea * pcThickness;

  const rcArea = rcLength * rcWidth;
  const rcVolume = rcArea * rcThickness;

  const offsetX = (pcLength - rcLength) / 2;
  const offsetY = (pcWidth - rcWidth) / 2;

  if (workingLoadKn !== null) {
    actualSoilStressKpa = (workingLoadKn * code.selfWeightFactor) / pcArea;
  }

  const coverM = Math.max(0.02, Math.min(0.15, clampPositive(input.coverCm, code.defaultCoverCm) / 100));

  let hookLengthM = 0;
  if (input.hookType === 'both') {
    hookLengthM = Math.max(0, rcThickness - 2 * coverM);
  } else if (input.hookType === 'custom') {
    hookLengthM = Math.max(0, (Number.isFinite(input.customHookCm) ? input.customHookCm : 0) / 100);
  }

  const longSideIsX = rcLength >= rcWidth;
  const mainSpanLength = longSideIsX ? rcLength : rcWidth;
  const mainDistSpan = longSideIsX ? rcWidth : rcLength;
  const secSpanLength = longSideIsX ? rcWidth : rcLength;
  const secDistSpan = longSideIsX ? rcLength : rcWidth;

  const mainRebar = calculateRebarDirection(
    'الفرش (الاتجاه الطويل)',
    input.mainRebar,
    mainSpanLength,
    mainDistSpan,
    rcThickness,
    coverM,
    hookLengthM
  );

  const secondaryRebar = calculateRebarDirection(
    'الغطاء (الاتجاه القصير)',
    input.secondaryRebar,
    secSpanLength,
    secDistSpan,
    rcThickness,
    coverM,
    hookLengthM
  );

  const totalSteelLength = mainRebar.totalLength + secondaryRebar.totalLength;
  const totalSteelVolumeM3 = mainRebar.volumeM3 + secondaryRebar.volumeM3;
  const totalSteelVolumeCm3 = mainRebar.volumeCm3 + secondaryRebar.volumeCm3;
  const totalSteelWeightKg = mainRebar.weightKg + secondaryRebar.weightKg;
  const totalSteelWeightTon = totalSteelWeightKg / 1000;

  const steelRatioKgPerM3 = rcVolume > 0 ? totalSteelWeightKg / rcVolume : 0;
  const minRhoDirection = Math.min(mainRebar.grossRatioRho, secondaryRebar.grossRatioRho);

  const totalConcretePerFooting = pcVolume + rcVolume;
  const totalPcVolumeAll = pcVolume * quantity;
  const totalRcVolumeAll = rcVolume * quantity;
  const totalConcreteAll = totalConcretePerFooting * quantity;

  const totalSteelLengthAll = totalSteelLength * quantity;
  const totalSteelVolumeM3All = totalSteelVolumeM3 * quantity;
  const totalSteelWeightKgAll = totalSteelWeightKg * quantity;
  const totalSteelWeightTonAll = totalSteelWeightKgAll / 1000;

  // Code-specific Engineering Checks
  const checks: EngineeringCheck[] = [];
  let hasGeometryError = false;

  if (pcLength < rcLength - 1e-6 || pcWidth < rcWidth - 1e-6) {
    hasGeometryError = true;
    checks.push({
      id: 'pc-vs-rc',
      label: 'تداخل الأبعاد',
      detail: 'أبعاد القاعدة العادية/النظافة يجب أن تكون أكبر من أو تساوي أبعاد المسلحة.',
      status: 'error',
    });
  } else if (code.usePcThicknessAsOffsetRule) {
    if (pcThickness >= 0.2 && (Math.abs(offsetX - pcThickness) > 0.05 || Math.abs(offsetY - pcThickness) > 0.05)) {
      checks.push({
        id: 'offset-rule',
        label: `الرفرفة (${code.shortName})`,
        detail: `الرفرفة (${formatNum(Math.min(offsetX, offsetY), 2)} م) تختلف عن سمك العادية (${formatNum(pcThickness, 2)} م) — في الكود المصري يُفضل أن تساوي الرفرفة سمك العادية عندما ≥ 20 سم.`,
        status: 'warning',
      });
    } else {
      checks.push({
        id: 'offset-rule',
        label: `الرفرفة (${code.shortName})`,
        detail: `الرفرفة (${formatNum(offsetX, 2)} × ${formatNum(offsetY, 2)} م) متوافقة مع اشتراطات ${code.shortName}.`,
        status: 'ok',
      });
    }
  } else {
    checks.push({
      id: 'offset-rule',
      label: `طبقة النظافة (${code.shortName})`,
      detail: `بسمك ${formatNum(pcThickness * 100, 0)} سم ورفرفة ${formatNum(offsetX, 2)} م أسفل المسلحة كطبقة نظافة (Blinding).`,
      status: 'ok',
    });
  }

  if (rcLength <= colLength || rcWidth <= colWidth) {
    hasGeometryError = true;
    checks.push({
      id: 'rc-vs-col',
      label: 'أبعاد العمود',
      detail: 'القاعدة المسلحة يجب أن تكون أكبر من مقطع العمود في الاتجاهين.',
      status: 'error',
    });
  }

  // Cover check per selected code
  const minCoverCm = codeId === 'ECP203' ? 5 : 5; // 5 cm allowed on blinding; 7.5 cm against earth
  if (input.coverCm < minCoverCm) {
    checks.push({
      id: 'cover-check',
      label: `الغطاء الخرساني (${code.shortName})`,
      detail: `الغطاء (${formatNum(input.coverCm, 1)} سم) أقل من الحد الأدنى الموصى به (${code.defaultCoverCm} سم) وفق ${code.shortName}.`,
      status: 'warning',
    });
  } else if (codeId !== 'ECP203' && input.coverCm < 7.5 && pcThickness < 0.05) {
    checks.push({
      id: 'cover-check',
      label: `الغطاء الخرساني (${code.shortName})`,
      detail: `عند الصب مباشرة ضد التربة يتطلب ${code.shortName} غطاءً لا يقل عن 7.5 سم (75 مم).`,
      status: 'warning',
    });
  } else {
    checks.push({
      id: 'cover-check',
      label: `الغطاء الخرساني (${code.shortName})`,
      detail: `الغطاء (${formatNum(input.coverCm, 1)} سم) محقق لمتطلبات الحماية وفق ${code.shortName}.`,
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
      detail: `سمك المسلحة (${formatNum(rcThickness * 100, 0)} سم) ضمن النطاق المعتاد في ${code.shortName}.`,
      status: 'ok',
    });
  }

  // Minimum steel ratio check (gross ρ for ACI/SBC, kg/m³ for ECP)
  if (codeId === 'ECP203') {
    if (steelRatioKgPerM3 < code.idealKgPerM3Min) {
      checks.push({
        id: 'steel-ratio',
        label: 'نسبة التسليح (ECP 203)',
        detail: `نسبة الحديد (${formatNum(steelRatioKgPerM3, 1)} كجم/م³) منخفضة — الشائع للقواعد المنفصلة ${code.idealKgPerM3Min}–${code.idealKgPerM3Max} كجم/م³.`,
        status: 'warning',
      });
    } else if (steelRatioKgPerM3 > code.idealKgPerM3Max + 20) {
      checks.push({
        id: 'steel-ratio',
        label: 'نسبة التسليح (ECP 203)',
        detail: `نسبة الحديد (${formatNum(steelRatioKgPerM3, 1)} كجم/م³) مرتفعة نسبياً — راجع القطر أو التوزيع.`,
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
        detail: `أقل نسبة تسليح كلية ρ = ${formatNum(minRhoDirection, 5)} أقل من الحد الأدنى (${code.minSteelRatioGross}).`,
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
