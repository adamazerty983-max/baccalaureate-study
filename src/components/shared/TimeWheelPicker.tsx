import { useState } from 'react';
import { Clock, Check } from 'lucide-react';
import WheelPicker, { type WheelColumn } from '../kokonutui/wheel-picker';
import { cn } from '../../lib/utils';

const hours = Array.from({ length: 24 }, (_, hour) => ({
  value: String(hour).padStart(2, '0'),
  label: String(hour).padStart(2, '0'),
}));
const minutes = Array.from({ length: 60 }, (_, minute) => ({
  value: String(minute).padStart(2, '0'),
  label: String(minute).padStart(2, '0'),
}));

export const TIME_WHEEL_COLUMNS: WheelColumn[] = [
  { id: 'hour', label: 'Hour', options: hours, loop: true, className: 'w-16' },
  { id: 'minute', label: 'Minute', options: minutes, loop: true, className: 'w-16' },
];

export function TimeWheelPicker({
  value,
  onChange,
  language = 'fr',
  className,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  className?: string;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [rawHour, rawMinute] = value.split(':');
  const hour = /^\d{1,2}$/.test(rawHour || '') ? String(Math.min(23, Number(rawHour))).padStart(2, '0') : '08';
  const minute = /^\d{1,2}$/.test(rawMinute || '') ? String(Math.min(59, Number(rawMinute))).padStart(2, '0') : '00';
  const labels = language === 'ar'
    ? { choose: 'اختر الوقت', hour: 'الساعة', minute: 'الدقيقة', done: 'تم' }
    : language === 'en'
      ? { choose: 'Choose time', hour: 'Hour', minute: 'Minute', done: 'Done' }
      : { choose: 'Choisir l’heure', hour: 'Heure', minute: 'Minute', done: 'Valider' };
  const columns = TIME_WHEEL_COLUMNS.map((column) => ({
    ...column,
    label: column.id === 'hour' ? labels.hour : labels.minute,
  }));

  return (
    <div className="relative w-full">
      <button
        type="button"
        aria-label={ariaLabel || labels.choose}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        className={cn(
          'flex w-full min-h-10 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm font-bold text-slate-800 shadow-sm transition-colors hover:border-teal-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100',
          className
        )}
      >
        <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-teal-500" /><span dir="ltr" className="tabular-nums">{value || '08:00'}</span></span>
        <span className="text-[10px] font-medium text-slate-400">{labels.choose}</span>
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={labels.choose}
          className="absolute inset-x-0 top-full z-[80] mt-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          dir={language === 'ar' ? 'rtl' : 'ltr'}
          onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}
        >
          <WheelPicker
            label={labels.choose}
            columns={columns}
            value={{ hour, minute }}
            onValueChange={(next) => onChange(`${next.hour}:${next.minute}`)}
            className="!border-0 !bg-transparent !px-0 shadow-none dark:!bg-transparent"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-2 flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3 text-xs font-bold text-white hover:bg-teal-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
          >
            <Check className="h-3.5 w-3.5" />{labels.done}
          </button>
        </div>
      )}
    </div>
  );
}

export function DateTimeWheelPicker({
  value,
  onChange,
  language = 'fr',
  required,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  required?: boolean;
  className?: string;
}) {
  const [datePart = '', timePart = '08:00'] = value.split('T');
  const safeTime = /^\d{2}:\d{2}$/.test(timePart) ? timePart : '08:00';
  const dateLabel = language === 'ar' ? 'التاريخ' : language === 'en' ? 'Date' : 'Date';
  return (
    <div className={cn('grid grid-cols-1 gap-2 sm:grid-cols-2', className)}>
      <input
        type="date"
        required={required}
        aria-label={dateLabel}
        value={datePart}
        onChange={(event) => onChange(`${event.target.value}T${safeTime}`)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-teal-500 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
      />
      <TimeWheelPicker
        language={language}
        value={safeTime}
        ariaLabel={language === 'ar' ? 'وقت التاريخ' : language === 'en' ? 'Time' : 'Heure'}
        onChange={(time) => onChange(`${datePart}T${time}`)}
      />
    </div>
  );
}
