import React from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Minus,
  Move,
  Pencil,
  Plus,
  Sliders,
  Sparkles,
  Timer,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import ParticleButton from '../kokonutui/particle-button';
import { AppLanguage } from '../../types';
import { BAC_SUBJECTS } from '../../utils/constants';
import { chimePlayer } from '../../utils/audio';
import { TimeWheelPicker } from '../shared/TimeWheelPicker';
import {
  DAYS_OF_WEEK,
  TIMETABLE_END_HOUR,
  clockInputToTimelineMinutes,
  displayTimelineTime,
  formatDurationArabic,
  formatDurationLabel,
  getSubjectDisplayName,
  minutesToClockInput,
  parseNaturalLanguageTask,
  timeToMinutes,
} from './plannerUtils';

interface PlannerTaskModalProps {
  isOpen: boolean;
  language: AppLanguage;
  editingBlockId: string | null;
  modalMode: 'rapide' | 'precision';
  setModalMode: (m: 'rapide' | 'precision') => void;
  naturalInput: string;
  setNaturalInput: (v: string) => void;
  taskTitle: string;
  setTaskTitle: (v: string) => void;
  taskSubject: string;
  setTaskSubject: (v: string) => void;
  subjectError: string;
  setSubjectError: (v: string) => void;
  taskNotes: string;
  setTaskNotes: (v: string) => void;
  modalDayOption: 'today' | 'tomorrow' | 'custom' | 'week';
  setModalDayOption: (v: 'today' | 'tomorrow' | 'custom' | 'week') => void;
  modalCustomDay: number;
  setModalCustomDay: (v: number) => void;
  selectedDay: number;
  modalStartMinutes: number;
  setModalStartMinutes: React.Dispatch<React.SetStateAction<number>>;
  modalDurationMinutes: number;
  setModalDurationMinutes: React.Dispatch<React.SetStateAction<number>>;
  isCustomTimeExpanded: boolean;
  setIsCustomTimeExpanded: (v: boolean) => void;
  isDetailsExpanded: boolean;
  setIsDetailsExpanded: (v: boolean) => void;
  isSubjectDropdownOpen: boolean;
  setIsSubjectDropdownOpen: (v: boolean) => void;
  subjectDropdownRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onApplyNaturalLanguage: () => void;
  onNotifyTitleValidated: (title: string) => void;
  onDurationPresetClick: (minutes: number) => void;
  onSetHours: (newHours: number) => void;
  onSetMinutes: (newMins: number) => void;
  onAdjustMinutesDelta: (delta: number) => void;
  onSaveModalTask: (e?: React.FormEvent, overrideSubject?: string, overrideTitle?: string) => void;
  onFormKeyDown: (e: React.KeyboardEvent<HTMLFormElement>) => void;
  onDeleteBlock: (blockId: string) => void;
}

const MINUTE_CHIPS = [
  { delta: -15, label: '-15د' },
  { delta: -5, label: '-5د' },
  { delta: -1, label: '-1د' },
  { delta: +1, label: '+1د' },
  { delta: +5, label: '+5د' },
  { delta: +15, label: '+15د' },
  { delta: +30, label: '+30د' },
];

const RAPID_PRESETS = [
  { mins: 15, label: '15m' },
  { mins: 25, label: '25m (Pomo)' },
  { mins: 30, label: '30m' },
  { mins: 45, label: '45m' },
  { mins: 60, label: '1h' },
  { mins: 75, label: '1h15' },
  { mins: 90, label: '1h30' },
  { mins: 120, label: '2h' },
  { mins: 150, label: '2h30' },
  { mins: 180, label: '3h' },
];

const PRECISION_PRESETS = [
  { mins: 5, label: '5m' },
  { mins: 10, label: '10m' },
  ...RAPID_PRESETS,
  { mins: 240, label: '4h' },
];

/** Add / Edit study session modal extracted from TimeBlockingTab. */
export const PlannerTaskModal: React.FC<PlannerTaskModalProps> = ({
  isOpen,
  language,
  editingBlockId,
  modalMode,
  setModalMode,
  naturalInput,
  setNaturalInput,
  taskTitle,
  setTaskTitle,
  taskSubject,
  setTaskSubject,
  subjectError,
  setSubjectError,
  taskNotes,
  setTaskNotes,
  modalDayOption,
  setModalDayOption,
  modalCustomDay,
  setModalCustomDay,
  selectedDay,
  modalStartMinutes,
  setModalStartMinutes,
  modalDurationMinutes,
  setModalDurationMinutes,
  isCustomTimeExpanded,
  setIsCustomTimeExpanded,
  isDetailsExpanded,
  setIsDetailsExpanded,
  isSubjectDropdownOpen,
  setIsSubjectDropdownOpen,
  subjectDropdownRef,
  onClose,
  onApplyNaturalLanguage,
  onNotifyTitleValidated,
  onDurationPresetClick,
  onSetHours,
  onSetMinutes,
  onAdjustMinutesDelta,
  onSaveModalTask,
  onFormKeyDown,
  onDeleteBlock,
}) => {
  if (!isOpen) return null;

  const isAr = language === 'ar';

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 rounded-3xl max-w-lg w-full p-5 sm:p-7 border border-slate-200/80 dark:border-white/10 shadow-2xl space-y-4 my-6 animate-scale-in"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
              {editingBlockId ? (
                <Move className="w-4 h-4" />
              ) : modalMode === 'rapide' ? (
                <Zap className="w-4 h-4 text-amber-500" />
              ) : (
                <Sliders className="w-4 h-4" />
              )}
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-['Outfit'] text-slate-900 dark:text-white leading-tight">
                {editingBlockId
                  ? isAr
                    ? 'تعديل الحصة'
                    : 'Modifier la tâche'
                  : modalMode === 'rapide'
                    ? isAr
                      ? 'إضافة سريعة لحصة'
                      : 'Ajout rapide'
                    : isAr
                      ? 'تخصيص الحصة الدراسية'
                      : 'Ajout détaillé'}
              </h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                {modalMode === 'rapide'
                  ? isAr
                    ? 'المادة والمدة بنقرات بسيطة'
                    : 'Matière + durée en 3 clics'
                  : isAr
                    ? 'تحكم كامل في الأوقات والعنوان والملاحظات'
                    : 'Contrôle complet des horaires et détails'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-[#182030] border border-slate-200/60 dark:border-white/5">
          <button
            type="button"
            onClick={() => {
              setModalMode('rapide');
              chimePlayer.playChime('click');
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              modalMode === 'rapide'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{isAr ? '⚡ السريع (3 نقرات)' : '⚡ Rapide'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setModalMode('precision');
              chimePlayer.playChime('click');
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              modalMode === 'precision'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{isAr ? '🎯 وضع الدقة' : '🎯 Précision'}</span>
          </button>
        </div>

        {/* Quick Natural Language & Title Bar */}
        <div className="relative">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={naturalInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setNaturalInput(val);
                  setTaskTitle(val);
                }}
                onBlur={() => {
                  const raw = naturalInput.trim();
                  if (raw) {
                    const parsed = parseNaturalLanguageTask(raw);
                    if (parsed.title) setTaskTitle(parsed.title);
                    if (parsed.subject && !taskSubject) {
                      setTaskSubject(parsed.subject);
                      setSubjectError('');
                    }
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const raw = naturalInput.trim();
                    if (raw) {
                      const parsed = parseNaturalLanguageTask(raw);
                      const effectiveTitle = parsed.title || raw;
                      const effectiveSubject = (parsed.subject || taskSubject).trim();

                      setTaskTitle(effectiveTitle);
                      if (parsed.durationMins !== null && parsed.durationMins > 0) {
                        setModalDurationMinutes(parsed.durationMins);
                      }
                      if (parsed.dayOffset === 1) setModalDayOption('tomorrow');
                      if (parsed.subject) {
                        setTaskSubject(parsed.subject);
                        setSubjectError('');
                      }

                      if (effectiveSubject) {
                        onSaveModalTask(e, effectiveSubject, effectiveTitle);
                        return;
                      } else {
                        setSubjectError(
                          isAr
                            ? 'تم اعتماد العنوان! يرجى اختيار المادة لإتمام الحفظ.'
                            : 'Titre validé ! Veuillez choisir la matière pour enregistrer.'
                        );
                        chimePlayer.playChime('click');
                        onNotifyTitleValidated(effectiveTitle);
                        return;
                      }
                    }
                    onSaveModalTask(e);
                  }
                }}
                placeholder={
                  isAr
                    ? 'اكتب عنوان الحصة أو مثلاً: رياضيات 45 دقيقة...'
                    : 'Titre de la tâche ou ex : maths 45min demain...'
                }
                className="w-full pl-9 pr-4 rtl:pl-4 rtl:pr-9 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#182030] border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-teal-500 transition-colors"
              />
              <Sparkles className="w-4 h-4 text-teal-500 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <button
              type="button"
              onClick={onApplyNaturalLanguage}
              className="px-3.5 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white transition-transform active:scale-95 cursor-pointer shadow-sm text-xs font-bold flex items-center gap-1.5 shrink-0"
              title={isAr ? 'تأكيد واعتماد العنوان (OK)' : 'Valider le titre (OK)'}
            >
              <Check className="w-3.5 h-3.5" />
              <span className="inline">{isAr ? 'تأكيد' : 'OK'}</span>
            </button>
          </div>

          {(taskTitle.trim() || naturalInput.trim()) && (
            <div className="flex items-center gap-1.5 text-[11px] text-teal-600 dark:text-teal-400 font-semibold mt-1 px-1">
              <Check className="w-3 h-3 text-teal-500 shrink-0" />
              <span className="truncate">
                {isAr
                  ? `العنوان المعتمد: "${taskTitle.trim() || naturalInput.trim()}"`
                  : `Titre retenu : "${taskTitle.trim() || naturalInput.trim()}"`}
              </span>
            </div>
          )}
        </div>

        <form onSubmit={(e) => onSaveModalTask(e)} onKeyDown={onFormKeyDown} className="space-y-4 text-xs">
          {modalMode === 'rapide' ? (
            <div className="space-y-4">
              {/* 1. Subject Quick-Pick Chips Row */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <span>{isAr ? 'المادة الدراسية' : 'MATIÈRE'}</span>
                    <span className="text-rose-500 font-bold">*</span>
                  </label>
                  {taskSubject && (
                    <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                      {getSubjectDisplayName(taskSubject, isAr)} ✓
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-0.5 scroll-smooth">
                  {BAC_SUBJECTS.map((s) => {
                    const isSelected = taskSubject === s.name;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setTaskSubject(s.name);
                          setSubjectError('');
                          chimePlayer.playChime('click');
                        }}
                        className={`px-3 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer shrink-0 border ${
                          isSelected
                            ? 'bg-teal-600 text-white border-teal-500 shadow-md ring-2 ring-teal-500/30 scale-[1.02]'
                            : 'bg-slate-50 dark:bg-[#182030] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-teal-500/40 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isSelected ? 'bg-white' : s.dotColor}`} />
                        <span>{getSubjectDisplayName(s.name, isAr)}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 ml-0.5 rtl:mr-0.5" />}
                      </button>
                    );
                  })}
                </div>

                {subjectError && (
                  <p className="mt-1.5 text-[11px] text-rose-500 font-bold flex items-center gap-1 animate-pulse">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{subjectError}</span>
                  </p>
                )}
              </div>

              {/* 2. Day Pills (Today / Tomorrow only) */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  {isAr ? 'اليوم' : 'JOUR'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModalDayOption('today');
                      chimePlayer.playChime('click');
                    }}
                    className={`py-2.5 px-4 rounded-2xl text-xs font-bold transition-all text-center cursor-pointer border ${
                      modalDayOption === 'today'
                        ? 'bg-teal-600 text-white border-teal-500 shadow-sm'
                        : 'bg-slate-50 dark:bg-[#182030] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {isAr ? 'اليوم' : "Aujourd'hui"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setModalDayOption('tomorrow');
                      chimePlayer.playChime('click');
                    }}
                    className={`py-2.5 px-4 rounded-2xl text-xs font-bold transition-all text-center cursor-pointer border ${
                      modalDayOption === 'tomorrow'
                        ? 'bg-teal-600 text-white border-teal-500 shadow-sm'
                        : 'bg-slate-50 dark:bg-[#182030] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {isAr ? 'غداً' : 'Demain'}
                  </button>
                </div>
              </div>

              {/* 3. Comprehensive Precision Duration Control */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Timer className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>{isAr ? 'المدة الزمنية (بالساعات والدقائق بدقة)' : 'DURÉE DE LA SÉANCE (PRÉCISION)'}</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-lg border border-slate-200/60 dark:border-white/10 hidden sm:inline">
                      {displayTimelineTime(modalStartMinutes)} ➔ {displayTimelineTime(modalStartMinutes + modalDurationMinutes)}
                    </span>
                    <span className="font-mono text-xs font-black text-teal-700 dark:text-teal-300 px-2 py-0.5 rounded-lg bg-teal-500/10 border border-teal-500/20">
                      {isAr ? formatDurationArabic(modalDurationMinutes) : formatDurationLabel(modalDurationMinutes)}
                    </span>
                  </div>
                </div>

                {/* Direct Numeric Steppers */}
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-[#182030] border border-slate-200 dark:border-white/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onSetHours(Math.floor(modalDurationMinutes / 60) - 1)}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 hover:border-teal-500/40 text-slate-700 dark:text-slate-200 font-black text-sm flex items-center justify-center transition-all active:scale-90 cursor-pointer shadow-xs"
                      title={isAr ? 'إنقاص ساعة' : '-1h'}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <div className="flex items-center justify-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={12}
                        value={Math.floor(modalDurationMinutes / 60)}
                        onChange={(e) => onSetHours(parseInt(e.target.value, 10) || 0)}
                        className="w-10 text-center font-mono font-bold text-sm text-slate-900 dark:text-white bg-transparent focus:outline-none focus:ring-1 focus:ring-teal-500 rounded-md"
                      />
                      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {isAr ? 'ساعات' : 'heures'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSetHours(Math.floor(modalDurationMinutes / 60) + 1)}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 hover:border-teal-500/40 text-slate-700 dark:text-slate-200 font-black text-sm flex items-center justify-center transition-all active:scale-90 cursor-pointer shadow-xs"
                      title={isAr ? 'زيادة ساعة' : '+1h'}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-[#182030] border border-slate-200 dark:border-white/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onAdjustMinutesDelta(-5)}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 hover:border-teal-500/40 text-slate-700 dark:text-slate-200 font-black text-sm flex items-center justify-center transition-all active:scale-90 cursor-pointer shadow-xs"
                      title={isAr ? 'إنقاص 5 دقائق' : '-5m'}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <div className="flex items-center justify-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={modalDurationMinutes % 60}
                        onChange={(e) => onSetMinutes(parseInt(e.target.value, 10) || 0)}
                        className="w-10 text-center font-mono font-bold text-sm text-slate-900 dark:text-white bg-transparent focus:outline-none focus:ring-1 focus:ring-teal-500 rounded-md"
                      />
                      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {isAr ? 'دقائق' : 'minutes'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAdjustMinutesDelta(+5)}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 hover:border-teal-500/40 text-slate-700 dark:text-slate-200 font-black text-sm flex items-center justify-center transition-all active:scale-90 cursor-pointer shadow-xs"
                      title={isAr ? 'زيادة 5 دقائق' : '+5m'}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Fine-Tuning Minute Chips */}
                <div className="flex items-center justify-between gap-1 mb-2">
                  {MINUTE_CHIPS.map((b) => (
                    <button
                      key={b.label}
                      type="button"
                      onClick={() => onAdjustMinutesDelta(b.delta)}
                      className="flex-1 py-1 px-0.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-teal-50 dark:hover:bg-teal-950/50 border border-slate-200/60 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 font-mono text-[10px] font-bold text-center transition-all active:scale-95 cursor-pointer shadow-2xs"
                      title={isAr ? `تعديل ${b.label}` : `${b.delta} min`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>

                {/* Continuous Slider */}
                <div className="space-y-1 mb-2 px-0.5">
                  <input
                    type="range"
                    min={1}
                    max={360}
                    step={1}
                    value={modalDurationMinutes}
                    onChange={(e) => setModalDurationMinutes(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full accent-teal-600 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg"
                  />
                  <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 dark:text-slate-500">
                    <span>1د</span>
                    <span>25د</span>
                    <span>45د</span>
                    <span>1س</span>
                    <span>1س30</span>
                    <span>2س</span>
                    <span>3س</span>
                    <span>6س</span>
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  {RAPID_PRESETS.map((p) => {
                    const isSelected = modalDurationMinutes === p.mins;
                    return (
                      <button
                        key={p.mins}
                        type="button"
                        onClick={() => {
                          onDurationPresetClick(p.mins);
                          chimePlayer.playChime('click');
                        }}
                        className={`px-2.5 py-1 rounded-xl font-mono text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'bg-teal-600 text-white border-teal-500 shadow-sm ring-1 ring-teal-400'
                            : 'bg-white dark:bg-[#182030] border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* 1. Subject Field (Chips + Dropdown) */}
              <div ref={subjectDropdownRef} className="relative">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-teal-600 dark:text-teal-400 flex items-center gap-1">
                    <span>{isAr ? 'المادة' : 'MATIÈRE'}</span>
                    <span className="text-rose-500 font-black">*</span>
                  </label>
                  {subjectError && (
                    <span className="text-[11px] text-rose-500 font-bold flex items-center gap-1 animate-pulse">
                      <AlertCircle className="w-3 h-3" />
                      <span>{subjectError}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2">
                  {BAC_SUBJECTS.slice(0, 6).map((s) => {
                    const isSelected = taskSubject === s.name;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setTaskSubject(s.name);
                          setSubjectError('');
                          setIsSubjectDropdownOpen(false);
                        }}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-medium whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer border ${
                          isSelected
                            ? 'bg-teal-600 text-white border-teal-500 font-bold shadow-xs'
                            : 'bg-slate-50 dark:bg-[#182030] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white' : s.dotColor}`} />
                        <span>{getSubjectDisplayName(s.name, isAr)}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setIsSubjectDropdownOpen(!isSubjectDropdownOpen)}
                  className={`w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#182030] border text-slate-900 dark:text-slate-100 font-medium flex items-center justify-between transition-all cursor-pointer ${
                    subjectError
                      ? 'border-rose-500 ring-2 ring-rose-500/30'
                      : taskSubject
                        ? 'border-teal-500/50 hover:border-teal-500'
                        : 'border-slate-200 dark:border-white/15 hover:border-teal-500/40'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {taskSubject ? (
                      <>
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            BAC_SUBJECTS.find((s) => s.name === taskSubject)?.dotColor || 'bg-teal-500'
                          }`}
                        />
                        <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                          {getSubjectDisplayName(taskSubject, isAr)}
                        </span>
                      </>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>{isAr ? 'اختر المادة * (إجباري)' : 'Sélectionner une matière *'}</span>
                      </span>
                    )}
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      isSubjectDropdownOpen ? 'rotate-180 text-teal-600 dark:text-teal-400' : ''
                    }`}
                  />
                </button>

                {isSubjectDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-1 z-50 bg-white dark:bg-[#182030] border border-slate-200 dark:border-white/10 rounded-2xl max-h-52 overflow-y-auto no-scrollbar shadow-2xl p-1.5 ring-1 ring-black/10 dark:ring-black/50">
                    <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase border-b border-slate-100 dark:border-white/5 mb-1">
                      {isAr ? 'قائمة المواد' : 'Matières disponibles'}
                    </div>
                    {BAC_SUBJECTS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setTaskSubject(s.name);
                          setSubjectError('');
                          setIsSubjectDropdownOpen(false);
                        }}
                        className={`w-full p-2 rounded-xl text-left rtl:text-right text-xs font-semibold flex items-center justify-between hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer ${
                          taskSubject === s.name
                            ? 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-500/30'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className={`w-2.5 h-2.5 rounded-full ${s.dotColor}`} />
                          <span>{getSubjectDisplayName(s.name, isAr)}</span>
                        </div>
                        {taskSubject === s.name && <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Jour Selection */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  {isAr ? 'اليوم' : 'JOUR'}
                </label>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setModalDayOption('today');
                      setModalCustomDay(selectedDay);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      modalDayOption === 'today'
                        ? 'bg-teal-600 text-white shadow-sm border border-teal-500'
                        : 'bg-slate-100 dark:bg-[#182030] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {isAr ? 'اليوم' : "Aujourd'hui"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setModalDayOption('tomorrow');
                      setModalCustomDay((selectedDay + 1) % 7);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      modalDayOption === 'tomorrow'
                        ? 'bg-teal-600 text-white shadow-sm border border-teal-500'
                        : 'bg-slate-100 dark:bg-[#182030] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {isAr ? 'غداً' : 'Demain'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalDayOption('custom')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                      modalDayOption === 'custom' || modalDayOption === 'week'
                        ? 'bg-teal-600 text-white shadow-sm border border-teal-500'
                        : 'bg-slate-100 dark:bg-[#182030] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Calendar className="w-3 h-3" />
                    <span>{isAr ? 'يوم مخصص' : 'Autre jour'}</span>
                  </button>
                </div>

                {(modalDayOption === 'custom' || modalDayOption === 'week') && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2">
                    {DAYS_OF_WEEK.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setModalCustomDay(d.id);
                          chimePlayer.playChime('click');
                        }}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          modalCustomDay === d.id
                            ? 'bg-teal-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-[#182030] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {isAr ? d.shortAr : d.short}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Duration Section */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Timer className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>{isAr ? 'المدة الزمنية' : 'DURÉE DE LA SÉANCE'}</span>
                  </label>
                  <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-300 px-2 py-0.5 rounded-lg bg-teal-500/10 border border-teal-500/20">
                    {formatDurationLabel(modalDurationMinutes)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {PRECISION_PRESETS.map((p) => {
                    const isSelected = modalDurationMinutes === p.mins;
                    return (
                      <button
                        key={p.mins}
                        type="button"
                        onClick={() => {
                          onDurationPresetClick(p.mins);
                          chimePlayer.playChime('click');
                        }}
                        className={`px-2.5 py-1 rounded-xl font-mono text-[11px] font-bold transition-all cursor-pointer border ${
                          isSelected
                            ? 'bg-teal-600 text-white border-teal-500 shadow-sm ring-1 ring-teal-400'
                            : 'bg-white dark:bg-[#182030] border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setIsCustomTimeExpanded(!isCustomTimeExpanded)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-[#182030]/60 hover:bg-slate-200/60 dark:hover:bg-[#182030] text-slate-700 dark:text-slate-300 transition-colors text-xs font-semibold cursor-pointer border border-slate-200/60 dark:border-white/5"
                  >
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>{isAr ? 'تخصيص أوقات البدء والانتهاء والدقائق' : "Ajuster l'horaire précis (début, fin, slider)"}</span>
                    </div>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isCustomTimeExpanded ? 'rotate-180' : ''}`} />
                  </button>

                  {isCustomTimeExpanded && (
                    <div className="mt-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#182030] border border-slate-200/80 dark:border-white/10 space-y-3 animate-scale-in">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                            {isAr ? 'وقت البدء' : 'Heure de début'}
                          </label>
                          <TimeWheelPicker
                            language={language}
                            value={minutesToClockInput(modalStartMinutes)}
                            onChange={(value) => {
                              const mins = clockInputToTimelineMinutes(value, modalStartMinutes);
                              setModalStartMinutes(mins);
                              setModalDurationMinutes((duration) => Math.min(duration, TIMETABLE_END_HOUR * 60 - mins));
                            }}
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                            {isAr ? 'وقت الانتهاء' : 'Heure de fin'}
                          </label>
                          <TimeWheelPicker
                            language={language}
                            value={minutesToClockInput(modalStartMinutes + modalDurationMinutes)}
                            onChange={(value) => {
                              const clockMinutes = timeToMinutes(value);
                              const endMins =
                                modalStartMinutes >= 24 * 60 || clockMinutes <= modalStartMinutes
                                  ? clockMinutes + 24 * 60
                                  : clockMinutes;
                              setModalDurationMinutes(
                                Math.max(1, Math.min(TIMETABLE_END_HOUR * 60 - modalStartMinutes, endMins - modalStartMinutes))
                              );
                            }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center pt-1">
                        <div className="p-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200/60 dark:border-white/5">
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 uppercase font-bold block">
                            {isAr ? 'البداية' : 'Début'}
                          </span>
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                            {displayTimelineTime(modalStartMinutes)}
                          </span>
                        </div>

                        <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/80 border border-teal-500/40 flex flex-col justify-center items-center shadow-xs">
                          <span className="text-[9px] text-teal-700 dark:text-teal-400 uppercase font-bold block">
                            {isAr ? 'المدة' : 'Durée'}
                          </span>
                          <span className="font-mono text-xs font-black text-teal-800 dark:text-teal-200">
                            {formatDurationLabel(modalDurationMinutes)}
                          </span>
                        </div>

                        <div className="p-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200/60 dark:border-white/5">
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 uppercase font-bold block">
                            {isAr ? 'النهاية' : 'Fin'}
                          </span>
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                            {displayTimelineTime(modalStartMinutes + modalDurationMinutes)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex-1 flex items-center gap-1.5 bg-white dark:bg-[#111827] p-1.5 rounded-xl border border-slate-200 dark:border-white/10">
                          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 px-1">
                            {isAr ? 'ساعات:' : 'Heures:'}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={12}
                            value={Math.floor(modalDurationMinutes / 60)}
                            onChange={(e) => {
                              const h = Math.max(0, parseInt(e.target.value, 10) || 0);
                              const m = modalDurationMinutes % 60;
                              setModalDurationMinutes(Math.max(1, h * 60 + m));
                            }}
                            className="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-[#182030] text-center font-mono font-bold text-teal-700 dark:text-teal-300 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500"
                          />
                        </div>

                        <div className="flex-1 flex items-center gap-1.5 bg-white dark:bg-[#111827] p-1.5 rounded-xl border border-slate-200 dark:border-white/10">
                          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 px-1">
                            {isAr ? 'دقائق:' : 'Minutes:'}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={59}
                            step={1}
                            value={modalDurationMinutes % 60}
                            onChange={(e) => {
                              const m = Math.max(0, Math.min(59, parseInt(e.target.value, 10) || 0));
                              const h = Math.floor(modalDurationMinutes / 60);
                              setModalDurationMinutes(Math.max(1, h * 60 + m));
                            }}
                            className="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-[#182030] text-center font-mono font-bold text-teal-700 dark:text-teal-300 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1 pt-1">
                        {MINUTE_CHIPS.map((b) => (
                          <button
                            key={b.label}
                            type="button"
                            onClick={() => onAdjustMinutesDelta(b.delta)}
                            className="flex-1 py-1 px-0.5 rounded-lg bg-white dark:bg-[#111827] hover:bg-teal-50 dark:hover:bg-teal-950/50 border border-slate-200/60 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 font-mono text-[10px] font-bold text-center transition-all active:scale-95 cursor-pointer shadow-2xs"
                            title={isAr ? `تعديل ${b.label}` : `${b.delta} min`}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-1 pt-1">
                        <input
                          type="range"
                          min={1}
                          max={360}
                          step={1}
                          value={modalDurationMinutes}
                          onChange={(e) => setModalDurationMinutes(Math.max(1, parseInt(e.target.value, 10) || 1))}
                          className="w-full accent-teal-600 cursor-pointer h-2 bg-slate-200 dark:bg-slate-800 rounded-lg"
                        />
                        <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 dark:text-slate-500 px-1">
                          <span>1m</span>
                          <span>15m</span>
                          <span>1h</span>
                          <span>2h</span>
                          <span>3h</span>
                          <span>4h</span>
                          <span>6h</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Optional Details Expandable Section */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-[#182030]/60 hover:bg-slate-200/60 dark:hover:bg-[#182030] text-slate-700 dark:text-slate-300 transition-colors text-xs font-semibold cursor-pointer border border-slate-200/60 dark:border-white/5"
                >
                  <div className="flex items-center gap-2">
                    <Pencil className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>{isAr ? 'العنوان والملاحظات (اختياري)' : 'Titre & notes (optionnel)'}</span>
                    {(taskTitle || taskNotes) && <span className="w-2 h-2 rounded-full bg-teal-500" />}
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isDetailsExpanded ? 'rotate-180' : ''}`} />
                </button>

                {isDetailsExpanded && (
                  <div className="mt-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#182030] border border-slate-200/80 dark:border-white/10 space-y-3 animate-scale-in">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {isAr ? 'العنوان المخصص' : 'Titre personnalisé'}
                        </label>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {isAr ? 'اختياري' : 'Facultatif'}
                        </span>
                      </div>
                      <input
                        type="text"
                        placeholder={
                          isAr
                            ? 'مثال: حل مسائل الدوران، حفظ النص...'
                            : 'Ex: Résolution exercices nombres complexes...'
                        }
                        value={taskTitle}
                        onChange={(e) => {
                          setTaskTitle(e.target.value);
                          setNaturalInput(e.target.value);
                        }}
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 font-medium text-xs placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-teal-500 transition-colors"
                      />
                      <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                        {isAr
                          ? '💡 إذا تُرك فارغاً، يُعتمد اسم المادة كعنوان تلقائياً.'
                          : '💡 Si vide, le nom de la matière sera utilisé automatiquement.'}
                      </p>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                        {isAr ? 'ملاحظات وأهداف الحصة' : 'Notes & objectifs de la séance'}
                      </label>
                      <textarea
                        rows={2}
                        value={taskNotes}
                        onChange={(e) => setTaskNotes(e.target.value)}
                        placeholder={
                          isAr
                            ? 'أي تفاصيل، روابط تمارين، أهداف إنجاز...'
                            : 'Objectifs, pages à réviser, exercices ciblés...'
                        }
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 font-medium text-xs placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-teal-500 transition-colors resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Modal Footer Actions with Kokonut UI ParticleButton */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-white/10">
            {editingBlockId ? (
              <button
                type="button"
                onClick={() => onDeleteBlock(editingBlockId)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isAr ? 'حذف' : 'Supprimer'}</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-semibold transition-colors cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Annuler'}
              </button>

              <ParticleButton
                type="submit"
                successLabel={isAr ? 'تم الحفظ' : 'Enregistré'}
                pendingLabel={isAr ? 'جاري الحفظ...' : 'Enregistrement...'}
                icon={<Check className="w-4 h-4" />}
                className="h-10 px-5 rounded-2xl bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-700 hover:from-teal-500 hover:to-emerald-500 text-white font-bold shadow-md shadow-teal-600/25 cursor-pointer"
              >
                <span>
                  {editingBlockId
                    ? isAr
                      ? 'تحديث الحصة'
                      : 'Mettre à jour'
                    : isAr
                      ? 'حفظ الحصة'
                      : 'Enregistrer'}
                </span>
              </ParticleButton>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
