import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { ArrowUpRight, Rocket, Sparkles, X, Zap } from 'lucide-react';
import { AppLanguage, FullAppData, TaskItem, TaskType } from '../types';
import { BAC_SUBJECTS, getSubjectCoefficient } from '../utils/constants';
import { evaluateTaskUrgency } from '../utils/taskVisualConfig';
import { DateTimeWheelPicker } from './shared/TimeWheelPicker';
import { CalendarHeatmap } from './gamification/CalendarHeatmap';
import { StudyHoursChartSkeleton } from './charts/StudyHoursChartSkeleton';
import AppleActivityCard, { type ActivityData } from './kokonutui/apple-activity-card';
import { DashboardGreetingBanner } from './dashboard/DashboardGreetingBanner';
import { CountdownStreakRow } from './dashboard/CountdownStreakRow';
import { KpiMetricsRow } from './dashboard/KpiMetricsRow';
import { SubjectMasteryGrid, type SubjectMasteryItem } from './dashboard/SubjectMasteryGrid';
import { DailyExecutionRow } from './dashboard/DailyExecutionRow';
import { QuickLaunchpadRow } from './dashboard/QuickLaunchpadRow';
import { chimePlayer } from '../utils/audio';
import { getT } from '../utils/i18n';
import { calculateDailyStreak, getLocalDateStr, getWeekDaysStreakStatus } from '../utils/streak';
import {
  SANCTUARY_WORLDS,
  getSanctuaryWorldById,
  localizeSanctuary,
} from '../features/study-universe/sanctuaryCatalog';
import {
  createInitialSanctuaryState,
  getSanctuaryWorldProgress,
  syncCompletedTimeBlocksToBank,
} from '../features/study-universe/sanctuaryProgression';
import type { SanctuaryLanguage } from '../features/study-universe/sanctuaryTypes';

const StudyHoursChart = lazy(() =>
  import('./charts/StudyHoursChart').then((m) => ({ default: m.StudyHoursChart }))
);

const StreakHistoryModal = lazy(() =>
  import('./gamification/StreakHistoryModal').then((m) => ({ default: m.StreakHistoryModal }))
);

interface DashboardProps {
  appData: FullAppData;
  language: AppLanguage;
  onNavigateTab: (tabId: string) => void;
  onToggleHomework: (id: string) => void;
  onToggleTaskComplete?: (id: string) => void;
  onAddTask?: (task: Omit<TaskItem, 'id' | 'createdAt'>) => void;
  onDeleteTask?: (id: string) => void;
  onOpenFocusMode?: () => void;
  onUpdateBacDate: (newDate: string, newStartDate?: string) => void;
}

// Motivational Quotes by period
const QUOTES_POOL = {
  morning: [
    { text: 'النجاح لا يأتي بالصدفة، بل هو ثمرة الانضباط الصباحي والعمل الجاد المستمر.', author: 'حكمة اليوم', lang: 'ar' },
    { text: 'Chaque matin est une nouvelle chance d’avancer d’un pas vers l’excellence au Bac.', author: 'Discipline', lang: 'fr' },
    { text: 'Early mornings and quiet hours build extraordinary academic triumphs.', author: 'Focus', lang: 'en' },
  ],
  afternoon: [
    { text: 'لا تستسلم في منتصف الطريق، فالإصرار هو الفارق بين العادي والمتميز.', author: 'العزيمة', lang: 'ar' },
    { text: 'La constance bat le talent lorsque le talent ne s’exerce pas constamment.', author: 'Régularité', lang: 'fr' },
    { text: 'Small consistent efforts compounded daily produce massive exam success.', author: 'Consistency', lang: 'en' },
  ],
  evening: [
    { text: 'حصاد التعب نجاح، ولذة التفوق تنسيك كل سهر وبذل.', author: 'الطموح', lang: 'ar' },
    { text: 'Le repos bien mérité prépare la concentration de demain.', author: 'Sagesse', lang: 'fr' },
    { text: 'Review today’s gains and sleep with the peace of a day well spent.', author: 'Reflection', lang: 'en' },
  ],
};

// Daily minimums used by the dashboard activity rings
const DAILY_STUDY_TARGET_HOURS = 4;
const DAILY_TASK_TARGET = 5;

const SUBJECT_THEMES: Record<string, SubjectMasteryItem['theme']> = {
  math: {
    cardBg: 'bg-teal-50/50 dark:bg-teal-950/20',
    borderColor: 'border-teal-200/70 dark:border-teal-900/40',
    hoverBorder: 'hover:border-teal-500/60 hover:shadow-teal-500/5',
    progressGradient: 'from-teal-500 to-emerald-500',
    accentText: 'text-teal-700 dark:text-teal-300',
    badgeBg: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25',
    dotBg: 'bg-teal-500',
  },
  physics: {
    cardBg: 'bg-sky-50/50 dark:bg-sky-950/20',
    borderColor: 'border-sky-200/70 dark:border-sky-900/40',
    hoverBorder: 'hover:border-sky-500/60 hover:shadow-sky-500/5',
    progressGradient: 'from-sky-500 to-blue-600',
    accentText: 'text-sky-700 dark:text-sky-300',
    badgeBg: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
    dotBg: 'bg-sky-500',
  },
  biology: {
    cardBg: 'bg-emerald-50/50 dark:bg-emerald-950/20',
    borderColor: 'border-emerald-200/70 dark:border-emerald-900/40',
    hoverBorder: 'hover:border-emerald-500/60 hover:shadow-emerald-500/5',
    progressGradient: 'from-emerald-500 to-green-600',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    badgeBg: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    dotBg: 'bg-emerald-500',
  },
  philosophy: {
    cardBg: 'bg-purple-50/50 dark:bg-purple-950/20',
    borderColor: 'border-purple-200/70 dark:border-purple-900/40',
    hoverBorder: 'hover:border-purple-500/60 hover:shadow-purple-500/5',
    progressGradient: 'from-purple-500 to-indigo-600',
    accentText: 'text-purple-700 dark:text-purple-300',
    badgeBg: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25',
    dotBg: 'bg-purple-500',
  },
  french: {
    cardBg: 'bg-amber-50/50 dark:bg-amber-950/20',
    borderColor: 'border-amber-200/70 dark:border-amber-900/40',
    hoverBorder: 'hover:border-amber-500/60 hover:shadow-amber-500/5',
    progressGradient: 'from-amber-500 to-orange-500',
    accentText: 'text-amber-700 dark:text-amber-300',
    badgeBg: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    dotBg: 'bg-amber-500',
  },
  english: {
    cardBg: 'bg-indigo-50/50 dark:bg-indigo-950/20',
    borderColor: 'border-indigo-200/70 dark:border-indigo-900/40',
    hoverBorder: 'hover:border-indigo-500/60 hover:shadow-indigo-500/5',
    progressGradient: 'from-indigo-500 to-blue-600',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    badgeBg: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
    dotBg: 'bg-indigo-500',
  },
};

function getPeriod(): 'morning' | 'afternoon' | 'evening' {
  const hr = new Date().getHours();
  if (hr < 12) return 'morning';
  if (hr < 18) return 'afternoon';
  return 'evening';
}

export const Dashboard: React.FC<DashboardProps> = ({
  appData,
  language,
  onNavigateTab,
  onToggleHomework,
  onToggleTaskComplete,
  onAddTask,
  onDeleteTask,
  onOpenFocusMode,
  onUpdateBacDate,
}) => {
  const t = getT(language);
  const isAr = language === 'ar';
  const todayStr = getLocalDateStr();

  // Inline Quick Add Task on Dashboard
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [quickTaskSubject, setQuickTaskSubject] = useState(BAC_SUBJECTS[0].name);
  const [quickTaskPriority, setQuickTaskPriority] = useState<'urgent' | 'high' | 'medium' | 'low'>('high');
  const [quickTaskType, setQuickTaskType] = useState<TaskType>('homework');
  const [taskFilter, setTaskFilter] = useState<'all' | 'todo' | 'completed'>('all');
  const [isStreakHistoryOpen, setIsStreakHistoryOpen] = useState(false);

  const urgentAttentionTasks = useMemo(() => {
    return (appData.tasks || []).filter((task) => {
      if (task.status === 'completed') return false;
      const urgency = evaluateTaskUrgency(task.dueDate, task.dueTime, task.priority, language);
      return urgency.isUrgentAttention || task.priority === 'urgent' || task.priority === 'high';
    });
  }, [appData.tasks, language]);

  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isEditDateOpen, setIsEditDateOpen] = useState(false);
  const [newBacDate, setNewBacDate] = useState(
    appData.settings.baccalaureateDate?.slice(0, 16) || '2027-06-10T08:00'
  );
  const [newStartDate, setNewStartDate] = useState(
    appData.settings.academicYearStartDate?.slice(0, 16) || '2026-09-07T08:00'
  );

  useEffect(() => {
    if (appData.settings.baccalaureateDate) {
      setNewBacDate(appData.settings.baccalaureateDate.slice(0, 16));
    }
    if (appData.settings.academicYearStartDate) {
      setNewStartDate(appData.settings.academicYearStartDate.slice(0, 16));
    }
  }, [appData.settings.baccalaureateDate, appData.settings.academicYearStartDate]);

  const [quoteIndex, setQuoteIndex] = useState(0);
  const period = getPeriod();
  const currentQuotes = QUOTES_POOL[period];
  const quote = currentQuotes[quoteIndex % currentQuotes.length];

  useEffect(() => {
    const target = new Date(appData.settings.baccalaureateDate || '2026-06-10T08:00:00').getTime();

    const update = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [appData.settings.baccalaureateDate]);

  const weightedAverage = useMemo(() => {
    if (!appData.grades || appData.grades.length === 0) return null;
    let pts = 0;
    let coeff = 0;
    appData.grades.forEach((g) => {
      pts += g.grade * g.coeff;
      coeff += g.coeff;
    });
    return coeff > 0 ? pts / coeff : null;
  }, [appData.grades]);

  const goalsCompletion = useMemo(() => {
    const goals = appData.goals || [];
    if (goals.length === 0) return 0;
    const done = goals.filter((g) => g.done).length;
    return Math.round((done / goals.length) * 100);
  }, [appData.goals]);

  const upcomingExams = useMemo(() => {
    return (appData.quizzes || []).filter((q) => q.status === 'upcoming').slice(0, 3);
  }, [appData.quizzes]);

  const pendingHw = useMemo(() => {
    return (appData.homework || []).filter((h) => h.status !== 'submitted').slice(0, 4);
  }, [appData.homework]);

  const streakData = useMemo(() => {
    return calculateDailyStreak(appData.tasks || [], [], appData.timeBlocks || []);
  }, [appData.tasks, appData.timeBlocks]);

  const weekDays = useMemo(() => {
    return getWeekDaysStreakStatus(streakData.completedDates, language);
  }, [streakData.completedDates, language]);

  const sanctuarySummary = useMemo(() => {
    const locale: SanctuaryLanguage = language === 'ar' || language === 'fr' ? language : 'en';
    const synced = syncCompletedTimeBlocksToBank(
      appData.sanctuary || createInitialSanctuaryState(),
      appData.timeBlocks || []
    );
    const worldDef = getSanctuaryWorldById(synced.currentWorldId) || SANCTUARY_WORLDS[0];
    const progress = getSanctuaryWorldProgress(synced, worldDef.id);
    const bankedMins = Math.floor(synced.bankedBuildSeconds / 60);
    const colonyTier = Math.min(3, Math.floor((streakData.currentStreak + synced.completedElementIds.length) / 5));
    return { locale, synced, worldDef, progress, bankedMins, colonyTier };
  }, [appData.sanctuary, appData.timeBlocks, streakData.currentStreak, language]);

  const activityRings = useMemo<ActivityData[]>(() => {
    const goals = appData.goals || [];
    const goalsDone = goals.filter((g) => g.done).length;

    return [
      {
        label: isAr ? 'الدراسة' : language === 'fr' ? 'ÉTUDE' : 'STUDY',
        color: '#14B8A6',
        colorEnd: '#5EEAD4',
        size: 200,
        current: streakData.todayStudyHours,
        target: DAILY_STUDY_TARGET_HOURS,
        unit: isAr ? 'س' : 'h',
      },
      {
        label: isAr ? 'المهام' : language === 'fr' ? 'TÂCHES' : 'TASKS',
        color: '#6366F1',
        colorEnd: '#A5B4FC',
        size: 160,
        current: streakData.todayTasksCompletedCount,
        target: DAILY_TASK_TARGET,
        unit: isAr ? 'مهمة' : language === 'fr' ? 'tâches' : 'tasks',
      },
      {
        label: isAr ? 'الأهداف' : language === 'fr' ? 'OBJECTIFS' : 'GOALS',
        color: '#F59E0B',
        colorEnd: '#FCD34D',
        size: 120,
        current: goalsDone,
        target: Math.max(goals.length, 1),
        unit: isAr ? 'هدف' : language === 'fr' ? 'objectifs' : 'goals',
      },
    ];
  }, [appData.goals, streakData.todayStudyHours, streakData.todayTasksCompletedCount, isAr, language]);

  const handleQuickSubmitTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskTitle.trim() || !onAddTask) return;

    onAddTask({
      title: quickTaskTitle.trim(),
      subject: quickTaskSubject,
      priority: quickTaskPriority,
      status: 'todo',
      type: quickTaskType,
      dueDate: todayStr,
      progressPercentage: 0,
    });

    chimePlayer.playChime('add');
    setQuickTaskTitle('');
  };

  const handleAddPresetTask = (
    title: string,
    subject: string,
    priority: 'urgent' | 'high' | 'medium' | 'low' = 'high',
    type: TaskType = 'revision'
  ) => {
    if (!onAddTask) return;
    onAddTask({
      title,
      subject,
      priority,
      status: 'todo',
      type,
      dueDate: todayStr,
      progressPercentage: 0,
    });
    chimePlayer.playChime('add');
  };

  const handleSaveDate = (e: React.FormEvent) => {
    e.preventDefault();
    chimePlayer.playChime('add');
    onUpdateBacDate(newBacDate, newStartDate);
    setIsEditDateOpen(false);
  };

  const mentionText = useMemo(() => {
    if (weightedAverage === null) return null;
    if (weightedAverage >= 16) return { label: isAr ? 'ميزة حسن جداً ★★★' : 'Mention Très Bien ★★★', color: 'text-amber-500 dark:text-amber-400 bg-amber-500/10 border-amber-500/20' };
    if (weightedAverage >= 14) return { label: isAr ? 'ميزة حسن ★★' : 'Mention Bien ★★', color: 'text-teal-600 dark:text-teal-400 bg-teal-500/10 border-teal-500/20' };
    if (weightedAverage >= 12) return { label: isAr ? 'ميزة مستحسن ★' : 'Mention Assez Bien ★', color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20' };
    if (weightedAverage >= 10) return { label: isAr ? 'ميزة مقبول' : 'Mention Passable', color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20' };
    return { label: isAr ? 'في طور التحسين' : 'En progression', color: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20' };
  }, [weightedAverage, isAr]);

  const { bacTrajectoryPercent, isBeforeStart } = useMemo(() => {
    const now = Date.now();
    const rawStart = appData.settings.academicYearStartDate;
    const startStr = !rawStart || rawStart.startsWith('2025') ? '2026-09-07T08:00:00' : rawStart;
    const startDate = new Date(startStr).getTime();
    const targetDate = new Date(appData.settings.baccalaureateDate || '2027-06-10T08:00:00').getTime();

    if (now < startDate) return { bacTrajectoryPercent: 0, isBeforeStart: true };
    if (now >= targetDate) return { bacTrajectoryPercent: 100, isBeforeStart: false };

    const totalDuration = targetDate - startDate;
    if (totalDuration <= 0) return { bacTrajectoryPercent: 0, isBeforeStart: false };

    const percent = Math.min(100, Math.max(0, Math.round(((now - startDate) / totalDuration) * 100)));
    return { bacTrajectoryPercent: percent, isBeforeStart: false };
  }, [appData.settings.academicYearStartDate, appData.settings.baccalaureateDate]);

  const { greetingText, periodBadge, formattedCurrentDate } = useMemo(() => {
    const d = new Date();
    const formatted = d.toLocaleDateString(
      isAr ? 'ar-MA' : language === 'fr' ? 'fr-FR' : 'en-US',
      { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    );

    let greet = '';
    let badge = '';
    if (period === 'morning') {
      greet = isAr ? 'صباح العزيمة والتركيز' : language === 'fr' ? 'Bonjour, préparez votre excellence' : 'Good morning, pursue excellence';
      badge = isAr ? 'فترة الصباح' : language === 'fr' ? 'Matinée Focus' : 'Morning Focus';
    } else if (period === 'afternoon') {
      greet = isAr ? 'مساء الجد والاجتهاد' : language === 'fr' ? 'Bel après-midi de révision' : 'Productive afternoon';
      badge = isAr ? 'فترة الظهيرة' : language === 'fr' ? 'Après-midi Actif' : 'Afternoon Study';
    } else {
      greet = isAr ? 'أمسية مراجعة هادئة' : language === 'fr' ? 'Soirée de consolidation & calme' : 'Quiet evening review';
      badge = isAr ? 'فترة المساء' : language === 'fr' ? 'Session Soirée' : 'Evening Review';
    }

    return { greetingText: greet, periodBadge: badge, formattedCurrentDate: formatted };
  }, [isAr, language, period]);

  const coreSubjectsData = useMemo<SubjectMasteryItem[]>(() => {
    const mainIds = ['math', 'physics', 'biology', 'philosophy', 'french', 'english'];
    const selected = BAC_SUBJECTS.filter((s) => mainIds.includes(s.id));

    return selected.map((subj) => {
      const subjectGrades = (appData.grades || []).filter(
        (g) => g.subject.toLowerCase() === subj.name.toLowerCase() || subj.name.toLowerCase().includes(g.subject.toLowerCase())
      );
      const avg =
        subjectGrades.length > 0
          ? subjectGrades.reduce((sum, g) => sum + g.grade, 0) / subjectGrades.length
          : null;

      const subjectTasks = (appData.tasks || []).filter((item) => item.subject === subj.name);
      const doneTasks = subjectTasks.filter((item) => item.status === 'completed').length;
      const totalTasks = subjectTasks.length;
      const taskProgress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
      const subjectLessons = (appData.lessons || []).filter((l) => l.subject === subj.name);
      const coefficient = getSubjectCoefficient(subj.name, appData.settings.customCoefficients);
      const theme = SUBJECT_THEMES[subj.id] || {
        cardBg: 'bg-slate-50/70 dark:bg-slate-900/40',
        borderColor: 'border-slate-200/80 dark:border-slate-800',
        hoverBorder: 'hover:border-teal-500/50',
        progressGradient: 'from-teal-500 to-indigo-500',
        accentText: 'text-teal-600 dark:text-teal-400',
        badgeBg: 'bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
        dotBg: subj.dotColor,
      };

      return {
        id: subj.id,
        name: subj.name,
        theme,
        coefficient,
        averageGrade: avg,
        doneTasks,
        totalTasks,
        taskProgress,
        lessonsCount: subjectLessons.length,
      };
    });
  }, [appData.grades, appData.tasks, appData.lessons, appData.settings.customCoefficients]);

  return (
    <div className="space-y-5 sm:space-y-6 pb-20">
      <DashboardGreetingBanner
        greetingText={greetingText}
        periodBadge={periodBadge}
        formattedCurrentDate={formattedCurrentDate}
        language={language}
        onNavigateTab={onNavigateTab}
        onOpenFocusMode={onOpenFocusMode}
      />

      <CountdownStreakRow
        language={language}
        t={t}
        baccalaureateDate={appData.settings.baccalaureateDate}
        timeLeft={timeLeft}
        bacTrajectoryPercent={bacTrajectoryPercent}
        isBeforeStart={isBeforeStart}
        streakData={streakData}
        weekDays={weekDays}
        onOpenEditDate={() => setIsEditDateOpen(true)}
        onOpenStreakHistory={() => setIsStreakHistoryOpen(true)}
      />

      <KpiMetricsRow
        language={language}
        t={t}
        weightedAverage={weightedAverage}
        mentionText={mentionText}
        goalsCompletion={goalsCompletion}
        goals={appData.goals || []}
        upcomingExams={upcomingExams}
        pendingHw={pendingHw}
        onNavigateTab={onNavigateTab}
      />

      {/* Apple-Style Activity Rings (Today's Momentum) */}
      <div className="bento-card relative overflow-hidden rounded-3xl bg-white/90 dark:bg-[#111726]/95 border border-slate-200/80 dark:border-white/[0.08] shadow-sm">
        <div className="absolute -top-20 -right-16 h-56 w-56 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <AppleActivityCard
          activities={activityRings}
          className="relative z-10 font-['Outfit']"
          title={
            isAr
              ? 'حلقات النشاط اليومي'
              : language === 'fr'
                ? 'Anneaux d’activité du jour'
                : 'Today’s Activity Rings'
          }
          titleAs="h3"
        />
      </div>

      <SubjectMasteryGrid
        language={language}
        subjects={coreSubjectsData}
        onSelectSubject={(subjectName) => {
          setQuickTaskSubject(subjectName);
          setTaskFilter('all');
        }}
        onNavigateTab={onNavigateTab}
      />

      <DailyExecutionRow
        language={language}
        t={t}
        tasks={appData.tasks || []}
        urgentAttentionTasks={urgentAttentionTasks}
        upcomingExams={upcomingExams}
        pendingHw={pendingHw}
        taskFilter={taskFilter}
        setTaskFilter={setTaskFilter}
        quickTaskTitle={quickTaskTitle}
        setQuickTaskTitle={setQuickTaskTitle}
        quickTaskSubject={quickTaskSubject}
        setQuickTaskSubject={setQuickTaskSubject}
        quickTaskPriority={quickTaskPriority}
        setQuickTaskPriority={setQuickTaskPriority}
        quickTaskType={quickTaskType}
        setQuickTaskType={setQuickTaskType}
        onQuickSubmitTask={handleQuickSubmitTask}
        onAddPresetTask={handleAddPresetTask}
        onToggleTaskComplete={onToggleTaskComplete}
        onDeleteTask={onDeleteTask}
        onToggleHomework={onToggleHomework}
        onNavigateTab={onNavigateTab}
        hasAddTask={Boolean(onAddTask)}
      />

      <Suspense fallback={<StudyHoursChartSkeleton />}>
        <StudyHoursChart
          timeBlocks={appData.timeBlocks}
          sanctuarySessions={appData.sanctuary ? Object.values(appData.sanctuary.sessions) : undefined}
          weeklyReviews={appData.weeklyReviews}
          academicYearStartDate={appData.settings.academicYearStartDate}
          baccalaureateDate={appData.settings.baccalaureateDate}
          language={language}
          onNavigateTab={onNavigateTab}
          onOpenFocusMode={onOpenFocusMode}
        />
      </Suspense>

      <CalendarHeatmap appData={appData} language={language} />

      {/* Compact 3D Living Study World Mini-Card */}
      <div className="bento-card relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-[#121a30] to-indigo-950/95 text-white p-4 sm:p-5 border border-indigo-500/25 shadow-lg">
        <div className="absolute -top-12 -end-10 h-36 w-36 rounded-full bg-amber-400/15 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -start-10 h-36 w-36 rounded-full bg-indigo-500/20 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
              <Rocket className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {isAr ? 'عالمي ثلاثي الأبعاد' : language === 'fr' ? 'Mon Monde 3D' : 'My 3D Study World'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-indigo-200">
                  {isAr ? `المستوى ${sanctuarySummary.synced.level}` : `Lv.${sanctuarySummary.synced.level}`}
                </span>
                {sanctuarySummary.bankedMins >= 1 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold inline-flex items-center gap-1">
                    <Zap className="w-2.5 h-2.5 fill-current" />
                    +{sanctuarySummary.bankedMins}m
                  </span>
                )}
              </div>
              <div className="text-sm sm:text-base font-extrabold truncate">
                {localizeSanctuary(sanctuarySummary.worldDef.name, sanctuarySummary.locale)}
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-300 flex-wrap">
                <span>
                  {sanctuarySummary.progress.completedElements}/{sanctuarySummary.progress.totalElements}{' '}
                  {isAr ? 'منشآت مكتملة' : language === 'fr' ? 'structures bâties' : 'structures built'}
                </span>
                <span className="text-slate-500">·</span>
                <span className="text-emerald-300 font-semibold">
                  {isAr
                    ? `نشاط المستعمرة: ${['هادئ', 'نشيط', 'مزدهر', 'خارق'][sanctuarySummary.colonyTier]}`
                    : language === 'fr'
                      ? `Vie colonie : ${['Calme', 'Active', 'Florissante', 'Débordante'][sanctuarySummary.colonyTier]}`
                      : `Colony life: ${['Calm', 'Active', 'Thriving', 'Bustling'][sanctuarySummary.colonyTier]}`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 sm:min-w-[230px] justify-between sm:justify-end">
            <div className="flex-1 sm:w-28 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono font-bold text-indigo-200">
                <span>{Math.round(sanctuarySummary.progress.ratio * 100)}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-sky-400 to-amber-400 transition-all duration-500"
                  style={{ width: `${Math.round(sanctuarySummary.progress.ratio * 100)}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('studyuniverse')}
              className="px-3.5 py-2 rounded-2xl bg-white text-slate-950 hover:bg-amber-300 text-xs font-extrabold shadow-md inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 active:scale-95"
            >
              <span>{isAr ? 'دخول العالم' : language === 'fr' ? 'Entrer' : 'Open World'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <QuickLaunchpadRow
        language={language}
        todayStr={todayStr}
        lessons={appData.lessons || []}
        habits={appData.habits || []}
        quote={quote}
        onNextQuote={() => setQuoteIndex((prev) => prev + 1)}
        onNavigateTab={onNavigateTab}
      />

      {/* Modal: Edit Baccalaureate Date */}
      {isEditDateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md">
          <div className="bg-white dark:bg-[#111726] text-slate-900 dark:text-white rounded-3xl max-w-md w-full p-6 sm:p-7 border border-slate-200 dark:border-white/10 shadow-2xl space-y-5 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold font-['Outfit']">
                {isAr ? 'تعديل موعد الامتحان' : "Modifier la date de l'examen"}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditDateOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDate} className="space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  {t('settings_start_date')}
                </label>
                <DateTimeWheelPicker
                  language={language}
                  required
                  value={newStartDate}
                  onChange={setNewStartDate}
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  {isAr
                    ? 'يبدأ احتساب النسبة المئوية للمسار الدراسي انطلاقاً من هذا التاريخ (0% يوم الإثنين).'
                    : 'Le compteur de progression (%) commence officiellement à cette date (0% le lundi).'}
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  {t('settings_exam_date')}
                </label>
                <DateTimeWheelPicker
                  language={language}
                  required
                  value={newBacDate}
                  onChange={setNewBacDate}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditDateOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold transition-all cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-500 hover:to-teal-400 text-white font-bold shadow-md shadow-teal-500/20 active:scale-95 transition-all cursor-pointer"
                >
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lazy-loaded Streak History & Calendar Modal */}
      {isStreakHistoryOpen && (
        <Suspense fallback={null}>
          <StreakHistoryModal
            isOpen={isStreakHistoryOpen}
            onClose={() => setIsStreakHistoryOpen(false)}
            appData={appData}
            language={language}
          />
        </Suspense>
      )}
    </div>
  );
};
