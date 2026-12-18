import React from 'react';
import {
  Brain,
  CalendarRange,
  CheckCircle,
  Compass,
  Flame,
  Layers,
  Orbit,
  Plus,
  RotateCcw,
} from 'lucide-react';
import GradientButton from '../kokonutui/gradient-button';
import { AppLanguage } from '../../types';
import { DailyStreakCalculation } from '../../utils/streak';
import { DAYS_OF_WEEK, formatDurationLabel } from './plannerUtils';

interface PlannerHeaderBarProps {
  language: AppLanguage;
  plannedStudyMinutes: number;
  completedSessionsCount: number;
  totalSessionsCount: number;
  completedStudyMinutes: number;
  streakData: DailyStreakCalculation;
  selectedDay: number;
  onSelectDay: (dayId: number) => void;
  isSmartDistributed: boolean;
  isMergeMode: boolean;
  onToggleMergeMode: () => void;
  isStudyHistoryOpen: boolean;
  onToggleStudyHistory: () => void;
  onJumpToToday: () => void;
  onOpenAddBlock: () => void;
  onSmartRedistribute: () => void;
  onRevertSmart: () => void;
  onLaunchInWorld?: () => void;
}

/** Planner Top Bar: summary pills, Kokonut UI Add CTA, optimizers, History toggle, «اختر مكان», and day pills with Today star. */
export const PlannerHeaderBar: React.FC<PlannerHeaderBarProps> = ({
  language,
  plannedStudyMinutes,
  completedSessionsCount,
  totalSessionsCount,
  completedStudyMinutes,
  streakData,
  selectedDay,
  onSelectDay,
  isSmartDistributed,
  isMergeMode,
  onToggleMergeMode,
  isStudyHistoryOpen,
  onToggleStudyHistory,
  onJumpToToday,
  onOpenAddBlock,
  onSmartRedistribute,
  onRevertSmart,
  onLaunchInWorld,
}) => {
  const isAr = language === 'ar';
  const todayId = new Date().getDay();

  return (
    <div className="analytics-panel flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-3xl">
      {/* Left: Stats Badges & Action Buttons */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>
            {plannedStudyMinutes > 0 ? formatDurationLabel(plannedStudyMinutes) : '0h'}{' '}
            {isAr ? 'مخطط' : 'planifiées'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-400">
          <Layers className="w-3.5 h-3.5 text-slate-400" />
          <span>
            {completedSessionsCount}/{totalSessionsCount} {isAr ? 'حصص' : 'sessions'}
          </span>
        </div>

        {/* Daily Streak Flame Badge */}
        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold tabular-nums transition-all ${
            streakData.isTodayCompleted
              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 shadow-xs'
              : 'bg-slate-100/80 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-white/[0.08]'
          }`}
          title={
            streakData.isTodayCompleted
              ? isAr
                ? 'تم تأكيد إنجاز مهمة اليوم! شعلتك متوهجة 🔥'
                : "Série validée aujourd'hui 🔥"
              : isAr
                ? 'اضغط على زر تأكيد المهمة [✓] لإشعال الشعلة اليومية'
                : 'Cochez une tâche pour allumer votre série'
          }
        >
          <Flame
            className={`w-3.5 h-3.5 ${
              streakData.isTodayCompleted ? 'text-amber-500 fill-current animate-pulse' : 'text-slate-400'
            }`}
          />
          <span>
            {streakData.currentStreak} {isAr ? 'أيام متتالية' : 'jours'}
          </span>
        </div>

        {completedStudyMinutes > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
            <span>
              {formatDurationLabel(completedStudyMinutes)} {isAr ? 'منجزة ومحسوبة' : 'validées'}
            </span>
          </div>
        )}

        <GradientButton
          type="button"
          variant="emerald"
          onClick={onOpenAddBlock}
          icon={<Plus className="w-3.5 h-3.5" />}
          className="h-9 rounded-xl px-3.5 cursor-pointer"
        >
          <span className="text-xs font-bold tracking-normal">
            {isAr ? 'إضافة حصة جديدة' : 'Bloquer un créneau'}
          </span>
        </GradientButton>

        {onLaunchInWorld && (
          <button
            type="button"
            onClick={onLaunchInWorld}
            title={isAr ? 'انتقل إلى عالمك الـ 3D وابدأ الدراسة والبناء' : language === 'fr' ? 'Ouvrir Mon Monde 3D et lancer la séance' : 'Open My 3D World & Start Building'}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/25 transition-all active:scale-95 cursor-pointer"
          >
            <Orbit className="w-3.5 h-3.5" />
            <span>{isAr ? 'ابدأ في عالمي' : language === 'fr' ? 'Monde 3D' : 'My 3D World'}</span>
          </button>
        )}

        {/* Smart Schedule Optimizer Button */}
        <button
          type="button"
          onClick={onSmartRedistribute}
          title={isAr ? 'توزيع ذكي وفق منطق الطاقة المعرفية' : 'Redistribution intelligente (charge cognitive)'}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md cursor-pointer ${
            isSmartDistributed
              ? 'bg-violet-600 hover:bg-violet-500 text-white shadow-violet-500/25'
              : 'bg-violet-500/10 hover:bg-violet-500/20 text-violet-600 dark:text-violet-400 border border-violet-500/30'
          }`}
        >
          <Brain className="w-3.5 h-3.5" />
          <span>{isAr ? 'توزيع ذكي' : 'Optimiser'}</span>
        </button>

        {/* Consecutive Task Merge Mode Toggle */}
        <button
          type="button"
          onClick={onToggleMergeMode}
          title={isAr ? 'دمج الحصص المتتالية ذات نفس المادة' : 'Fusionner les séances consécutives (même matière)'}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md cursor-pointer ${
            isMergeMode
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/25'
              : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{isAr ? 'دمج' : 'Fusion'}</span>
        </button>

        {isSmartDistributed && (
          <button
            type="button"
            onClick={onRevertSmart}
            title={isAr ? 'استعادة التوزيع الأصلي' : 'Restaurer le planning original'}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-xs font-bold transition-all active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'تراجع' : 'Annuler'}</span>
          </button>
        )}
      </div>

      {/* Right: Day Selector Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <button
          type="button"
          onClick={onToggleStudyHistory}
          aria-expanded={isStudyHistoryOpen}
          className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer ${
            isStudyHistoryOpen
              ? 'border-teal-500/40 bg-teal-500/10 text-teal-700 dark:text-teal-300 shadow-xs'
              : 'border-slate-200/80 bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
          }`}
        >
          <CalendarRange className="h-3.5 w-3.5" />
          {isAr ? 'سجل الدراسة' : language === 'en' ? 'Study history' : 'Historique'}
        </button>

        <button
          type="button"
          onClick={onJumpToToday}
          className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-xs ${
            selectedDay === todayId
              ? 'border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/30'
              : 'border-slate-200/80 bg-slate-100/80 text-slate-700 hover:bg-slate-200/70 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
          }`}
          title={isAr ? 'الانتقال المباشر إلى اليوم الحالي' : language === 'fr' ? "Aller au jour d'aujourd'hui" : 'Go to today'}
        >
          <Compass className="h-3.5 w-3.5 text-sky-500 shrink-0" />
          <span>{isAr ? 'اختر مكان' : language === 'fr' ? "Aller à aujourd'hui" : 'Go to today'}</span>
        </button>

        {DAYS_OF_WEEK.map((d) => {
          const isSelected = selectedDay === d.id;
          const isToday = d.id === todayId;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDay(d.id)}
              className={`relative px-3.5 py-1 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex flex-col items-center justify-center min-h-[36px] ${
                isSelected
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/25'
                  : isToday
                    ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40 ring-1 ring-amber-400/30'
                    : 'bg-slate-100/80 hover:bg-slate-200/70 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {isToday && (
                <span
                  className={`flex items-center gap-0.5 text-[9px] font-black leading-none mb-0.5 ${
                    isSelected ? 'text-amber-200' : 'text-amber-500 dark:text-amber-400'
                  }`}
                >
                  <span className="text-[10px]">★</span>
                  <span>{isAr ? 'اليوم' : language === 'fr' ? "Aujourd'hui" : 'Today'}</span>
                </span>
              )}
              <span>{isAr ? d.nameAr : d.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
