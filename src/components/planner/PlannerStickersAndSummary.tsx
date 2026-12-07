import React from 'react';
import { AlertCircle, CheckCircle, Sparkles } from 'lucide-react';
import { ActivitySticker, AppLanguage } from '../../types';
import { ACTIVITY_STICKERS } from '../../utils/constants';
import { chimePlayer } from '../../utils/audio';
import { STICKER_ICONS, getStickerTheme } from './plannerThemes';
import { formatDurationLabel } from './plannerUtils';

interface PlannerStickersAndSummaryProps {
  language: AppLanguage;
  draggingSticker: ActivitySticker | null;
  onSetDraggingSticker: (s: ActivitySticker | null) => void;
  onResetDropPreview: () => void;
  onPlaceSticker: (sticker: ActivitySticker) => void;
  totalStudyMinutes: number;
  doneStudyCount: number;
  summaryBlocksCount: number;
  selectedDay: number;
  remainingStudyMinutes: number;
  overlappingBlocks: string[];
  studyProgressPct: number;
}

/** Activity stickers drag-and-drop bar and Daily Summary progress card. */
export const PlannerStickersAndSummary: React.FC<PlannerStickersAndSummaryProps> = ({
  language,
  draggingSticker,
  onSetDraggingSticker,
  onResetDropPreview,
  onPlaceSticker,
  totalStudyMinutes,
  doneStudyCount,
  summaryBlocksCount,
  selectedDay,
  remainingStudyMinutes,
  overlappingBlocks,
  studyProgressPct,
}) => {
  const isAr = language === 'ar';

  return (
    <>
      {/* 2. "ACTIVITÉS" STICKERS BAR */}
      <div className="bento-card bg-white/95 dark:bg-[#0B1728]/95 p-3 sm:p-3.5 rounded-3xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400 px-1 shrink-0 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-teal-500" />
            {isAr ? 'أنشطة (اسحب وضع في الجدول)' : 'ACTIVITÉS (Glisser-Déposer)'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {ACTIVITY_STICKERS.map((sticker) => {
            const isBeingDragged = draggingSticker?.type === sticker.type;
            const stickerTheme = getStickerTheme(sticker.type);
            return (
              <div
                key={sticker.type}
                draggable
                onDragStart={(e) => {
                  onSetDraggingSticker(sticker);
                  e.dataTransfer.setData('text/plain', sticker.type);
                  e.dataTransfer.effectAllowed = 'move';
                  chimePlayer.playChime('click');
                }}
                onDragEnd={() => {
                  onSetDraggingSticker(null);
                  onResetDropPreview();
                }}
                onClick={() => onPlaceSticker(sticker)}
                className={`group flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border cursor-grab active:cursor-grabbing select-none transition-all duration-150 hover:scale-105 active:scale-95 shadow-xs ${
                  isBeingDragged
                    ? 'opacity-40 scale-95 border-teal-500 ring-2 ring-teal-500/40'
                    : `${stickerTheme.bg} ${stickerTheme.border} ${stickerTheme.text} hover:shadow-md`
                }`}
                title={
                  isAr
                    ? `اسحب ${sticker.label} وضعه في الجدول (أو اضغط للوضع السريع)`
                    : `Glissez ${sticker.label} sur le planning (ou cliquez pour placer)`
                }
              >
                <div className="shrink-0 transition-transform group-hover:rotate-6">
                  {STICKER_ICONS[sticker.type] || <Sparkles className="w-3.5 h-3.5" />}
                </div>
                <span>{sticker.label}</span>
                <span className="text-[9px] opacity-60 font-mono hidden sm:inline">
                  {sticker.defaultDurationMinutes}m
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2.5 DAILY SUMMARY & PROGRESS ENGINE */}
      <div className="bento-card bg-white/95 dark:bg-[#0B1728]/95 p-3.5 sm:p-4 rounded-3xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
            {isAr ? 'ملخص اليوم' : 'Résumé du jour'}
          </span>

          <div className="flex items-center gap-2 text-[11px] font-bold flex-wrap">
            <span className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 font-mono">
              {formatDurationLabel(totalStudyMinutes)} {isAr ? 'مخطط' : 'planifiées'}
            </span>
            <span className="px-2 py-1 rounded-lg bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20 font-mono">
              {doneStudyCount}/{summaryBlocksCount} {isAr ? 'منجزة' : 'terminées'}
            </span>
            {selectedDay === new Date().getDay() && remainingStudyMinutes > 0 && (
              <span className="px-2 py-1 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 font-mono">
                {formatDurationLabel(remainingStudyMinutes)} {isAr ? 'متبقية' : 'restantes'}
              </span>
            )}
            {overlappingBlocks.length > 0 && (
              <span className="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {isAr ? 'تعارض في الجدول' : 'Conflit détecté'}
              </span>
            )}
          </div>
        </div>

        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden border border-slate-200/60 dark:border-white/5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-500 via-emerald-500 to-emerald-400 transition-all duration-500 ease-out shadow-sm"
            style={{ width: `${studyProgressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
          <span>{isAr ? 'التقدم' : 'Progression'}</span>
          <span className="font-bold text-emerald-600 dark:text-emerald-400">{studyProgressPct}%</span>
        </div>
      </div>
    </>
  );
};
