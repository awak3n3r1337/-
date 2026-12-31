import { DesignCodeId } from '../types/footing';

export interface DesignCodeConfig {
  id: DesignCodeId;
  shortName: string;
  arabicName: string;
  fullLabel: string;
  standardRef: string;
  loadFactor: number; // Approximate conversion from Ultimate to Working load (P_w = P_u / factor)
  selfWeightFactor: number; // Multiplier on working load for preliminary bearing area
  defaultCoverCm: number; // Footing cover cast against earth / blinding
  defaultPcThickness: number; // m
  defaultPcOffset: number; // m
  defaultRcThickness: number; // m
  minRcThicknessM: number; // Practical/code min thickness check
  minSteelRatioGross: number; // ACI/SBC minimum shrinkage/flexural ratio (e.g. 0.0018)
  idealKgPerM3Min: number;
  idealKgPerM3Max: number;
  usePcThicknessAsOffsetRule: boolean; // ECP 203 PC structural overhang rule
  summaryLine: string;
  notes: string[];
  hookFormulaNote: string;
}

export const DESIGN_CODES: Record<DesignCodeId, DesignCodeConfig> = {
  ECP203: {
    id: 'ECP203',
    shortName: 'ECP 203',
    arabicName: 'الكود المصري',
    fullLabel: 'الكود المصري لتصميم وتنفيذ المنشآت الخرسانية (ECP 203)',
    standardRef: 'ECP 203',
    loadFactor: 1.5,
    selfWeightFactor: 1.1,
    defaultCoverCm: 7,
    defaultPcThickness: 0.3,
    defaultPcOffset: 0.3,
    defaultRcThickness: 0.6,
    minRcThicknessM: 0.4,
    minSteelRatioGross: 0.0015,
    idealKgPerM3Min: 70,
    idealKgPerM3Max: 120,
    usePcThicknessAsOffsetRule: true,
    summaryLine: 'الغطاء 7 سم · معامل الحمل 1.5 · رفرفة العادية ≈ سمكها',
    notes: [
      'عندما يزيد سمك الخرسانة العادية عن 20 سم تُحسب الرفرفة عادةً مساوية لسمك العادية.',
      'الغطاء الخرساني للقواعد المسلحة المعرضة للتربة لا يقل عن 5–7 سم.',
      'تحويل الحمل الأقصى للتشغيلي تقريبياً بالقسمة على 1.5.',
    ],
    hookFormulaNote: 'L_leg = t_rc − 2 × cover',
  },
  ACI318: {
    id: 'ACI318',
    shortName: 'ACI 318',
    arabicName: 'الكود الأمريكي',
    fullLabel: 'الكود الأمريكي للخرسانة الإنشائية (ACI 318)',
    standardRef: 'ACI 318-19',
    loadFactor: 1.4,
    selfWeightFactor: 1.1,
    defaultCoverCm: 7.5,
    defaultPcThickness: 0.1,
    defaultPcOffset: 0.15,
    defaultRcThickness: 0.55,
    minRcThicknessM: 0.3,
    minSteelRatioGross: 0.0018,
    idealKgPerM3Min: 60,
    idealKgPerM3Max: 125,
    usePcThicknessAsOffsetRule: false,
    summaryLine: 'الغطاء 7.5 سم (3 in) · معامل الحمل 1.4 · ρmin = 0.0018',
    notes: [
      'الغطاء الخرساني للخرسانة المصبوبة مباشرة ضد التربة: 75 مم (3 بوصة) وفق الجدول 20.5.1.3.1.',
      'الحد الأدنى لنسبة حديد الانكماش والحرارة لحديد Grade 60 هو 0.0018 من المساحة الكلية.',
      'طبقة النظافة (Lean Concrete) تكون عادةً 5–10 سم ولا تُعتمد إنشائياً كرفرفة عادية.',
    ],
    hookFormulaNote: '90° hook ≈ t_rc − 2 × cover (≥ 12·db)',
  },
  SBC304: {
    id: 'SBC304',
    shortName: 'SBC 304',
    arabicName: 'الكود السعودي',
    fullLabel: 'الكود السعودي للمباني الخرسانية (SBC 304)',
    standardRef: 'SBC 304',
    loadFactor: 1.4,
    selfWeightFactor: 1.1,
    defaultCoverCm: 7.5,
    defaultPcThickness: 0.1,
    defaultPcOffset: 0.1,
    defaultRcThickness: 0.55,
    minRcThicknessM: 0.35,
    minSteelRatioGross: 0.0018,
    idealKgPerM3Min: 65,
    idealKgPerM3Max: 125,
    usePcThicknessAsOffsetRule: false,
    summaryLine: 'الغطاء 7.5 سم · معامل الحمل 1.4 · ρmin = 0.0018',
    notes: [
      'الغطاء الخرساني للأساسات الملامسة للتربة لا يقل عن 75 مم (أو 50 مم أعلى خرسانة النظافة المحمية).',
      'الحد الأدنى لنسبة التسليح لحديد 420 ميجاباسكال هو 0.0018 من القطاع الكلي.',
      'يُشاع استخدام خرسانة نظافة بسمك 10 سم ورفرفة 10 سم أسفل القاعدة المسلحة.',
    ],
    hookFormulaNote: '90° hook ≈ t_rc − 2 × cover (SBC 304)',
  },
};

export const DESIGN_CODE_LIST: DesignCodeConfig[] = [
  DESIGN_CODES.ECP203,
  DESIGN_CODES.ACI318,
  DESIGN_CODES.SBC304,
];
