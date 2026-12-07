import React from 'react';
import { Brain, CalendarClock, ChevronRight, Flame, Quote, RefreshCw } from 'lucide-react';
import { AppLanguage, HabitItem, LessonItem } from '../../types';
import { preloadTab } from '../../utils/tabPreloader';

interface QuickLaunchpadRowProps {
  language: AppLanguage;
  todayStr: string;
  lessons: LessonItem[];
  habits: HabitItem[];
  quote: { text: string; author: string };
  onNextQuote: () => void;
  onNavigateTab: (tabId: string) => void;
}

/** Bento Row 4: Quick Launchpad cards + Motivational Quote tile. */
export const QuickLaunchpadRow: React.FC<QuickLaunchpadRowProps> = ({
  language,
  todayStr,
  lessons,
  habits,
  quote,
  onNextQuote,
  onNavigateTab,
}) => {
  const isAr = language === 'ar';
  const dueLessonsCount = lessons.filter((l) => l.nextReviewDate <= todayStr).length;

  const tiles = [
    {
      tab: 'timeblocking',
      icon: CalendarClock,
      title: isAr ? 'جدول الحصص والتخطيط' : 'Time Blocking Planner',
      subtitle: isAr ? 'تنظيم الوقت ومخطط الحصص' : 'Glisser-déposer stickers & blocs',
      subColor: 'text-slate-400',
      tint: 'to-teal-50/30 dark:to-[#122432]/95 hover:border-teal-500/50',
      bar: 'from-teal-500 to-emerald-500',
      iconBox: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
      chevronHover: 'group-hover:text-teal-500',
    },
    {
      tab: 'revision',
      icon: Brain,
      title: isAr ? 'المراجعة التكرارية الذكية' : 'Révision Leitner',
      subtitle: `${dueLessonsCount} ${isAr ? 'دروس مستحقة' : 'leçons à réviser'}`,
      subColor: 'text-purple-600 dark:text-purple-400 font-semibold',
      tint: 'to-purple-50/30 dark:to-[#1f1936]/95 hover:border-purple-500/50',
      bar: 'from-purple-500 to-indigo-500',
      iconBox: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
      chevronHover: 'group-hover:text-purple-500',
    },
    {
      tab: 'habits',
      icon: Flame,
      title: isAr ? 'عادات الانضباط' : 'Rituels & Habitudes',
      subtitle: `${habits.length} ${isAr ? 'عادات يومية مبرمجة' : 'habitudes actives'}`,
      subColor: 'text-slate-400',
      tint: 'to-amber-50/30 dark:to-[#261e1b]/95 hover:border-amber-500/50',
      bar: 'from-amber-500 to-orange-500',
      iconBox: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      chevronHover: 'group-hover:text-amber-500',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {tiles.map((tile) => {
        const Icon = tile.icon;
        return (
          <div
            key={tile.tab}
            onClick={() => onNavigateTab(tile.tab)}
            onMouseEnter={() => preloadTab(tile.tab)}
            onFocus={() => preloadTab(tile.tab)}
            className="bento-card p-4 sm:p-5 rounded-3xl bg-white/95 dark:bg-[#0B1728]/95 border border-slate-200/80 dark:border-white/[0.08] shadow-xs hover:shadow-lg hover:-translate-y-0.5 hover:border-teal-500/40 transition-all duration-200 cursor-pointer flex flex-col justify-between group relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform ${tile.iconBox}`}>
                <Icon className="w-4 h-4" />
              </div>
              <ChevronRight className={`w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform ${tile.chevronHover}`} />
            </div>
            <div className="mt-3.5">
              <div className="text-sm font-bold text-slate-900 dark:text-white">{tile.title}</div>
              <div className={`text-[11px] mt-0.5 tabular-nums ${tile.subColor}`}>{tile.subtitle}</div>
            </div>
          </div>
        );
      })}

      {/* Launchpad 4: Motivational Quote Bento Tile */}
      <div className="bento-card p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-teal-50/70 via-white to-slate-50 dark:from-[#0D212F]/95 dark:via-[#0B1728]/95 dark:to-[#0A1423]/95 border border-teal-500/25 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between group relative overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-teal-600 dark:text-teal-400 text-xs font-bold tracking-wide">
            <Quote className="w-3.5 h-3.5 text-teal-500 shrink-0" />
            <span>{isAr ? 'جرعة تحفيز' : 'Inspiration'}</span>
          </div>
          <button
            type="button"
            onClick={onNextQuote}
            className="p-1.5 rounded-xl text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            title={isAr ? 'تغيير الحكمة' : 'Changer'}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-xs font-medium text-slate-700 dark:text-slate-200 italic line-clamp-2 mt-2 leading-relaxed">
          "{quote.text}"
        </p>
        <span className="text-[10px] text-slate-400 font-semibold block mt-1">
          — {quote.author}
        </span>
      </div>
    </div>
  );
};
