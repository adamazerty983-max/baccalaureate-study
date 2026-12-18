import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CalendarClock,
  Check,
  Clock,
  GripVertical,
  Layers,
  Move,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { ActivitySticker, AppLanguage, StickerActivityType, TaskItem, TimeBlock } from '../../types';
import type { WorldFocusLaunchPayload } from '../../features/study-universe/sanctuaryTypes';
import { ACTIVITY_STICKERS, BAC_SUBJECTS } from '../../utils/constants';
import { useToast } from '../shared/Toast';
import { chimePlayer } from '../../utils/audio';
import { calculateDailyStreak, getLocalDateStr } from '../../utils/streak';
import StackedEmptyState from '../kokonutui/stacked-empty-state';
import { PlannerHeaderBar } from '../planner/PlannerHeaderBar';
import { PlannerStickersAndSummary } from '../planner/PlannerStickersAndSummary';
import { PlannerTaskModal } from '../planner/PlannerTaskModal';
import { STICKER_ICONS, getStickerTheme, getSubjectCardTheme } from '../planner/plannerThemes';
import {
  PIXELS_PER_MINUTE,
  SLOT_HEIGHT_PX,
  TIME_MARKERS,
  TIMETABLE_END_HOUR,
  TIMETABLE_START_HOUR,
  computeDateKeyForDay,
  displayTimelineTime,
  formatDurationArabic,
  formatDurationLabel,
  getSubjectDisplayName as localizeSubjectName,
  isBlockCompletedOnDate,
  minutesToTime,
  parseNaturalLanguageTask,
  smartRedistribute,
  timeToMinutes,
} from '../planner/plannerUtils';

const PlannerHistoryCalendar = lazy(() =>
  import('./PlannerHistoryCalendar').then((m) => ({ default: m.PlannerHistoryCalendar }))
);

export {
  PIXELS_PER_MINUTE,
  SLOT_HEIGHT_PX,
  TIMETABLE_END_HOUR,
  TIMETABLE_START_HOUR,
  parseNaturalLanguageTask,
  smartRedistribute,
};

interface TimeBlockingTabProps {
  timeBlocks: TimeBlock[];
  tasks?: TaskItem[];
  language?: AppLanguage;
  onAddTimeBlock: (block: Omit<TimeBlock, 'id'>) => void;
  onUpdateTimeBlock: (block: TimeBlock) => void;
  onDeleteTimeBlock: (blockId: string) => void;
  onToggleComplete: (blockId: string, occurrenceDateKey: string, isCompleted: boolean, useSelectedDate?: boolean) => void;
  onLaunchBlockInWorld?: (payload: WorldFocusLaunchPayload) => void;
  onOpenWorldTab?: () => void;
}

interface ActiveMoveState {
  blockId: string;
  initialBlock: TimeBlock;
  durationMinutes: number;
  grabOffsetMinutes: number;
  currentStartMinutes: number;
  type: 'move' | 'resize-top' | 'resize-bottom';
}

export const TimeBlockingTab: React.FC<TimeBlockingTabProps> = ({

  timeBlocks,
  tasks = [],
  language = 'fr',
  onAddTimeBlock,
  onUpdateTimeBlock,
  onDeleteTimeBlock,
  onToggleComplete,
  onLaunchBlockInWorld,
  onOpenWorldTab,
}) => {
  const isAr = language === 'ar';
  const toast = useToast();
  const todayStr = getLocalDateStr();

  // Strict daily streak calculation connected to time blocks and tasks
  const streakData = useMemo(() => {
    return calculateDailyStreak(tasks, [], timeBlocks);
  }, [tasks, timeBlocks]);

  // Active selected day of week (0: Sunday .. 6: Saturday)
  const [selectedDay, setSelectedDay] = useState<number>(() => {
    return new Date().getDay();
  });
  const [isStudyHistoryOpen, setIsStudyHistoryOpen] = useState(false);

  // Timetable grid container reference
  const gridContainerRef = useRef<HTMLDivElement>(null);

  // Mouse hover tracking for the dynamic time tag & guideline
  const [hoverY, setHoverY] = useState<number | null>(null);
  const [hoverTimeStr, setHoverTimeStr] = useState<string>('06:00');

  // Activity Sticker Drag & Drop state
  const [draggingSticker, setDraggingSticker] = useState<ActivitySticker | null>(null);
  const [stickerDropY, setStickerDropY] = useState<number | null>(null);
  const [stickerDropMinutes, setStickerDropMinutes] = useState<number | null>(null);

  // Drag-to-create-block interaction state
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartY, setDragStartY] = useState<number>(0);
  const [dragCurrentY, setDragCurrentY] = useState<number>(0);
  const [dragStartMinutes, setDragStartMinutes] = useState<number>(360); // 06:00
  const [dragCurrentMinutes, setDragCurrentMinutes] = useState<number>(420); // 07:00
  // The window-level mouseup handler reads this ref so its drag range never goes stale.
  const dragSelectionRef = useRef({ isDragging: false, startMinutes: 360, currentMinutes: 420 });
  const dragPointerClientYRef = useRef<number | null>(null);

  // Active block drag/move/resize state
  const [activeMove, setActiveMove] = useState<ActiveMoveState | null>(null);

  // "Ajouter / Modifier une tâche" Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<'precision' | 'rapide'>('rapide');
  const [naturalInput, setNaturalInput] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('');
  const [subjectError, setSubjectError] = useState('');
  const [isSubjectDropdownOpen, setIsSubjectDropdownOpen] = useState(false);
  const subjectDropdownRef = useRef<HTMLDivElement>(null);
  const [taskNotes, setTaskNotes] = useState('');
  const [isCustomTimeExpanded, setIsCustomTimeExpanded] = useState(false);
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);

  // Selected Day Pill in modal: 'today' | 'tomorrow' | 'week' | 'custom'
  const [modalDayOption, setModalDayOption] = useState<'today' | 'tomorrow' | 'week' | 'custom'>('today');
  const [modalCustomDay, setModalCustomDay] = useState<number>(() => new Date().getDay());
  const [modalExactDateKey, setModalExactDateKey] = useState<string | null>(null);
  const [modalPreserveSchedule, setModalPreserveSchedule] = useState(false);

  // Time & Duration inside Modal
  const [modalStartMinutes, setModalStartMinutes] = useState(360); // 06:00
  const [modalDurationMinutes, setModalDurationMinutes] = useState(60); // 1h

  // Rapid Mode Period selection
  const [rapidPeriod, setRapidPeriod] = useState<'matin' | 'milieu' | 'aprem' | 'soir' | 'nuit'>('matin');

  // Dismissible reminder notification banner state
  const [isReminderVisible, setIsReminderVisible] = useState(true);

  // Smart Schedule Optimizer: snapshot of original block times before redistribution
  const [originalSnapshot, setOriginalSnapshot] = useState<{ id: string; startTime: string; endTime: string }[] | null>(null);
  const isSmartDistributed = originalSnapshot !== null;

  // ─────────────────────────────────────────────────────────────────────────────
  // CONSECUTIVE TASK MERGING (_tbMerge) — App V3 Feature
  // Merges adjacent blocks with same subject/title into single larger block
  // ─────────────────────────────────────────────────────────────────────────────
  const [isMergeMode, setIsMergeMode] = useState(false);


  // ─────────────────────────────────────────────────────────────────────────────
  // REAL-TIME CURRENT TIME TRACKING (Now Line) — App V3 Feature
  // Live horizontal line at current time, updates every minute
  // ─────────────────────────────────────────────────────────────────────────────
  const [currentTimeMinutes, setCurrentTimeMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    const updateNow = () => {
      const now = new Date();
      setCurrentTimeMinutes(now.getHours() * 60 + now.getMinutes());
    };
    updateNow();
    const interval = setInterval(updateNow, 60000); // Update every minute
    return () => clearInterval(interval);
  }, []);

  // Check if a block is currently in progress (for live highlighting, matching post-midnight NOW line)
  const isBlockActive = (block: TimeBlock): boolean => {
    const startM = timeToMinutes(block.startTime);
    const endM = timeToMinutes(block.endTime);
    const effectiveNow = currentTimeMinutes < 2 * 60 ? currentTimeMinutes + 24 * 60 : currentTimeMinutes;
    return effectiveNow >= startM && effectiveNow < endM;
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // TASK OVERLAP DETECTION — App V3 Feature
  // Checks for time conflicts and displays warning badges
  // ─────────────────────────────────────────────────────────────────────────────


  const getSubjectDisplayName = (name: string) => localizeSubjectName(name, isAr);

  // Filter blocks for active day
  const selectedDateKey = computeDateKeyForDay(selectedDay);
  const dayBlocks = useMemo(() => {
    return timeBlocks
      .filter(
        (b) =>
          b.dayOfWeek === selectedDay &&
          (!b.dateKey || b.dateKey === selectedDateKey),
      )
      .map((block) => ({ ...block, isCompleted: isBlockCompletedOnDate(block, selectedDateKey) }))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [timeBlocks, selectedDay, selectedDateKey]);

  /**
   * App V3 _tbMerge algorithm: merges consecutive tasks sharing same subject or title
   * when cur.endTime === next.startTime (adjacent time slots).
   * Render-time only — nothing is written back to storage, so toggling the
   * feature off restores every original block untouched.
   */
  const mergedDayBlocks = useMemo(() => {
    if (!isMergeMode || dayBlocks.length === 0) return dayBlocks;

    const sorted = [...dayBlocks].sort((a, b) => a.startTime.localeCompare(b.startTime));
    const out: TimeBlock[] = [];
    let i = 0;

    while (i < sorted.length) {
      const cur: TimeBlock = { ...sorted[i] };

      while (i + 1 < sorted.length) {
        const nxt = sorted[i + 1];
        const sameKey = Boolean(
          (cur.subject && cur.subject === nxt.subject) || cur.title === nxt.title
        );

        if (sameKey && cur.endTime === nxt.startTime) {
          cur.endTime = nxt.endTime;
          cur._merged = true; // Render-time flag for the dashed-border styling
          i++;
        } else {
          break;
        }
      }

      out.push(cur);
      i++;
    }

    return out;
  }, [dayBlocks, isMergeMode]);

  // Display blocks: use merged version when merge mode is on
  const displayBlocks = isMergeMode ? mergedDayBlocks : dayBlocks;

  // ─────────────────────────────────────────────────────────────────────────────
  // TASK OVERLAP DETECTION — App V3 Feature
  // Checks for time conflicts between study blocks on the active day.
  // Stickers are excluded: a meal during a maths block is a break in the day,
  // not a scheduling mistake.
  // ─────────────────────────────────────────────────────────────────────────────
  const getOverlappingBlocks = useMemo(() => {
    const overlaps: string[] = [];
    const studyBlocks = displayBlocks.filter((b) => b.type === 'study');

    for (let i = 0; i < studyBlocks.length; i++) {
      for (let j = i + 1; j < studyBlocks.length; j++) {
        const a = studyBlocks[i];
        const b = studyBlocks[j];
        const startA = timeToMinutes(a.startTime);
        const endA = timeToMinutes(a.endTime);
        const startB = timeToMinutes(b.startTime);
        const endB = timeToMinutes(b.endTime);

        // Half-open interval overlap: startA < endB && endA > startB
        if (startA < endB && endA > startB) {
          if (!overlaps.includes(a.id)) overlaps.push(a.id);
          if (!overlaps.includes(b.id)) overlaps.push(b.id);
        }
      }
    }
    return overlaps;
  }, [displayBlocks]);

  const isOverlapping = (blockId: string) => getOverlappingBlocks.includes(blockId);

  // Statistics: Total planned study hours and sessions count
  const plannedStudyMinutes = useMemo(() => {
    return dayBlocks
      .filter((b) => b.type === 'study')
      .reduce((acc, b) => {
        const start = timeToMinutes(b.startTime);
        const end = timeToMinutes(b.endTime);
        const diff = end > start ? end - start : 60;
        return acc + diff;
      }, 0);
  }, [dayBlocks]);

  const completedSessionsCount = useMemo(() => {
    return dayBlocks.filter((b) => b.isCompleted).length;
  }, [dayBlocks]);

  const completedStudyMinutes = useMemo(() => {
    return dayBlocks
      .filter((b) => b.isCompleted && b.type === 'study')
      .reduce((acc, b) => {
        const start = timeToMinutes(b.startTime);
        const end = timeToMinutes(b.endTime);
        const diff = end > start ? end - start : 60;
        return acc + diff;
      }, 0);
  }, [dayBlocks]);

  const totalSessionsCount = dayBlocks.length;

  // ─────────────────────────────────────────────────────────────────────────────
  // DAILY SUMMARY & PROGRESS ENGINE — App V3 Feature
  // Aggregates the day's study load, ignoring activity stickers entirely so
  // rest / prayer / meals never inflate the study numbers.
  // ─────────────────────────────────────────────────────────────────────────────
  const summaryBlocks = useMemo(
    () => displayBlocks.filter((b) => b.type === 'study'),
    [displayBlocks]
  );

  const totalStudyMinutes = useMemo(
    () =>
      summaryBlocks.reduce(
        (acc, b) => acc + Math.max(0, timeToMinutes(b.endTime) - timeToMinutes(b.startTime)),
        0
      ),
    [summaryBlocks]
  );

  const doneStudyCount = useMemo(
    () => summaryBlocks.filter((b) => b.isCompleted).length,
    [summaryBlocks]
  );

  const studyProgressPct =
    summaryBlocks.length > 0 ? Math.round((doneStudyCount / summaryBlocks.length) * 100) : 0;

  // Minutes of study already in the past for the selected day (for the "live" readout)
  const elapsedStudyMinutes = useMemo(() => {
    if (selectedDay !== new Date().getDay()) return 0;
    return summaryBlocks.reduce((acc, b) => {
      const s = timeToMinutes(b.startTime);
      const e = timeToMinutes(b.endTime);
      return acc + Math.max(0, Math.min(currentTimeMinutes, e) - s);
    }, 0);
  }, [summaryBlocks, selectedDay, currentTimeMinutes]);

  const remainingStudyMinutes = Math.max(0, totalStudyMinutes - elapsedStudyMinutes);

  // Convert pixel offset from top of timetable grid to minutes from midnight
  const pixelOffsetToMinutes = (y: number): number => {
    const timetableStartMins = TIMETABLE_START_HOUR * 60;
    const minsFromStart = y / PIXELS_PER_MINUTE;
    const rawMins = timetableStartMins + minsFromStart;
    // Snap to 5-minute intervals
    const snapped = Math.round(rawMins / 5) * 5;
    return Math.max(TIMETABLE_START_HOUR * 60, Math.min(TIMETABLE_END_HOUR * 60, snapped));
  };

  // Convert minutes from midnight to Y pixel position relative to timetable top
  const minutesToPixelOffset = (mins: number): number => {
    const timetableStartMins = TIMETABLE_START_HOUR * 60;
    const offsetMins = Math.max(0, mins - timetableStartMins);
    return offsetMins * PIXELS_PER_MINUTE;
  };

  // -------------------------------------------------------------
  // MOUSE HOVER & DRAG-TO-CREATE / MOVE HANDLERS
  // -------------------------------------------------------------
  const handleGridMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!gridContainerRef.current) return;
    if (dragSelectionRef.current.isDragging) dragPointerClientYRef.current = e.clientY;
    const rect = gridContainerRef.current.getBoundingClientRect();
    const relativeY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));

    setHoverY(relativeY);
    const mins = pixelOffsetToMinutes(relativeY);
    setHoverTimeStr(minutesToTime(mins));

    if (activeMove) {
      if (activeMove.type === 'move') {
        const minAllowed = TIMETABLE_START_HOUR * 60;
        const maxAllowed = TIMETABLE_END_HOUR * 60 - activeMove.durationMinutes;
        const desiredStart = mins - activeMove.grabOffsetMinutes;
        const snappedStart = Math.round(desiredStart / 5) * 5;
        const boundedStart = Math.max(minAllowed, Math.min(maxAllowed, snappedStart));

        setActiveMove((prev) => (prev ? { ...prev, currentStartMinutes: boundedStart } : null));
      } else if (activeMove.type === 'resize-bottom') {
        const minEnd = activeMove.currentStartMinutes + 5;
        const maxEnd = TIMETABLE_END_HOUR * 60;
        const snappedEnd = Math.round(mins / 5) * 5;
        const boundedEnd = Math.max(minEnd, Math.min(maxEnd, snappedEnd));
        const newDuration = boundedEnd - activeMove.currentStartMinutes;

        setActiveMove((prev) => (prev ? { ...prev, durationMinutes: newDuration } : null));
      } else if (activeMove.type === 'resize-top') {
        const fixedEnd = activeMove.currentStartMinutes + activeMove.durationMinutes;
        const maxStart = fixedEnd - 5;
        const minStart = TIMETABLE_START_HOUR * 60;
        const snappedStart = Math.round(mins / 5) * 5;
        const boundedStart = Math.max(minStart, Math.min(maxStart, snappedStart));
        const newDuration = fixedEnd - boundedStart;

        setActiveMove((prev) =>
          prev ? { ...prev, currentStartMinutes: boundedStart, durationMinutes: newDuration } : null
        );
      }
    } else if (dragSelectionRef.current.isDragging) {
      dragSelectionRef.current.currentMinutes = mins;
      setDragCurrentY(relativeY);
      setDragCurrentMinutes(mins);
    }
  };

  const handleGridMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only the primary (left) button may start a drag-to-create. A right or
    // middle click used to arm the drag and then open the "add task" modal on
    // release, which made the context menu feel like it created a block.
    if (e.button !== 0) return;
    // If clicking directly on a button or existing block, ignore
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('.time-block-card')) {
      return;
    }
    if (!gridContainerRef.current) return;
    const rect = gridContainerRef.current.getBoundingClientRect();
    const relativeY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));

    const mins = pixelOffsetToMinutes(relativeY);
    dragPointerClientYRef.current = e.clientY;
    dragSelectionRef.current = { isDragging: true, startMinutes: mins, currentMinutes: mins };
    setIsDragging(true);
    setDragStartY(relativeY);
    setDragCurrentY(relativeY);
    setDragStartMinutes(mins);
    setDragCurrentMinutes(mins);

  };

  // Start moving an existing card
  const handleStartMoveBlock = (
    e: React.MouseEvent,
    block: TimeBlock,
    type: 'move' | 'resize-top' | 'resize-bottom' = 'move'
  ) => {
    e.stopPropagation();
    if (!gridContainerRef.current) return;
    const rect = gridContainerRef.current.getBoundingClientRect();
    const relativeY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    const cursorMins = pixelOffsetToMinutes(relativeY);

    const startMins = timeToMinutes(block.startTime);
    const endMins = timeToMinutes(block.endTime);
    const duration = endMins > startMins ? endMins - startMins : 60;

    const offset = Math.max(0, Math.min(duration, cursorMins - startMins));

    setActiveMove({
      blockId: block.id,
      initialBlock: block,
      durationMinutes: duration,
      grabOffsetMinutes: offset,
      currentStartMinutes: startMins,
      type,
    });

  };

  const handleGridMouseUp = () => {
    dragPointerClientYRef.current = null;
    if (activeMove) {
      const newStartStr = minutesToTime(activeMove.currentStartMinutes);
      const newEndStr = minutesToTime(activeMove.currentStartMinutes + activeMove.durationMinutes);

      if (
        newStartStr !== activeMove.initialBlock.startTime ||
        newEndStr !== activeMove.initialBlock.endTime
      ) {
        onUpdateTimeBlock({
          ...activeMove.initialBlock,
          startTime: newStartStr,
          endTime: newEndStr,
        });
      }
      setActiveMove(null);
      return;
    }

    const dragSelection = dragSelectionRef.current;
    if (!dragSelection.isDragging) return;
    dragSelectionRef.current.isDragging = false;
    setIsDragging(false);

    // Compute start and end minutes
    const startMins = Math.min(dragSelection.startMinutes, dragSelection.currentMinutes);
    const rawEndMins = Math.max(dragSelection.startMinutes, dragSelection.currentMinutes);

    // A quick click (no actual drag) keeps the 1-hour default. A deliberate but
    // short drag is clamped up to the 15-minute minimum instead of being
    // inflated to a full hour, which used to discard the user's chosen range.
    let duration = rawEndMins - startMins;
    if (duration <= 0) {
      duration = 60; // quick click → default 1 hour
    } else if (duration < 5) {
      duration = 5;
    }

    setEditingBlockId(null);
    setModalExactDateKey(null);
    setModalPreserveSchedule(false);
    setModalStartMinutes(startMins);
    setModalDurationMinutes(duration);
    setTaskTitle('');
    setTaskSubject('');
    setSubjectError('');
    setTaskNotes('');
    setNaturalInput('');
    setModalDayOption('today');
    setModalCustomDay(selectedDay);
    setModalMode('rapide');
    setIsCustomTimeExpanded(false);
    setIsDetailsExpanded(false);

    setIsModalOpen(true);
  };

  // Open direct Add Task modal with clean empty fields
  const handleOpenAddNewBlock = (defaultStartMinutes = 480) => {
    setEditingBlockId(null);
    setModalExactDateKey(null);
    setModalPreserveSchedule(false);
    setModalStartMinutes(defaultStartMinutes);
    setModalDurationMinutes(60);
    setTaskTitle('');
    setTaskSubject('');
    setSubjectError('');
    setTaskNotes('');
    setNaturalInput('');
    setModalDayOption('today');
    setModalCustomDay(selectedDay);
    setModalMode('rapide');
    setIsCustomTimeExpanded(false);
    setIsDetailsExpanded(false);
    setIsModalOpen(true);
  };

  // Global mouseup listener + stuck-drag rescue
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (dragSelectionRef.current.isDragging || activeMove) {
        handleGridMouseUp();
      }
    };
    // Releasing the mouse outside the window (or alt-tabbing mid-drag) can
    // swallow the mouseup, which left a phantom selection box stuck on the grid
    // with the drag state still armed.
    const handleCancelDrag = () => {
      dragSelectionRef.current.isDragging = false;
      dragPointerClientYRef.current = null;
      setIsDragging(false);
      setActiveMove(null);
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('blur', handleCancelDrag);
    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('blur', handleCancelDrag);
    };
  }, [activeMove]);

  // Scroll and update the selection in the same animation frame while the
  // pointer is held near the edge. This keeps a single drag continuous as the
  // timetable moves beneath the stationary pointer.
  useEffect(() => {
    if (!isDragging) return;

    const grid = gridContainerRef.current;
    if (!grid) return;

    let scrollContainer: HTMLElement | null = null;
    for (let ancestor = grid.parentElement; ancestor; ancestor = ancestor.parentElement) {
      const overflowY = window.getComputedStyle(ancestor).overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll') && ancestor.scrollHeight > ancestor.clientHeight + 1) {
        scrollContainer = ancestor;
        break;
      }
    }

    const edgeSize = 76;
    let animationFrame = 0;
    let previousFrameTime = performance.now();
    const handleWindowMouseMove = (event: MouseEvent) => {
      if (dragSelectionRef.current.isDragging) {
        dragPointerClientYRef.current = event.clientY;
      }
    };

    const updateDuringAutoScroll = () => {
      const pointerY = dragPointerClientYRef.current;
      if (pointerY === null || !dragSelectionRef.current.isDragging) return;

      const now = performance.now();
      const elapsedSeconds = Math.min(32, now - previousFrameTime) / 1000;
      previousFrameTime = now;
      const bounds = scrollContainer?.getBoundingClientRect();
      const viewportTop = bounds?.top ?? 0;
      const viewportBottom = bounds?.bottom ?? window.innerHeight;
      let scrollDirection = 0;
      let edgeIntensity = 0;

      if (pointerY < viewportTop + edgeSize) {
        scrollDirection = -1;
        edgeIntensity = Math.min(1, (viewportTop + edgeSize - pointerY) / edgeSize);
      } else if (pointerY > viewportBottom - edgeSize) {
        scrollDirection = 1;
        edgeIntensity = Math.min(1, (pointerY - (viewportBottom - edgeSize)) / edgeSize);
      }

      let didScroll = false;
      if (scrollDirection !== 0 && edgeIntensity > 0) {
        // Ramp speed up smoothly as the pointer moves deeper into the edge
        // zone instead of jumping by a fixed number of pixels per frame.
        const pixelsPerSecond = 520 * edgeIntensity * edgeIntensity;
        const scrollDelta = scrollDirection * pixelsPerSecond * elapsedSeconds;
        if (scrollContainer) {
          const previousScrollTop = scrollContainer.scrollTop;
          scrollContainer.scrollTo({ top: previousScrollTop + scrollDelta, behavior: 'instant' });
          didScroll = scrollContainer.scrollTop !== previousScrollTop;
        } else {
          const previousScrollY = window.scrollY;
          window.scrollTo({ top: previousScrollY + scrollDelta, behavior: 'instant' });
          didScroll = window.scrollY !== previousScrollY;
        }
      }

      // Recompute from the latest pointer and post-scroll grid position every
      // frame, not only after scrolling. The selection edge therefore tracks
      // the drag continuously and mouseup still commits its latest endpoint.
      const gridRect = grid.getBoundingClientRect();
      const relativeY = Math.max(0, Math.min(gridRect.height, pointerY - gridRect.top));
      const minutes = pixelOffsetToMinutes(relativeY);
      if (didScroll || minutes !== dragSelectionRef.current.currentMinutes) {
        dragSelectionRef.current.currentMinutes = minutes;
        setDragCurrentY(relativeY);
        setDragCurrentMinutes(minutes);
      }

      animationFrame = window.requestAnimationFrame(updateDuringAutoScroll);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    animationFrame = window.requestAnimationFrame(updateDuringAutoScroll);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.cancelAnimationFrame(animationFrame);
    };
  }, [isDragging]);

  // Dismiss modal or subject dropdown on Escape key
  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (isSubjectDropdownOpen) {
          setIsSubjectDropdownOpen(false);
        } else {
          setIsModalOpen(false);
          setEditingBlockId(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, isSubjectDropdownOpen]);

  // Dismiss subject dropdown when clicking outside
  useEffect(() => {
    if (!isSubjectDropdownOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        subjectDropdownRef.current &&
        !subjectDropdownRef.current.contains(e.target as Node)
      ) {
        setIsSubjectDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isSubjectDropdownOpen]);

  // Quick shift block by +/- hours
  const handleShiftBlockHours = (block: TimeBlock, deltaHours: number) => {
    const startM = timeToMinutes(block.startTime);
    const endM = timeToMinutes(block.endTime);
    const duration = endM > startM ? endM - startM : 60;

    const deltaMins = deltaHours * 60;
    const newStartM = Math.max(
      TIMETABLE_START_HOUR * 60,
      Math.min(TIMETABLE_END_HOUR * 60 - duration, startM + deltaMins)
    );
    const newEndM = newStartM + duration;

    onUpdateTimeBlock({
      ...block,
      startTime: minutesToTime(newStartM),
      endTime: minutesToTime(newEndM),
    });
  };

  // Open Edit Dialog for a block
  const handleLaunchWorldFocus = (block: TimeBlock, durationMinutes: number) => {
    if (!onLaunchBlockInWorld) return;
    chimePlayer.playChime('click');
    onLaunchBlockInWorld({
      launchId: `launch-${block.id}-${Date.now()}`,
      timeBlockId: block.id,
      occurrenceDateKey: selectedDateKey,
      title: block.title,
      subject: block.subject || 'general',
      plannedMinutes: Math.max(5, durationMinutes),
      startTime: block.startTime,
      endTime: block.endTime,
    });
  };

  const handleHeaderLaunchInWorld = () => {
    const studyCandidates = dayBlocks.filter((b) => b.type !== 'sticker_activity');
    const candidate =
      studyCandidates.find((b) => isBlockActive(b) && !b.isCompleted) ||
      studyCandidates.find((b) => !b.isCompleted) ||
      studyCandidates[0];
    if (candidate && onLaunchBlockInWorld) {
      const dur = Math.max(5, timeToMinutes(candidate.endTime) - timeToMinutes(candidate.startTime));
      handleLaunchWorldFocus(candidate, dur);
      return;
    }
    chimePlayer.playChime('click');
    onOpenWorldTab?.();
  };

  const handleOpenEditBlock = (block: TimeBlock) => {
    setEditingBlockId(block.id);
    setModalExactDateKey(null);
    setModalPreserveSchedule(false);
    setTaskTitle(block.title);
    setTaskSubject(block.subject || '');
    setSubjectError('');
    setTaskNotes(block.notes || '');
    setNaturalInput(block.title);

    const startM = timeToMinutes(block.startTime);
    const endM = timeToMinutes(block.endTime);
    setModalStartMinutes(startM);
    setModalDurationMinutes(endM > startM ? endM - startM : 60);

    if (block.dayOfWeek === selectedDay) {
      setModalDayOption('today');
      setModalCustomDay(selectedDay);
    } else if (block.dayOfWeek === (selectedDay + 1) % 7) {
      setModalDayOption('tomorrow');
      setModalCustomDay((selectedDay + 1) % 7);
    } else {
      setModalDayOption('custom');
      setModalCustomDay(block.dayOfWeek);
    }

    setModalMode('precision');
    setIsCustomTimeExpanded(false);
    setIsDetailsExpanded(Boolean(block.notes || (block.title && block.title !== block.subject)));

    setIsModalOpen(true);
  };

  const handleOpenHistoryAdd = (dateKey: string) => {
    const date = new Date(`${dateKey}T12:00:00`);
    setSelectedDay(date.getDay());
    setEditingBlockId(null);
    setModalExactDateKey(dateKey);
    setModalPreserveSchedule(false);
    setModalStartMinutes(8 * 60);
    setModalDurationMinutes(60);
    setTaskTitle('');
    setTaskSubject('');
    setSubjectError('');
    setTaskNotes('');
    setNaturalInput('');
    setModalDayOption('custom');
    setModalCustomDay(date.getDay());
    setModalMode('precision');
    setIsCustomTimeExpanded(false);
    setIsDetailsExpanded(false);
    setIsModalOpen(true);
  };

  const handleOpenHistoryEdit = (block: TimeBlock) => {
    handleOpenEditBlock(block);
    setModalExactDateKey(block.dateKey || null);
    setModalPreserveSchedule(true);
  };

  // -------------------------------------------------------------
  // MODAL QUICK ACTIONS
  // -------------------------------------------------------------
  const handleApplyNaturalLanguage = () => {
    const raw = naturalInput.trim();
    if (!raw) return;
    const parsed = parseNaturalLanguageTask(raw);
    const adoptedTitle = parsed.title || raw;
    setTaskTitle(adoptedTitle);
    if (parsed.subject) {
      setTaskSubject(parsed.subject);
      setSubjectError('');
    }
    if (parsed.durationMins !== null && parsed.durationMins > 0) {
      setModalDurationMinutes(parsed.durationMins);
    }
    if (parsed.dayOffset === 1) setModalDayOption('tomorrow');
    chimePlayer.playChime('click');
    toast.success(
      isAr ? 'تم اعتماد البيانات ✓' : 'Données validées ✓',
      adoptedTitle,
    );
  };

  const handleDurationPresetClick = (minutes: number) => {
    setModalDurationMinutes(Math.min(minutes, TIMETABLE_END_HOUR * 60 - modalStartMinutes));
  };

  const handleSetHours = (newHours: number) => {
    const h = Math.max(0, Math.min(12, newHours));
    const m = modalDurationMinutes % 60;
    const total = Math.max(1, Math.min(TIMETABLE_END_HOUR * 60 - modalStartMinutes, h * 60 + m));
    setModalDurationMinutes(total);
  };

  const handleSetMinutes = (newMins: number) => {
    const h = Math.floor(modalDurationMinutes / 60);
    const m = Math.max(0, Math.min(59, newMins));
    const total = Math.max(1, Math.min(TIMETABLE_END_HOUR * 60 - modalStartMinutes, h * 60 + m));
    setModalDurationMinutes(total);
  };

  const handleAdjustMinutesDelta = (delta: number) => {
    setModalDurationMinutes((prev) => Math.max(1, Math.min(TIMETABLE_END_HOUR * 60 - modalStartMinutes, prev + delta)));
    chimePlayer.playChime('click');
  };

  const handleRapidPeriodClick = (period: 'matin' | 'milieu' | 'aprem' | 'soir' | 'nuit') => {
    setRapidPeriod(period);
    switch (period) {
      case 'matin':
        setModalStartMinutes(6 * 60); // 06:00
        break;
      case 'milieu':
        setModalStartMinutes(9 * 60); // 09:00
        break;
      case 'aprem':
        setModalStartMinutes(14 * 60); // 14:00
        break;
      case 'soir':
        setModalStartMinutes(18 * 60); // 18:00
        break;
      case 'nuit':
        setModalStartMinutes(21 * 60); // 21:00
        break;
    }
  };

  const handleSaveModalTask = (
    e?: React.FormEvent,
    overrideSubject?: string,
    overrideTitle?: string,
  ) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }

    const rawNatural = naturalInput.trim();
    const parsedNatural = rawNatural ? parseNaturalLanguageTask(rawNatural) : null;

    const subjectToValidate = (
      overrideSubject !== undefined
        ? overrideSubject
        : taskSubject || parsedNatural?.subject || ''
    ).trim();

    // Subject is MANDATORY (إجباري للمادة فقط)
    if (!subjectToValidate) {
      setSubjectError(
        isAr ? 'يرجى اختيار المادة إجبارياً لحفظ المهمة.' : 'Veuillez sélectionner une matière obligatoirement.'
      );
      if (modalMode === 'precision') {
        setIsSubjectDropdownOpen(true);
      }
      return;
    }

    let targetDay = selectedDay;
    if (modalDayOption === 'tomorrow') {
      targetDay = (selectedDay + 1) % 7;
    } else if (modalDayOption === 'custom' || modalDayOption === 'week') {
      targetDay = modalCustomDay;
    }

    const startStr = minutesToTime(modalStartMinutes);
    const endStr = minutesToTime(modalStartMinutes + modalDurationMinutes);

    // Title determination with full fallback:
    // 1. Explicit overrideTitle
    // 2. taskTitle state
    // 3. parsedNatural.title
    // 4. raw naturalInput
    // 5. fallback to subject name
    const finalTitle = (
      overrideTitle ||
      taskTitle.trim() ||
      parsedNatural?.title ||
      rawNatural ||
      subjectToValidate
    ).trim();

    const targetDateKey = modalExactDateKey || computeDateKeyForDay(targetDay);

    if (editingBlockId) {
      const existing = timeBlocks.find((b) => b.id === editingBlockId);
      if (existing) {
        onUpdateTimeBlock({
          ...existing,
          title: finalTitle,
          subject: subjectToValidate,
          dayOfWeek: modalPreserveSchedule ? existing.dayOfWeek : targetDay,
          dateKey: modalPreserveSchedule ? existing.dateKey : targetDateKey,
          startTime: startStr,
          endTime: endStr,
          notes: taskNotes.trim(),
        });
      }
    } else {
      onAddTimeBlock({
        dayOfWeek: modalExactDateKey ? new Date(`${modalExactDateKey}T12:00:00`).getDay() : targetDay,
        dateKey: targetDateKey,
        startTime: startStr,
        endTime: endStr,
        title: finalTitle,
        subject: subjectToValidate,
        isCompleted: false,
        type: 'study',
        notes: taskNotes.trim(),
        createdAt: new Date().toISOString(),
      });
    }

    setIsModalOpen(false);
    setEditingBlockId(null);
    setModalExactDateKey(null);
    setModalPreserveSchedule(false);
    setIsSubjectDropdownOpen(false);
    setSubjectError('');
    chimePlayer.playChime('add');
    toast.success(
      isAr ? 'تم الحفظ بنجاح ✓' : editingBlockId ? 'Bloc mis à jour ✓' : 'Bloc ajouté ✓',
      `${finalTitle} · ${startStr} – ${endStr}`,
    );
  };

  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter') {
      const target = e.target as HTMLElement;
      // Allow multi-line input in textarea unless Ctrl/Cmd is pressed
      if (target.tagName === 'TEXTAREA' && !e.ctrlKey && !e.metaKey) {
        return;
      }
      // Allow button keyboard activation without early submit interception
      if (target.tagName === 'BUTTON') {
        return;
      }
      e.preventDefault();
      handleSaveModalTask(e);
    }
  };

  // Handler for dropping a sticker directly onto the timetable at a specific start time
  const handleDropSticker = (sticker: ActivitySticker, startMinutes: number) => {
    const endM = Math.min(TIMETABLE_END_HOUR * 60, startMinutes + sticker.defaultDurationMinutes);
    const startStr = minutesToTime(startMinutes);
    const endStr = minutesToTime(endM);

    onAddTimeBlock({
      dayOfWeek: selectedDay,
      dateKey: computeDateKeyForDay(selectedDay),
      startTime: startStr,
      endTime: endStr,
      title: sticker.label,
      subject: 'Activités & Équilibre',
      isCompleted: false,
      type: 'sticker_activity',
      stickerType: sticker.type,
      notes: sticker.description,
      createdAt: new Date().toISOString(),
    });

    // Play context-aware soothing sound based on sticker type
    const stickerSoundMap: Record<string, string> = {
      praying: 'praying',
      sleeping: 'sleeping',
      sport: 'sport',
      walking: 'sport',
      rest: 'rest',
      coffee: 'rest',
      repas: 'repas',
      lunch: 'repas',
      dinner: 'repas',
    };
    chimePlayer.playChime(stickerSoundMap[sticker.type] ?? 'add');

    toast.success(
      isAr ? `تم تثبيت ${sticker.label} (${startStr} – ${endStr}) ✓` : `${sticker.label} placé (${startStr} – ${endStr}) ✓`,
      isAr ? 'تمت إضافة النشاط في الجدول' : 'Activité ajoutée sur votre planning',
    );
  };

  // Quick activity sticker place handler (click fallback)
  const handlePlaceActivitySticker = (sticker: ActivitySticker) => {
    let startM = 12 * 60; // 12:00 default
    if (dayBlocks.length > 0) {
      const last = dayBlocks[dayBlocks.length - 1];
      startM = timeToMinutes(last.endTime);
    }
    handleDropSticker(sticker, startM);
  };

  // Calculate live drag box geometry for creating
  const dragMinMins = Math.min(dragStartMinutes, dragCurrentMinutes);
  const dragMaxMins = Math.max(dragStartMinutes, dragCurrentMinutes);
  const dragDurationMins = Math.max(0, dragMaxMins - dragMinMins);
  const dragTopPx = minutesToPixelOffset(dragMinMins);
  const dragHeightPx = Math.max(8, minutesToPixelOffset(dragMaxMins) - dragTopPx);

  // ─── Smart Schedule Optimizer handlers ─────────────────────────────────────

  /** Saves a snapshot of current block times then applies the smart redistribution */
  const handleSmartRedistribute = () => {
    if (dayBlocks.length === 0) {
      toast.error(
        isAr ? 'لا توجد حصص لإعادة توزيعها' : 'Aucune séance à redistribuer',
        isAr ? 'أضف حصصًا أولاً ثم استخدم التوزيع الذكي' : 'Ajoutez des séances d\'abord',
      );
      return;
    }

    // Save original snapshot (study blocks only — we only move those)
    const snapshot = dayBlocks
      .filter((b) => b.type === 'study' && !b.isCompleted)
      .map((b) => ({ id: b.id, startTime: b.startTime, endTime: b.endTime }));

    if (snapshot.length === 0) {
      toast.error(
        isAr ? 'لا توجد حصص دراسة قابلة للإعادة' : 'Aucune séance d\'étude à redistribuer',
        isAr ? 'الحصص المكتملة والأنشطة لا تتأثر' : 'Les sessions complètes et activités restent fixes',
      );
      return;
    }

    const patches = smartRedistribute(dayBlocks);
    if (patches.length === 0) return;

    // Apply patches
    patches.forEach((patch) => {
      const existing = timeBlocks.find((b) => b.id === patch.id);
      if (existing) {
        onUpdateTimeBlock({ ...existing, startTime: patch.startTime, endTime: patch.endTime });
      }
    });

    setOriginalSnapshot(snapshot);
    chimePlayer.playChime('add');
    toast.success(
      isAr ? '🧠 تم التوزيع الذكي' : '🧠 Redistribution intelligente',
      isAr
        ? 'الأصعب صباحًا • الحفظ مساءً • الراحة ثابتة — اضغط "تراجع" للعودة'
        : 'Analytique le matin • Mémorisation l\'après-midi — "Annuler" pour revenir',
    );
  };

  /** Reverts blocks to their original times before smart redistribution */
  const handleRevert = () => {
    if (!originalSnapshot) return;
    originalSnapshot.forEach((snap) => {
      const existing = timeBlocks.find((b) => b.id === snap.id);
      if (existing) {
        onUpdateTimeBlock({ ...existing, startTime: snap.startTime, endTime: snap.endTime });
      }
    });
    setOriginalSnapshot(null);
    chimePlayer.playChime('delete');
    toast.success(
      isAr ? '↩ تم التراجع' : '↩ Annulé',
      isAr ? 'تم استعادة التوزيع الأصلي الخاص بك' : 'Votre planning original a été restauré',
    );
  };


  return (
    <div className="space-y-4 pb-16 select-none font-sans text-slate-900 dark:text-slate-100">
      <PlannerHeaderBar
        language={language}
        plannedStudyMinutes={plannedStudyMinutes}
        completedSessionsCount={completedSessionsCount}
        totalSessionsCount={totalSessionsCount}
        completedStudyMinutes={completedStudyMinutes}
        streakData={streakData}
        selectedDay={selectedDay}
        onSelectDay={setSelectedDay}
        isSmartDistributed={isSmartDistributed}
        isMergeMode={isMergeMode}
        onToggleMergeMode={() => {
          setIsMergeMode(!isMergeMode);
          chimePlayer.playChime('click');
        }}
        isStudyHistoryOpen={isStudyHistoryOpen}
        onToggleStudyHistory={() => setIsStudyHistoryOpen((open) => !open)}
        onJumpToToday={() => {
          setSelectedDay(new Date().getDay());
          setIsStudyHistoryOpen(false);
        }}
        onOpenAddBlock={() => handleOpenAddNewBlock(8 * 60)}
        onSmartRedistribute={handleSmartRedistribute}
        onRevertSmart={handleRevert}
        onLaunchInWorld={onLaunchBlockInWorld || onOpenWorldTab ? handleHeaderLaunchInWorld : undefined}
      />

      {isStudyHistoryOpen && (
        <Suspense fallback={<div className="h-48 rounded-3xl bg-slate-100 dark:bg-slate-900/60 animate-pulse" />}>
          <PlannerHistoryCalendar
            timeBlocks={timeBlocks}
            language={language}
            onAddBlock={handleOpenHistoryAdd}
            onEditBlock={handleOpenHistoryEdit}
            onToggleComplete={onToggleComplete}
          />
        </Suspense>
      )}

      <PlannerStickersAndSummary
        language={language}
        draggingSticker={draggingSticker}
        onSetDraggingSticker={setDraggingSticker}
        onResetDropPreview={() => {
          setStickerDropY(null);
          setStickerDropMinutes(null);
        }}
        onPlaceSticker={handlePlaceActivitySticker}
        totalStudyMinutes={totalStudyMinutes}
        doneStudyCount={doneStudyCount}
        summaryBlocksCount={summaryBlocks.length}
        selectedDay={selectedDay}
        remainingStudyMinutes={remainingStudyMinutes}
        overlappingBlocks={getOverlappingBlocks}
        studyProgressPct={studyProgressPct}
      />

      {/* 3. FLUID DRAG-TO-BLOCK & DRAG-TO-MOVE TIMETABLE MATRIX */}
      <div className="bento-card relative bg-white/95 dark:bg-[#0B1728]/95 rounded-3xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs p-4 sm:p-6 overflow-hidden">
        {/* Main Coordinate Grid */}
        {/* data-mybac-cursor opts this zone into the smooth two-layer cursor
            (PlannerCursor.tsx). It is the only place in the app where the
            native pointer is hidden, so the rest of the interface is untouched. */}
        <div
          ref={gridContainerRef}
          id="timetable-drag-matrix"
          data-mybac-cursor="planner-tasks"
          onMouseMove={handleGridMouseMove}
          onMouseDown={handleGridMouseDown}
          onMouseLeave={() => setHoverY(null)}
          onDragOver={(e) => {
            if (!gridContainerRef.current) return;
            e.preventDefault();
            // Must stay in sync with effectAllowed on the sticker ('move'),
            // otherwise the browser rejects the drop. 'copy' here is what drew
            // the "+" copy cursor the user reported.
            e.dataTransfer.dropEffect = 'move';
            const rect = gridContainerRef.current.getBoundingClientRect();
            const relativeY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
            const mins = pixelOffsetToMinutes(relativeY);
            setStickerDropY(relativeY);
            setStickerDropMinutes(mins);
          }}
          onDragLeave={(e) => {
            if (!gridContainerRef.current?.contains(e.relatedTarget as Node)) {
              setStickerDropY(null);
              setStickerDropMinutes(null);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (!gridContainerRef.current) return;
            const stickerType = e.dataTransfer.getData('text/plain');
            const targetSticker =
              draggingSticker || ACTIVITY_STICKERS.find((s) => s.type === stickerType);

            if (targetSticker) {
              const rect = gridContainerRef.current.getBoundingClientRect();
              const relativeY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
              const dropMins = stickerDropMinutes ?? pixelOffsetToMinutes(relativeY);
              handleDropSticker(targetSticker, dropMins);
            }

            setDraggingSticker(null);
            setStickerDropY(null);
            setStickerDropMinutes(null);
          }}
          // Cursor: a plain arrow, always. Do NOT switch this back to a
          // cross-shaped selection cursor — it painted a "+" over the whole
          // timetable during drag-to-create, which is exactly what the user
          // reported. Dragging an existing block keeps its grab affordance.
          className={`relative min-h-[900px] select-none ${activeMove ? 'cursor-grabbing' : 'cursor-default'
            }`}
          style={{ height: `${(TIMETABLE_END_HOUR - TIMETABLE_START_HOUR) * 2 * SLOT_HEIGHT_PX}px` }}
        >
          {/* Time lines & Background Grid */}
          {TIME_MARKERS.map((time, idx) => {
            const isHour = time.endsWith(':00');
            const topPx = idx * SLOT_HEIGHT_PX;

            return (
              // -translate-y-1/2 keeps the drawn line ON the row's coordinate.
              // Without it the row (as tall as its label) centres the 1px line
              // ~8px lower, so every grid line and hour label was drawn below
              // its real position and never lined up with the session blocks.
              <div
                key={time}
                style={{ top: `${topPx}px` }}
                className="absolute inset-x-0 flex items-center pointer-events-none -translate-y-1/2"
              >
                {/* Left Time label */}
                <div className="w-16 shrink-0 text-right pr-4 font-mono tabular-nums text-xs font-medium">
                  {isHour ? (
                    <span className="font-bold text-slate-700 dark:text-slate-200">{displayTimelineTime(timeToMinutes(time))}</span>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-600 text-[10px]">{displayTimelineTime(timeToMinutes(time))}</span>
                  )}
                </div>

                {/* Horizontal Guideline */}
                <div
                  className={`flex-1 border-t ${isHour ? 'border-slate-200/80 dark:border-white/10' : 'border-dashed border-slate-200/50 dark:border-white/5'
                    }`}
                />
              </div>
            );
          })}

          {/* ─── REAL-TIME "NOW LINE" CURRENT TIME MARKER (App V3) ─── */}
          {(currentTimeMinutes < 2 * 60 ? currentTimeMinutes + 24 * 60 : currentTimeMinutes) >= TIMETABLE_START_HOUR * 60 && (currentTimeMinutes < 2 * 60 ? currentTimeMinutes + 24 * 60 : currentTimeMinutes) < TIMETABLE_END_HOUR * 60 && (
            <div
              style={{ top: `${minutesToPixelOffset(currentTimeMinutes < 2 * 60 ? currentTimeMinutes + 24 * 60 : currentTimeMinutes)}px` }}
              className="absolute inset-x-0 flex items-center pointer-events-none z-25 -translate-y-1/2"
            >
              {/* Left: Current time badge */}
              <div className="w-16 shrink-0 text-right pr-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500 text-white font-mono text-[10px] font-black shadow-md animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  {displayTimelineTime(currentTimeMinutes < 2 * 60 ? currentTimeMinutes + 24 * 60 : currentTimeMinutes)}
                </span>
              </div>
              {/* Red glowing dot */}
              <div className="w-2.5 h-2.5 -ml-1.5 rounded-full bg-rose-500 border-2 border-white dark:border-[#111827] ring-2 ring-rose-500/50 shadow-lg shadow-rose-500/40" />
              {/* Horizontal now line */}
              <div className="flex-1 h-0.5 bg-gradient-to-r from-rose-500/80 via-rose-500/40 to-transparent" />
            </div>
          )}

          {/* DYNAMIC HOVER TIME TAG & GUIDELINE */}
          {hoverY !== null && !isDragging && !activeMove && !draggingSticker && (
            // -translate-y-1/2 makes the guideline sit exactly under the pointer,
            // so the circle's centre lies ON the line and the line reads as its
            // diameter. Without it the line floated ~12px below the cursor and
            // the circle looked like it pointed a few minutes before the hour.
            <div
              style={{ top: `${hoverY}px` }}
              className="absolute inset-x-0 flex items-center pointer-events-none -translate-y-1/2"
            >
              {/* Teal Pointed Badge */}
              <div className="w-16 shrink-0 text-right pr-2">
                <span className="inline-block px-2 py-0.5 rounded-md bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950 font-mono text-[10px] font-black shadow-sm">
                  {hoverTimeStr}
                </span>
              </div>
              {/* Target dot */}
              <div className="w-2.5 h-2.5 -ml-1.5 rounded-full bg-teal-500 border-2 border-white dark:border-[#111827] ring-2 ring-teal-500/40" />
              {/* Guideline line */}
              <div className="flex-1 border-t border-teal-500/40" />
            </div>
          )}

          {/* DYNAMIC ACTIVE DRAGGING SELECTION BOX (CREATE MODE) */}
          {isDragging && (
            <div
              style={{
                top: `${dragTopPx}px`,
                height: `${dragHeightPx}px`,
                left: '4.5rem',
                right: '1rem',
              }}
              className="absolute z-20 rounded-2xl border-2 border-teal-500 bg-teal-500/10 backdrop-blur-sm shadow-xl flex items-center justify-center transition-all duration-75 pointer-events-none"
            >
              {/* Top guideline time tag */}
              <div
                style={{ top: '-14px', left: '-5rem' }}
                className="absolute flex items-center"
              >
                <span className="px-2 py-0.5 rounded-md bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950 font-mono text-[10px] font-black shadow-sm">
                  {minutesToTime(dragMinMins)}
                </span>
              </div>

              {/* Center Floating Time Range Pill */}
              <div className="px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-teal-600 text-white font-mono text-[11px] sm:text-xs font-black shadow-lg shadow-teal-900/30 border border-teal-300/40 animate-pulse flex items-center gap-1.5">
                <span>{minutesToTime(dragMinMins)} - {minutesToTime(dragMaxMins)}</span>
              </div>

              {/* Right Floating Calculated Duration Badge (matches user specification & visual mockup) */}
              <div
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-teal-600 text-white font-mono text-[11px] sm:text-xs font-black shadow-lg shadow-teal-900/30 border border-teal-300/40 flex items-center gap-1.5 animate-pulse"
                title={isAr ? formatDurationArabic(dragDurationMins) : formatDurationLabel(dragDurationMins)}
              >
                <Clock className="w-3.5 h-3.5 text-teal-200 stroke-[2.5]" />
                <span>{formatDurationLabel(dragDurationMins)}</span>
              </div>

              {/* Circular Drag Handle Following Cursor */}
              <div
                className={`absolute ${dragCurrentMinutes < dragStartMinutes ? 'top-2' : 'bottom-2'} left-4 sm:left-6 w-6 h-6 rounded-full border-2 border-teal-500 bg-teal-500/20 flex items-center justify-center animate-bounce`}
              >
                <div className="w-2 h-2 rounded-full bg-teal-500" />
              </div>
            </div>
          )}

          {/* DYNAMIC ACTIVE STICKER DRAG-AND-DROP GHOST PREVIEW */}
          {draggingSticker && stickerDropMinutes !== null && (
            <div
              style={{
                top: `${minutesToPixelOffset(stickerDropMinutes)}px`,
                height: `${Math.max(12, draggingSticker.defaultDurationMinutes * PIXELS_PER_MINUTE)}px`,
                left: '4.5rem',
                right: '1rem',
              }}
              className={`absolute z-30 rounded-2xl border-2 border-dashed ${getStickerTheme(draggingSticker.type).border} ${getStickerTheme(draggingSticker.type).bg} shadow-2xl backdrop-blur-xs flex items-center justify-between px-4 transition-all duration-75 pointer-events-none animate-pulse overflow-hidden`}
            >
              {/* Top guideline time tag */}
              <div
                style={{ top: '-14px', left: '-5rem' }}
                className="absolute flex items-center"
              >
                <span className="px-2 py-0.5 rounded-md bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950 font-mono text-[10px] font-black">
                  {minutesToTime(stickerDropMinutes)}
                </span>
              </div>

              {/* Left: Sticker icon, label and duration */}
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-black/20 dark:bg-black/50 border border-white/10 text-white shadow-inner">
                  {STICKER_ICONS[draggingSticker.type] || <Sparkles className="w-4 h-4 text-teal-400" />}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>{draggingSticker.label}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/10 dark:bg-white/10 font-mono">
                      {draggingSticker.defaultDurationMinutes} min
                    </span>
                  </div>
                  <div className="text-[11px] font-mono font-bold text-teal-700 dark:text-teal-300">
                    {displayTimelineTime(stickerDropMinutes)} –{' '}
                    {displayTimelineTime(
                      Math.min(TIMETABLE_END_HOUR * 60, stickerDropMinutes + draggingSticker.defaultDurationMinutes)
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Drop indicator badge */}
              <div className="px-3 py-1 rounded-full bg-teal-600 text-white border border-teal-400/40 text-xs font-bold shadow-md flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin" />
                <span>{isAr ? 'أفلت للوضع هنا' : 'Lâcher pour placer ici'}</span>
              </div>
            </div>
          )}

          {/* RENDERED TIME BLOCKS ON TIMETABLE */}
          {displayBlocks.map((block) => {
            const isBeingMoved = activeMove?.blockId === block.id;
            const activeNow = isBlockActive(block);
            const hasOverlap = isOverlapping(block.id);

            const startM = isBeingMoved
              ? activeMove.currentStartMinutes
              : timeToMinutes(block.startTime);
            const duration = isBeingMoved
              ? activeMove.durationMinutes
              : Math.max(1, timeToMinutes(block.endTime) - timeToMinutes(block.startTime));

            const topPx = minutesToPixelOffset(startM);
            const heightPx = Math.max(12, duration * PIXELS_PER_MINUTE);

            const isUltraCompact = heightPx < 20; // 5m (~12px) - 12m (~18px)
            const isCompact = heightPx < 36;      // 15m (~22.5px) - 23m (~35px)

            const isSticker = block.type === 'sticker_activity';
            const stickerData = isSticker
              ? ACTIVITY_STICKERS.find((s) => s.type === block.stickerType)
              : null;
            const subjectData = BAC_SUBJECTS.find((s) => s.name === block.subject);

            const cardTheme = isSticker && stickerData
              ? getStickerTheme(stickerData.type)
              : getSubjectCardTheme(block.subject);

            const startTimeFormatted = displayTimelineTime(startM);
            const endTimeFormatted = isBeingMoved
              ? displayTimelineTime(startM + duration)
              : displayTimelineTime(timeToMinutes(block.endTime));

            return (
              <div
                key={block.id}
                onMouseDown={(e) => handleStartMoveBlock(e, block, 'move')}
                style={{
                  top: `${topPx}px`,
                  height: `${heightPx}px`,
                  left: '4.5rem',
                  right: '1rem',
                }}
                className={`time-block-card absolute ${
                  isUltraCompact
                    ? 'px-2 py-0 rounded-lg'
                    : isCompact
                    ? 'px-2.5 py-0.5 rounded-xl'
                    : 'p-3 rounded-2xl'
                } border transition-all select-none flex ${
                  isCompact ? 'flex-row items-center justify-between' : 'flex-col justify-between'
                } overflow-hidden group cursor-grab active:cursor-grabbing shadow-sm hover:shadow-md ${
                  isBeingMoved
                    ? 'z-40 ring-2 ring-teal-500 shadow-2xl scale-[1.01] opacity-95 bg-white dark:bg-slate-800'
                    : activeNow
                    ? 'ring-2 ring-rose-500/80 shadow-lg shadow-rose-500/20 animate-pulse'
                    : hasOverlap
                    ? 'border-amber-500/80 ring-1 ring-amber-500/40'
                    : `${cardTheme.bg} ${cardTheme.border} hover:border-teal-500/60`
                } ${block._merged ? 'border-dashed border-2' : ''}`}
              >
                {/* Active in-progress indicator badge */}
                {activeNow && (
                  <div className="absolute top-1 right-2 z-20 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-extrabold shadow-sm animate-bounce">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                    <span>{isAr ? 'جارية الآن' : 'En cours'}</span>
                  </div>
                )}

                {/* Overlap warning badge */}
                {hasOverlap && !activeNow && (
                  <div className="absolute top-1 right-2 z-20 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/90 text-white text-[9px] font-bold shadow-sm" title={isAr ? 'تداخل في الوقت مع حصة أخرى' : 'Conflit horaire'}>
                    <AlertCircle className="w-2.5 h-2.5" />
                    <span className="hidden sm:inline">{isAr ? 'تداخل' : 'Conflit'}</span>
                  </div>
                )}

                {/* Top Resize Drag Handle */}
                <div
                  onMouseDown={(e) => handleStartMoveBlock(e, block, 'resize-top')}
                  className={`absolute top-0 inset-x-0 ${isUltraCompact ? 'h-1' : 'h-2'} cursor-ns-resize hover:bg-teal-500/40 z-30 transition-colors`}
                  title={isAr ? 'اسحب لتعديل وقت البدء' : "Glisser pour modifier l'heure de début"}
                />

                {isCompact ? (
                  // Compact Single-Row View for Short Blocks (5m, 10m, 15m, 20m)
                  <>
                    <div className="min-w-0 flex items-center gap-1.5 flex-1 pointer-events-auto">
                      {!isUltraCompact && (
                        <div
                          className="text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 cursor-grab active:cursor-grabbing shrink-0"
                          title={isAr ? 'اسحب لنقل الحصة' : 'Glisser pour déplacer'}
                        >
                          <GripVertical className="w-3 h-3" />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleComplete(block.id, selectedDateKey, !block.isCompleted);
                          if (!block.isCompleted) {
                            chimePlayer.playChime('complete');
                            toast.success(
                              isAr ? 'تم إنجاز الحصة ✓' : 'Tâche terminée ✓',
                              block.title,
                            );
                          } else {
                            chimePlayer.playChime('uncheck');
                            toast.info(
                              isAr ? 'إعادة المهمة للانتظار' : 'Tâche réactivée',
                              block.title,
                            );
                          }
                        }}
                        className={`${
                          isUltraCompact ? 'w-3.5 h-3.5 rounded-xs' : 'w-4 h-4 sm:w-5 sm:h-5 rounded-md'
                        } flex items-center justify-center shrink-0 border transition-all active:scale-95 cursor-pointer ${
                          block.isCompleted
                            ? 'bg-emerald-500 border-emerald-500 text-white shadow-xs'
                            : 'border-slate-300 dark:border-white/20 bg-white/80 dark:bg-white/5 hover:border-teal-500 text-transparent'
                        }`}
                        title={block.isCompleted ? (isAr ? 'إلغاء التأكيد' : 'Décocher') : (isAr ? 'تأكيد الإنجاز' : 'Valider')}
                      >
                        <Check className={`${isUltraCompact ? 'w-2 h-2' : 'w-2.5 h-2.5 sm:w-3 sm:h-3'} text-white stroke-[3]`} />
                      </button>

                      <span
                        className={`${isUltraCompact ? 'w-1.5 h-1.5' : 'w-2 h-2'} rounded-full shrink-0 ${
                          subjectData?.dotColor || ('dot' in cardTheme ? cardTheme.dot : 'bg-teal-500')
                        }`}
                      />

                      <span
                        className={`font-bold ${
                          isUltraCompact ? 'text-[10px]' : 'text-xs'
                        } truncate ${
                          block.isCompleted
                            ? 'line-through opacity-70'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {block.title}
                      </span>

                      <span
                        className={`font-mono font-bold text-teal-700 dark:text-teal-300 bg-teal-500/10 dark:bg-teal-500/20 rounded-md border border-teal-500/25 ${
                          isUltraCompact ? 'text-[9px] px-1 py-0' : 'text-[10px] px-1.5 py-0.5'
                        } shrink-0`}
                      >
                        {formatDurationLabel(duration)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 pointer-events-auto">
                      {!isUltraCompact && (
                        <span className="text-[9px] font-mono font-bold text-slate-700 dark:text-slate-300 bg-black/5 dark:bg-black/40 px-1.5 py-0.5 rounded-md border border-slate-200/60 dark:border-white/10 hidden md:inline-flex">
                          {startTimeFormatted}-{endTimeFormatted}
                        </span>
                      )}

                      {onLaunchBlockInWorld && block.type !== 'sticker_activity' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLaunchWorldFocus(block, duration);
                          }}
                          className="p-1 rounded-md text-indigo-600 dark:text-indigo-300 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 cursor-pointer transition-colors"
                          title={isAr ? 'ابدأ التركيز في عالمي' : language === 'fr' ? 'Lancer dans Mon Monde' : 'Focus in My World'}
                        >
                          <Play className="w-3 h-3 fill-current" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditBlock(block);
                          chimePlayer.playChime('click');
                        }}
                        className="p-1 rounded-md text-slate-400 hover:text-teal-600 dark:hover:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-white/10 hidden group-hover:inline-flex cursor-pointer transition-colors"
                        title={isAr ? 'تعديل' : 'Modifier'}
                      >
                        <Pencil className="w-3 h-3" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteTimeBlock(block.id);
                          chimePlayer.playChime('delete');
                          toast.warning(
                            isAr ? 'تم حذف الحصة' : 'Tâche supprimée',
                            block.title,
                          );
                        }}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 hidden group-hover:inline-flex cursor-pointer transition-colors"
                        title={isAr ? 'حذف الحصة' : 'Supprimer'}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </>
                ) : (
                  // Full Multi-Row View for Normal/Long Blocks (>= 25m / height >= 36px)
                  <>
                    <div className="flex items-start justify-between gap-2 pointer-events-auto">
                      <div className="min-w-0 flex items-center gap-2.5">
                        <div
                          className="text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 cursor-grab active:cursor-grabbing shrink-0"
                          title={isAr ? 'اسحب لنقل الحصة' : "Glisser pour déplacer"}
                        >
                          <GripVertical className="w-4 h-4" />
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleComplete(block.id, selectedDateKey, !block.isCompleted);
                            if (!block.isCompleted) {
                              chimePlayer.playChime('complete');
                              toast.success(
                                isAr ? 'تم إنجاز الحصة ✓' : 'Tâche terminée ✓',
                                block.title,
                              );
                            } else {
                              chimePlayer.playChime('uncheck');
                              toast.info(
                                isAr ? 'إعادة المهمة للانتظار' : 'Tâche réactivée',
                                block.title,
                              );
                            }
                          }}
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0 border transition-all active:scale-95 cursor-pointer ${
                            block.isCompleted
                              ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                              : 'border-slate-300 dark:border-white/20 bg-white/80 dark:bg-white/5 hover:border-teal-500 text-transparent'
                          }`}
                          title={block.isCompleted ? (isAr ? 'إلغاء التأكيد' : 'Décocher') : (isAr ? 'تأكيد الإنجاز' : 'Valider')}
                        >
                          <Check className="w-4 h-4 text-white stroke-[3]" />
                        </button>

                        <div className="truncate">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`font-bold text-xs sm:text-sm truncate ${block.isCompleted ? 'line-through opacity-70' : 'text-slate-900 dark:text-white'}`}>
                              {block.title}
                            </span>
                            <span className="text-[10px] sm:text-[11px] font-mono font-bold text-teal-700 dark:text-teal-300 bg-teal-500/10 dark:bg-teal-500/20 px-2 py-0.5 rounded-md border border-teal-500/25">
                              {formatDurationLabel(duration)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${subjectData?.dotColor || ('dot' in cardTheme ? cardTheme.dot : 'bg-teal-500')}`}
                            />
                            <span>{getSubjectDisplayName(block.subject)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {onLaunchBlockInWorld && block.type !== 'sticker_activity' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLaunchWorldFocus(block, duration);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold text-indigo-700 dark:text-indigo-200 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 cursor-pointer transition-all active:scale-95"
                            title={isAr ? 'ابدأ التركيز والبناء في عالمي' : language === 'fr' ? 'Construire dans Mon Monde' : 'Build in My World'}
                          >
                            <Play className="w-3 h-3 fill-current shrink-0" />
                            <span>
                              {isAr ? 'ابدأ في عالمي' : language === 'fr' ? 'Monde 3D' : 'My World'}
                            </span>
                          </button>
                        )}

                        <span className="text-[10px] sm:text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 bg-black/5 dark:bg-black/40 px-2 py-0.5 rounded-lg border border-slate-200/60 dark:border-white/10">
                          {startTimeFormatted} - {endTimeFormatted}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleShiftBlockHours(block, -1);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 dark:hover:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-white/10 hidden group-hover:inline-flex cursor-pointer transition-colors"
                          title={isAr ? 'تقديم بساعة (-1h)' : "Avancer d'une heure (-1h)"}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleShiftBlockHours(block, 1);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 dark:hover:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-white/10 hidden group-hover:inline-flex cursor-pointer transition-colors"
                          title={isAr ? 'تأخير بساعة (+1h)' : "Reculer d'une heure (+1h)"}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditBlock(block);
                            chimePlayer.playChime('click');
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 dark:hover:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer transition-colors"
                          title={isAr ? 'تعديل / تحديد الوقت' : 'Modifier'}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTimeBlock(block.id);
                            chimePlayer.playChime('delete');
                            toast.warning(
                              isAr ? 'تم حذف الحصة' : 'Tâche supprimée',
                              block.title,
                            );
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer transition-colors"
                          title={isAr ? 'حذف الحصة' : 'Supprimer'}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {block.notes && (
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-1">
                        {block.notes}
                      </div>
                    )}
                  </>
                )}

                {/* Bottom Resize Drag Handle */}
                <div
                  onMouseDown={(e) => handleStartMoveBlock(e, block, 'resize-bottom')}
                  className={`absolute bottom-0 inset-x-0 ${isUltraCompact ? 'h-1' : 'h-2'} cursor-ns-resize hover:bg-teal-500/40 z-30 transition-colors`}
                  title={isAr ? 'اسحب لتعديل وقت النهاية' : "Glisser pour modifier l'heure de fin"}
                />
              </div>
            );
          })}
        </div>

        {/* Empty state hint using Kokonut UI StackedEmptyState */}
        {dayBlocks.length === 0 && !isDragging && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-4">
            <div className="pointer-events-auto rounded-3xl bg-white/85 dark:bg-[#0D1422]/85 backdrop-blur-sm border border-slate-200/70 dark:border-white/[0.08] py-7 px-6 shadow-lg">
              <StackedEmptyState
                icon={CalendarClock}
                accentClassName="bg-teal-600 text-white dark:bg-teal-500"
                title={isAr ? 'لا توجد حصص مجدولة لهذا اليوم' : 'Aucune séance bloquée pour ce jour'}
                description={
                  isAr
                    ? 'اسحب على الجدول الزمني أو أضف حصة دراسية جديدة لبدء التخطيط.'
                    : 'Glissez sur la grille horaire ou ajoutez un créneau pour organiser votre journée.'
                }
                actions={
                  <button
                    type="button"
                    onClick={() => handleOpenAddNewBlock(8 * 60)}
                    className="h-9 rounded-full bg-teal-600 hover:bg-teal-700 text-white px-4 font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95 flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة حصة الآن' : 'Bloquer un créneau'}</span>
                  </button>
                }
              />
            </div>
          </div>
        )}
      </div>

      {/* 4. DISMISSIBLE NOTIFICATION CARD AT BOTTOM RIGHT */}
      {isReminderVisible && (
        <div className="fixed bottom-6 right-6 z-40 max-w-sm w-full bg-white/95 dark:bg-[#192237]/95 border border-slate-200/90 dark:border-white/10 rounded-3xl p-4 sm:p-5 shadow-2xl animate-fade-in flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {isAr ? 'لم تراجع مادة' : "Vous n'avez pas étudié"} <strong>{isAr ? 'الرياضيات' : 'Mathématiques'}</strong> {isAr ? 'اليوم.' : "aujourd'hui."}
            </p>
            <button
              onClick={() => {
                setEditingBlockId(null);
                setModalStartMinutes(16 * 60);
                setModalDurationMinutes(90);
                setTaskTitle('');
                setTaskSubject('Mathématiques');
                setSubjectError('');
                setTaskNotes('');
                setNaturalInput('');
                setModalDayOption('today');
                setModalCustomDay(selectedDay);
                setModalMode('rapide');
                setIsCustomTimeExpanded(false);
                setIsDetailsExpanded(false);
                setIsModalOpen(true);
              }}
              className="mt-1.5 text-xs font-bold text-teal-600 dark:text-teal-400 hover:text-teal-500 hover:underline flex items-center gap-1 cursor-pointer"
            >
              + {isAr ? 'إضافة حصة للمادة' : 'Ajouter une séance'}
            </button>
          </div>

          <button
            onClick={() => setIsReminderVisible(false)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl cursor-pointer"
            title={isAr ? 'إغلاق' : 'Fermer'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <PlannerTaskModal
        isOpen={isModalOpen}
        language={language}
        editingBlockId={editingBlockId}
        modalMode={modalMode}
        setModalMode={setModalMode}
        naturalInput={naturalInput}
        setNaturalInput={setNaturalInput}
        taskTitle={taskTitle}
        setTaskTitle={setTaskTitle}
        taskSubject={taskSubject}
        setTaskSubject={setTaskSubject}
        subjectError={subjectError}
        setSubjectError={setSubjectError}
        taskNotes={taskNotes}
        setTaskNotes={setTaskNotes}
        modalDayOption={modalDayOption}
        setModalDayOption={setModalDayOption}
        modalCustomDay={modalCustomDay}
        setModalCustomDay={setModalCustomDay}
        selectedDay={selectedDay}
        modalStartMinutes={modalStartMinutes}
        setModalStartMinutes={setModalStartMinutes}
        modalDurationMinutes={modalDurationMinutes}
        setModalDurationMinutes={setModalDurationMinutes}
        isCustomTimeExpanded={isCustomTimeExpanded}
        setIsCustomTimeExpanded={setIsCustomTimeExpanded}
        isDetailsExpanded={isDetailsExpanded}
        setIsDetailsExpanded={setIsDetailsExpanded}
        isSubjectDropdownOpen={isSubjectDropdownOpen}
        setIsSubjectDropdownOpen={setIsSubjectDropdownOpen}
        subjectDropdownRef={subjectDropdownRef}
        onClose={() => {
          setIsModalOpen(false);
          setEditingBlockId(null);
          setIsSubjectDropdownOpen(false);
        }}
        onApplyNaturalLanguage={handleApplyNaturalLanguage}
        onNotifyTitleValidated={(title) =>
          toast.info(isAr ? 'تم اعتماد العنوان ✓' : 'Titre validé ✓', title)
        }
        onDurationPresetClick={handleDurationPresetClick}
        onSetHours={handleSetHours}
        onSetMinutes={handleSetMinutes}
        onAdjustMinutesDelta={handleAdjustMinutesDelta}
        onSaveModalTask={handleSaveModalTask}
        onFormKeyDown={handleFormKeyDown}
        onDeleteBlock={(blockId) => {
          onDeleteTimeBlock(blockId);
          setIsModalOpen(false);
          setEditingBlockId(null);
          setIsSubjectDropdownOpen(false);
        }}
      />
    </div>
  );
};
