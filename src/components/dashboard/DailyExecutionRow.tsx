import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  Flame,
  GraduationCap,
  Plus,
  Trash2,
  Zap,
} from 'lucide-react';
import ParticleButton from '../kokonutui/particle-button';
import StackedEmptyState from '../kokonutui/stacked-empty-state';
import { AppLanguage, HomeworkItem, QuizItem, TaskItem, TaskType } from '../../types';
import { chimePlayer } from '../../utils/audio';
import { BAC_SUBJECTS } from '../../utils/constants';
import { evaluateTaskUrgency, TASK_TYPES_VISUAL } from '../../utils/taskVisualConfig';
import { preloadTab } from '../../utils/tabPreloader';

interface DailyExecutionRowProps {
  language: AppLanguage;
  t: (key: any) => string;
  tasks: TaskItem[];
  urgentAttentionTasks: TaskItem[];
  upcomingExams: QuizItem[];
  pendingHw: HomeworkItem[];
  taskFilter: 'all' | 'todo' | 'completed';
  setTaskFilter: (filter: 'all' | 'todo' | 'completed') => void;
  quickTaskTitle: string;
  setQuickTaskTitle: (v: string) => void;
  quickTaskSubject: string;
  setQuickTaskSubject: (v: string) => void;
  quickTaskPriority: 'urgent' | 'high' | 'medium' | 'low';
  setQuickTaskPriority: (v: 'urgent' | 'high' | 'medium' | 'low') => void;
  quickTaskType: TaskType;
  setQuickTaskType: (v: TaskType) => void;
  onQuickSubmitTask: (e: React.FormEvent) => void;
  onAddPresetTask: (title: string, subject: string, priority: 'urgent' | 'high' | 'medium' | 'low', type: TaskType) => void;
  onToggleTaskComplete?: (id: string) => void;
  onDeleteTask?: (id: string) => void;
  onToggleHomework: (id: string) => void;
  onNavigateTab: (tabId: string) => void;
  hasAddTask: boolean;
}

/** Bento Row 3: Daily Tasks & Interactive Streak Confirmation (8 cols) + Deadlines Radar (4 cols). */
export const DailyExecutionRow: React.FC<DailyExecutionRowProps> = ({
  language,
  t,
  tasks,
  urgentAttentionTasks,
  upcomingExams,
  pendingHw,
  taskFilter,
  setTaskFilter,
  quickTaskTitle,
  setQuickTaskTitle,
  quickTaskSubject,
  setQuickTaskSubject,
  quickTaskPriority,
  setQuickTaskPriority,
  quickTaskType,
  setQuickTaskType,
  onQuickSubmitTask,
  onAddPresetTask,
  onToggleTaskComplete,
  onDeleteTask,
  onToggleHomework,
  onNavigateTab,
  hasAddTask,
}) => {
  const isAr = language === 'ar';
  const completedCount = tasks.filter((item) => item.status === 'completed').length;
  const completionPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const filteredTasks = tasks.filter((task) => {
    if (taskFilter === 'todo') return task.status !== 'completed';
    if (taskFilter === 'completed') return task.status === 'completed';
    return true;
  });

  const filterButtons: { id: 'all' | 'todo' | 'completed'; label: string; activeText: string }[] = [
    { id: 'all', label: isAr ? 'الكل' : 'Toutes', activeText: 'text-teal-600 dark:text-teal-400' },
    { id: 'todo', label: isAr ? 'قيد الإنجاز' : 'À faire', activeText: 'text-teal-600 dark:text-teal-400' },
    { id: 'completed', label: isAr ? 'المكتملة' : 'Faites', activeText: 'text-emerald-600 dark:text-emerald-400' },
  ];

  const presetChips: {
    title: string;
    subject: string;
    priority: 'urgent' | 'high' | 'medium' | 'low';
    type: TaskType;
    label: string;
    icon: React.ReactNode;
    classes: string;
  }[] = [
    {
      title: 'Devoir Nombres Complexes',
      subject: 'Mathématiques',
      priority: 'high',
      type: 'homework',
      label: isAr ? 'واجب رياضيات' : 'Devoir Maths',
      icon: <BookOpen className="w-3 h-3 text-teal-600 dark:text-teal-400" />,
      classes: 'bg-teal-500/10 hover:bg-teal-500/20 text-teal-700 dark:text-teal-300 border-teal-500/25',
    },
    {
      title: 'Contrôle Continu Physique',
      subject: 'Physique-Chimie',
      priority: 'urgent',
      type: 'quiz',
      label: isAr ? 'فرض فيزياء' : 'Contrôle PC',
      icon: <Zap className="w-3 h-3 text-rose-600 dark:text-rose-400" />,
      classes: 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/25',
    },
    {
      title: 'Projet Recherche Philosophie',
      subject: 'Philosophie',
      priority: 'medium',
      type: 'project',
      label: isAr ? 'مشروع أستاذ' : 'Projet Philo',
      icon: <GraduationCap className="w-3 h-3 text-amber-600 dark:text-amber-400" />,
      classes: 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/25',
    },
    {
      title: 'Schéma Bilan SVT',
      subject: 'SVT',
      priority: 'medium',
      type: 'revision',
      label: isAr ? 'تلخيص SVT' : 'Bilan SVT',
      icon: <Brain className="w-3 h-3 text-sky-600 dark:text-sky-400" />,
      classes: 'bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 border-sky-500/25',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
      {/* Bento Box 5: Daily Tasks & Interactive Streak Confirmation (8 cols) */}
      <div className="lg:col-span-8 bento-card relative overflow-hidden rounded-3xl bg-white/95 dark:bg-[#0B1728]/95 border border-slate-200/80 dark:border-white/[0.08] p-5 sm:p-6 shadow-xs space-y-4">

        {/* Section Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0 shadow-xs">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{isAr ? 'المهام اليومية وتأكيد الشعلة' : 'Tâches Quotidiennes & Validation Série'}</span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
                  {completedCount} / {tasks.length}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'اضغط على زر الدائرة لتأكيد إنجاز المهمة وإشعال شعلة الانضباط'
                  : 'Cochez une tâche pour la valider et faire grimper votre série de révision'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl text-xs font-semibold border border-slate-200/60 dark:border-slate-800">
              {filterButtons.map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setTaskFilter(btn.id)}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                    taskFilter === btn.id
                      ? `bg-white dark:bg-slate-800 shadow-xs ${btn.activeText}`
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('tasks')}
              onMouseEnter={() => preloadTab('tasks')}
              onFocus={() => preloadTab('tasks')}
              className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:text-teal-500 flex items-center gap-1 shrink-0 ml-1 cursor-pointer transition-colors"
            >
              <span>{isAr ? 'عرض الكل' : 'Voir tout'}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </div>
        </div>

        {/* Daily Completion Progress Bar */}
        {tasks.length > 0 && (
          <div className="space-y-1.5 bg-slate-50/80 dark:bg-slate-900/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? 'نسبة إنجاز مهام اليوم:' : 'Progression des tâches :'}
              </span>
              <span className="font-black font-['Outfit'] text-teal-600 dark:text-teal-400">
                {completionPct}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Quick Add Task Input Form with Kokonut UI ParticleButton */}
        {hasAddTask && (
          <form
            onSubmit={onQuickSubmitTask}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-slate-50 dark:bg-slate-900/60 p-2 sm:p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80"
          >
            <input
              type="text"
              placeholder={
                isAr
                  ? 'أضف مهمة، واجب، أو فرض (مثال: واجب الأعداد العقدية ص 45)...'
                  : 'Ajouter une tâche, devoir ou contrôle (ex: Devoir Maths p.45)...'
              }
              value={quickTaskTitle}
              onChange={(e) => setQuickTaskTitle(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all placeholder:text-slate-400"
            />

            <div className="flex items-center gap-1.5 flex-wrap">
              <select
                value={quickTaskType}
                onChange={(e) => setQuickTaskType(e.target.value as TaskType)}
                className="px-2.5 py-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-white text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
                title={isAr ? 'نوع المهمة' : 'Type de tâche'}
              >
                <option value="homework">{isAr ? '📚 واجب منزلي' : '📚 Devoir'}</option>
                <option value="quiz">{isAr ? '⚡ فرض محروس' : '⚡ Contrôle'}</option>
                <option value="exam">{isAr ? '🎯 إمتحان' : '🎯 Examen'}</option>
                <option value="project">{isAr ? '🎓 مشروع أستاذ' : '🎓 Projet'}</option>
                <option value="revision">{isAr ? '🧠 مراجعة' : '🧠 Révision'}</option>
              </select>

              <select
                value={quickTaskSubject}
                onChange={(e) => setQuickTaskSubject(e.target.value)}
                className="px-2.5 py-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer max-w-[130px] truncate"
              >
                {BAC_SUBJECTS.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={quickTaskPriority}
                onChange={(e) => setQuickTaskPriority(e.target.value as 'urgent' | 'high' | 'medium' | 'low')}
                className="px-2.5 py-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
              >
                <option value="urgent">{isAr ? '🚨 قصوى' : '🚨 Urgent'}</option>
                <option value="high">{isAr ? '🔴 مرتفعة' : '🔴 Haute'}</option>
                <option value="medium">{isAr ? '🟡 متوسطة' : '🟡 Moyenne'}</option>
                <option value="low">{isAr ? '🟢 عادية' : '🟢 Normale'}</option>
              </select>

              <ParticleButton
                type="submit"
                disabled={!quickTaskTitle.trim()}
                successLabel={isAr ? 'تمت الإضافة' : 'Ajoutée'}
                pendingLabel={isAr ? 'جاري...' : 'Ajout...'}
                icon={<Plus className="w-4 h-4" />}
                className="h-10 px-4 rounded-xl bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-500 hover:to-teal-400 disabled:data-[status=idle]:opacity-50 text-white text-xs font-bold shadow-md shadow-teal-500/20 shrink-0 cursor-pointer"
              >
                <span>{isAr ? 'إضافة' : 'Ajouter'}</span>
              </ParticleButton>
            </div>
          </form>
        )}

        {/* Preset Quick Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-bold text-slate-400">
            {isAr ? 'إضافة سريعة مسبقة:' : 'Modèles rapides :'}
          </span>
          {presetChips.map((chip) => (
            <button
              key={chip.title}
              type="button"
              onClick={() => onAddPresetTask(chip.title, chip.subject, chip.priority, chip.type)}
              className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-xl font-semibold border transition-all cursor-pointer ${chip.classes}`}
            >
              {chip.icon}
              <span>{chip.label}</span>
            </button>
          ))}
        </div>

        {/* Urgent Spotlight Banner */}
        {urgentAttentionTasks.length > 0 && taskFilter !== 'completed' && (
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-rose-500/10 via-amber-500/10 to-transparent border-2 border-rose-500/30 dark:border-rose-500/40 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in duration-300">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-500/30 animate-pulse">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                  <span>
                    {isAr
                      ? `تنبيه: لديك ${urgentAttentionTasks.length} مهام أو واجبات عاجلة تتطلب تركيزك!`
                      : `Attention : ${urgentAttentionTasks.length} tâches/devoirs urgents requièrent votre attention !`}
                  </span>
                </div>
                <div className="text-[10px] text-slate-600 dark:text-slate-400 truncate">
                  {isAr
                    ? 'مهمة مستعجلة، انقر للانتقال إليها والبدء فوراً لضمان عدم التراكم:'
                    : 'Priorités immédiates pour votre examen :'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
              {urgentAttentionTasks.slice(0, 3).map((uTask) => (
                <button
                  key={uTask.id}
                  type="button"
                  onClick={() => {
                    chimePlayer.playChime('click');
                    onNavigateTab('tasks');
                  }}
                  onMouseEnter={() => preloadTab('tasks')}
                  onFocus={() => preloadTab('tasks')}
                  className="inline-flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 shadow-xs cursor-pointer transition-all active:scale-95"
                >
                  <Flame className="w-2.5 h-2.5 text-rose-500 fill-rose-500" />
                  <span className="max-w-[110px] truncate">{uTask.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tasks List with Visual Differentiation System */}
        <div className="space-y-2 pt-1 max-h-[380px] overflow-y-auto no-scrollbar">
          {filteredTasks.map((task) => {
            const isCompleted = task.status === 'completed';
            const subjectInfo = BAC_SUBJECTS.find((s) => s.name === task.subject);
            const typeVisual = TASK_TYPES_VISUAL[task.type || 'revision'] || TASK_TYPES_VISUAL.revision;
            const urgency = evaluateTaskUrgency(task.dueDate, task.dueTime, task.priority, language);
            const checklist = task.checklist || [];
            const checklistDone = checklist.filter((s) => s.completed).length;
            const TypeIcon = typeVisual.icon;

            return (
              <div
                key={task.id}
                className={`group flex items-center justify-between gap-3 p-3 sm:p-3.5 rounded-2xl border transition-all duration-200 relative overflow-hidden ${
                  isCompleted
                    ? 'bg-slate-50/70 dark:bg-slate-900/30 border-slate-200/50 dark:border-slate-800/50 opacity-75'
                    : urgency.isUrgentAttention
                      ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-500/40 dark:border-rose-500/30 shadow-xs hover:border-rose-500/60'
                      : 'bg-white dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800/80 hover:border-teal-500/40 hover:shadow-xs'
                }`}
              >
                <div className={`w-1.5 h-10 rounded-full shrink-0 ${isCompleted ? 'bg-slate-300 dark:bg-slate-700' : typeVisual.dotColor}`} />

                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (onToggleTaskComplete) {
                        if (isCompleted) {
                          chimePlayer.playChime('uncheck');
                        } else {
                          chimePlayer.playChime('complete');
                        }
                        onToggleTaskComplete(task.id);
                      }
                    }}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                      isCompleted
                        ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/20 scale-105'
                        : 'border-2 border-slate-300 dark:border-slate-600 text-transparent hover:border-teal-500 hover:bg-teal-500/10'
                    }`}
                    title={isAr ? 'تأكيد الإنجاز' : 'Valider la tâche'}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 group-hover:text-teal-500" />
                    )}
                  </button>

                  <div
                    onClick={() => onNavigateTab('tasks')}
                    onMouseEnter={() => preloadTab('tasks')}
                    onFocus={() => preloadTab('tasks')}
                    className="min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${typeVisual.badgeClass}`}>
                        <TypeIcon className="w-2.5 h-2.5" />
                        <span>{isAr ? typeVisual.labelAr : language === 'fr' ? typeVisual.labelFr : typeVisual.labelEn}</span>
                      </span>

                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold border border-slate-200/70 dark:border-slate-700/70">
                        <span className={`w-1.5 h-1.5 rounded-full ${subjectInfo?.dotColor || 'bg-teal-500'}`} />
                        <span>{task.subject}</span>
                      </span>

                      {!isCompleted && urgency.label && (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black border ${urgency.badgeClass}`}>
                          <Clock className="w-2.5 h-2.5" />
                          <span>{urgency.label}</span>
                        </span>
                      )}

                      {task.priority === 'urgent' && !isCompleted && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 rounded-md bg-rose-500 text-white font-black uppercase tracking-wider shadow-xs">
                          <Zap className="w-2.5 h-2.5 fill-white" />
                          <span>{isAr ? 'عاجل' : 'URGENT'}</span>
                        </span>
                      )}
                    </div>

                    <div
                      className={`text-sm font-bold truncate group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors ${
                        isCompleted ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {task.title}
                    </div>

                    {checklist.length > 0 && (
                      <div className="flex items-center gap-2 mt-1.5">
                        <div className="w-16 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-teal-500 transition-all duration-300"
                            style={{ width: `${Math.round((checklistDone / checklist.length) * 100)}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-slate-400">
                          {checklistDone}/{checklist.length} {isAr ? 'مراحل' : 'étapes'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('tasks')}
                    onMouseEnter={() => preloadTab('tasks')}
                    onFocus={() => preloadTab('tasks')}
                    className="p-1.5 rounded-xl text-slate-300 hover:text-teal-500 hover:bg-teal-500/10 transition-colors cursor-pointer"
                    title={isAr ? 'عرض التفاصيل' : 'Ouvrir'}
                  >
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </button>

                  {onDeleteTask && (
                    <button
                      type="button"
                      onClick={() => {
                        chimePlayer.playChime('delete');
                        onDeleteTask(task.id);
                      }}
                      className="p-1.5 rounded-xl text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer opacity-70 group-hover:opacity-100"
                      title={t('delete')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {filteredTasks.length === 0 && (
            <div className="py-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/40 dark:bg-slate-900/30">
              <StackedEmptyState
                icon={CheckSquare}
                accentClassName="bg-teal-600 text-white dark:bg-teal-500"
                title={
                  taskFilter === 'completed'
                    ? isAr
                      ? 'لم تُكمل أي مهمة بعد'
                      : 'Aucune tâche terminée'
                    : taskFilter === 'todo'
                      ? isAr
                        ? 'كل المهام منجزة!'
                        : 'Toutes les tâches sont faites !'
                      : isAr
                        ? 'قائمة المهام فارغة حالياً'
                        : 'Aucune tâche pour le moment'
                }
                description={
                  taskFilter === 'completed'
                    ? isAr
                      ? 'أكمل أي مهمة لإشعال شعلة اليوم.'
                      : 'Validez une tâche pour allumer votre flamme.'
                    : taskFilter === 'todo'
                      ? isAr
                        ? 'أحسنت! يمكنك إضافة هدف أو واجب جديد أعلاه.'
                        : 'Bravo ! Ajoutez un nouvel objectif ci-dessus.'
                      : isAr
                        ? 'اختر نموذجاً سريعاً أعلاه أو أضف مهمتك الأولى.'
                        : 'Utilisez un modèle rapide ou ajoutez votre première tâche.'
                }
                actions={
                  <button
                    type="button"
                    onClick={() => onNavigateTab('tasks')}
                    className="h-9 rounded-full bg-teal-600 hover:bg-teal-700 text-white px-4 font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
                  >
                    {isAr ? 'فتح إدارة المهام' : 'Gérer mes tâches'}
                  </button>
                }
              />
            </div>
          )}
        </div>
      </div>

      {/* Bento Box 6: Deadlines & Next Up Radar (4 cols) */}
      <div className="lg:col-span-4 bento-card relative overflow-hidden rounded-3xl bg-white/95 dark:bg-[#0B1728]/95 border border-slate-200/80 dark:border-white/[0.08] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>{isAr ? 'رادار الاستحقاقات القادمة' : 'Radar des Échéances'}</span>
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavigateTab('quizzes')}
                onMouseEnter={() => preloadTab('quizzes')}
                onFocus={() => preloadTab('quizzes')}
                className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {isAr ? 'فروض' : 'Quiz'}
              </button>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <button
                type="button"
                onClick={() => onNavigateTab('homework')}
                onMouseEnter={() => preloadTab('homework')}
                onFocus={() => preloadTab('homework')}
                className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                {isAr ? 'واجبات' : 'Devoirs'}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-indigo-500" />
              <span>{isAr ? 'أقرب الفروض' : 'Prochaines Épreuves'}</span>
            </div>
            {upcomingExams.slice(0, 2).map((exam) => (
              <div
                key={exam.id}
                onClick={() => onNavigateTab('quizzes')}
                onMouseEnter={() => preloadTab('quizzes')}
                onFocus={() => preloadTab('quizzes')}
                className="p-3 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/60 dark:border-indigo-800/40 flex items-center justify-between gap-2.5 cursor-pointer hover:border-indigo-400/60 hover:shadow-xs transition-all duration-200 group"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:underline">
                    {exam.title}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {exam.subject} • {exam.date}
                  </div>
                </div>
                <span className="text-[11px] font-black font-['Outfit'] text-indigo-600 dark:text-indigo-400 shrink-0 bg-white dark:bg-indigo-900/40 px-2 py-0.5 rounded-md border border-indigo-200 dark:border-indigo-700/60">
                  {exam.targetScore}/20
                </span>
              </div>
            ))}
            {upcomingExams.length === 0 && (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/60 dark:border-slate-800/60 text-center text-xs text-slate-400 font-medium">
                {t('no_exams')}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-amber-500" />
              <span>{isAr ? 'أقرب الواجبات' : 'Devoirs Urgents'}</span>
            </div>
            {pendingHw.slice(0, 2).map((hw) => (
              <div
                key={hw.id}
                className="p-3 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (hw.status === 'submitted') {
                        chimePlayer.playChime('uncheck');
                      } else {
                        chimePlayer.playChime('complete');
                      }
                      onToggleHomework(hw.id);
                    }}
                    className="w-7 h-7 rounded-lg border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center shrink-0 hover:border-amber-500 transition-colors cursor-pointer"
                  >
                    {hw.status === 'submitted' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  </button>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {hw.title}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {hw.subject} • {hw.dueDate}
                    </div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                  {hw.priority}
                </span>
              </div>
            ))}
            {pendingHw.length === 0 && (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/60 dark:border-slate-800/60 text-center text-xs text-slate-400 font-medium">
                {t('no_hw')}
              </div>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
          <span className="text-slate-400 font-medium text-[11px]">
            {isAr ? 'الجدول والمواعيد' : 'Planning complet'}
          </span>
          <button
            type="button"
            onClick={() => onNavigateTab('timeblocking')}
            onMouseEnter={() => preloadTab('timeblocking')}
            onFocus={() => preloadTab('timeblocking')}
            className="text-teal-600 dark:text-teal-400 font-bold hover:text-teal-500 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>{isAr ? 'فتح المخطط' : 'Ouvrir'}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
};
