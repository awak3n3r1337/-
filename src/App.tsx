import { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Download,
  Globe,
  Plus,
  Printer,
  WifiOff,
} from 'lucide-react';
import { DesignCodeId, FootingInput, SavedFootingEntry } from './types/footing';
import { DESIGN_CODE_LIST, DESIGN_CODES } from './config/designCodes';
import {
  applyCodeDefaults,
  calculateFooting,
  DEFAULT_FOOTING_INPUT,
  describeElements,
} from './utils/calculations';
import { AppLang, TEXT } from './utils/i18n';
import { InputPanel } from './components/InputPanel';
import { EngineeringDrawing } from './components/EngineeringDrawing';
import { DetailedCalculations, KpiStrip } from './components/ResultsSummary';
import { SavedSchedule } from './components/SavedSchedule';
import { InstallAppModal } from './components/InstallAppModal';
import { SmartNumberInput } from './components/SmartNumberInput';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useOnlineStatus } from './hooks/useOnlineStatus';

const STORAGE_KEY = 'footing_calc_schedule_v1';
const LANG_KEY = 'footing_calc_lang_v1';

function loadSavedEntries(): SavedFootingEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialLang(): AppLang {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    return saved === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export default function App() {
  const [lang, setLang] = useState<AppLang>(loadInitialLang);
  const [input, setInput] = useState<FootingInput>(DEFAULT_FOOTING_INPUT);
  const [savedEntries, setSavedEntries] = useState<SavedFootingEntry[]>(loadSavedEntries);
  const [installModalOpen, setInstallModalOpen] = useState(false);

  const pwa = usePWAInstall();
  const isOnline = useOnlineStatus();
  const t = TEXT[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedEntries));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedEntries]);

  const result = useMemo(() => calculateFooting(input, lang), [input, lang]);
  const activeCode = DESIGN_CODES[input.designCode];

  const handleCodeSelect = (codeId: DesignCodeId) => {
    if (codeId === input.designCode) return;
    setInput((prev) => applyCodeDefaults(prev, codeId));
  };

  const handleReset = () => {
    setInput(applyCodeDefaults(DEFAULT_FOOTING_INPUT, input.designCode));
  };

  const handleSaveEntry = () => {
    const repCount = result.hasReplacement ? result.replacementLayers.length : 0;
    const entry: SavedFootingEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAt: Date.now(),
      input: {
        ...input,
        replacementLayers: input.replacementLayers.map((l) => ({ ...l })),
        manualLevels: { ...(input.manualLevels ?? {}) },
      },
      summary: {
        designCode: input.designCode,
        elementsText: describeElements(result.hasPc, result.hasRc, result.hasColumn, repCount, lang, result.hasSlab),
        name: input.name.trim() || (lang === 'en' ? `F${savedEntries.length + 1}` : `ق${savedEntries.length + 1}`),
        quantity: Math.max(1, Math.round(input.quantity || 1)),
        pcLength: result.pcLength,
        pcWidth: result.pcWidth,
        pcThickness: result.pcThickness,
        pcArea: result.pcArea,
        rcLength: result.rcLength,
        rcWidth: result.rcWidth,
        rcThickness: result.rcThickness,
        rcArea: result.rcArea,
        hasSlab: result.hasSlab,
        slabVolumeAll: result.slabVolumeAll,
        replacementCount: repCount,
        totalReplacementThickness: result.totalReplacementThickness,
        totalReplacementVolumeAll: result.totalReplacementVolumeAll,
        totalPcVolumeAll: result.totalPcVolumeAll,
        totalRcVolumeAll: result.totalRcVolumeAll,
        totalSteelVolumeM3All: result.totalSteelVolumeM3All,
        totalSteelWeightKgAll: result.totalSteelWeightKgAll,
        steelRatioKgPerM3: result.steelRatioKgPerM3,
        mainSpecText: result.hasRc
          ? `${result.mainRebar.barCount} Φ${result.mainRebar.diameter}`
          : '—',
        secondarySpecText: result.hasRc
          ? `${result.secondaryRebar.barCount} Φ${result.secondaryRebar.diameter}`
          : '—',
      },
    };
    setSavedEntries((prev) => [entry, ...prev]);
  };

  const handleLoadEntry = (entry: SavedFootingEntry) => {
    setInput({
      ...DEFAULT_FOOTING_INPUT,
      ...entry.input,
      designCode: entry.input.designCode ?? 'ECP203',
      includePc: entry.input.includePc !== false,
      includeRc: entry.input.includeRc !== false,
      includeColumn: entry.input.includeColumn !== false,
      includeSlab: Boolean(entry.input.includeSlab),
      showLevels: entry.input.showLevels !== false,
      benchmarkLevel: Number.isFinite(entry.input.benchmarkLevel) ? entry.input.benchmarkLevel : 0,
      footingTopOffset: Number.isFinite(entry.input.footingTopOffset) ? entry.input.footingTopOffset : -1.2,
      autoDesignByWeight: Boolean(entry.input.autoDesignByWeight),
      isEquipmentLoad: entry.input.isEquipmentLoad !== false,
      includeReplacement: Boolean(entry.input.includeReplacement),
      replacementLayers: Array.isArray(entry.input.replacementLayers)
        ? entry.input.replacementLayers
        : [],
      manualLevels: entry.input.manualLevels ? { ...entry.input.manualLevels } : {},
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteEntry = (id: string) => {
    setSavedEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAll = () => {
    setSavedEntries([]);
  };

  return (
    <div className="min-h-screen bg-[#F2F4F7] text-[#0F172A] flex flex-col">
      {/* Offline Banner */}
      {!isOnline && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-center text-xs text-amber-900 flex items-center justify-center gap-2 no-print">
          <WifiOff className="w-3.5 h-3.5" />
          <span>{t.offlineBanner}</span>
        </div>
      )}

      {/* Top Navigation Bar (Midnight Ink 3-zone contract) */}
      <header className="sticky top-0 z-30 bg-[#0C1322] border-b border-[#1E293B] text-white no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Zone 1: Brand */}
          <a href="#studio" className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
            <div className="w-8 h-8 rounded-md bg-[#1D4ED8] flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold tracking-tight whitespace-nowrap">{t.brand}</span>
          </a>

          {/* Zone 2: Concise Nav Links */}
          <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-slate-300">
            <a href="#studio" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t.navStudio}
            </a>
            <a href="#drawing" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t.navDrawing}
            </a>
            <a href="#schedule" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t.navSchedule}
              {savedEntries.length > 0 && (
                <span className="ms-1 font-mono text-[10px] text-blue-300">({savedEntries.length})</span>
              )}
            </a>
            <button
              type="button"
              onClick={() => setInstallModalOpen(true)}
              className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {t.navDesktop}
            </button>
          </nav>

          {/* Zone 3: Language Toggle + Print */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-label="Toggle language"
            >
              <Globe className="w-3.5 h-3.5 text-blue-400" />
              {t.langSwitch}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#0C1322] bg-white hover:bg-slate-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.printBtn}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Command Ribbon: Design Code + Footing ID + Qty + Add to Schedule */}
      <div className="bg-white border-b border-[#D4DCE6] no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Code segmented selector */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">{t.codeLabel}</span>
            <div className="inline-flex p-0.5 bg-[#F1F5F9] rounded-md border border-[#E2E8F0]">
              {DESIGN_CODE_LIST.map((code) => {
                const active = code.id === input.designCode;
                return (
                  <button
                    key={code.id}
                    type="button"
                    onClick={() => handleCodeSelect(code.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#0C1322] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="font-mono">{code.shortName}</span>
                    <span className="hidden lg:inline ms-1.5 font-normal opacity-85">
                      {lang === 'en' ? code.englishName.split(' ')[0] : code.arabicName.replace('الكود ', '')}
                    </span>
                  </button>
                );
              })}
            </div>
            <span className="hidden xl:inline text-[11px] text-slate-500 whitespace-nowrap">
              {activeCode.summaryLine[lang]}
            </span>
          </div>

          {/* Footing ID + Quantity + Add button */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <label htmlFor="footing-id" className="text-xs text-slate-500 whitespace-nowrap">
                {t.footingId}
              </label>
              <input
                id="footing-id"
                type="text"
                dir="auto"
                value={input.name}
                onChange={(e) => setInput((prev) => ({ ...prev, name: e.target.value }))}
                className="w-24 h-8 px-2 text-xs font-semibold bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <label htmlFor="footing-qty" className="text-xs text-slate-500 whitespace-nowrap">
                {t.quantity}
              </label>
              <SmartNumberInput
                value={input.quantity}
                min={1}
                integer
                onChange={(v) => setInput((prev) => ({ ...prev, quantity: Math.max(1, v) }))}
                ariaLabel={t.quantity}
                className="w-16 h-8 px-2 text-xs font-mono font-semibold text-center bg-[#F8FAFC] border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveEntry}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.addToSchedule}
            </button>
          </div>
        </div>
      </div>

      {/* Main Full-Width Workspace (NO sidebar, NO auth) */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Print-only Header */}
        <div className="hidden print:block border-b border-slate-300 pb-3 mb-3">
          <div className="flex items-baseline justify-between">
            <h1 className="text-lg font-bold text-slate-900">
              {`${t.brand} — ${input.name || 'F1'} (×${input.quantity})`}
            </h1>
            <span className="text-xs font-mono text-slate-600">{activeCode.shortName}</span>
          </div>
          <p className="text-xs text-slate-600 mt-1">{activeCode.fullLabel[lang]}</p>
        </div>

        {/* 1. Horizontal Workstation Input Deck */}
        <InputPanel
          input={input}
          result={result}
          lang={lang}
          onChange={setInput}
          onReset={handleReset}
        />

        {/* 2. Interactive CAD Engineering Drawing */}
        <EngineeringDrawing
          input={input}
          result={result}
          lang={lang}
          onToggleLevels={() => setInput((prev) => ({ ...prev, showLevels: prev.showLevels === false }))}
        />

        {/* 3. 5-Metric Summary KPI Strip */}
        <KpiStrip input={input} result={result} lang={lang} />

        {/* 4. Detailed Calculations + Replacement Layers + Checks */}
        <DetailedCalculations
          input={input}
          result={result}
          lang={lang}
          onLevelOverride={(id, val) =>
            setInput((prev) => ({
              ...prev,
              ...(id === 'bm-ref' ? { benchmarkLevel: val } : {}),
              manualLevels: { ...(prev.manualLevels ?? {}), [id]: val },
            }))
          }
          onLevelReset={(id) =>
            setInput((prev) => {
              const next = { ...(prev.manualLevels ?? {}) };
              delete next[id];
              return { ...prev, manualLevels: next };
            })
          }
          onResetAllLevels={() =>
            setInput((prev) => ({ ...prev, manualLevels: {} }))
          }
        />

        {/* 5. Saved Schedule Table */}
        <SavedSchedule
          entries={savedEntries}
          lang={lang}
          onLoad={handleLoadEntry}
          onDelete={handleDeleteEntry}
          onClearAll={handleClearAll}
        />

        {/* Mobile shortcut to download offline HTML */}
        <div className="md:hidden no-print">
          <button
            type="button"
            onClick={() => setInstallModalOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-[#D4DCE6] rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#1D4ED8]" />
            {t.mobileDesktopBtn}
          </button>
        </div>
      </main>

      <footer className="border-t border-[#D4DCE6] bg-white no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>{t.footerNote}</span>
          <span className="font-mono">{t.footerDxf}</span>
        </div>
      </footer>

      <InstallAppModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        isInstallable={pwa.isInstallable}
        isInstalled={pwa.isInstalled}
        isIOS={pwa.isIOS}
        onInstallClick={pwa.install}
        lang={lang}
      />
    </div>
  );
}
