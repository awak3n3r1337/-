import { useState } from 'react';
import { Check, Copy, Download, FileCode2, Monitor, Smartphone, X } from 'lucide-react';

interface InstallAppModalProps {
  open: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallClick: () => Promise<boolean>;
}

type PlatformTab = 'desktop' | 'exe' | 'android';

export function InstallAppModal({
  open,
  onClose,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallClick,
}: InstallAppModalProps) {
  const [tab, setTab] = useState<PlatformTab>(isIOS ? 'android' : 'desktop');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!open) return null;

  const copyCommand = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 bg-[#FAFBFD]">
          <div>
            <h2 id="install-modal-title" className="text-base font-bold text-slate-900">
              تشغيل الحاسبة كملف كمبيوتر وتطبيق
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              يمكنك تحميل ملف واحد مستقل للكمبيوتر فوراً أو بناء ملف EXE عبر GitHub
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
            aria-label="إغلاق النافذة"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Direct single-file desktop download card (works immediately offline!) */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg">
            <div className="flex items-start gap-2.5 text-xs text-[#1E3A8A]">
              <FileCode2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">ملف كمبيوتر جاهز للفتح فوراً (بدون إنترنت)</div>
                <div className="text-[#1D4ED8]/80 mt-0.5">
                  ملف واحد مستقل يفتح بنقرة مزدوجة على أي جهاز Windows أو Mac بدون تثبيت أي برامج.
                </div>
              </div>
            </div>
            <a
              href="/footing-calculator-offline.html"
              download="حاسبة-القواعد-الهندسية.html"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              تحميل الملف
            </a>
          </div>

          {!isInstalled && isInstallable && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-xs text-slate-700">
                <span className="font-semibold">التثبيت المباشر متاح:</span> أضف الحاسبة كبرنامج مستقل من المتصفح الآن.
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await onInstallClick();
                  if (ok) onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                تثبيت الآن
              </button>
            </div>
          )}

          {/* Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('desktop')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'desktop' ? 'bg-white text-[#1D4ED8] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              ملف مستقل / PWA
            </button>
            <button
              type="button"
              onClick={() => setTab('exe')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'exe' ? 'bg-white text-[#1D4ED8] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              بناء ملف EXE
            </button>
            <button
              type="button"
              onClick={() => setTab('android')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'android' ? 'bg-white text-[#1D4ED8] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              أندرويد / آيفون
            </button>
          </div>

          {tab === 'desktop' && (
            <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
              <p className="font-semibold text-slate-900">الطريقة الأسرع على الكمبيوتر (بدون إعداد):</p>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-600">
                <li>
                  اضغط زر <strong className="text-slate-800">«تحميل الملف»</strong> بالأعلى لتحميل ملف{' '}
                  <span className="font-mono text-slate-800" dir="ltr">حاسبة-القواعد-الهندسية.html</span>.
                </li>
                <li>
                  احفظه على سطح المكتب وافتحه بنقرة مزدوجة — ستعمل الحاسبة والرسومات الهندسية وجدول الحصر بالكامل بدون إنترنت.
                </li>
                <li>
                  يمكنك أيضاً تثبيتها كنافذة برنامج مستقلة من Chrome أو Edge عبر أيقونة التثبيت في شريط العنوان.
                </li>
              </ol>
            </div>
          )}

          {tab === 'exe' && (
            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <p className="text-slate-600">
                تمت إضافة ملفات تغليف Windows Electron الجاهزة داخل المشروع (
                <span className="font-mono" dir="ltr">electron/main.cjs</span> و{' '}
                <span className="font-mono" dir="ltr">.github/workflows/build-exe.yml</span>):
              </p>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-600">
                <li>ارفع المشروع إلى حسابك على <strong className="text-slate-800">GitHub</strong>.</li>
                <li>افتح تبويب <strong className="text-slate-800">Actions</strong> ثم شغّل <strong className="text-slate-800">Build Windows EXE</strong>.</li>
                <li>
                  بعد انتهاء البناء بدقيقتين ستجد ملف{' '}
                  <span className="font-mono font-semibold text-slate-900" dir="ltr">FootingCalculator-Portable.exe</span>{' '}
                  جاهزاً للتحميل والتشغيل مباشرة على أي جهاز ويندوز.
                </li>
              </ol>

              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <div className="font-semibold text-slate-900">أو البناء محلياً على جهازك (مع Node.js):</div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900 text-slate-100 rounded-lg font-mono text-[11px]" dir="ltr">
                  <code className="overflow-x-auto whitespace-nowrap">
                    npx vite build --base=./ && npx electron-builder --win portable
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      copyCommand('winexe', 'npx vite build --base=./ && npx electron-builder --win portable')
                    }
                    className="text-slate-300 hover:text-white shrink-0 cursor-pointer"
                    aria-label="نسخ الأمر"
                  >
                    {copiedId === 'winexe' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'android' && (
            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="space-y-1.5">
                <p className="font-semibold text-slate-900">على أندرويد (Android Chrome):</p>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-600">
                  <li>افتح رابط التطبيق في متصفح Chrome.</li>
                  <li>اضغط القائمة (⋮) ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li>
                  <li>لتحويله لملف APK منفصل، أدخل الرابط المنشور في <span className="font-mono text-slate-800" dir="ltr">pwabuilder.com</span>.</li>
                </ol>
              </div>
              <div className="pt-2.5 border-t border-slate-100 space-y-1.5">
                <p className="font-semibold text-slate-900">على آيفون وآيباد (iOS Safari):</p>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-600">
                  <li>اضغط زر المشاركة (Share) أسفل Safari.</li>
                  <li>اختر «إضافة إلى الصفحة الرئيسية» (Add to Home Screen).</li>
                </ol>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-100 bg-[#FAFBFD] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
