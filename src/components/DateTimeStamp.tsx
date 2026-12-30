import { formatBanglaDateShort, formatTimeLabel } from '../constants/assets';

interface DateTimeStampProps {
  dateISO: string;
  timeLabel: string;
}

export function DateTimeStamp({ dateISO, timeLabel }: DateTimeStampProps) {
  return (
    <div className="inline-flex items-center gap-gutter-xs flex-wrap font-label text-[12px] font-medium text-light-on-surface-variant">
      <span className="inline-flex items-center gap-1 whitespace-nowrap">
        <span className="material-symbols-outlined text-[14px] text-light-primary" aria-hidden="true">
          calendar_today
        </span>
        <span>{formatBanglaDateShort(dateISO)}</span>
      </span>
      <span aria-hidden="true">•</span>
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-light-on-surface font-semibold">
        <span className="material-symbols-outlined text-[14px] text-light-primary" aria-hidden="true">
          schedule
        </span>
        <span>{formatTimeLabel(timeLabel)}</span>
      </span>
    </div>
  );
}
