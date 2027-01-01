export type DesignCodeId = 'ECP203' | 'ACI318' | 'SBC304';
export type CalculationMode = 'direct' | 'design';
export type LoadType = 'working' | 'ultimate';
export type LoadUnit = 'kN' | 'ton';
export type SoilUnit = 'kN/m2' | 'kg/cm2' | 't/m2';
export type RebarCountMode = 'per_meter' | 'total_bars';
export type HookType = 'both' | 'none' | 'custom';

export const STANDARD_REBAR_DIAMETERS = [10, 12, 14, 16, 18, 20, 22, 25] as const;

export interface RebarSpec {
  diameter: number; // mm
  countMode: RebarCountMode;
  barsPerMeter: number; // bars / m
  totalBars: number; // explicit total bars
}

export interface FootingInput {
  designCode: DesignCodeId;
  name: string;
  quantity: number;
  mode: CalculationMode;

  // Construction element toggles
  includePc: boolean;
  includeRc: boolean;
  includeColumn: boolean;

  // Design mode inputs
  columnLoad: number;
  loadType: LoadType;
  loadUnit: LoadUnit;
  soilBearing: number;
  soilUnit: SoilUnit;

  // Plain Concrete (PC) / Blinding inputs
  pcLength: number; // m (long axis X)
  pcWidth: number; // m (short axis Y)
  pcThickness: number; // m
  pcOffset: number; // m (refrafa per side)

  // Reinforced Concrete (RC) inputs
  autoRcFromOffset: boolean;
  rcLength: number; // m (long axis X)
  rcWidth: number; // m (short axis Y)
  rcThickness: number; // m

  // Column dimensions
  colLength: number; // m (along X)
  colWidth: number; // m (along Y)

  // Steel reinforcement inputs
  coverCm: number; // cm
  hookType: HookType;
  customHookCm: number; // cm
  mainRebar: RebarSpec; // Long direction (الفرش — parallel to L_rc)
  secondaryRebar: RebarSpec; // Short direction (الغطاء — parallel to B_rc)
}

export interface RebarDirectionResult {
  label: string;
  diameter: number;
  barCount: number;
  spacingCm: number;
  distributionSpan: number; // m
  straightLength: number; // m
  hookLengthEach: number; // m
  singleBarLength: number; // m
  totalLength: number; // m
  unitWeightKgPerM: number; // kg/m
  areaMm2Total: number; // mm² steel cross-section in this direction
  grossRatioRho: number; // As / (distributionTotalWidth * rcThickness)
  volumeM3: number; // m³ (per footing)
  volumeCm3: number; // cm³ (per footing)
  weightKg: number; // kg (per footing)
}

export type CheckStatus = 'ok' | 'warning' | 'error';

export interface EngineeringCheck {
  id: string;
  label: string;
  detail: string;
  status: CheckStatus;
}

export interface FootingResult {
  designCode: DesignCodeId;
  loadFactorUsed: number;

  // Effective construction elements included
  hasPc: boolean;
  hasRc: boolean;
  hasColumn: boolean;

  // Effective geometry (resolved from mode)
  pcLength: number;
  pcWidth: number;
  pcThickness: number;
  pcArea: number;
  pcVolume: number; // per footing

  rcLength: number;
  rcWidth: number;
  rcThickness: number;
  rcArea: number;
  rcVolume: number; // per footing

  offsetX: number;
  offsetY: number;

  colLength: number;
  colWidth: number;

  // Design soil checks (if applicable)
  workingLoadKn: number | null;
  soilBearingKpa: number | null;
  requiredPcArea: number | null;
  actualSoilStressKpa: number | null;

  // Concrete totals
  totalConcretePerFooting: number; // m³
  totalPcVolumeAll: number; // m³
  totalRcVolumeAll: number; // m³
  totalConcreteAll: number; // m³

  // Steel details (per footing)
  coverM: number;
  hookLengthM: number;
  mainRebar: RebarDirectionResult;
  secondaryRebar: RebarDirectionResult;
  totalSteelLength: number; // m per footing
  totalSteelVolumeM3: number; // m³ per footing
  totalSteelVolumeCm3: number; // cm³ per footing
  totalSteelWeightKg: number; // kg per footing
  totalSteelWeightTon: number; // ton per footing
  steelRatioKgPerM3: number; // kg of steel per m³ of RC concrete
  minRhoDirection: number; // Lower of the two directions gross ρ

  // Steel totals (all identical footings)
  totalSteelLengthAll: number;
  totalSteelVolumeM3All: number;
  totalSteelWeightKgAll: number;
  totalSteelWeightTonAll: number;

  // Warnings & checks
  checks: EngineeringCheck[];
  hasGeometryError: boolean;
}

export interface SavedFootingEntry {
  id: string;
  savedAt: number;
  input: FootingInput;
  summary: {
    designCode?: DesignCodeId;
    elementsText?: string;
    name: string;
    quantity: number;
    pcLength: number;
    pcWidth: number;
    pcThickness: number;
    pcArea: number;
    rcLength: number;
    rcWidth: number;
    rcThickness: number;
    rcArea: number;
    totalPcVolumeAll: number;
    totalRcVolumeAll: number;
    totalSteelVolumeM3All: number;
    totalSteelWeightKgAll: number;
    steelRatioKgPerM3: number;
    mainSpecText: string;
    secondarySpecText: string;
  };
}
