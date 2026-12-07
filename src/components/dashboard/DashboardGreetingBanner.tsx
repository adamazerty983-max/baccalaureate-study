import React from 'react';
import { CalendarClock, GraduationCap, Sparkles, Zap } from 'lucide-react';
import GradientButton from '../kokonutui/gradient-button';
import { AppLanguage } from '../../types';
import { preloadTab } from '../../utils/tabPreloader';

interface DashboardGreetingBannerProps {
  greetingText: string;
  periodBadge: string;
  formattedCurrentDate: string;
  language: AppLanguage;
  onNavigateTab: (tabId: string) => void;
  onOpenFocusMode?: () => void;
}

/** Top executive greeting bar with Focus Mode CTA and Planner shortcut. */
export const DashboardGreetingBanner: React.FC<DashboardGreetingBannerProps> = ({
  greetingText,
  periodBadge,
  formattedCurrentDate,
  language,
  onNavigateTab,
  onOpenFocusMode,
}) => {
  const isAr = language === 'ar';

  return (
    <div className="bento-card relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-white/95 dark:bg-[#0B1728]/95 border border-slate-200/80 dark:border-white/[0.08] shadow-xs">
      <div className="pointer-events-none absolute -top-20 -right-12 h-48 w-48 rounded-full bg-teal-500/10 blur-3xl dark:bg-teal-400/10" />
      <div className="relative z-10 flex items-center gap-4 min-w-0">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shadow-md shadow-teal-500/20 ring-1 ring-white/20 shrink-0">
          <GraduationCap className="w-6 h-6" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
              {greetingText}
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20 shrink-0">
              <Sparkles className="w-3 h-3 text-teal-500" />
              <span>{periodBadge}</span>
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2 flex-wrap">
            <span className="capitalize font-medium">{formattedCurrentDate}</span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="text-teal-600 dark:text-teal-400 font-semibold">
              {isAr ? 'برنامج التفوق للبكالوريا الوطنية' : 'Objectif Mention Très Bien'}
            </span>
          </p>
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-2.5 self-end sm:self-center shrink-0">
        {onOpenFocusMode && (
          <GradientButton
            type="button"
            variant="emerald"
            onClick={onOpenFocusMode}
            icon={<Zap className="w-4 h-4 fill-amber-300 text-amber-300" />}
            className="h-10 rounded-xl px-4 cursor-pointer"
          >
            <span className="text-xs font-bold tracking-normal">
              {isAr ? 'جلسة تركيز فوري' : 'Session Focus'}
            </span>
          </GradientButton>
        )}
        <button
          type="button"
          onClick={() => onNavigateTab('timeblocking')}
          onMouseEnter={() => preloadTab('timeblocking')}
          onFocus={() => preloadTab('timeblocking')}
          className="h-10 flex items-center gap-2 px-3.5 rounded-xl bg-slate-100/80 hover:bg-slate-200/70 dark:bg-white/[0.06] dark:hover:bg-white/[0.11] text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200/80 dark:border-white/10 transition-all active:scale-[0.98] cursor-pointer"
        >
          <CalendarClock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          <span className="hidden sm:inline">{isAr ? 'المخطط' : 'Planning'}</span>
        </button>
      </div>
    </div>
  );
};
