import React from 'react';
import { ChevronRight, GraduationCap } from 'lucide-react';
import { AppLanguage } from '../../types';
import { preloadTab } from '../../utils/tabPreloader';

export interface SubjectMasteryItem {
  id: string;
  name: string;
  coefficient: number;
  averageGrade: number | null;
  doneTasks: number;
  totalTasks: number;
  taskProgress: number;
  lessonsCount: number;
  theme: {
    cardBg: string;
    borderColor: string;
    hoverBorder: string;
    progressGradient: string;
    accentText: string;
    badgeBg: string;
    dotBg: string;
  };
}

interface SubjectMasteryGridProps {
  language: AppLanguage;
  subjects: SubjectMasteryItem[];
  onSelectSubject: (subjectName: string) => void;
  onNavigateTab: (tabId: string) => void;
}

/** Bento Row 2.5: Core Baccalaureate Subjects Mastery Grid. */
export const SubjectMasteryGrid: React.FC<SubjectMasteryGridProps> = ({
  language,
  subjects,
  onSelectSubject,
  onNavigateTab,
}) => {
  const isAr = language === 'ar';

  return (
    <div className="bento-card rounded-3xl bg-white/95 dark:bg-[#0B1728]/95 border border-slate-200/80 dark:border-white/[0.08] p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-white/[0.06] pb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>{isAr ? 'مواد البكالوريا ومستوى الجاهزية' : 'Matières du Baccalauréat & Préparation'}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
                {subjects.length} {isAr ? 'مواد أساسية' : 'matières clés'}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isAr
                ? 'انقر على أي مادة لاختيارها فوراً في شريط المهام أو متابعة تقدمها'
                : 'Cliquez sur une matière pour la sélectionner dans vos tâches ou réviser'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('average')}
          onMouseEnter={() => preloadTab('average')}
          onFocus={() => preloadTab('average')}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:text-teal-500 flex items-center gap-1 shrink-0 self-end sm:self-center cursor-pointer transition-colors"
        >
          <span>{isAr ? 'سجل النقط والمعاملات' : 'Toutes les matières'}</span>
          <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {subjects.map((subj) => (
          <div
            key={subj.id}
            onClick={() => onSelectSubject(subj.name)}
            className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/75 dark:bg-white/[0.025] hover:bg-white dark:hover:bg-white/[0.05] hover:border-teal-500/40 dark:hover:border-teal-400/40 transition-all duration-200 cursor-pointer flex flex-col justify-between group hover:shadow-md hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <div className={`w-2.5 h-2.5 rounded-full ${subj.theme.dotBg} ring-2 ring-white dark:ring-slate-900 shadow-xs`} />
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold tabular-nums border ${subj.theme.badgeBg}`}>
                Coeff {subj.coefficient}
              </span>
            </div>

            <div className="my-2.5">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-teal-600 dark:group-hover:text-teal-300 transition-colors">
                {subj.name}
              </div>
              <div className="flex items-baseline gap-1 mt-0.5 tabular-nums">
                {subj.averageGrade !== null ? (
                  <>
                    <span className={`text-sm font-black ${subj.theme.accentText}`}>
                      {subj.averageGrade.toFixed(1)}
                    </span>
                    <span className="text-[10px] text-slate-400">/ 20</span>
                  </>
                ) : (
                  <span className="text-[10px] text-slate-400 font-medium">
                    {subj.lessonsCount > 0
                      ? `${subj.lessonsCount} ${isAr ? 'دروس' : 'leçons'}`
                      : isAr
                        ? 'قيد الإعداد'
                        : 'En cours'}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium tabular-nums">
                <span>
                  {subj.doneTasks}/{subj.totalTasks} {isAr ? 'مهام' : 'tâches'}
                </span>
                <span>{subj.taskProgress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200/70 dark:bg-slate-800/80 overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${subj.theme.progressGradient} rounded-full transition-all duration-300`}
                  style={{ width: `${subj.taskProgress}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
