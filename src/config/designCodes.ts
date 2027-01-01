import { DesignCodeId } from '../types/footing';

export interface DesignCodeConfig {
  id: DesignCodeId;
  shortName: string;
  arabicName: string;
  englishName: string;
  fullLabel: { ar: string; en: string };
  standardRef: string;
  loadFactor: number;
  selfWeightFactor: number;
  defaultCoverCm: number;
  defaultPcThickness: number;
  defaultPcOffset: number;
  defaultRcThickness: number;
  minRcThicknessM: number;
  minSteelRatioGross: number;
  idealKgPerM3Min: number;
  idealKgPerM3Max: number;
  usePcThicknessAsOffsetRule: boolean;
  summaryLine: { ar: string; en: string };
  notes: { ar: string[]; en: string[] };
  hookFormulaNote: string;
}

export const DESIGN_CODES: Record<DesignCodeId, DesignCodeConfig> = {
  ECP203: {
    id: 'ECP203',
    shortName: 'ECP 203',
    arabicName: 'الكود المصري',
    englishName: 'Egyptian Code',
    fullLabel: {
      ar: 'الكود المصري لتصميم وتنفيذ المنشآت الخرسانية (ECP 203)',
      en: 'Egyptian Code for Design & Construction of Concrete Structures (ECP 203)',
    },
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
    summaryLine: {
      ar: 'الغطاء 7 سم · معامل الحمل 1.5 · رفرفة العادية ≈ سمكها',
      en: 'Cover 7 cm · Load Factor 1.5 · PC overhang ≈ thickness',
    },
    notes: {
      ar: [
        'عندما يزيد سمك الخرسانة العادية عن 20 سم تُحسب الرفرفة عادةً مساوية لسمك العادية.',
        'الغطاء الخرساني للقواعد المسلحة المعرضة للتربة لا يقل عن 5–7 سم.',
        'يُفضل دمك طبقات الإحلال على طبقات لا يتجاوز سمك كل طبقة 25–30 سم.',
      ],
      en: [
        'When PC thickness exceeds 20 cm, its overhang is typically taken equal to its thickness.',
        'Concrete cover for footings exposed to earth should be 5–7 cm.',
        'Soil replacement should be compacted in lifts not exceeding 25–30 cm per layer.',
      ],
    },
    hookFormulaNote: 'L_leg = t_rc − 2 × cover',
  },
  ACI318: {
    id: 'ACI318',
    shortName: 'ACI 318',
    arabicName: 'الكود الأمريكي',
    englishName: 'American Code',
    fullLabel: {
      ar: 'الكود الأمريكي للخرسانة الإنشائية (ACI 318)',
      en: 'Building Code Requirements for Structural Concrete (ACI 318)',
    },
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
    summaryLine: {
      ar: 'الغطاء 7.5 سم (3 in) · معامل الحمل 1.4 · ρmin = 0.0018',
      en: 'Cover 7.5 cm (3 in) · Load Factor 1.4 · ρmin = 0.0018',
    },
    notes: {
      ar: [
        'الغطاء الخرساني للخرسانة المصبوبة ضد التربة: 75 مم (3 بوصة) وفق الجدول 20.5.1.3.1.',
        'الحد الأدنى لنسبة حديد الانكماش والحرارة لحديد Grade 60 هو 0.0018 من المساحة الكلية.',
        'طبقة النظافة (Lean Concrete) تكون عادةً 5–10 سم وتُنفذ طبقات الإحلال حسب تقرير الجسات.',
      ],
      en: [
        'Cover for concrete cast against and permanently exposed to earth is 75 mm (3 in) per Table 20.5.1.3.1.',
        'Minimum shrinkage/temperature reinforcement ratio for Grade 60 is 0.0018 gross area.',
        'Lean concrete blinding is typically 5–10 cm thick above compacted replacement layers.',
      ],
    },
    hookFormulaNote: '90° hook ≈ t_rc − 2 × cover (≥ 12·db)',
  },
  SBC304: {
    id: 'SBC304',
    shortName: 'SBC 304',
    arabicName: 'الكود السعودي',
    englishName: 'Saudi Code',
    fullLabel: {
      ar: 'الكود السعودي للمباني الخرسانية (SBC 304)',
      en: 'Saudi Building Code — Concrete Structures (SBC 304)',
    },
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
    summaryLine: {
      ar: 'الغطاء 7.5 سم · معامل الحمل 1.4 · ρmin = 0.0018',
      en: 'Cover 7.5 cm · Load Factor 1.4 · ρmin = 0.0018',
    },
    notes: {
      ar: [
        'الغطاء الخرساني للأساسات الملامسة للتربة لا يقل عن 75 مم (أو 50 مم أعلى نظافة محمية).',
        'الحد الأدنى لنسبة التسليح لحديد 420 ميجاباسكال هو 0.0018 من القطاع الكلي.',
        'يُشاع استخدام خرسانة نظافة بسمك 10 سم ورفرفة 10 سم فوق طبقات الإحلال المدموكة.',
      ],
      en: [
        'Cover for foundations in contact with soil is min 75 mm (or 50 mm over protected blinding).',
        'Minimum reinforcement ratio for 420 MPa steel is 0.0018 gross area.',
        'A 10 cm lean concrete blinding with 10 cm overhang is commonly placed over replacement layers.',
      ],
    },
    hookFormulaNote: '90° hook ≈ t_rc − 2 × cover (SBC 304)',
  },
};

export const DESIGN_CODE_LIST: DesignCodeConfig[] = [
  DESIGN_CODES.ECP203,
  DESIGN_CODES.ACI318,
  DESIGN_CODES.SBC304,
];
