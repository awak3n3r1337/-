/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Plus, Printer, Smartphone, WifiOff } from 'lucide-react';
import { EngineeringDrawing } from './components/EngineeringDrawing';
import { InputPanel } from './components/InputPanel';
import { InstallAppModal } from './components/InstallAppModal';
import { DetailedCalculations, KpiStrip } from './components/ResultsSummary';
import { SavedSchedule } from './components/SavedSchedule';
import { DESIGN_CODES, DESIGN_CODE_LIST } from './config/designCodes';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { DesignCodeId, FootingInput, SavedFootingEntry } from './types/footing';
import { applyCodeDefaults, calculateFooting, DEFAULT_FOOTING_INPUT, describeElements } from './utils/calculations';

const STORAGE_KEY = 'footing_calculator_schedule_v1';

function loadSavedSchedule(): SavedFootingEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [input, setInput] = useState<FootingInput>(DEFAULT_FOOTING_INPUT);
  const [showAllQuantity, setShowAllQuantity] = useState<boolean>(true);
  const [schedule, setSchedule] = useState<SavedFootingEntry[]>(loadSavedSchedule);
  const [notice, setNotice] = useState<string | null>(null);
  const [installOpen, setInstallOpen] = useState<boolean>(false);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const result = useMemo(() => calculateFooting(input), [input]);
  const activeCode = DESIGN_CODES[input.designCode];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(schedule));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [schedule]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleSelectCode = (codeId: DesignCodeId) => {
    if (codeId === input.designCode) return;
    const next = applyCodeDefaults(input, codeId);
    setInput(next);
    const cfg = DESIGN_CODES[codeId];
    setNotice(`تم التحويل إلى ${cfg.arabicName} (${cfg.shortName}) — ${cfg.summaryLine}`);
  };

  const handleAddToSchedule = () => {
    const cleanName = input.name.trim() || `ق${schedule.length + 1}`;
    const elementsText = describeElements(result.hasPc, result.hasRc, result.hasColumn);
    const entry: SavedFootingEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAt: Date.now(),
      input: {
        ...input,
        name: cleanName,
        includePc: result.hasPc,
        includeRc: result.hasRc,
        includeColumn: result.hasColumn,
        pcLength: result.hasPc ? result.pcLength : input.pcLength,
        pcWidth: result.hasPc ? result.pcWidth : input.pcWidth,
        rcLength: result.hasRc ? result.rcLength : input.rcLength,
        rcWidth: result.hasRc ? result.rcWidth : input.rcWidth,
      },
      summary: {
        designCode: input.designCode,
        elementsText,
        name: cleanName,
        quantity: input.quantity,
        pcLength: result.pcLength,
        pcWidth: result.pcWidth,
        pcThickness: result.pcThickness,
        pcArea: result.pcArea,
        rcLength: result.rcLength,
        rcWidth: result.rcWidth,
        rcThickness: result.rcThickness,
        rcArea: result.rcArea,
        totalPcVolumeAll: result.totalPcVolumeAll,
        totalRcVolumeAll: result.totalRcVolumeAll,
        totalSteelVolumeM3All: result.totalSteelVolumeM3All,
        totalSteelWeightKgAll: result.totalSteelWeightKgAll,
        steelRatioKgPerM3: result.steelRatioKgPerM3,
        mainSpecText: result.hasRc ? `${result.mainRebar.barCount}Φ${result.mainRebar.diameter}` : '-',
        secondarySpecText: result.hasRc ? `${result.secondaryRebar.barCount}Φ${result.secondaryRebar.diameter}` : '-',
      },
    };

    setSchedule((prev) => [...prev, entry]);
    setNotice(`تمت إضافة «${cleanName}» (${elementsText} · ${activeCode.shortName}) إلى جدول الحصر.`);
  };

  const handleLoadEntry = (entry: SavedFootingEntry) => {
    setInput({
      ...DEFAULT_FOOTING_INPUT,
      ...entry.input,
      designCode: entry.input.designCode || 'ECP203',
      includePc: entry.input.includePc !== false,
      includeRc: entry.input.includeRc !== false,
      includeColumn: entry.input.includeColumn !== false,
    });
    setNotice(`تم تحميل بيانات القاعدة «${entry.summary.name}».`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteEntry = (id: string) => {
    setSchedule((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAll = () => {
    setSchedule([]);
    setNotice('تم مسح جميع القواعد من جدول الحصر.');
  };

  const handleReset = () => {
    setInput(applyCodeDefaults(DEFAULT_FOOTING_INPUT, input.designCode));
    setNotice(`تمت إعادة ضبط القيم الافتراضية وفق ${activeCode.shortName}.`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EEF2F6] text-[#0F172A]">
      {/* Dark Graphite Top Bar (strict 3-zone contract) */}
      <header className="sticky top-0 z-30 bg-[#0B1220] text-white border-b border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#calculator-top"
            className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            حاسبة القواعد الهندسية
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300 no-print">
            <a href="#calculator-top" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              الاستوديو
            </a>
            <a href="#drawing-section" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              الرسم الهندسي
            </a>
            <a href="#schedule-section" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              جدول الحصر
            </a>
            {!isInstalled && (
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                className="text-[#93C5FD] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                ملف الكمبيوتر
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-[#0B1220] bg-white hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              طباعة التقرير
            </button>
          </div>
        </div>
      </header>

      {/* Main Drafting Studio Content */}
      <main id="calculator-top" className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 space-y-4 print-full">
        {/* Command Ribbon: Design Code Selector + Footing Name/Qty + Add to Schedule */}
        <section className="bg-white border border-slate-200 rounded-lg px-3.5 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-slate-700 whitespace-nowrap">كود التصميم:</span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto">
              {DESIGN_CODE_LIST.map((code) => {
                const active = input.designCode === code.id;
                return (
                  <button
                    key={code.id}
                    type="button"
                    onClick={() => handleSelectCode(code.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0B1220] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {code.arabicName} · {code.shortName}
                  </button>
                );
              })}
            </div>
            <span className="hidden xl:inline text-[11px] text-slate-500">
              {activeCode.summaryLine}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>الرمز</span>
              <input
                type="text"
                value={input.name}
                onChange={(e) => setInput((prev) => ({ ...prev, name: e.target.value }))}
                className="w-16 px-2 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-md outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>العدد</span>
              <input
                type="number"
                dir="ltr"
                min={1}
                max={500}
                value={input.quantity}
                onChange={(e) =>
                  setInput((prev) => ({
                    ...prev,
                    quantity: Math.max(1, Math.round(parseFloat(e.target.value) || 1)),
                  }))
                }
                className="w-16 px-2 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md outline-none focus:border-[#1D4ED8] tabular-nums"
              />
            </label>
            <button
              type="button"
              onClick={handleAddToSchedule}
              disabled={result.hasGeometryError}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0B1220] hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              إضافة للحصر
            </button>
          </div>
        </section>

        {/* Non-blocking status notice */}
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="px-4 py-2 text-xs font-medium text-[#1E3A8A] bg-[#EFF6FF] border border-[#BFDBFE] rounded-md no-print"
          >
            {notice}
          </div>
        )}

        {/* Mobile-only install trigger */}
        {!isInstalled && (
          <div className="md:hidden no-print">
            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1D4ED8] bg-white border border-[#BFDBFE] rounded-md hover:bg-[#EFF6FF] transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              تحميل ملف الكمبيوتر أو التثبيت على الهاتف
            </button>
          </div>
        )}

        {/* Print Header */}
        <div className="hidden print:block pb-3 border-b border-slate-300">
          <h1 className="text-xl font-bold text-slate-900">
            تقرير حساب القاعدة المنفصلة ({input.name || 'ق1'}) — {activeCode.fullLabel}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            عدد القواعد المتماثلة: {input.quantity} · وضع الحساب:{' '}
            {input.mode === 'design' ? 'تصميم من الحمل' : 'أبعاد مباشرة'}
          </p>
        </div>

        {/* Full-width Studio Layout (No side panel, no login required) */}
        <InputPanel
          input={input}
          result={result}
          onChange={setInput}
          onReset={handleReset}
        />

        <EngineeringDrawing
          input={input}
          result={result}
          onExportSuccess={(fileName) =>
            setNotice(`تم تصدير ملف AutoCAD بنجاح: ${fileName}`)
          }
        />

        <KpiStrip
          input={input}
          result={result}
          showAllQuantity={showAllQuantity}
          onToggleQuantity={setShowAllQuantity}
        />

        {/* Full-Width Below-the-Fold Quantities & Schedule */}
        <DetailedCalculations input={input} result={result} />

        <SavedSchedule
          entries={schedule}
          onLoadEntry={handleLoadEntry}
          onDeleteEntry={handleDeleteEntry}
          onClearAll={handleClearAll}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-6 no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>حاسبة القواعد الهندسية — تعمل مباشرة بدون تسجيل دخول أو اشتراك ({activeCode.shortName})</span>
          <span>التصدير الهندسي بصيغة AutoCAD DXF (مقياس 1:1 بالمتر)</span>
        </div>
      </footer>

      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-300 rounded-md shadow-md no-print"
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          وضع عدم الاتصال — تعمل الحاسبة والبيانات المحفوظة محلياً
        </div>
      )}

      <InstallAppModal
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallClick={install}
      />
    </div>
  );
}
