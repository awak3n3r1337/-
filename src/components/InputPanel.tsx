import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Columns3,
  Layers,
  LayoutGrid,
  Plus,
  RotateCcw,
  Ruler,
  Scale,
  Square,
  Trash2,
  Triangle,
  Wrench,
} from 'lucide-react';
import {
  FootingInput,
  FootingResult,
  RebarSpec,
  ReplacementLayer,
  ReplacementMaterial,
  STANDARD_REBAR_DIAMETERS,
} from '../types/footing';
import { DESIGN_CODES } from '../config/designCodes';
import { createReplacementLayer, formatNum } from '../utils/calculations';
import { AppLang, TEXT } from '../utils/i18n';
import { SmartNumberInput } from './SmartNumberInput';

interface InputPanelProps {
  input: FootingInput;
  result: FootingResult;
  lang: AppLang;
  onChange: (next: FootingInput) => void;
  onReset: () => void;
}

type WorkstationTab = 'geometry' | 'rebar' | 'replacement';

const inputCls =
  'w-full h-9 px-2.5 text-sm bg-white border border-[#CBD5E1] rounded-md text-slate-900 tabular-nums focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 transition-colors disabled:bg-slate-50 disabled:text-slate-600 disabled:border-slate-200 disabled:cursor-not-allowed';
const selectCls =
  'w-full h-9 px-2 text-xs bg-white border border-[#CBD5E1] rounded-md text-slate-900 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 transition-colors cursor-pointer disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed';
const labelCls = 'block text-[11px] font-medium text-slate-600 mb-1';

export function InputPanel({ input, result, lang, onChange, onReset }: InputPanelProps) {
  const [tab, setTab] = useState<WorkstationTab>('geometry');
  const t = TEXT[lang];
  const code = DESIGN_CODES[input.designCode];

  const hasPc = input.includePc !== false;
  const hasRc = input.includeRc !== false;
  const hasCol = hasRc && input.includeColumn !== false;
  const hasSlab = Boolean(input.includeSlab);
  const hasRep = Boolean(input.includeReplacement);
  const isAuto = Boolean(input.autoDesignByWeight);

  const patch = (partial: Partial<FootingInput>) => onChange({ ...input, ...partial });

  const patchRebar = (key: 'mainRebar' | 'secondaryRebar', partial: Partial<RebarSpec>) => {
    patch({ [key]: { ...input[key], ...partial } });
  };

  const togglePc = () => {
    const next = !hasPc;
    if (!next && !hasRc) {
      patch({ includePc: false, includeRc: true });
    } else {
      patch({ includePc: next });
    }
  };

  const toggleRc = () => {
    const next = !hasRc;
    if (!next) {
      patch({ includeRc: false, includeColumn: false, includePc: true });
      if (tab === 'rebar') setTab('geometry');
    } else {
      patch({ includeRc: true });
    }
  };

  const toggleCol = () => {
    if (!hasRc) return;
    patch({ includeColumn: !hasCol });
  };

  const toggleSlab = () => {
    patch({ includeSlab: !hasSlab });
  };

  const toggleRep = () => {
    const next = !hasRep;
    if (next && input.replacementLayers.length === 0) {
      patch({ includeReplacement: true, replacementLayers: [createReplacementLayer(0)] });
    } else {
      patch({ includeReplacement: next });
    }
  };

  const addLayer = () => {
    const layers = [...input.replacementLayers, createReplacementLayer(input.replacementLayers.length)];
    patch({ includeReplacement: true, replacementLayers: layers });
  };

  const updateLayer = (id: string, partial: Partial<ReplacementLayer>) => {
    patch({
      replacementLayers: input.replacementLayers.map((l) => (l.id === id ? { ...l, ...partial } : l)),
    });
  };

  const removeLayer = (id: string) => {
    const next = input.replacementLayers.filter((l) => l.id !== id);
    patch({
      replacementLayers: next,
      includeReplacement: next.length > 0 ? input.includeReplacement : false,
    });
  };

  const setReplacementCount = (rawCount: number) => {
    const count = Math.max(0, Math.min(10, Math.round(rawCount)));
    if (count === 0) {
      patch({ includeReplacement: false });
      return;
    }
    const current = input.replacementLayers;
    let nextLayers = current;
    if (count > current.length) {
      nextLayers = [...current];
      for (let i = current.length; i < count; i++) {
        nextLayers.push(createReplacementLayer(i));
      }
    } else if (count < current.length) {
      nextLayers = current.slice(0, count);
    }
    patch({ includeReplacement: true, replacementLayers: nextLayers });
  };

  const errCount = result.checks.filter((c) => c.status === 'error').length;
  const warnCount = result.checks.filter((c) => c.status === 'warning').length;

  return (
    <section
      id="studio"
      className="bg-white border border-[#D4DCE6] rounded-lg overflow-hidden"
    >
      {/* Row 0: Toggleable Auto-Design from Weight Control Bar */}
      <div
        className={`px-4 py-3 border-b transition-colors ${
          isAuto ? 'bg-[#EFF6FF] border-[#BFDBFE]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Scale className={`w-4 h-4 mt-0.5 shrink-0 ${isAuto ? 'text-[#1D4ED8]' : 'text-slate-500'}`} />
            <div>
              <div className="text-xs font-bold text-slate-900">{t.autoDesignLabel}</div>
              <div className="text-[11px] text-slate-600 mt-0.5">{t.autoDesignHint}</div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isAuto}
            onClick={() => patch({ autoDesignByWeight: !isAuto })}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isAuto
                ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                : 'bg-white border-[#CBD5E1] text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${isAuto ? 'bg-white' : 'bg-slate-300'}`}
            />
            {isAuto ? t.autoOn : t.autoOff}
          </button>
        </div>

        {/* Expanded Weight Input Bar when Auto-Design is Active */}
        {isAuto && (
          <div className="mt-3 pt-3 border-t border-[#BFDBFE]/80 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#1E3A8A] mb-1">
                  {t.weightInputLabel}
                </label>
                <div className="flex gap-1.5">
                  <SmartNumberInput
                    value={input.columnLoad}
                    min={0.5}
                    onChange={(v) => patch({ columnLoad: v })}
                    className="w-full h-9 px-2.5 text-sm font-bold bg-white border border-[#93C5FD] rounded-md text-[#0C1322] tabular-nums focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                  <select
                    value={input.loadUnit}
                    onChange={(e) => patch({ loadUnit: e.target.value as FootingInput['loadUnit'] })}
                    className="w-20 h-9 px-2 text-xs font-semibold bg-white border border-[#93C5FD] rounded-md text-slate-900 cursor-pointer"
                  >
                    <option value="ton">ton</option>
                    <option value="kN">kN</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#1E3A8A] mb-1">
                  {t.loadNatureLabel}
                </label>
                <select
                  value={input.isEquipmentLoad !== false ? 'equipment' : 'static'}
                  onChange={(e) => patch({ isEquipmentLoad: e.target.value === 'equipment' })}
                  className="w-full h-9 px-2 text-xs bg-white border border-[#93C5FD] rounded-md text-slate-900 cursor-pointer"
                >
                  <option value="equipment">{t.natureEquipment}</option>
                  <option value="static">{t.natureStatic}</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#1E3A8A] mb-1">
                  {t.soilBearing}
                </label>
                <div className="flex gap-1.5">
                  <SmartNumberInput
                    value={input.soilBearing}
                    min={1}
                    onChange={(v) => patch({ soilBearing: v })}
                    className="w-full h-9 px-2.5 text-sm bg-white border border-[#93C5FD] rounded-md text-slate-900 tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                  />
                  <select
                    value={input.soilUnit}
                    onChange={(e) => patch({ soilUnit: e.target.value as FootingInput['soilUnit'] })}
                    className="w-24 h-9 px-1.5 text-xs bg-white border border-[#93C5FD] rounded-md text-slate-900 cursor-pointer"
                  >
                    <option value="kN/m2">kN/m²</option>
                    <option value="kg/cm2">kg/cm²</option>
                    <option value="t/m2">t/m²</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#1E3A8A] mb-1">
                  {t.loadTypeLabel}
                </label>
                <select
                  value={input.loadType}
                  onChange={(e) => patch({ loadType: e.target.value as FootingInput['loadType'] })}
                  className="w-full h-9 px-2 text-xs bg-white border border-[#93C5FD] rounded-md text-slate-900 cursor-pointer"
                >
                  <option value="working">{t.working}</option>
                  <option value="ultimate">{t.ultimate}</option>
                </select>
              </div>
            </div>

            {/* Live auto-computed summary line */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#1E3A8A] font-mono tabular-nums" dir="ltr">
              <span className="font-sans font-semibold">{`${t.autoSummaryTitle} (${code.shortName}):`}</span>
              {result.hasPc && (
                <span>{`PC ${formatNum(result.pcLength, 2)}×${formatNum(result.pcWidth, 2)}×${formatNum(result.pcThickness * 100, 0)}cm`}</span>
              )}
              {result.hasRc && (
                <span>{`RC ${formatNum(result.rcLength, 2)}×${formatNum(result.rcWidth, 2)}×${formatNum(result.rcThickness * 100, 0)}cm`}</span>
              )}
              {result.hasColumn && (
                <span>{`Col ${formatNum(result.colLength, 2)}×${formatNum(result.colWidth, 2)}m`}</span>
              )}
              {result.hasSlab && (
                <span>{`Slab ${formatNum(result.slabLength, 2)}×${formatNum(result.slabWidth, 2)}×${formatNum(result.slabThickness * 100, 0)}cm`}</span>
              )}
              {result.hasRc && (
                <span className="text-[#C2410C] font-semibold">
                  {`${result.effectiveMainSpec.barsPerMeter}Φ${result.effectiveMainSpec.diameter}/m · ${formatNum(result.totalSteelWeightKg, 1)} kg`}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Row 1: Structural Layer Toggles Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-[#E2E8F0]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500 me-1 whitespace-nowrap">
            {t.elementsTitle}
          </span>

          <button
            type="button"
            onClick={toggleSlab}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              hasSlab
                ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                : 'border-[#CBD5E1] bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            {t.elemSlab}
          </button>

          <button
            type="button"
            onClick={toggleCol}
            disabled={!hasRc}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              !hasRc
                ? 'border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed'
                : hasCol
                  ? 'border-[#0C1322] bg-[#0C1322] text-white cursor-pointer'
                  : 'border-[#CBD5E1] bg-white text-slate-600 hover:bg-slate-50 cursor-pointer'
            }`}
          >
            <Columns3 className="w-3.5 h-3.5" />
            {t.elemCol}
          </button>

          <button
            type="button"
            onClick={toggleRc}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              hasRc
                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                : 'border-[#CBD5E1] bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Square className="w-3.5 h-3.5" />
            {t.elemRc}
          </button>

          <button
            type="button"
            onClick={togglePc}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              hasPc
                ? 'border-slate-600 bg-slate-700 text-white'
                : 'border-[#CBD5E1] bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Square className="w-3.5 h-3.5" />
            {code.id === 'ECP203' ? t.elemPc : t.elemBlinding}
          </button>

          <button
            type="button"
            onClick={toggleRep}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              hasRep
                ? 'border-[#B45309] bg-[#B45309] text-white'
                : 'border-[#CBD5E1] bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {t.elemReplacement}
            {hasRep && input.replacementLayers.length > 0 && (
              <span className="font-mono text-[10px] opacity-90">({input.replacementLayers.length})</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => patch({ showLevels: input.showLevels === false })}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              input.showLevels !== false
                ? 'border-[#0F766E] bg-[#0F766E] text-white'
                : 'border-[#CBD5E1] bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Triangle className="w-3 h-3 rotate-180 fill-current" />
            {t.elemLevels}
          </button>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {t.reset}
        </button>
      </div>

      {/* Row 2: Tab Bar + Mode Switch + Compliance Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-1 -mb-px">
          <button
            type="button"
            onClick={() => setTab('geometry')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'geometry'
                ? 'border-[#1D4ED8] text-[#1D4ED8]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            {t.tabGeometry}
          </button>

          <button
            type="button"
            onClick={() => setTab('rebar')}
            disabled={!hasRc && !hasSlab}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              !hasRc && !hasSlab
                ? 'border-transparent text-slate-300 cursor-not-allowed'
                : tab === 'rebar'
                  ? 'border-[#C2410C] text-[#C2410C] cursor-pointer'
                  : 'border-transparent text-slate-600 hover:text-slate-900 cursor-pointer'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            {t.tabRebar}
          </button>

          <button
            type="button"
            onClick={() => setTab('replacement')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'replacement'
                ? 'border-[#B45309] text-[#B45309]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {t.tabReplacement}
            {hasRep && (
              <span className="font-mono text-[11px] tabular-nums opacity-80">
                [{result.replacementLayers.length}]
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 py-1.5">
          {tab === 'geometry' && !isAuto && (
            <div className="inline-flex p-0.5 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => patch({ mode: 'direct' })}
                className={`px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors whitespace-nowrap ${
                  input.mode === 'direct' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.modeDirect}
              </button>
              <button
                type="button"
                onClick={() => patch({ mode: 'design' })}
                className={`px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors whitespace-nowrap ${
                  input.mode === 'design' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.modeDesign}
              </button>
            </div>
          )}

          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap">
            {errCount > 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                <span className="text-red-700 tabular-nums">{`${errCount} ${t.errorsLabel}`}</span>
              </>
            ) : warnCount > 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-amber-700 tabular-nums">{`${warnCount} ${t.warnsLabel}`}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">{`${t.okLabel} ${code.shortName}`}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tab Body */}
      <div className="p-4">
        {/* === TAB 1: GEOMETRY & LOAD === */}
        {tab === 'geometry' && (
          <div className="space-y-4">
            {!isAuto && input.mode === 'design' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <label className={labelCls}>{t.loadLabel}</label>
                  <SmartNumberInput
                    value={input.columnLoad}
                    min={1}
                    onChange={(v) => patch({ columnLoad: v })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t.loadTypeLabel}</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={input.loadType}
                      onChange={(e) => patch({ loadType: e.target.value as FootingInput['loadType'] })}
                      className={selectCls}
                    >
                      <option value="working">{t.working}</option>
                      <option value="ultimate">{t.ultimate}</option>
                    </select>
                    <select
                      value={input.loadUnit}
                      onChange={(e) => patch({ loadUnit: e.target.value as FootingInput['loadUnit'] })}
                      className={selectCls}
                    >
                      <option value="kN">kN</option>
                      <option value="ton">ton</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className={labelCls}>{t.soilBearing}</label>
                  <SmartNumberInput
                    value={input.soilBearing}
                    min={1}
                    onChange={(v) => patch({ soilBearing: v })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t.soilUnit}</label>
                  <select
                    value={input.soilUnit}
                    onChange={(e) => patch({ soilUnit: e.target.value as FootingInput['soilUnit'] })}
                    className={selectCls}
                  >
                    <option value="kN/m2">kN/m²</option>
                    <option value="kg/cm2">kg/cm²</option>
                    <option value="t/m2">t/m²</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {/* PC Dimensions */}
              {hasPc && (isAuto || input.mode === 'direct') && (
                <>
                  <div>
                    <label className={labelCls}>{code.id === 'ECP203' ? t.pcLen : t.blindLen}</label>
                    <SmartNumberInput
                      value={isAuto ? +result.pcLength.toFixed(2) : input.pcLength}
                      disabled={isAuto}
                      min={0.2}
                      onChange={(v) => patch({ pcLength: v })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{code.id === 'ECP203' ? t.pcWid : t.blindWid}</label>
                    <SmartNumberInput
                      value={isAuto ? +result.pcWidth.toFixed(2) : input.pcWidth}
                      disabled={isAuto}
                      min={0.2}
                      onChange={(v) => patch({ pcWidth: v })}
                      className={inputCls}
                    />
                  </div>
                </>
              )}

              {/* PC Thickness & Offset */}
              {hasPc && (
                <div>
                  <label className={labelCls}>{code.id === 'ECP203' ? t.pcThick : t.blindThick} (m)</label>
                  <SmartNumberInput
                    value={isAuto ? +result.pcThickness.toFixed(2) : input.pcThickness}
                    disabled={isAuto}
                    min={0.05}
                    onChange={(v) => patch({ pcThickness: v })}
                    className={inputCls}
                  />
                </div>
              )}

              {hasPc && hasRc && (
                <div>
                  <label className={labelCls}>{t.offsetSide} (m)</label>
                  <SmartNumberInput
                    value={isAuto ? +result.offsetX.toFixed(2) : input.pcOffset}
                    disabled={isAuto}
                    min={0}
                    onChange={(v) => patch({ pcOffset: v })}
                    className={inputCls}
                  />
                </div>
              )}

              {/* RC Dimensions */}
              {hasRc && (isAuto || !hasPc || !input.autoRcFromOffset) && (isAuto || input.mode === 'direct') && (
                <>
                  <div>
                    <label className={labelCls}>{t.rcLen}</label>
                    <SmartNumberInput
                      value={isAuto ? +result.rcLength.toFixed(2) : input.rcLength}
                      disabled={isAuto}
                      min={0.2}
                      onChange={(v) => patch({ rcLength: v })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t.rcWid}</label>
                    <SmartNumberInput
                      value={isAuto ? +result.rcWidth.toFixed(2) : input.rcWidth}
                      disabled={isAuto}
                      min={0.2}
                      onChange={(v) => patch({ rcWidth: v })}
                      className={inputCls}
                    />
                  </div>
                </>
              )}

              {/* RC Thickness */}
              {hasRc && (
                <div>
                  <label className={labelCls}>{t.rcThick} (m)</label>
                  <SmartNumberInput
                    value={isAuto ? +result.rcThickness.toFixed(2) : input.rcThickness}
                    disabled={isAuto}
                    min={0.15}
                    onChange={(v) => patch({ rcThickness: v })}
                    className={inputCls}
                  />
                </div>
              )}

              {/* Column */}
              {hasCol && (
                <>
                  <div>
                    <label className={labelCls}>{t.colLen} (m)</label>
                    <SmartNumberInput
                      value={isAuto ? +result.colLength.toFixed(2) : input.colLength}
                      disabled={isAuto}
                      min={0.15}
                      onChange={(v) => patch({ colLength: v })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t.colWid} (m)</label>
                    <SmartNumberInput
                      value={isAuto ? +result.colWidth.toFixed(2) : input.colWidth}
                      disabled={isAuto}
                      min={0.15}
                      onChange={(v) => patch({ colWidth: v })}
                      className={inputCls}
                    />
                  </div>
                </>
              )}

              {/* Top Slab / Roof */}
              {hasSlab && (
                <>
                  <div>
                    <label className={labelCls}>{t.slabLen}</label>
                    <SmartNumberInput
                      value={isAuto ? +result.slabLength.toFixed(2) : input.slabLength}
                      disabled={isAuto}
                      min={0.5}
                      onChange={(v) => patch({ slabLength: v })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t.slabWid}</label>
                    <SmartNumberInput
                      value={isAuto ? +result.slabWidth.toFixed(2) : input.slabWidth}
                      disabled={isAuto}
                      min={0.5}
                      onChange={(v) => patch({ slabWidth: v })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t.slabThick}</label>
                    <SmartNumberInput
                      value={isAuto ? +result.slabThickness.toFixed(2) : input.slabThickness}
                      disabled={isAuto}
                      min={0.1}
                      onChange={(v) => patch({ slabThickness: v })}
                      className={inputCls}
                    />
                  </div>
                </>
              )}

              {/* Direct Soil Replacement Thickness Input (first/single layer) */}
              {hasRep && input.replacementLayers.length === 1 && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#B45309] mb-1">
                    {t.repSingleThick}
                  </label>
                  <SmartNumberInput
                    value={input.replacementLayers[0].thickness}
                    min={0.05}
                    max={5}
                    onChange={(v) => updateLayer(input.replacementLayers[0].id, { thickness: v })}
                    className="w-full h-9 px-2.5 text-sm bg-white border border-[#F59E0B] rounded-md text-slate-900 tabular-nums focus:outline-none focus:border-[#B45309] focus:ring-2 focus:ring-[#B45309]/15 transition-colors"
                  />
                </div>
              )}
            </div>

            {/* Always-visible Soil Replacement Layer Count Control on main view */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-md">
              <div className="flex flex-wrap items-center gap-2.5">
                <Layers className="w-4 h-4 text-[#B45309] shrink-0" />
                <span className="text-xs font-bold text-[#92400E] whitespace-nowrap">
                  {t.repCountLabel}
                </span>
                <div className="inline-flex p-0.5 bg-white border border-[#FCD34D] rounded-md">
                  {[0, 1, 2, 3, 4, 5].map((n) => {
                    const activeCount = hasRep ? input.replacementLayers.length : 0;
                    const active = activeCount === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setReplacementCount(n)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                          active
                            ? 'bg-[#B45309] text-white'
                            : 'text-[#78350F] hover:bg-[#FEF3C7]'
                        }`}
                      >
                        {n === 0 ? t.repCountNone : n}
                      </button>
                    );
                  })}
                </div>
                <SmartNumberInput
                  value={hasRep ? input.replacementLayers.length : 0}
                  min={0}
                  max={10}
                  integer
                  ariaLabel={t.repCountLabel}
                  onChange={(v) => setReplacementCount(v)}
                  className="w-14 h-8 px-2 text-xs font-mono font-bold text-center bg-white border border-[#FCD34D] rounded-md text-[#78350F] tabular-nums focus:outline-none focus:border-[#B45309]"
                />
              </div>

              {hasRep && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-mono font-semibold text-[#92400E] tabular-nums" dir="ltr">
                    {`${result.replacementLayers.length}L · ${formatNum(result.totalReplacementThickness * 100, 0)} cm · ${formatNum(result.totalReplacementVolume, 2)} m³`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('replacement')}
                    className="px-2.5 py-1 text-[11px] font-semibold text-[#92400E] bg-white border border-[#FCD34D] rounded hover:bg-[#FEF3C7] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.repEditLayers}
                  </button>
                </div>
              )}
            </div>

            {/* Benchmark / Level (الشيرب / المنسوب) Inputs */}
            {input.showLevels !== false && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-teal-50/70 border border-teal-200 rounded-md">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F766E] whitespace-nowrap">
                    <Triangle className="w-3 h-3 rotate-180 fill-current" />
                    {t.elemLevels}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-medium text-teal-900 whitespace-nowrap">
                      {t.bmLevelLabel}
                    </label>
                    <SmartNumberInput
                      value={input.benchmarkLevel}
                      onChange={(v) => patch({ benchmarkLevel: v })}
                      className="w-20 h-8 px-2 text-xs font-mono font-semibold bg-white border border-teal-300 rounded text-slate-900 tabular-nums focus:outline-none focus:border-[#0F766E]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-medium text-teal-900 whitespace-nowrap">
                      {t.topFootingLevelLabel}
                    </label>
                    <SmartNumberInput
                      value={input.footingTopOffset}
                      onChange={(v) => patch({ footingTopOffset: v })}
                      className="w-20 h-8 px-2 text-xs font-mono font-semibold bg-white border border-teal-300 rounded text-slate-900 tabular-nums focus:outline-none focus:border-[#0F766E]"
                    />
                  </div>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#0F766E] tabular-nums" dir="ltr">
                  {`BM ${result.benchmarkLevel === 0 ? '±0.00' : (result.benchmarkLevel > 0 ? '+' : '') + result.benchmarkLevel.toFixed(2)} → BOT ${((result.surfaceLevels[result.surfaceLevels.length - 1]?.elevation ?? 0) > 0 ? '+' : '')}${(result.surfaceLevels[result.surfaceLevels.length - 1]?.elevation ?? 0).toFixed(2)} m`}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] text-xs text-slate-600">
              {isAuto ? (
                <span className="text-[#1D4ED8] font-medium">{t.autoLockedHint}</span>
              ) : hasPc && hasRc && input.mode === 'direct' ? (
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={input.autoRcFromOffset}
                    onChange={(e) => patch({ autoRcFromOffset: e.target.checked })}
                    className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  {t.autoRcCheck}
                </label>
              ) : (
                <span>{code.summaryLine[lang]}</span>
              )}

              <div className="font-mono text-[11px] text-slate-700 tabular-nums" dir="ltr">
                {result.requiredPcArea !== null && (
                  <span className="me-3 text-[#1D4ED8]">
                    {`${t.reqArea}: ${formatNum(result.requiredPcArea, 2)} m²`}
                  </span>
                )}
                {result.hasPc && `PC: ${formatNum(result.pcLength, 2)}×${formatNum(result.pcWidth, 2)} m`}
                {result.hasPc && result.hasRc && ' · '}
                {result.hasRc && `RC: ${formatNum(result.rcLength, 2)}×${formatNum(result.rcWidth, 2)} m`}
              </div>
            </div>
          </div>
        )}

        {/* === TAB 2: REINFORCEMENT === */}
        {tab === 'rebar' && (hasRc || hasSlab) && (
          <div className="space-y-4">
            {isAuto && (
              <div className="px-3 py-2 bg-[#EFF6FF] rounded-md text-xs text-[#1E3A8A]">
                {t.autoLockedHint} ({code.shortName})
              </div>
            )}

            {hasRc && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(
                    [
                      { key: 'mainRebar', title: t.mainRebar, accent: 'text-[#C2410C]', eff: result.effectiveMainSpec },
                      { key: 'secondaryRebar', title: t.secRebar, accent: 'text-[#0F766E]', eff: result.effectiveSecondarySpec },
                    ] as const
                  ).map(({ key, title, accent, eff }) => {
                    const spec = isAuto ? eff : input[key];
                    return (
                      <div key={key} className="space-y-2.5 pb-3 md:pb-0 md:border-e md:last:border-e-0 md:pe-4 md:last:pe-0 border-[#E2E8F0]">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className={`text-xs font-bold ${accent}`}>{title}</h3>
                          {!isAuto && (
                            <div className="inline-flex p-0.5 bg-slate-100 rounded">
                              <button
                                type="button"
                                onClick={() => patchRebar(key, { countMode: 'per_meter' })}
                                className={`px-2 py-0.5 text-[11px] rounded cursor-pointer ${
                                  spec.countMode === 'per_meter' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                                }`}
                              >
                                {t.perMeter}
                              </button>
                              <button
                                type="button"
                                onClick={() => patchRebar(key, { countMode: 'total_bars' })}
                                className={`px-2 py-0.5 text-[11px] rounded cursor-pointer ${
                                  spec.countMode === 'total_bars' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                                }`}
                              >
                                {t.totalBars}
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className={labelCls}>{t.diameter}</label>
                            <select
                              value={spec.diameter}
                              disabled={isAuto}
                              onChange={(e) => patchRebar(key, { diameter: Number(e.target.value) })}
                              className={selectCls}
                            >
                              {STANDARD_REBAR_DIAMETERS.map((d) => (
                                <option key={d} value={d}>
                                  Φ{d} mm
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>
                              {spec.countMode === 'per_meter' ? t.barsPerMeter : t.totalBarsCount}
                            </label>
                            <SmartNumberInput
                              value={spec.countMode === 'per_meter' ? spec.barsPerMeter : spec.totalBars}
                              disabled={isAuto}
                              min={2}
                              integer={spec.countMode === 'total_bars'}
                              onChange={(v) =>
                                patchRebar(
                                  key,
                                  spec.countMode === 'per_meter' ? { barsPerMeter: v } : { totalBars: v }
                                )
                              }
                              className={inputCls}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#E2E8F0]">
                  <div>
                    <label className={labelCls}>{t.coverLabel} (cm)</label>
                    <SmartNumberInput
                      value={isAuto ? code.defaultCoverCm : input.coverCm}
                      disabled={isAuto}
                      min={2}
                      max={15}
                      onChange={(v) => patch({ coverCm: v })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t.hookShape}</label>
                    <select
                      value={input.hookType}
                      onChange={(e) => patch({ hookType: e.target.value as FootingInput['hookType'] })}
                      className={selectCls}
                    >
                      <option value="both">{t.hookStd}</option>
                      <option value="none">{t.hookNone}</option>
                      <option value="custom">{t.hookCustom}</option>
                    </select>
                  </div>
                  {input.hookType === 'custom' && (
                    <div>
                      <label className={labelCls}>{t.hookCustomLen} (cm)</label>
                      <SmartNumberInput
                        value={input.customHookCm}
                        min={0}
                        onChange={(v) => patch({ customHookCm: v })}
                        className={inputCls}
                      />
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Slab Rebar Controls */}
            {hasSlab && (
              <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                <h3 className="text-xs font-bold text-[#6D28D9]">{t.slabRebarLabel}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={labelCls}>{t.diameter}</label>
                    <select
                      value={isAuto ? result.slabRebarDiameter : input.slabRebarDiameter}
                      disabled={isAuto}
                      onChange={(e) => patch({ slabRebarDiameter: Number(e.target.value) })}
                      className={selectCls}
                    >
                      {[8, 10, 12, 14, 16].map((d) => (
                        <option key={d} value={d}>
                          Φ{d} mm
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>{t.barsPerMeter}</label>
                    <SmartNumberInput
                      value={isAuto ? result.slabBarsPerMeter : input.slabBarsPerMeter}
                      disabled={isAuto}
                      min={5}
                      integer
                      onChange={(v) => patch({ slabBarsPerMeter: v })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t.slabRebarLabel}</label>
                    <select
                      value={(isAuto ? result.slabDoubleMesh : input.slabDoubleMesh) ? 'double' : 'single'}
                      disabled={isAuto}
                      onChange={(e) => patch({ slabDoubleMesh: e.target.value === 'double' })}
                      className={selectCls}
                    >
                      <option value="single">{t.slabMeshSingle}</option>
                      <option value="double">{t.slabMeshDouble}</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* === TAB 3: SOIL REPLACEMENT LAYERS === */}
        {tab === 'replacement' && (
          <div className="space-y-3">
            {/* Explicit Layer Count Selector (0 = none, 1..10 layers) */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-md">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold text-[#92400E] whitespace-nowrap">
                  {t.repCountLabel}
                </span>
                <div className="inline-flex p-0.5 bg-white border border-[#FCD34D] rounded-md">
                  {[0, 1, 2, 3, 4, 5].map((n) => {
                    const activeCount = hasRep ? input.replacementLayers.length : 0;
                    const active = activeCount === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setReplacementCount(n)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                          active
                            ? 'bg-[#B45309] text-white'
                            : 'text-[#78350F] hover:bg-[#FEF3C7]'
                        }`}
                      >
                        {n === 0 ? t.repCountNone : n}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5">
                  <SmartNumberInput
                    value={hasRep ? input.replacementLayers.length : 0}
                    min={0}
                    max={10}
                    integer
                    ariaLabel={t.repCountLabel}
                    onChange={(v) => setReplacementCount(v)}
                    className="w-14 h-8 px-2 text-xs font-mono font-bold text-center bg-white border border-[#FCD34D] rounded-md text-[#78350F] tabular-nums focus:outline-none focus:border-[#B45309]"
                  />
                </div>
              </div>
              <span className="text-[11px] text-[#92400E]/85">{t.repCountHint}</span>
            </div>

            {!hasRep ? (
              <div className="flex flex-wrap items-center justify-between gap-3 py-4 px-4 bg-[#F8FAFC] rounded-md text-xs text-slate-600">
                <span>{t.noReplacementMsg}</span>
                <button
                  type="button"
                  onClick={() => setReplacementCount(1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#B45309] hover:bg-[#92400E] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.addLayer}
                </button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse min-w-[660px]">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-slate-500 text-[11px]">
                        <th className="text-start font-semibold py-2 px-2 w-8">#</th>
                        <th className="text-start font-semibold py-2 px-2">{t.layerName}</th>
                        <th className="text-start font-semibold py-2 px-2 w-44">{t.layerMaterial}</th>
                        <th className="text-start font-semibold py-2 px-2 w-28">{t.layerThickness}</th>
                        <th className="text-start font-semibold py-2 px-2 w-28">{t.layerOffset}</th>
                        <th className="text-start font-semibold py-2 px-2 w-32">{t.layerDims}</th>
                        <th className="text-start font-semibold py-2 px-2 w-24">{t.layerVol}</th>
                        <th className="py-2 px-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {input.replacementLayers.map((layer, index) => {
                        const calc = result.replacementLayers[index];
                        return (
                          <tr key={layer.id} className="hover:bg-[#F8FAFC]/80">
                            <td className="py-2 px-2 font-mono font-semibold text-[#B45309]">L{index + 1}</td>
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                dir="auto"
                                value={layer.name}
                                onChange={(e) => updateLayer(layer.id, { name: e.target.value })}
                                className="w-full h-8 px-2 text-xs bg-white border border-[#CBD5E1] rounded text-slate-900 focus:outline-none focus:border-[#B45309]"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <select
                                value={layer.material}
                                onChange={(e) => updateLayer(layer.id, { material: e.target.value as ReplacementMaterial })}
                                className="w-full h-8 px-2 text-xs bg-white border border-[#CBD5E1] rounded text-slate-900 focus:outline-none focus:border-[#B45309] cursor-pointer"
                              >
                                <option value="sand">{t.matSand}</option>
                                <option value="gravel">{t.matGravel}</option>
                                <option value="crushed_stone">{t.matCrushed}</option>
                                <option value="subbase">{t.matSubbase}</option>
                                <option value="custom">{t.matCustom}</option>
                              </select>
                            </td>
                            <td className="py-2 px-2">
                              <SmartNumberInput
                                value={layer.thickness}
                                min={0.05}
                                max={5}
                                onChange={(v) => updateLayer(layer.id, { thickness: v })}
                                className="w-full h-8 px-2 text-xs bg-white border border-[#CBD5E1] rounded text-slate-900 tabular-nums focus:outline-none focus:border-[#B45309]"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <SmartNumberInput
                                value={layer.offset}
                                min={0}
                                max={5}
                                onChange={(v) => updateLayer(layer.id, { offset: v })}
                                className="w-full h-8 px-2 text-xs bg-white border border-[#CBD5E1] rounded text-slate-900 tabular-nums focus:outline-none focus:border-[#B45309]"
                              />
                            </td>
                            <td className="py-2 px-2 font-mono tabular-nums text-slate-700" dir="ltr">
                              {calc ? `${formatNum(calc.length, 2)}×${formatNum(calc.width, 2)}` : '—'}
                            </td>
                            <td className="py-2 px-2 font-mono font-semibold tabular-nums text-[#B45309]" dir="ltr">
                              {calc ? formatNum(calc.volume, 3) : '—'}
                            </td>
                            <td className="py-2 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => removeLayer(layer.id)}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                                aria-label="Remove layer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Footer: Add button + live totals */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={addLayer}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#B45309] hover:bg-[#92400E] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t.addLayer}
                  </button>

                  <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
                    <div>
                      <span className="text-slate-500 me-1.5">{t.totalRepDepth}:</span>
                      <span className="font-mono font-bold text-[#B45309]">
                        {formatNum(result.totalReplacementThickness * 100, 0)} cm
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 me-1.5">{t.totalRepVol}:</span>
                      <span className="font-mono font-bold text-[#B45309]">
                        {formatNum(result.totalReplacementVolume, 3)} m³
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 me-1.5">{t.totalExcavDepth}:</span>
                      <span className="font-mono font-bold text-slate-900">
                        {formatNum(result.totalFoundationDepth, 2)} m
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
