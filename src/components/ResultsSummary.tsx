import { AlertTriangle, CheckCircle2, Info, RotateCcw, Triangle, XCircle } from 'lucide-react';
import { FootingInput, FootingResult, ReplacementMaterial } from '../types/footing';
import { DESIGN_CODES } from '../config/designCodes';
import { formatElevation, formatNum } from '../utils/calculations';
import { AppLang, TEXT } from '../utils/i18n';
import { SmartNumberInput } from './SmartNumberInput';

interface SummaryProps {
  input: FootingInput;
  result: FootingResult;
  lang: AppLang;
}

interface DetailedCalculationsProps extends SummaryProps {
  onLevelOverride?: (id: string, value: number) => void;
  onLevelReset?: (id: string) => void;
  onResetAllLevels?: () => void;
}

function materialLabel(mat: ReplacementMaterial, lang: AppLang): string {
  const t = TEXT[lang];
  switch (mat) {
    case 'sand':
      return t.matSand;
    case 'gravel':
      return t.matGravel;
    case 'crushed_stone':
      return t.matCrushed;
    case 'subbase':
      return t.matSubbase;
    default:
      return t.matCustom;
  }
}

export function KpiStrip({ input, result, lang }: SummaryProps) {
  const t = TEXT[lang];
  const qty = Math.max(1, input.quantity || 1);
  const code = DESIGN_CODES[input.designCode];

  return (
    <section className="bg-white border border-[#D4DCE6] rounded-lg overflow-hidden">
      <div className="grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-[#E2E8F0]">
        {/* 1. Soil Replacement */}
        <div className="p-4">
          <div className="text-[11px] font-medium text-slate-500">{t.kpiReplacement}</div>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className={`text-xl font-bold font-mono ${result.hasReplacement ? 'text-[#B45309]' : 'text-slate-300'}`}>
              {result.hasReplacement ? formatNum(result.totalReplacementVolumeAll, 3) : '0.000'}
            </span>
            <span className="text-xs text-slate-500">m³</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {result.hasReplacement
              ? `${result.replacementLayers.length} ${lang === 'en' ? 'layers' : 'طبقات'} · ${formatNum(result.totalReplacementThickness * 100, 0)} cm`
              : t.notIncluded}
          </div>
        </div>

        {/* 2. PC / Blinding */}
        <div className="p-4">
          <div className="text-[11px] font-medium text-slate-500">
            {code.id === 'ECP203' ? t.kpiPc : t.kpiBlinding}
          </div>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className={`text-xl font-bold font-mono ${result.hasPc ? 'text-slate-900' : 'text-slate-300'}`}>
              {result.hasPc ? formatNum(result.totalPcVolumeAll, 3) : '0.000'}
            </span>
            <span className="text-xs text-slate-500">m³</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums" dir="ltr">
            {result.hasPc
              ? `${formatNum(result.pcLength, 2)}×${formatNum(result.pcWidth, 2)}×${formatNum(result.pcThickness * 100, 0)}cm`
              : t.notIncluded}
          </div>
        </div>

        {/* 3. RC Footing */}
        <div className="p-4">
          <div className="text-[11px] font-medium text-slate-500">{t.kpiRc}</div>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className={`text-xl font-bold font-mono ${result.hasRc ? 'text-[#1D4ED8]' : 'text-slate-300'}`}>
              {result.hasRc ? formatNum(result.totalRcVolumeAll, 3) : '0.000'}
            </span>
            <span className="text-xs text-slate-500">m³</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums" dir="ltr">
            {result.hasRc
              ? `${formatNum(result.rcLength, 2)}×${formatNum(result.rcWidth, 2)}×${formatNum(result.rcThickness * 100, 0)}cm`
              : t.notIncluded}
          </div>
        </div>

        {/* 4. Steel Weight */}
        <div className="p-4">
          <div className="text-[11px] font-medium text-slate-500">{t.kpiSteelWt}</div>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className={`text-xl font-bold font-mono ${result.hasRc || result.hasSlab ? 'text-[#C2410C]' : 'text-slate-300'}`}>
              {result.hasRc || result.hasSlab ? formatNum(result.totalSteelWeightKgAll, 1) : '0.0'}
            </span>
            <span className="text-xs text-slate-500">kg</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {result.hasRc || result.hasSlab
              ? `${formatNum(result.totalSteelWeightTonAll, 3)} ton · ${t.wasteHint} ${formatNum(result.totalSteelWeightKgAll * 1.05, 1)} kg`
              : t.noSteel}
          </div>
        </div>

        {/* 5. Steel Volume & Ratio */}
        <div className="p-4 col-span-2 md:col-span-1">
          <div className="text-[11px] font-medium text-slate-500">{t.kpiSteelVol}</div>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className={`text-xl font-bold font-mono ${result.hasRc || result.hasSlab ? 'text-[#0F766E]' : 'text-slate-300'}`}>
              {result.hasRc || result.hasSlab ? formatNum(result.totalSteelVolumeCm3 * qty, 0) : '0'}
            </span>
            <span className="text-xs text-slate-500">cm³</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {result.hasRc
              ? `${formatNum(result.steelRatioKgPerM3, 1)} kg/m³ · ρ=${formatNum(result.minRhoDirection, 4)}`
              : result.hasSlab ? t.slabSteelNote : t.noSteel}
          </div>
        </div>
      </div>
    </section>
  );
}

export function DetailedCalculations({
  input,
  result,
  lang,
  onLevelOverride,
  onLevelReset,
  onResetAllLevels,
}: DetailedCalculationsProps) {
  const t = TEXT[lang];
  const code = DESIGN_CODES[input.designCode];
  const qty = Math.max(1, input.quantity || 1);
  const hasAnyManualLevel = result.surfaceLevels.some((lvl) => Boolean(lvl.isManual));

  return (
    <section className="space-y-4">
      <div className="bg-white border border-[#D4DCE6] rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <h2 className="text-sm font-bold text-slate-900">{t.quantitiesTitle}</h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {t.showingFor} <strong className="text-slate-800">{qty > 1 ? `${qty} × ${input.name || 'F1'}` : t.oneFooting}</strong>
          </span>
        </div>

        {/* Concrete Quantities Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-slate-500 text-[11px] bg-white">
                <th className="text-start font-semibold py-2.5 px-4">{t.itemCol}</th>
                <th className="text-start font-semibold py-2.5 px-3">{t.dimsCol}</th>
                <th className="text-start font-semibold py-2.5 px-3">{t.areaCol}</th>
                <th className="text-start font-semibold py-2.5 px-3">{t.thickCol}</th>
                <th className="text-start font-semibold py-2.5 px-3">{t.unitVolCol}</th>
                <th className="text-start font-semibold py-2.5 px-4">{`${t.totalCol} (×${qty})`}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {result.hasPc && (
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">
                    {code.id === 'ECP203' ? t.kpiPc : t.kpiBlinding}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700" dir="ltr">
                    {`${formatNum(result.pcLength, 2)} × ${formatNum(result.pcWidth, 2)}`}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    {formatNum(result.pcArea, 2)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    {formatNum(result.pcThickness * 100, 1)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {formatNum(result.pcVolume, 3)}
                  </td>
                  <td className="py-2.5 px-4 font-mono font-bold tabular-nums text-slate-900">
                    {`${formatNum(result.totalPcVolumeAll, 3)} m³`}
                  </td>
                </tr>
              )}
              {result.hasRc && (
                <tr>
                  <td className="py-2.5 px-4 font-medium text-[#1D4ED8]">{t.kpiRc}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700" dir="ltr">
                    {`${formatNum(result.rcLength, 2)} × ${formatNum(result.rcWidth, 2)}`}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    {formatNum(result.rcArea, 2)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    {formatNum(result.rcThickness * 100, 1)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {formatNum(result.rcVolume, 3)}
                  </td>
                  <td className="py-2.5 px-4 font-mono font-bold tabular-nums text-[#1D4ED8]">
                    {`${formatNum(result.totalRcVolumeAll, 3)} m³`}
                  </td>
                </tr>
              )}
              {result.hasSlab && (
                <tr>
                  <td className="py-2.5 px-4 font-medium text-[#6D28D9]">{t.kpiSlab}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700" dir="ltr">
                    {`${formatNum(result.slabLength, 2)} × ${formatNum(result.slabWidth, 2)}`}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    {formatNum(result.slabArea, 2)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    {formatNum(result.slabThickness * 100, 1)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {formatNum(result.slabVolume, 3)}
                  </td>
                  <td className="py-2.5 px-4 font-mono font-bold tabular-nums text-[#6D28D9]">
                    {`${formatNum(result.slabVolumeAll, 3)} m³`}
                  </td>
                </tr>
              )}
              <tr className="bg-[#F8FAFC] font-bold">
                <td className="py-2.5 px-4 text-slate-900" colSpan={4}>{t.totalConcrete}</td>
                <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                  {formatNum(result.totalConcretePerFooting, 3)}
                </td>
                <td className="py-2.5 px-4 font-mono tabular-nums text-slate-900">
                  {`${formatNum(result.totalConcreteAll, 3)} m³`}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Soil Replacement Layers Table */}
        {result.hasReplacement && (
          <div className="border-t border-[#E2E8F0]">
            <div className="px-4 py-2.5 bg-[#FFFBEB]/60 border-b border-[#FDE68A]/70 text-xs font-bold text-[#92400E]">
              {t.replacementTableTitle}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-slate-500 text-[11px]">
                    <th className="text-start font-semibold py-2 px-4">#</th>
                    <th className="text-start font-semibold py-2 px-3">{t.layerName}</th>
                    <th className="text-start font-semibold py-2 px-3">{t.layerMaterial}</th>
                    <th className="text-start font-semibold py-2 px-3">{t.dimsCol}</th>
                    <th className="text-start font-semibold py-2 px-3">{t.thickCol}</th>
                    <th className="text-start font-semibold py-2 px-3">{t.unitVolCol}</th>
                    <th className="text-start font-semibold py-2 px-4">{`${t.totalCol} (×${qty})`}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {result.replacementLayers.map((layer, idx) => (
                    <tr key={layer.id}>
                      <td className="py-2 px-4 font-mono font-semibold text-[#B45309]">L{idx + 1}</td>
                      <td className="py-2 px-3 text-slate-900 font-medium" dir="auto">{layer.name}</td>
                      <td className="py-2 px-3 text-slate-600">{materialLabel(layer.material, lang)}</td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-700" dir="ltr">
                        {`${formatNum(layer.length, 2)} × ${formatNum(layer.width, 2)}`}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                        {formatNum(layer.thickness * 100, 1)}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-900">
                        {formatNum(layer.volume, 3)}
                      </td>
                      <td className="py-2 px-4 font-mono font-bold tabular-nums text-[#B45309]">
                        {`${formatNum(layer.volumeAll, 3)} m³`}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#FFFBEB]/40 font-bold">
                    <td className="py-2 px-4 text-[#92400E]" colSpan={4}>{t.totalRepVol}</td>
                    <td className="py-2 px-3 font-mono tabular-nums text-[#92400E]">
                      {`${formatNum(result.totalReplacementThickness * 100, 1)} cm`}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-[#92400E]">
                      {formatNum(result.totalReplacementVolume, 3)}
                    </td>
                    <td className="py-2 px-4 font-mono tabular-nums text-[#92400E]">
                      {`${formatNum(result.totalReplacementVolumeAll, 3)} m³`}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Rebar Table */}
        {(result.hasRc || result.hasSlab) && (
          <div className="border-t border-[#E2E8F0]">
            <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-bold text-slate-900">
              {t.rebarTableTitle}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-slate-500 text-[11px]">
                    <th className="text-start font-semibold py-2 px-4">{t.dirCol}</th>
                    <th className="text-start font-semibold py-2 px-3">{t.specCol}</th>
                    <th className="text-start font-semibold py-2 px-3">{t.barLenCol}</th>
                    <th className="text-start font-semibold py-2 px-3">{t.totLenCol}</th>
                    <th className="text-start font-semibold py-2 px-3">{t.volCm3Col}</th>
                    <th className="text-start font-semibold py-2 px-4">{t.wtKgCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {result.hasRc && [result.mainRebar, result.secondaryRebar].map((bar, idx) => (
                    <tr key={bar.label}>
                      <td className={`py-2 px-4 font-medium ${idx === 0 ? 'text-[#C2410C]' : 'text-[#0F766E]'}`}>
                        {bar.label}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-800" dir="ltr">
                        {`${bar.barCount} Φ${bar.diameter} @ ${formatNum(bar.spacingCm, 1)}cm`}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                        {formatNum(bar.singleBarLength, 2)}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                        {formatNum(bar.totalLength, 2)}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                        {formatNum(bar.volumeCm3, 0)}
                      </td>
                      <td className="py-2 px-4 font-mono font-bold tabular-nums text-slate-900">
                        {formatNum(bar.weightKg, 2)}
                      </td>
                    </tr>
                  ))}
                  {result.hasSlab && (
                    <tr>
                      <td className="py-2 px-4 font-medium text-[#6D28D9]">{t.slabSteelNote}</td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-800" dir="ltr">
                        {`${result.slabBarsPerMeter} Φ${result.slabRebarDiameter}/m (${result.slabDoubleMesh ? 'T&B' : 'Bot'})`}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-500">—</td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-500">—</td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                        {formatNum(result.slabSteelVolumeCm3, 0)}
                      </td>
                      <td className="py-2 px-4 font-mono font-bold tabular-nums text-[#6D28D9]">
                        {formatNum(result.slabSteelWeightKg, 2)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Surface & Layer Elevations (Benchmark) Table */}
        {result.hasLevels && (
          <div className="border-t border-[#E2E8F0]">
            <div className="px-4 py-2.5 bg-teal-50/70 border-b border-teal-200/70 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#0F766E] flex items-center gap-1.5">
                  <Triangle className="w-3 h-3 rotate-180 fill-current" />
                  {t.levelsTableTitle}
                </span>
                <span className="text-[11px] text-teal-800/80">{t.levelsManualHint}</span>
              </div>
              {hasAnyManualLevel && onResetAllLevels && (
                <button
                  type="button"
                  onClick={onResetAllLevels}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#0F766E] bg-white hover:bg-teal-50 border border-teal-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  {t.resetLevelsBtn}
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-slate-500 text-[11px]">
                    <th className="text-start font-semibold py-2 px-4">{t.surfaceCol}</th>
                    <th className="text-start font-semibold py-2 px-3">{t.elevationCol}</th>
                    <th className="text-start font-semibold py-2 px-3">{t.depthFromBmCol}</th>
                    <th className="text-start font-semibold py-2 px-4">{t.levelModeCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {result.surfaceLevels.map((lvl) => (
                    <tr
                      key={lvl.id}
                      className={
                        lvl.isManual
                          ? 'bg-amber-50/40'
                          : lvl.kind === 'benchmark'
                            ? 'bg-teal-50/40 font-semibold'
                            : ''
                      }
                    >
                      <td className="py-2 px-4 text-slate-800" dir="auto">{lvl.label}</td>
                      <td className="py-1.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <SmartNumberInput
                            value={Number(lvl.elevation.toFixed(3))}
                            onChange={(v) => onLevelOverride?.(lvl.id, v)}
                            ariaLabel={`${lvl.label} (${t.elevationCol})`}
                            disabled={!onLevelOverride}
                            className={`w-28 h-8 px-2 text-xs font-mono font-bold tabular-nums rounded-md border focus:outline-none ${
                              lvl.isManual
                                ? 'bg-amber-50 border-amber-400 text-amber-900 focus:border-amber-600 focus:bg-white'
                                : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F766E] focus:border-[#0F766E] focus:bg-white'
                            }`}
                          />
                          <span className="text-[11px] font-mono text-slate-500" dir="ltr">
                            {formatElevation(lvl.elevation)}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-600" dir="ltr">
                        {formatElevation(lvl.offsetFromBm)}
                      </td>
                      <td className="py-2 px-4">
                        {lvl.isManual ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-amber-700 whitespace-nowrap">
                              {t.levelManualTag}
                            </span>
                            {onLevelReset && (
                              <button
                                type="button"
                                onClick={() => onLevelReset(lvl.id)}
                                title={t.levelAutoTag}
                                aria-label={`${t.levelAutoTag} - ${lvl.label}`}
                                className="inline-flex items-center justify-center w-6 h-6 text-slate-500 hover:text-[#0F766E] hover:bg-white border border-transparent hover:border-slate-300 rounded transition-colors cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 whitespace-nowrap">
                            {t.levelAutoTag}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Checks & Code Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#D4DCE6] rounded-lg p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-slate-900">{`${t.checksTitle} ${code.shortName}`}</h3>
          <div className="divide-y divide-[#F1F5F9]">
            {result.checks.map((chk) => (
              <div key={chk.id} className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0 text-xs">
                {chk.status === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : chk.status === 'warning' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-slate-800">{chk.label}</div>
                  <div className="text-slate-600 mt-0.5">{chk.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#D4DCE6] rounded-lg p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-[#1D4ED8]" />
            {`${t.codeNotesTitle} ${code.shortName}`}
          </h3>
          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc list-inside">
            {code.notes[lang].map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
          <div className="pt-2 border-t border-[#F1F5F9] font-mono text-[11px] text-slate-500" dir="ltr">
            {code.hookFormulaNote}
          </div>
        </div>
      </div>
    </section>
  );
}
