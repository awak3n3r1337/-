import { useState } from 'react';
import { Check, Copy, Download, FileCode2, Monitor, Smartphone, X } from 'lucide-react';
import { AppLang } from '../utils/i18n';

interface InstallAppModalProps {
  open: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallClick: () => Promise<boolean>;
  lang: AppLang;
}

type PlatformTab = 'desktop' | 'exe' | 'android';

export function InstallAppModal({
  open,
  onClose,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallClick,
  lang,
}: InstallAppModalProps) {
  const [tab, setTab] = useState<PlatformTab>(isIOS ? 'android' : 'desktop');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const en = lang === 'en';

  if (!open) return null;

  const copyCommand = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-[#D4DCE6] rounded-lg shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <div>
            <h2 id="install-modal-title" className="text-base font-bold text-slate-900">
              {en ? 'Offline Desktop File & Mobile App' : 'تشغيل الحاسبة كملف كمبيوتر وتطبيق'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {en
                ? 'Download a single standalone HTML file that works offline, or package as a Windows EXE.'
                : 'حمّل ملف HTML مستقل يعمل بدون إنترنت فوراً، أو ابنِ ملف EXE عبر GitHub.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md transition-colors cursor-pointer"
            aria-label={en ? 'Close' : 'إغلاق'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#EFF6FF] rounded-lg">
            <div className="flex items-start gap-2.5 text-xs text-[#1E3A8A]">
              <FileCode2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">
                  {en ? 'Ready-to-open Offline Desktop File' : 'ملف كمبيوتر جاهز للفتح فوراً (بدون إنترنت)'}
                </div>
                <div className="text-[#1D4ED8]/80 mt-0.5">
                  {en
                    ? 'Single self-contained HTML file. Double-click on Windows or Mac with zero installation.'
                    : 'ملف واحد مستقل يفتح بنقرة مزدوجة على أي جهاز Windows أو Mac بدون تثبيت.'}
                </div>
              </div>
            </div>
            <a
              href="/footing-calculator-offline.html"
              download={en ? 'footing-calculator-offline.html' : 'حاسبة-القواعد-الهندسية.html'}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {en ? 'Download HTML' : 'تحميل الملف'}
            </a>
          </div>

          {!isInstalled && isInstallable && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#F8FAFC] rounded-lg">
              <div className="text-xs text-slate-700">
                {en
                  ? 'Direct browser installation is available for your device.'
                  : 'التثبيت المباشر متاح كبرنامج مستقل من المتصفح.'}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await onInstallClick();
                  if (ok) onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0C1322] hover:bg-slate-800 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                {en ? 'Install Now' : 'تثبيت الآن'}
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setTab('desktop')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'desktop' ? 'bg-white text-[#1D4ED8] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              {en ? 'Offline HTML' : 'ملف مستقل'}
            </button>
            <button
              type="button"
              onClick={() => setTab('exe')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'exe' ? 'bg-white text-[#1D4ED8] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              {en ? 'Windows EXE' : 'بناء EXE'}
            </button>
            <button
              type="button"
              onClick={() => setTab('android')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'android' ? 'bg-white text-[#1D4ED8] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              {en ? 'Android / iOS' : 'هاتف / تابلت'}
            </button>
          </div>

          {tab === 'desktop' && (
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>{en ? 'Click "Download HTML" above to save the standalone file.' : 'اضغط «تحميل الملف» بالأعلى لحفظ الملف المستقل.'}</li>
              <li>{en ? 'Double-click the saved file anytime — works 100% offline with bilingual AR/EN support.' : 'افتحه بنقرة مزدوجة على جهازك — يعمل بالكامل بدون إنترنت وبالعربية والإنجليزية.'}</li>
              <li>{en ? 'All AutoCAD DXF exports, soil replacement layers, and local schedule remain active offline.' : 'تصدير AutoCAD DXF وطبقات الإحلال وجدول الحصر تعمل جميعها دون اتصال.'}</li>
            </ol>
          )}

          {tab === 'exe' && (
            <div className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <p>
                {en
                  ? 'Push this repository to GitHub and run the included "Build Windows EXE" workflow under Actions to download FootingCalculator-Portable.exe.'
                  : 'ارفع المشروع إلى GitHub وشغّل سير العمل Build Windows EXE من تبويب Actions لتحميل FootingCalculator-Portable.exe.'}
              </p>
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0C1322] text-slate-100 rounded-md font-mono text-[11px]" dir="ltr">
                <code className="overflow-x-auto whitespace-nowrap">
                  npx vite build --base=./ && npx electron-builder --win portable
                </code>
                <button
                  type="button"
                  onClick={() =>
                    copyCommand('winexe', 'npx vite build --base=./ && npx electron-builder --win portable')
                  }
                  className="text-slate-300 hover:text-white shrink-0 cursor-pointer"
                  aria-label="Copy"
                >
                  {copiedId === 'winexe' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}

          {tab === 'android' && (
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>{en ? 'On Android Chrome: tap Menu (⋮) → Install App / Add to Home Screen.' : 'على أندرويد (Chrome): افتح القائمة (⋮) ثم اختر «تثبيت التطبيق».'}</li>
              <li>{en ? 'On iOS Safari: tap Share → Add to Home Screen.' : 'على آيفون (Safari): اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».'}</li>
              <li>{en ? 'For an installable APK, paste the published URL into pwabuilder.com.' : 'لإصدار ملف APK، أدخل الرابط المنشور في موقع pwabuilder.com.'}</li>
            </ol>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 cursor-pointer"
          >
            {en ? 'Close' : 'إغلاق'}
          </button>
        </div>
      </div>
    </div>
  );
}
