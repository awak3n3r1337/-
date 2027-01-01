import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { DESIGN_CODES } from '../config/designCodes';
import { FootingInput, FootingResult } from '../types/footing';
import { describeElements, formatNum } from '../utils/calculations';

interface KpiStripProps {
  input: FootingInput;
  result: FootingResult;
  showAllQuantity: boolean;
  onToggleQuantity: (all: boolean) => void;
}

export function KpiStrip({ input, result, showAllQuantity, onToggleQuantity }: KpiStripProps) {
  const code = DESIGN_CODES[input.designCode];
  const mult = showAllQuantity ? input.quantity : 1;
  const pcVol = result.pcVolume * mult;
  const rcVol = result.rcVolume * mult;
  const steelKg = result.totalSteelWeightKg * mult;
  const steelTon = steelKg / 1000;
  const steelCm3 = result.totalSteelVolumeCm3 * mult;

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {input.quantity > 1 && (
        <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-slate-100 bg-[#F8FAFC] text-xs text-slate-600 no-print">
          <span>
            الكميات المعروضة:{' '}
            <strong className="text-slate-900">
              {showAllQuantity ? `إجمالي ${input.quantity} قاعدة` : 'قاعدة واحدة'}
            </strong>
          </span>
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-200/70 rounded">
            <button type="button" onClick={() => onToggleQuantity(false)} className={`px-2 py-0.5 rounded text-[11px] transition-colors cursor-pointer ${!showAllQuantity ? 'bg-white text-slate-900 font-medium shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              قاعدة واحدة
            </button>
            <button type="button" onClick={() => onToggleQuantity(true)} className={`px-2 py-0.5 rounded text-[11px] transition-colors cursor-pointer ${showAllQuantity ? 'bg-white text-slate-900 font-medium shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              الإجمالي ({input.quantity})
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200">
        <div className="px-4 py-3.5 space-y-1">
          <div className="text-[11px] font-medium text-slate-500">
            {code.usePcThicknessAsOffsetRule ? 'الخرسانة العادية (PC)' : 'خرسانة النظافة (Blinding)'}
          </div>
          <div className="flex items-baseline gap-1.5" dir="ltr">
            <span className={`text-2xl font-mono font-semibold tabular-nums ${result.hasPc ? 'text-slate-900' : 'text-slate-300'}`}>
              {result.hasPc ? formatNum(pcVol, 3) : '—'}
            </span>
            {result.hasPc && <span className="text-xs font-mono text-slate-400">m³</span>}
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums" dir="ltr">
            {result.hasPc
              ? `${formatNum(result.pcArea, 2)} m² · ${formatNum(result.pcLength, 2)}×${formatNum(result.pcWidth, 2)}×${formatNum(result.pcThickness, 2)}`
              : 'غير مضافة'}
          </div>
        </div>

        <div className="px-4 py-3.5 space-y-1">
          <div className="text-[11px] font-medium text-slate-500">الخرسانة المسلحة (RC)</div>
          <div className="flex items-baseline gap-1.5" dir="ltr">
            <span className={`text-2xl font-mono font-semibold tabular-nums ${result.hasRc ? 'text-[#1D4ED8]' : 'text-slate-300'}`}>
              {result.hasRc ? formatNum(rcVol, 3) : '—'}
            </span>
            {result.hasRc && <span className="text-xs font-mono text-slate-400">m³</span>}
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums" dir="ltr">
            {result.hasRc
              ? `${formatNum(result.rcArea, 2)} m² · ${formatNum(result.rcLength, 2)}×${formatNum(result.rcWidth, 2)}×${formatNum(result.rcThickness, 2)}`
              : 'غير مضافة (عادية فقط)'}
          </div>
        </div>

        <div className="px-4 py-3.5 space-y-1">
          <div className="text-[11px] font-medium text-slate-500">وزن حديد التسليح</div>
          <div className="flex items-baseline gap-1.5" dir="ltr">
            <span className={`text-2xl font-mono font-semibold tabular-nums ${result.hasRc ? 'text-[#B45309]' : 'text-slate-300'}`}>
              {result.hasRc ? formatNum(steelKg, 1) : '—'}
            </span>
            {result.hasRc && <span className="text-xs font-mono text-slate-400">kg</span>}
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums" dir="ltr">
            {result.hasRc ? `${formatNum(steelTon, 4)} ton · ${formatNum(result.totalSteelLength * mult, 1)} m` : 'لا يوجد تسليح'}
          </div>
        </div>

        <div className="px-4 py-3.5 space-y-1">
          <div className="text-[11px] font-medium text-slate-500">
            {result.hasRc ? 'حجم الحديد ونسبته' : 'العناصر المحصورة'}
          </div>
          <div className="flex items-baseline gap-1.5" dir={result.hasRc ? 'ltr' : 'rtl'}>
            <span className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {result.hasRc ? formatNum(steelCm3, 0) : formatNum(pcVol, 3)}
            </span>
            <span className="text-xs font-mono text-slate-400">{result.hasRc ? 'cm³' : 'm³'}</span>
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums" dir={result.hasRc ? 'ltr' : 'rtl'}>
            {result.hasRc
              ? `${formatNum(result.steelRatioKgPerM3, 1)} kg/m³ · ρ=${formatNum(result.minRhoDirection, 4)}`
              : describeElements(result.hasPc, result.hasRc, result.hasColumn)}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DetailedCalculations({ input, result }: { input: FootingInput; result: FootingResult }) {
  const code = DESIGN_CODES[input.designCode];
  const wasteFactor = 1.05;

  return (
    <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 print-break-inside-avoid">
      <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC]">
          <h2 className="text-sm font-bold text-slate-900">
            جدول الكميات ({describeElements(result.hasPc, result.hasRc, result.hasColumn)})
          </h2>
          <span className="text-xs text-slate-500 font-mono" dir="ltr">
            {`${code.standardRef} · 7850 kg/m³`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                <th className="py-2.5 px-4 font-semibold">البند</th>
                <th className="py-2.5 px-3 font-semibold">الأبعاد (م)</th>
                <th className="py-2.5 px-3 font-semibold">المساحة (م²)</th>
                <th className="py-2.5 px-3 font-semibold">السمك (سم)</th>
                <th className="py-2.5 px-3 font-semibold">حجم القاعدة (م³)</th>
                <th className="py-2.5 px-4 font-semibold">الإجمالي ({input.quantity})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.hasPc && (
                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                    {code.usePcThicknessAsOffsetRule ? 'القاعدة العادية (PC)' : 'خرسانة النظافة (Blinding)'}
                  </td>
                  <td className="py-3 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap" dir="ltr">
                    {`${formatNum(result.pcLength, 2)} × ${formatNum(result.pcWidth, 2)}`}
                  </td>
                  <td className="py-3 px-3 font-mono tabular-nums text-slate-700" dir="ltr">{formatNum(result.pcArea, 3)}</td>
                  <td className="py-3 px-3 font-mono tabular-nums text-slate-700" dir="ltr">{formatNum(result.pcThickness * 100, 0)}</td>
                  <td className="py-3 px-3 font-mono tabular-nums font-medium text-slate-900" dir="ltr">{formatNum(result.pcVolume, 3)}</td>
                  <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900" dir="ltr">{`${formatNum(result.totalPcVolumeAll, 3)} m³`}</td>
                </tr>
              )}
              {result.hasRc && (
                <tr>
                  <td className="py-3 px-4 font-semibold text-[#1D4ED8] whitespace-nowrap">القاعدة المسلحة (RC)</td>
                  <td className="py-3 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap" dir="ltr">
                    {`${formatNum(result.rcLength, 2)} × ${formatNum(result.rcWidth, 2)}`}
                  </td>
                  <td className="py-3 px-3 font-mono tabular-nums text-slate-700" dir="ltr">{formatNum(result.rcArea, 3)}</td>
                  <td className="py-3 px-3 font-mono tabular-nums text-slate-700" dir="ltr">{formatNum(result.rcThickness * 100, 0)}</td>
                  <td className="py-3 px-3 font-mono tabular-nums font-medium text-[#1D4ED8]" dir="ltr">{formatNum(result.rcVolume, 3)}</td>
                  <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#1D4ED8]" dir="ltr">{`${formatNum(result.totalRcVolumeAll, 3)} m³`}</td>
                </tr>
              )}
              <tr className="bg-slate-50/70">
                <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">إجمالي الخرسانة</td>
                <td className="py-2.5 px-3 text-xs text-slate-500" colSpan={3}>
                  مع 5% هالك تقديري:{' '}
                  <span className="font-mono text-slate-800" dir="ltr">{`${formatNum(result.totalConcreteAll * wasteFactor, 3)} m³`}</span>
                </td>
                <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-slate-900" dir="ltr">{formatNum(result.totalConcretePerFooting, 3)}</td>
                <td className="py-2.5 px-4 font-mono tabular-nums font-bold text-slate-900" dir="ltr">{`${formatNum(result.totalConcreteAll, 3)} m³`}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {result.hasRc ? (
          <>
            <div className="px-4 py-2 border-t border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-700">
              تفريد وحساب حديد التسليح (لقاعدة واحدة)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right border-collapse">
                <thead>
                  <tr className="border-y border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 px-4 font-semibold">الاتجاه</th>
                    <th className="py-2.5 px-3 font-semibold">التسليح</th>
                    <th className="py-2.5 px-3 font-semibold">طول السيخ (م)</th>
                    <th className="py-2.5 px-3 font-semibold">الطول الكلي (م)</th>
                    <th className="py-2.5 px-3 font-semibold">نسبة ρ</th>
                    <th className="py-2.5 px-3 font-semibold">الحجم (سم³)</th>
                    <th className="py-2.5 px-4 font-semibold">الوزن (كجم)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[result.mainRebar, result.secondaryRebar].map((dir, i) => (
                    <tr key={dir.label}>
                      <td className="py-3 px-4 font-medium whitespace-nowrap">
                        <span className={i === 0 ? 'text-[#B45309] font-semibold' : 'text-[#0369A1] font-semibold'}>{dir.label}</span>
                        <div className="text-[11px] text-slate-500 font-mono" dir="ltr">
                          {`s≈${formatNum(dir.spacingCm, 1)}cm · ${formatNum(dir.unitWeightKgPerM, 3)} kg/m`}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-900 font-medium whitespace-nowrap" dir="ltr">{`${dir.barCount} Φ${dir.diameter}`}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap" dir="ltr">
                        {formatNum(dir.singleBarLength, 2)}
                        {dir.hookLengthEach > 0 && (
                          <div className="text-[10px] text-slate-400">{`${formatNum(dir.straightLength, 2)}+2×${formatNum(dir.hookLengthEach, 2)}`}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-700" dir="ltr">{formatNum(dir.totalLength, 2)}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-700" dir="ltr">{formatNum(dir.grossRatioRho, 5)}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-700" dir="ltr">{formatNum(dir.volumeCm3, 0)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900" dir="ltr">{formatNum(dir.weightKg, 2)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50/70">
                    <td className="py-2.5 px-4 font-semibold text-slate-900" colSpan={3}>
                      إجمالي الحديد ({input.quantity} قاعدة: <span className="font-mono text-[#B45309]" dir="ltr">{formatNum(result.totalSteelWeightKgAll, 1)} kg</span>)
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-slate-900" dir="ltr">{formatNum(result.totalSteelLength, 2)}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500 text-xs" dir="ltr">{`min ${formatNum(code.minSteelRatioGross, 4)}`}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-slate-900" dir="ltr">{formatNum(result.totalSteelVolumeCm3, 0)}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums font-bold text-[#B45309]" dir="ltr">{formatNum(result.totalSteelWeightKg, 2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="px-4 py-4 border-t border-slate-200 text-xs text-slate-500 bg-slate-50/40">
            تم إلغاء القاعدة المسلحة والعمود — لا يوجد حديد تسليح للحصر في هذا النموذج.
          </div>
        )}
      </div>

      <div className="xl:col-span-4 flex flex-col gap-5">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h3 className="text-sm font-bold text-slate-900">التحقق وفق {code.arabicName}</h3>
            <span className="text-[11px] font-mono text-slate-500" dir="ltr">{code.shortName}</span>
          </div>
          <ul className="space-y-2.5">
            {result.checks.map((check) => (
              <li key={check.id} className="flex items-start gap-2.5 text-xs">
                {check.status === 'ok' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                {check.status === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />}
                {check.status === 'error' && <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
                <div>
                  <div className="font-semibold text-slate-800">{check.label}</div>
                  <div className="text-slate-600 leading-relaxed mt-0.5">{check.detail}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5 text-xs text-slate-600">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">اشتراطات {code.shortName}</h3>
          <ul className="list-disc list-inside space-y-1.5 leading-relaxed text-slate-600">
            {code.notes.map((n, idx) => <li key={idx}>{n}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
