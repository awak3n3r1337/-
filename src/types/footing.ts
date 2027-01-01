export type DesignCodeId = 'ECP203' | 'ACI318' | 'SBC304';
export type CalculationMode = 'direct' | 'design';
export type LoadType = 'working' | 'ultimate';
export type LoadUnit = 'kN' | 'ton';
export type SoilUnit = 'kN/m2' | 'kg/cm2' | 't/m2';
export type RebarCountMode = 'per_meter' | 'total_bars';
export type HookType = 'both' | 'none' | 'custom';
export type ReplacementMaterial = 'sand' | 'gravel' | 'crushed_stone' | 'subbase' | 'custom';

export const STANDARD_REBAR_DIAMETERS = [10, 12, 14, 16, 18, 20, 22, 25] as const;

export interface RebarSpec {
  diameter: number; // mm
  countMode: RebarCountMode;
  barsPerMeter: number; // bars / m
  totalBars: number; // explicit total bars
}

export interface ReplacementLayer {
  id: string;
  name: string; // Accepts Arabic or English
  material: ReplacementMaterial;
  thickness: number; // m
  offset: number; // m extra overhang per side beyond footing base
}

export interface FootingInput {
  designCode: DesignCodeId;
  name: string; // Accepts Arabic or English
  quantity: number;
  mode: CalculationMode;

  // Construction element toggles
  includePc: boolean;
  includeRc: boolean;
  includeColumn: boolean;
  includeSlab: boolean;
  includeReplacement: boolean;
  showLevels: boolean;

  // Elevation / Benchmark reference (m)
  benchmarkLevel: number; // e.g. 0.00 or +12.50
  footingTopOffset: number; // offset from Benchmark to top of footing (negative = below BM, e.g. -1.20)
  manualLevels?: Record<string, number>; // optional per-layer manual elevation overrides (m)

  // Auto-design everything from weight/load
  autoDesignByWeight: boolean;
  isEquipmentLoad: boolean; // applies dynamic factor 1.25 for machinery vibration

  // Soil replacement layers (ordered top -> bottom)
  replacementLayers: ReplacementLayer[];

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

  // Top Slab / Roof Slab dimensions
  slabLength: number; // m
  slabWidth: number; // m
  slabThickness: number; // m
  slabRebarDiameter: number; // mm
  slabBarsPerMeter: number; // bars/m
  slabDoubleMesh: boolean;

  // Steel reinforcement inputs
  coverCm: number; // cm
  hookType: HookType;
  customHookCm: number; // cm
  mainRebar: RebarSpec; // Long direction
  secondaryRebar: RebarSpec; // Short direction
}

export interface ReplacementLayerResult {
  id: string;
  name: string;
  material: ReplacementMaterial;
  thickness: number; // m
  offset: number; // m
  length: number; // m
  width: number; // m
  area: number; // m²
  volume: number; // m³ per footing
  volumeAll: number; // m³ total for all footings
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
  areaMm2Total: number; // mm²
  grossRatioRho: number;
  volumeM3: number;
  volumeCm3: number;
  weightKg: number;
}

export type CheckStatus = 'ok' | 'warning' | 'error';

export interface EngineeringCheck {
  id: string;
  label: string;
  detail: string;
  status: CheckStatus;
}

export interface SurfaceLevelPoint {
  id: string;
  label: string;
  elevation: number; // absolute elevation (benchmarkLevel + offsetFromBm)
  offsetFromBm: number; // relative to benchmarkLevel
  kind: 'benchmark' | 'slab' | 'rc' | 'pc' | 'replacement' | 'bottom';
  isManual?: boolean;
}

export interface FootingResult {
  designCode: DesignCodeId;
  loadFactorUsed: number;

  hasPc: boolean;
  hasRc: boolean;
  hasColumn: boolean;
  hasSlab: boolean;
  hasReplacement: boolean;
  hasLevels: boolean;
  benchmarkLevel: number;
  surfaceLevels: SurfaceLevelPoint[];

  autoDesignActive: boolean;
  dynamicFactorUsed: number;
  effectiveMainSpec: RebarSpec;
  effectiveSecondarySpec: RebarSpec;

  // Replacement layers calculated
  replacementLayers: ReplacementLayerResult[];
  totalReplacementThickness: number; // m
  totalReplacementVolume: number; // m³ per footing
  totalReplacementVolumeAll: number; // m³ total
  maxReplacementLength: number; // m
  maxReplacementWidth: number; // m

  // Effective geometry
  pcLength: number;
  pcWidth: number;
  pcThickness: number;
  pcArea: number;
  pcVolume: number;

  rcLength: number;
  rcWidth: number;
  rcThickness: number;
  rcArea: number;
  rcVolume: number;

  offsetX: number;
  offsetY: number;

  colLength: number;
  colWidth: number;

  // Optional Top Slab / Roof Slab results
  slabLength: number;
  slabWidth: number;
  slabThickness: number;
  slabArea: number;
  slabVolume: number;
  slabVolumeAll: number;
  slabRebarDiameter: number;
  slabBarsPerMeter: number;
  slabDoubleMesh: boolean;
  slabSteelWeightKg: number;
  slabSteelVolumeCm3: number;

  totalFoundationDepth: number; // rc + pc + replacement thickness

  workingLoadKn: number | null;
  soilBearingKpa: number | null;
  requiredPcArea: number | null;
  actualSoilStressKpa: number | null;

  totalConcretePerFooting: number;
  totalPcVolumeAll: number;
  totalRcVolumeAll: number;
  totalConcreteAll: number;

  coverM: number;
  hookLengthM: number;
  mainRebar: RebarDirectionResult;
  secondaryRebar: RebarDirectionResult;
  totalSteelLength: number;
  totalSteelVolumeM3: number;
  totalSteelVolumeCm3: number;
  totalSteelWeightKg: number;
  totalSteelWeightTon: number;
  steelRatioKgPerM3: number;
  minRhoDirection: number;

  totalSteelLengthAll: number;
  totalSteelVolumeM3All: number;
  totalSteelWeightKgAll: number;
  totalSteelWeightTonAll: number;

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
    hasSlab?: boolean;
    slabVolumeAll?: number;
    replacementCount?: number;
    totalReplacementThickness?: number;
    totalReplacementVolumeAll?: number;
    totalPcVolumeAll: number;
    totalRcVolumeAll: number;
    totalSteelVolumeM3All: number;
    totalSteelWeightKgAll: number;
    steelRatioKgPerM3: number;
    mainSpecText: string;
    secondarySpecText: string;
  };
}
