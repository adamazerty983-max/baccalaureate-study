import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Edit2,
  Flame,
  History,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { AppLanguage } from '../../types';
import { DailyStreakCalculation, WeekDayStreakStatus } from '../../utils/streak';
import { DuolingoStreakFlame } from '../gamification/DuolingoStreakFlame';

interface CountdownStreakRowProps {
  language: AppLanguage;
  t: (key: any) => string;
  baccalaureateDate: string;
  timeLeft: {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  };
  bacTrajectoryPercent: number;
  isBeforeStart: boolean;
  streakData: DailyStreakCalculation;
  weekDays: WeekDayStreakStatus[];
  onOpenEditDate: () => void;
  onOpenStreakHistory: () => void;
}

/** Bento Row 1: Exam Countdown & Trajectory (7 cols) + Daily Streak Flame (5 cols). */
export const CountdownStreakRow: React.FC<CountdownStreakRowProps> = ({
  language,
  t,
  baccalaureateDate,
  timeLeft,
  bacTrajectoryPercent,
  isBeforeStart,
  streakData,
  weekDays,
  onOpenEditDate,
  onOpenStreakHistory,
}) => {
  const isAr = language === 'ar';

  const countdownPods = [
    {
      value: timeLeft.days,
      label: t('days'),
      box: 'bg-teal-500/12 border-teal-400/30 hover:border-teal-400/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
      line: 'via-teal-300/60',
      text: 'text-teal-300',
      sub: 'text-teal-200/80',
    },
    {
      value: timeLeft.hours < 10 ? `0${timeLeft.hours}` : timeLeft.hours,
      label: t('hours'),
      box: 'bg-white/[0.045] border-white/[0.09] hover:border-teal-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]',
      line: 'via-white/25',
      text: 'text-slate-100',
      sub: 'text-slate-400',
    },
    {
      value: timeLeft.minutes < 10 ? `0${timeLeft.minutes}` : timeLeft.minutes,
      label: t('minutes'),
      box: 'bg-white/[0.045] border-white/[0.09] hover:border-teal-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]',
      line: 'via-white/25',
      text: 'text-slate-100',
      sub: 'text-slate-400',
    },
    {
      value: timeLeft.seconds < 10 ? `0${timeLeft.seconds}` : timeLeft.seconds,
      label: t('seconds'),
      box: 'bg-amber-500/10 border-amber-400/25 hover:border-amber-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]',
      line: 'via-amber-300/45',
      text: 'text-amber-300',
      sub: 'text-amber-200/75',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
      {/* Bento Box 1: Hero Exam Countdown & Trajectory (7 cols) */}
      <div className="lg:col-span-7 bento-card relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#091120] via-[#0E182A] to-[#14233D] text-white p-6 sm:p-7 border border-teal-500/25 shadow-2xl flex flex-col justify-between group">
        <div className="absolute -top-12 -right-12 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header Bar */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-400/30 text-teal-300 text-[11px] font-bold uppercase tracking-wider shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
              <span>{t('cd_eyebrow')}</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black font-['Outfit'] text-white tracking-tight leading-snug">
              {t('cd_title')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 flex items-center gap-2 flex-wrap">
              <Calendar className="w-4 h-4 text-teal-400 shrink-0" />
              <span>
                {isAr ? 'الموعد الرسمي المستهدف: ' : 'Date officielle ciblée : '}
                <strong className="text-teal-200 font-semibold px-2 py-0.5 rounded-lg bg-white/[0.06] border border-white/10 ml-1 inline-block">
                  {new Date(baccalaureateDate || '2026-06-10').toLocaleDateString(
                    isAr ? 'ar-MA' : 'fr-FR',
                    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
                  )}
                </strong>
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenEditDate}
            className="self-start sm:self-center flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-teal-200 text-xs font-bold transition-all duration-200 border border-white/15 cursor-pointer hover:border-teal-400/40 shadow-xs active:scale-95 shrink-0"
            title={isAr ? 'تعديل موعد الامتحان' : "Modifier la date de l'examen"}
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>{t('edit')}</span>
          </button>
        </div>

        {/* 4 Precision Digital Countdown Pods */}
        <div className="relative z-10 grid grid-cols-4 gap-2 sm:gap-3.5 my-6 text-center">
          {countdownPods.map((pod) => (
            <div
              key={pod.label}
              className={`relative rounded-2xl border p-3 sm:p-4 shadow-inner group/pod transition-all duration-200 ${pod.box}`}
            >
              <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${pod.line} to-transparent`} />
              <div className={`text-2xl sm:text-4xl lg:text-[2.75rem] font-black font-mono tabular-nums tracking-tight leading-none ${pod.text}`}>
                {pod.value}
              </div>
              <div className={`text-[10px] sm:text-xs font-bold uppercase tracking-widest mt-1 ${pod.sub}`}>
                {pod.label}
              </div>
            </div>
          ))}
        </div>

        {/* Bac Trajectory Progress Rail */}
        <div className="relative z-10 pt-4 border-t border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span>
                {isAr ? 'مسار التحضير للامتحان الوطني' : "Trajectoire vers l'examen national"}
              </span>
            </span>
            <span className="text-teal-300 font-bold font-mono text-xs bg-white/[0.06] px-2.5 py-0.5 rounded-full border border-white/10">
              {timeLeft.days} {isAr ? 'يوم متبقٍ' : 'jours restants'}{' '}
              <span className="text-slate-300 font-normal">
                ({bacTrajectoryPercent}%{isBeforeStart ? (isAr ? ' - يبدأ الإثنين' : ' - Démarre lundi') : ''})
              </span>
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-black/40 border border-white/10 p-0.5 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-teal-400 via-emerald-400 to-indigo-400 rounded-full transition-all duration-700 shadow-[0_0_12px_rgba(20,184,166,0.5)]"
              style={{ width: `${bacTrajectoryPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Bento Box 2: Duolingo Daily Streak Flame (5 cols) */}
      <div
        className={`lg:col-span-5 bento-card relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#091120] via-[#0E182A] to-[#14233D] text-white p-6 sm:p-7 flex flex-col justify-between shadow-2xl transition-all duration-500 group ${
          streakData.isTodayCompleted
            ? 'border border-amber-500/30 hover:border-amber-500/50 shadow-[0_0_25px_rgba(245,158,11,0.12)]'
            : 'border border-sky-500/30 hover:border-sky-500/50 shadow-[0_0_25px_rgba(14,165,233,0.12)]'
        }`}
      >
        <div
          className={`absolute top-10 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full blur-3xl pointer-events-none transition-all duration-700 ${
            streakData.isTodayCompleted ? 'bg-amber-500/15' : 'bg-sky-500/15'
          }`}
        />

        {/* Streak History Action Button */}
        <button
          type="button"
          onClick={onOpenStreakHistory}
          className="absolute top-4 right-4 rtl:right-auto rtl:left-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 hover:border-amber-400/40 text-white text-xs font-bold transition-all hover:scale-105 active:scale-95 backdrop-blur-md shadow-lg cursor-pointer group/btn"
          title={isAr ? 'عرض سجل السلاسل والتقويم' : language === 'fr' ? 'Historique des séries & calendrier' : 'Streak history & calendar'}
        >
          <History className="w-3.5 h-3.5 text-amber-400 group-hover/btn:rotate-[-45deg] transition-transform duration-200" />
          <span className="text-[11px] font-extrabold tracking-wide">
            {isAr ? 'سجل السلاسل' : language === 'fr' ? 'Historique' : 'Streak History'}
          </span>
        </button>

        {/* Flame + Streak Count */}
        <div className="relative z-10 flex flex-col items-center text-center w-full">
          <div>
            <DuolingoStreakFlame size={120} isFrozen={!streakData.isTodayCompleted} />
          </div>

          <div className="text-5xl sm:text-6xl font-black font-mono tabular-nums text-white tracking-tight leading-none mt-2 drop-shadow-md">
            {streakData.currentStreak}
          </div>

          <div
            className={`text-base sm:text-lg font-black tracking-wide mt-1.5 flex items-center justify-center gap-1.5 ${
              streakData.isTodayCompleted ? 'text-amber-400' : 'text-sky-400'
            }`}
          >
            <Flame
              className={`w-4 h-4 shrink-0 ${
                streakData.isTodayCompleted ? 'fill-amber-400 text-amber-400' : 'fill-sky-400 text-sky-400'
              }`}
            />
            <span>
              {streakData.currentStreak > 0
                ? isAr
                  ? `${streakData.currentStreak} أيام متتالية!`
                  : language === 'fr'
                    ? `${streakData.currentStreak} jours de série !`
                    : `${streakData.currentStreak} day streak!`
                : isAr
                  ? '0 أيام متتالية'
                  : language === 'fr'
                    ? '0 jour de série'
                    : '0 day streak'}
            </span>
          </div>

          {/* Today logged hours & status pill */}
          <div className="flex items-center gap-2 mt-2.5">
            {streakData.todayStudyHours > 0 ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold shadow-xs">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{streakData.todayStudyHours}h {isAr ? 'ساعات اليوم' : 'étudiées'}</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-medium">
                <Zap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>{isAr ? 'في انتظار إنجاز أول مهمة اليوم' : "En attente d'activité aujourd'hui"}</span>
              </div>
            )}
          </div>
        </div>

        {/* 7-Days Progression Matrix */}
        <div className="relative z-10 w-full bg-black/45 border border-white/10 rounded-2xl p-3.5 sm:p-4 mt-5 space-y-3">
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
            {weekDays.map((day, idx) => (
              <div key={idx} className="flex flex-col items-center gap-1.5">
                <span
                  className={`text-[11px] font-bold ${
                    day.isToday
                      ? streakData.isTodayCompleted
                        ? 'text-amber-400'
                        : 'text-sky-400'
                      : day.status === 'done' || day.status === 'flame'
                        ? 'text-slate-200'
                        : 'text-slate-500'
                  }`}
                >
                  {day.name}
                </span>

                {day.status === 'done' && (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center font-black text-xs shadow-md shadow-amber-500/20">
                    <CheckCircle2 className="w-4 h-4 text-slate-950 stroke-[3]" />
                  </div>
                )}

                {day.status === 'flame' && (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center font-black text-xs shadow-md shadow-amber-500/30 ring-2 ring-amber-400/40">
                    <Flame className="w-4 h-4 fill-white stroke-[2]" />
                  </div>
                )}

                {day.status === 'empty' && (
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center transition-all ${
                      day.isToday
                        ? streakData.isTodayCompleted
                          ? 'border-2 border-amber-500 bg-amber-500/15 text-amber-400 shadow-xs'
                          : 'border-2 border-sky-500 bg-sky-500/15 text-sky-400 shadow-xs'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    {day.isToday && (
                      <span
                        className={`w-2 h-2 rounded-full animate-ping ${
                          streakData.isTodayCompleted ? 'bg-amber-400' : 'bg-sky-400'
                        }`}
                      />
                    )}
                  </div>
                )}

                {day.status === 'future' && (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/[0.04] border border-white/10 flex items-center justify-center" />
                )}
              </div>
            ))}
          </div>

          <div className="pt-2.5 border-t border-white/10 text-center text-xs font-medium">
            {streakData.isTodayCompleted ? (
              <span className="text-emerald-400 font-bold flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'تم إنجاز وتأكيد مهمة اليوم! الشعلة مشتعلة' : "Tâche validée ! Série active aujourd'hui"}</span>
                <Flame className="w-3.5 h-3.5 fill-current" />
              </span>
            ) : (
              <span className="text-sky-300 font-semibold flex items-center justify-center gap-1.5">
                <Flame className="w-3.5 h-3.5 fill-sky-400 text-sky-400 shrink-0" />
                <span>{isAr ? 'أكمل أي مهمة في الـ Planner لإشعال النار الذهبية!' : 'Complétez une tâche dans le Planner pour allumer la flamme dorée !'}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
