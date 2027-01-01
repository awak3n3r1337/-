import { useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { DESIGN_CODES } from '../config/designCodes';
import {
  FootingInput,
  FootingResult,
  HookType,
  RebarSpec,
  STANDARD_REBAR_DIAMETERS,
} from '../types/footing';
import { formatNum } from '../utils/calculations';

interface InputPanelProps {
  input: FootingInput;
  result: FootingResult;
  onChange: (next: FootingInput) => void;
  onReset: () => void;
}

type ConsoleTab = 'geometry' | 'rebar';

function FieldCell({
  label,
  unit,
  value,
  onChange,
  step = 0.05,
  min = 0,
  max,
}: {
  label: string;
  unit: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  return (
    <label className="flex flex-col gap-1 min-w-0">
      <span className="text-[11px] font-medium text-slate-600 truncate">{label}</span>
      <div className="flex items-center bg-white border border-slate-200 rounded-md overflow-hidden focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15 transition-colors">
        <input
          type="number"
          dir="ltr"
          value={Number.isFinite(value) ? value : ''}
          step={step}
          min={min}
          max={max}
          onChange={(e) => {
            const parsed = parseFloat(e.target.value);
            onChange(Number.isNaN(parsed) ? 0 : parsed);
          }}
          className="w-full min-w-0 px-2.5 py-1.5 text-sm text-slate-900 bg-transparent outline-none tabular-nums"
        />
        <span className="px-2 py-1.5 text-[10.5px] font-mono text-slate-400 bg-slate-50 border-r border-slate-200 whitespace-nowrap shrink-0">
          {unit}
        </span>
      </div>
    </label>
  );
}

function RebarRow({
  title,
  accentClass,
  spec,
  onChange,
}: {
  title: string;
  accentClass: string;
  spec: RebarSpec;
  onChange: (next: RebarSpec) => void;
}) {
  return (
    <div className="bg-slate-50/70 border border-slate-200 rounded-md p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${accentClass}`} aria-hidden="true" />
          <span className="text-xs font-bold text-slate-800">{title}</span>
        </div>
        <div className="flex items-center gap-0.5 p-0.5 bg-slate-200/70 rounded">
          <button type="button" onClick={() => onChange({ ...spec, countMode: 'per_meter' })} className={`px-2 py-0.5 text-[11px] rounded transition-colors cursor-pointer whitespace-nowrap ${spec.countMode === 'per_meter' ? 'bg-white text-slate-900 font-medium shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
            بالمتر
          </button>
          <button type="button" onClick={() => onChange({ ...spec, countMode: 'total_bars' })} className={`px-2 py-0.5 text-[11px] rounded transition-colors cursor-pointer whitespace-nowrap ${spec.countMode === 'total_bars' ? 'bg-white text-slate-900 font-medium shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
            إجمالي
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-slate-600">القطر (Φ)</span>
          <select dir="ltr" value={spec.diameter} onChange={(e) => onChange({ ...spec, diameter: Number(e.target.value) })} className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded-md outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15">
            {STANDARD_REBAR_DIAMETERS.map((d) => (
              <option key={d} value={d}>Φ {d} mm</option>
            ))}
          </select>
        </label>
        {spec.countMode === 'per_meter' ? (
          <FieldCell label="العدد / م" unit="سيخ/م" value={spec.barsPerMeter} step={1} min={3} max={15} onChange={(barsPerMeter) => onChange({ ...spec, barsPerMeter })} />
        ) : (
          <FieldCell label="إجمالي الأسياخ" unit="سيخ" value={spec.totalBars} step={1} min={2} max={60} onChange={(totalBars) => onChange({ ...spec, totalBars })} />
        )}
      </div>
    </div>
  );
}

export function InputPanel({ input, result, onChange, onReset }: InputPanelProps) {
  const [activeTab, setActiveTab] = useState<ConsoleTab>('geometry');
  const code = DESIGN_CODES[input.designCode];

  const update = <K extends keyof FootingInput>(key: K, value: FootingInput[K]) => {
    onChange({ ...input, [key]: value });
  };

  const toggleElement = (element: 'pc' | 'rc' | 'column') => {
    if (element === 'pc') {
      // Prevent disabling both PC and RC at once
      if (result.hasPc && !result.hasRc) return;
      onChange({ ...input, includePc: !result.hasPc });
    } else if (element === 'rc') {
      const nextRc = !result.hasRc;
      if (!nextRc && !result.hasPc) return;
      onChange({
        ...input,
        includeRc: nextRc,
        includeColumn: nextRc ? input.includeColumn : false,
      });
      if (!nextRc && activeTab === 'rebar') setActiveTab('geometry');
    } else {
      if (!result.hasRc) return;
      onChange({ ...input, includeColumn: !result.hasColumn });
    }
  };

  const errorCount = result.checks.filter((c) => c.status === 'error').length;
  const warnCount = result.checks.filter((c) => c.status === 'warning').length;

  return (
    <section aria-label="مدخلات القاعدة وعناصر الإنشاء" className="bg-white border border-slate-200 rounded-lg no-print overflow-hidden">
      {/* Row 1: Construction Elements Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 bg-[#F8FAFC]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-slate-800 whitespace-nowrap">عناصر الإنشاء:</span>

          <label className={`inline-flex items-center gap-2 text-xs font-medium select-none ${result.hasPc && !result.hasRc ? 'text-slate-400 cursor-not-allowed' : 'text-slate-800 cursor-pointer'}`}>
            <input
              type="checkbox"
              checked={result.hasPc}
              disabled={result.hasPc && !result.hasRc}
              onChange={() => toggleElement('pc')}
              className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8] cursor-pointer disabled:cursor-not-allowed"
            />
            {code.usePcThicknessAsOffsetRule ? 'القاعدة العادية (PC)' : 'خرسانة النظافة (Blinding)'}
          </label>

          <label className={`inline-flex items-center gap-2 text-xs font-medium select-none ${result.hasRc && !result.hasPc ? 'text-slate-400 cursor-not-allowed' : 'text-slate-800 cursor-pointer'}`}>
            <input
              type="checkbox"
              checked={result.hasRc}
              disabled={result.hasRc && !result.hasPc}
              onChange={() => toggleElement('rc')}
              className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8] cursor-pointer disabled:cursor-not-allowed"
            />
            القاعدة المسلحة (RC) والتسليح
          </label>

          <label className={`inline-flex items-center gap-2 text-xs font-medium select-none ${!result.hasRc ? 'text-slate-400 cursor-not-allowed' : 'text-slate-800 cursor-pointer'}`}>
            <input
              type="checkbox"
              checked={result.hasColumn}
              disabled={!result.hasRc}
              onChange={() => toggleElement('column')}
              className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8] cursor-pointer disabled:cursor-not-allowed"
            />
            العمود فوق المسلحة
          </label>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          إعادة تعيين
        </button>
      </div>

      {/* Row 2: Tabs + Mode + Live Check */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 border-b border-slate-200 bg-white">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
            <button type="button" onClick={() => setActiveTab('geometry')} className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${activeTab === 'geometry' ? 'bg-white text-[#1D4ED8] shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              الأبعاد والأحمال
            </button>
            <button
              type="button"
              onClick={() => result.hasRc && setActiveTab('rebar')}
              disabled={!result.hasRc}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                !result.hasRc
                  ? 'text-slate-400 cursor-not-allowed'
                  : activeTab === 'rebar'
                  ? 'bg-white text-[#1D4ED8] shadow-xs cursor-pointer'
                  : 'text-slate-600 hover:text-slate-900 cursor-pointer'
              }`}
            >
              تسليح الحديد
            </button>
          </div>

          {activeTab === 'geometry' && (
            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md border border-slate-200/70">
              <button type="button" onClick={() => update('mode', 'direct')} className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${input.mode === 'direct' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'}`}>
                أبعاد مباشرة
              </button>
              <button type="button" onClick={() => update('mode', 'design')} className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${input.mode === 'design' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'}`}>
                تصميم من الحمل
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-medium">
          {errorCount > 0 ? (
            <>
              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="text-rose-700">{errorCount} تعارض هندسي</span>
            </>
          ) : warnCount > 0 ? (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="text-amber-800">{warnCount} تنبيه ({code.shortName})</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-emerald-800">محقق لـ {code.shortName}</span>
            </>
          )}
        </div>
      </div>

      {/* Row 3: Dynamic Inputs */}
      <div className="p-4">
        {activeTab === 'geometry' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
              {input.mode === 'design' ? (
                <>
                  <FieldCell label="حمل العمود / القاعدة" unit={input.loadUnit} value={input.columnLoad} step={10} min={10} onChange={(v) => update('columnLoad', v)} />
                  <label className="flex flex-col gap-1 min-w-0">
                    <span className="text-[11px] font-medium text-slate-600">نوع / وحدة الحمل</span>
                    <div className="grid grid-cols-2 gap-1">
                      <select value={input.loadType} onChange={(e) => update('loadType', e.target.value as FootingInput['loadType'])} className="px-1.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md outline-none focus:border-[#1D4ED8]">
                        <option value="working">تشغيلي</option>
                        <option value="ultimate">أقصى</option>
                      </select>
                      <select dir="ltr" value={input.loadUnit} onChange={(e) => update('loadUnit', e.target.value as FootingInput['loadUnit'])} className="px-1.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md outline-none focus:border-[#1D4ED8]">
                        <option value="kN">kN</option>
                        <option value="ton">ton</option>
                      </select>
                    </div>
                  </label>
                  <FieldCell label="جهد التربة المسموح" unit={input.soilUnit === 'kN/m2' ? 'kN/m²' : input.soilUnit === 'kg/cm2' ? 'kg/cm²' : 't/m²'} value={input.soilBearing} step={input.soilUnit === 'kg/cm2' ? 0.1 : 5} min={0.1} onChange={(v) => update('soilBearing', v)} />
                  <label className="flex flex-col gap-1 min-w-0">
                    <span className="text-[11px] font-medium text-slate-600">وحدة التربة</span>
                    <select dir="ltr" value={input.soilUnit} onChange={(e) => update('soilUnit', e.target.value as FootingInput['soilUnit'])} className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md outline-none focus:border-[#1D4ED8]">
                      <option value="kN/m2">kN/m²</option>
                      <option value="kg/cm2">kg/cm²</option>
                      <option value="t/m2">t/m²</option>
                    </select>
                  </label>
                </>
              ) : (
                <>
                  {result.hasPc && (
                    <>
                      <FieldCell label={code.usePcThicknessAsOffsetRule ? 'طول العادية (L)' : 'طول النظافة (L)'} unit="m" value={input.pcLength} step={0.05} min={0.5} onChange={(v) => update('pcLength', v)} />
                      <FieldCell label={code.usePcThicknessAsOffsetRule ? 'عرض العادية (B)' : 'عرض النظافة (B)'} unit="m" value={input.pcWidth} step={0.05} min={0.5} onChange={(v) => update('pcWidth', v)} />
                    </>
                  )}
                  {result.hasRc && (!result.hasPc || !input.autoRcFromOffset) && (
                    <>
                      <FieldCell label="طول المسلحة (L_rc)" unit="m" value={input.rcLength} step={0.05} min={0.3} onChange={(v) => update('rcLength', v)} />
                      <FieldCell label="عرض المسلحة (B_rc)" unit="m" value={input.rcWidth} step={0.05} min={0.3} onChange={(v) => update('rcWidth', v)} />
                    </>
                  )}
                </>
              )}

              {result.hasPc && result.hasRc && (input.mode === 'design' || input.autoRcFromOffset) && (
                <FieldCell label="الرفرفة لكل جانب" unit="m" value={input.pcOffset} step={0.05} min={0} onChange={(v) => update('pcOffset', v)} />
              )}

              {result.hasPc && (
                <FieldCell label={code.usePcThicknessAsOffsetRule ? 'سمك العادية' : 'سمك النظافة'} unit="m" value={input.pcThickness} step={0.05} min={0.05} onChange={(v) => update('pcThickness', v)} />
              )}

              {result.hasRc && (
                <FieldCell label="سمك المسلحة" unit="m" value={input.rcThickness} step={0.05} min={0.2} onChange={(v) => update('rcThickness', v)} />
              )}

              {result.hasColumn && (
                <>
                  <FieldCell label="طول العمود (c_x)" unit="m" value={input.colLength} step={0.05} min={0.15} onChange={(v) => update('colLength', v)} />
                  <FieldCell label="عرض العمود (c_y)" unit="m" value={input.colWidth} step={0.05} min={0.15} onChange={(v) => update('colWidth', v)} />
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
              {input.mode === 'direct' && result.hasPc && result.hasRc ? (
                <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                  <input type="checkbox" checked={input.autoRcFromOffset} onChange={(e) => update('autoRcFromOffset', e.target.checked)} className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]" />
                  حساب أبعاد المسلحة تلقائياً من الرفرفة
                </label>
              ) : input.mode === 'design' ? (
                <span>
                  المساحة المطلوبة (معامل {code.shortName}):{' '}
                  <strong className="font-mono text-slate-800" dir="ltr">{formatNum(result.requiredPcArea ?? 0, 2)} m²</strong>
                </span>
              ) : (
                <span>{result.hasRc ? 'قاعدة مسلحة بدون عادية' : 'الاكتفاء بحصر ورسم القاعدة العادية فقط'}</span>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {result.hasPc && (
                  <span>
                    العادية:{' '}
                    <strong className="font-mono text-slate-800" dir="ltr">{`${formatNum(result.pcLength, 2)}×${formatNum(result.pcWidth, 2)}×${formatNum(result.pcThickness, 2)} m`}</strong>
                  </span>
                )}
                {result.hasRc && (
                  <span>
                    المسلحة:{' '}
                    <strong className="font-mono text-[#1D4ED8]" dir="ltr">{`${formatNum(result.rcLength, 2)}×${formatNum(result.rcWidth, 2)}×${formatNum(result.rcThickness, 2)} m`}</strong>
                  </span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <RebarRow title="الفرش (الاتجاه الطويل)" accentClass="bg-[#B45309]" spec={input.mainRebar} onChange={(mainRebar) => update('mainRebar', mainRebar)} />
            <RebarRow title="الغطاء (الاتجاه القصير)" accentClass="bg-[#0369A1]" spec={input.secondaryRebar} onChange={(secondaryRebar) => update('secondaryRebar', secondaryRebar)} />
            <div className="bg-slate-50/70 border border-slate-200 rounded-md p-3 space-y-2.5">
              <div className="text-xs font-bold text-slate-800">الغطاء الخرساني وتشكيل الرجل</div>
              <div className="grid grid-cols-2 gap-2.5">
                <FieldCell label={`الغطاء (${code.shortName})`} unit="cm" value={input.coverCm} step={0.5} min={2.5} max={12} onChange={(v) => update('coverCm', v)} />
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-slate-600">شكل السيخ</span>
                  <select value={input.hookType} onChange={(e) => update('hookType', e.target.value as HookType)} className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md outline-none focus:border-[#1D4ED8]">
                    <option value="both">رجل قياسية (L/U)</option>
                    <option value="none">بدون رجل</option>
                    <option value="custom">طول مخصص</option>
                  </select>
                </label>
              </div>
              {input.hookType === 'custom' && (
                <FieldCell label="طول الرجل للطرف الواحد" unit="cm" value={input.customHookCm} step={5} min={0} max={120} onChange={(v) => update('customHookCm', v)} />
              )}
              <div className="flex items-center justify-between text-[11px] text-slate-600 pt-0.5 font-mono" dir="ltr">
                <span>leg: {formatNum(result.hookLengthM * 100, 0)} cm</span>
                <span>ρ: {formatNum(result.minRhoDirection, 5)}</span>
                <span className="text-[#B45309] font-semibold">{formatNum(result.steelRatioKgPerM3, 1)} kg/m³</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
