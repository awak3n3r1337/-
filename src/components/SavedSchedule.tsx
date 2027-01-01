import { Download, FolderOpen, Trash2 } from 'lucide-react';
import { SavedFootingEntry } from '../types/footing';
import { formatNum } from '../utils/calculations';
import { AppLang, TEXT } from '../utils/i18n';

interface SavedScheduleProps {
  entries: SavedFootingEntry[];
  lang: AppLang;
  onLoad: (entry: SavedFootingEntry) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export function SavedSchedule({ entries, lang, onLoad, onDelete, onClearAll }: SavedScheduleProps) {
  const t = TEXT[lang];

  const totals = entries.reduce(
    (acc, e) => ({
      qty: acc.qty + (e.summary.quantity || 0),
      rep: acc.rep + (e.summary.totalReplacementVolumeAll || 0),
      pc: acc.pc + (e.summary.totalPcVolumeAll || 0),
      rc: acc.rc + (e.summary.totalRcVolumeAll || 0),
      steel: acc.steel + (e.summary.totalSteelWeightKgAll || 0),
    }),
    { qty: 0, rep: 0, pc: 0, rc: 0, steel: 0 }
  );

  const exportCsv = () => {
    const header =
      lang === 'en'
        ? ['Footing ID', 'Code', 'Elements', 'Qty', 'Replacement (m3)', 'PC (m3)', 'RC (m3)', 'Steel (kg)']
        : ['الرمز', 'الكود', 'العناصر', 'العدد', 'الإحلال (م³)', 'العادية (م³)', 'المسلحة (م³)', 'الحديد (كجم)'];
    const rows = entries.map((e) => [
      e.summary.name,
      e.summary.designCode || 'ECP203',
      e.summary.elementsText || '',
      String(e.summary.quantity),
      (e.summary.totalReplacementVolumeAll || 0).toFixed(3),
      e.summary.totalPcVolumeAll.toFixed(3),
      e.summary.totalRcVolumeAll.toFixed(3),
      e.summary.totalSteelWeightKgAll.toFixed(1),
    ]);
    rows.push([
      t.grandTotal,
      '',
      '',
      String(totals.qty),
      totals.rep.toFixed(3),
      totals.pc.toFixed(3),
      totals.rc.toFixed(3),
      totals.steel.toFixed(1),
    ]);

    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = lang === 'en' ? 'footings-schedule.csv' : 'جدول-حصر-القواعد.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="schedule" className="bg-white border border-[#D4DCE6] rounded-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
        <h2 className="text-sm font-bold text-slate-900">
          {t.scheduleTitle}
          {entries.length > 0 && (
            <span className="ms-2 font-mono text-xs font-normal text-slate-500">({entries.length})</span>
          )}
        </h2>

        {entries.length > 0 && (
          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {t.exportCsv}
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.clearAll}
            </button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs text-slate-500">{t.emptySchedule}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-slate-500 text-[11px]">
                <th className="text-start font-semibold py-2.5 px-4">{t.footingId}</th>
                <th className="text-start font-semibold py-2.5 px-3">{t.elementsCol}</th>
                <th className="text-start font-semibold py-2.5 px-3">{t.codeCol}</th>
                <th className="text-start font-semibold py-2.5 px-3">{t.qtyCol}</th>
                <th className="text-start font-semibold py-2.5 px-3">{t.repCol}</th>
                <th className="text-start font-semibold py-2.5 px-3">{t.pcVolCol}</th>
                <th className="text-start font-semibold py-2.5 px-3">{t.rcVolCol}</th>
                <th className="text-start font-semibold py-2.5 px-3">{t.steelCol}</th>
                <th className="text-center font-semibold py-2.5 px-4 no-print">{t.actionCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4 font-bold text-slate-900" dir="auto">{entry.summary.name}</td>
                  <td className="py-2.5 px-3 text-slate-600">{entry.summary.elementsText || '—'}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-700">{entry.summary.designCode || 'ECP203'}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">{entry.summary.quantity}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-[#B45309]">
                    {formatNum(entry.summary.totalReplacementVolumeAll || 0, 3)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800">
                    {formatNum(entry.summary.totalPcVolumeAll, 3)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-[#1D4ED8]">
                    {formatNum(entry.summary.totalRcVolumeAll, 3)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-[#C2410C]">
                    {formatNum(entry.summary.totalSteelWeightKgAll, 1)}
                  </td>
                  <td className="py-2.5 px-4 text-center no-print">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onLoad(entry)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#1D4ED8] hover:bg-blue-50 rounded cursor-pointer"
                      >
                        <FolderOpen className="w-3 h-3" />
                        {t.viewBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(entry.id)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                        aria-label="Delete row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              <tr className="bg-[#F8FAFC] font-bold">
                <td className="py-2.5 px-4 text-slate-900" colSpan={3}>{t.grandTotal}</td>
                <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">{totals.qty}</td>
                <td className="py-2.5 px-3 font-mono tabular-nums text-[#B45309]">{formatNum(totals.rep, 3)}</td>
                <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">{formatNum(totals.pc, 3)}</td>
                <td className="py-2.5 px-3 font-mono tabular-nums text-[#1D4ED8]">{formatNum(totals.rc, 3)}</td>
                <td className="py-2.5 px-3 font-mono tabular-nums text-[#C2410C]">{formatNum(totals.steel, 1)}</td>
                <td className="no-print"></td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
