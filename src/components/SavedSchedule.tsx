import { ArrowUpRight, Download, Trash2 } from 'lucide-react';
import { DESIGN_CODES } from '../config/designCodes';
import { SavedFootingEntry } from '../types/footing';
import { formatNum } from '../utils/calculations';

interface SavedScheduleProps {
  entries: SavedFootingEntry[];
  onLoadEntry: (entry: SavedFootingEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

export function SavedSchedule({ entries, onLoadEntry, onDeleteEntry, onClearAll }: SavedScheduleProps) {
  const totals = entries.reduce(
    (acc, item) => ({
      count: acc.count + item.summary.quantity,
      pcVol: acc.pcVol + item.summary.totalPcVolumeAll,
      rcVol: acc.rcVol + item.summary.totalRcVolumeAll,
      steelVolM3: acc.steelVolM3 + item.summary.totalSteelVolumeM3All,
      steelKg: acc.steelKg + item.summary.totalSteelWeightKgAll,
    }),
    { count: 0, pcVol: 0, rcVol: 0, steelVolM3: 0, steelKg: 0 }
  );

  const handleExportCsv = () => {
    if (entries.length === 0) return;
    const headers = [
      'الرمز',
      'الكود',
      'العدد',
      'أبعاد العادية (م)',
      'سمك العادية (م)',
      'مساحة العادية (م²)',
      'أبعاد المسلحة (م)',
      'سمك المسلحة (م)',
      'مساحة المسلحة (م²)',
      'التسليح',
      'إجمالي خرسانة عادية (م³)',
      'إجمالي خرسانة مسلحة (م³)',
      'إجمالي حجم الحديد (م³)',
      'إجمالي وزن الحديد (كجم)',
    ];

    const rows = entries.map((e) => {
      const s = e.summary;
      const codeName = DESIGN_CODES[s.designCode || 'ECP203'].shortName;
      return [
        s.name,
        codeName,
        s.quantity,
        `${formatNum(s.pcLength, 2)}x${formatNum(s.pcWidth, 2)}`,
        formatNum(s.pcThickness, 2),
        formatNum(s.pcArea, 2),
        `${formatNum(s.rcLength, 2)}x${formatNum(s.rcWidth, 2)}`,
        formatNum(s.rcThickness, 2),
        formatNum(s.rcArea, 2),
        `${s.mainSpecText} / ${s.secondarySpecText}`,
        formatNum(s.totalPcVolumeAll, 3),
        formatNum(s.totalRcVolumeAll, 3),
        formatNum(s.totalSteelVolumeM3All, 5),
        formatNum(s.totalSteelWeightKgAll, 2),
      ];
    });

    rows.push([
      'الإجمالي الكلي',
      '-',
      totals.count,
      '-', '-', '-', '-', '-', '-', '-',
      formatNum(totals.pcVol, 3),
      formatNum(totals.rcVol, 3),
      formatNum(totals.steelVolM3, 5),
      formatNum(totals.steelKg, 2),
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'footings-schedule.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="schedule-section"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-[#F8FAFC]">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-bold text-slate-900">جدول حصر القواعد المحفوظة</h2>
          <span className="text-xs text-slate-500">
            {entries.length === 0 ? 'فارغ حالياً' : `${entries.length} نموذج · ${totals.count} قاعدة`}
          </span>
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              تصدير جدول Excel (CSV)
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-md hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              مسح الكل
            </button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="px-6 py-8 text-center text-xs text-slate-500">
          اضغط «إضافة للحصر» من الشريط العلوي لتسجيل نماذج القواعد وحساب إجماليات الخرسانة والحديد للمشروع بالكامل.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                <th className="py-2.5 px-4 font-semibold">الرمز</th>
                <th className="py-2.5 px-3 font-semibold">الكود</th>
                <th className="py-2.5 px-3 font-semibold">العدد</th>
                <th className="py-2.5 px-3 font-semibold">العادية / النظافة</th>
                <th className="py-2.5 px-3 font-semibold">المسلحة RC</th>
                <th className="py-2.5 px-3 font-semibold">التسليح</th>
                <th className="py-2.5 px-3 font-semibold">عادية (م³)</th>
                <th className="py-2.5 px-3 font-semibold">مسلحة (م³)</th>
                <th className="py-2.5 px-3 font-semibold">حديد (كجم)</th>
                <th className="py-2.5 px-4 font-semibold no-print">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((entry) => {
                const s = entry.summary;
                const codeLabel = DESIGN_CODES[s.designCode || 'ECP203'].shortName;
                return (
                  <tr key={entry.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">{s.name}</td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-600 whitespace-nowrap" dir="ltr">{codeLabel}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-700" dir="ltr">{s.quantity}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap" dir="ltr">
                      {`${formatNum(s.pcLength, 2)}×${formatNum(s.pcWidth, 2)}×${formatNum(s.pcThickness, 2)}`}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-[#1D4ED8] whitespace-nowrap" dir="ltr">
                      {`${formatNum(s.rcLength, 2)}×${formatNum(s.rcWidth, 2)}×${formatNum(s.rcThickness, 2)}`}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap" dir="ltr">
                      {`${s.mainSpecText} / ${s.secondarySpecText}`}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-800" dir="ltr">{formatNum(s.totalPcVolumeAll, 3)}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-[#1D4ED8] font-medium" dir="ltr">{formatNum(s.totalRcVolumeAll, 3)}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-[#B45309] font-semibold" dir="ltr">{formatNum(s.totalSteelWeightKgAll, 1)}</td>
                    <td className="py-3 px-4 no-print">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onLoadEntry(entry)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer whitespace-nowrap"
                        >
                          عرض
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          aria-label={`حذف ${s.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                <td className="py-3 px-4" colSpan={2}>الإجمالي الكلي</td>
                <td className="py-3 px-3 font-mono tabular-nums" dir="ltr">{totals.count}</td>
                <td className="py-3 px-3 text-xs text-slate-500" colSpan={3}>
                  حجم الحديد الكلي: <span className="font-mono text-slate-800" dir="ltr">{`${formatNum(totals.steelVolM3, 4)} m³`}</span>
                  {' · '}
                  <span className="font-mono text-slate-800" dir="ltr">{`${formatNum(totals.steelKg / 1000, 3)} ton`}</span>
                </td>
                <td className="py-3 px-3 font-mono tabular-nums" dir="ltr">{formatNum(totals.pcVol, 3)}</td>
                <td className="py-3 px-3 font-mono tabular-nums text-[#1D4ED8]" dir="ltr">{formatNum(totals.rcVol, 3)}</td>
                <td className="py-3 px-3 font-mono tabular-nums text-[#B45309]" dir="ltr">{formatNum(totals.steelKg, 1)}</td>
                <td className="no-print" />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
