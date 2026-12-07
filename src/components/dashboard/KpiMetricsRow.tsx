import React from 'react';
import { Award, BookOpen, Calculator, ChevronRight, Target } from 'lucide-react';
import { AppLanguage, GoalItem, HomeworkItem, QuizItem } from '../../types';
import { ProgressRing } from '../shared/ProgressRing';
import { preloadTab } from '../../utils/tabPreloader';

interface KpiMetricsRowProps {
  language: AppLanguage;
  t: (key: any) => string;
  weightedAverage: number | null;
  mentionText: { label: string; color: string } | null;
  goalsCompletion: number;
  goals: GoalItem[];
  upcomingExams: QuizItem[];
  pendingHw: HomeworkItem[];
  onNavigateTab: (tabId: string) => void;
}

/** Bento Row 2: 4 Core KPI Metric Cards rendered uniformly from a declarative config. */
export const KpiMetricsRow: React.FC<KpiMetricsRowProps> = ({
  language,
  t,
  weightedAverage,
  mentionText,
  goalsCompletion,
  goals,
  upcomingExams,
  pendingHw,
  onNavigateTab,
}) => {
  const isAr = language === 'ar';
  const highPriorityHwCount = pendingHw.filter((h) => h.priority === 'high').length;
  const doneGoalsCount = goals.filter((g) => g.done).length;
  const avgPct = weightedAverage !== null ? Math.round((weightedAverage / 20) * 100) : 0;

  const cards = [
    {
      id: 'average',
      icon: Calculator,
      title: t('tile_avg'),
      cardTint: 'to-teal-50/25 dark:to-[#122432]/95 hover:border-teal-500/50',
      topBar: 'from-teal-500 via-teal-400 to-emerald-400',
      iconBox: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
      chevronHover: 'group-hover:text-teal-500',
      ringId: 'dash-avg-ring',
      ringProgress: avgPct,
      ringColors: { from: '#0D9488', to: '#14B8A6' },
      ringCenter: (
        <span className="text-[10px] font-black font-['Outfit'] text-teal-600 dark:text-teal-400">
          {weightedAverage !== null ? `${avgPct}%` : '—'}
        </span>
      ),
      metricValue: (
        <div className="flex items-baseline gap-1">
          <span className="text-2xl sm:text-3xl font-black font-['Outfit'] text-teal-700 dark:text-teal-300 tracking-tight">
            {weightedAverage !== null ? weightedAverage.toFixed(2) : '—'}
          </span>
          <span className="text-xs text-slate-400 font-bold">/ 20</span>
        </div>
      ),
      footer: mentionText ? (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-black border ${mentionText.color}`}>
          {mentionText.label}
        </span>
      ) : (
        <span className="text-[11px] text-slate-400 font-semibold">
          {isAr ? 'في انتظار إضافة النقط' : 'En attente de notes'}
        </span>
      ),
    },
    {
      id: 'goals',
      icon: Target,
      title: t('tile_goals'),
      cardTint: 'to-emerald-50/25 dark:to-[#102422]/95 hover:border-emerald-500/50',
      topBar: 'from-emerald-500 via-emerald-400 to-teal-400',
      iconBox: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      chevronHover: 'group-hover:text-emerald-500',
      ringId: 'dash-goals-ring',
      ringProgress: goalsCompletion,
      ringColors: { from: '#10B981', to: '#059669' },
      ringCenter: (
        <span className="text-[10px] font-black font-['Outfit'] text-emerald-600 dark:text-emerald-400">
          {goalsCompletion}%
        </span>
      ),
      metricValue: (
        <div className="text-2xl sm:text-3xl font-black font-['Outfit'] text-emerald-700 dark:text-emerald-300 tracking-tight">
          {goalsCompletion}%
        </div>
      ),
      footer: (
        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
          {doneGoalsCount} / {goals.length} {t('tile_goals_sub')}
        </span>
      ),
    },
    {
      id: 'quizzes',
      icon: Award,
      title: t('tile_exams'),
      cardTint: 'to-indigo-50/25 dark:to-[#181938]/95 hover:border-indigo-500/50',
      topBar: 'from-indigo-500 via-indigo-400 to-purple-500',
      iconBox: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      chevronHover: 'group-hover:text-indigo-500',
      ringId: 'dash-exams-ring',
      ringProgress: Math.min(100, upcomingExams.length * 20),
      ringColors: { from: '#6366F1', to: '#8B5CF6' },
      ringCenter: (
        <span className="text-[13px] font-black font-['Outfit'] text-indigo-600 dark:text-indigo-400">
          {upcomingExams.length}
        </span>
      ),
      metricValue: (
        <div className="text-2xl sm:text-3xl font-black font-['Outfit'] text-indigo-700 dark:text-indigo-300 tracking-tight">
          {upcomingExams.length}
        </div>
      ),
      footer: (
        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold truncate block">
          {upcomingExams.length > 0
            ? isAr
              ? `أقرب فرض: ${upcomingExams[0]?.subject || ''}`
              : `Prochain: ${upcomingExams[0]?.subject || ''}`
            : isAr
              ? 'لا توجد فروض مجدولة'
              : 'Aucune épreuve'}
        </span>
      ),
    },
    {
      id: 'homework',
      icon: BookOpen,
      title: t('tile_hw'),
      cardTint: 'to-amber-50/25 dark:to-[#221c1f]/95 hover:border-amber-500/50',
      topBar: 'from-amber-500 via-amber-400 to-rose-500',
      iconBox: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      chevronHover: 'group-hover:text-amber-500',
      ringId: 'dash-hw-ring',
      ringProgress:
        pendingHw.length > 0
          ? Math.min(100, Math.round((highPriorityHwCount / Math.max(1, pendingHw.length)) * 100))
          : 0,
      ringColors: { from: '#F59E0B', to: '#EF4444' },
      ringCenter: (
        <span className="text-[13px] font-black font-['Outfit'] text-amber-600 dark:text-amber-400">
          {pendingHw.length}
        </span>
      ),
      metricValue: (
        <div className="text-2xl sm:text-3xl font-black font-['Outfit'] text-amber-700 dark:text-amber-300 tracking-tight">
          {pendingHw.length}
        </div>
      ),
      footer: (
        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold truncate block">
          {highPriorityHwCount > 0
            ? isAr
              ? `${highPriorityHwCount} ذات أولوية قصوى`
              : `${highPriorityHwCount} prioritaires`
            : t('tile_hw_sub')}
        </span>
      ),
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            onClick={() => onNavigateTab(card.id)}
            onMouseEnter={() => preloadTab(card.id)}
            onFocus={() => preloadTab(card.id)}
            className={`bento-card p-5 rounded-3xl bg-gradient-to-br from-white via-white dark:from-[#0B1728]/95 dark:via-[#0E1C30]/95 border border-slate-200/80 dark:border-white/[0.08] shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col justify-between group relative overflow-hidden ${card.cardTint}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold shrink-0 ${card.iconBox}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-slate-600 dark:text-slate-400 text-xs font-bold tracking-wide truncate">
                  {card.title}
                </span>
              </div>
              <ChevronRight className={`w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-all shrink-0 ${card.chevronHover}`} />
            </div>

            <div className="my-3.5 flex items-center gap-3.5 tabular-nums">
              <ProgressRing
                progress={card.ringProgress}
                size={54}
                strokeWidth={5}
                gradientId={card.ringId}
                gradientColors={card.ringColors}
                centerContent={card.ringCenter}
              />
              <div>{card.metricValue}</div>
            </div>

            <div>{card.footer}</div>
          </div>
        );
      })}
    </div>
  );
};
