import { TimeBlock } from '../../types';
import { BAC_SUBJECTS } from '../../utils/constants';
import { isTimeBlockOccurrenceCompleted } from '../../utils/streak';

// 05:00 to 24:00 (half-hour markers)
export const TIMETABLE_START_HOUR = 5; // 05:00
export const TIMETABLE_END_HOUR = 26; // 02:00 the following day
export const SLOT_HEIGHT_PX = 46; // height for 30 minutes (92px per hour)
export const PIXELS_PER_MINUTE = (SLOT_HEIGHT_PX * 2) / 60; // ~1.533 px per minute

export const DAYS_OF_WEEK = [
  { id: 1, name: 'Lundi', nameAr: 'الإثنين', short: 'Lun', shortAr: 'إثن' },
  { id: 2, name: 'Mardi', nameAr: 'الثلاثاء', short: 'Mar', shortAr: 'ثلا' },
  { id: 3, name: 'Mercredi', nameAr: 'الأربعاء', short: 'Mer', shortAr: 'أرب' },
  { id: 4, name: 'Jeudi', nameAr: 'الخميس', short: 'Jeu', shortAr: 'خمي' },
  { id: 5, name: 'Vendredi', nameAr: 'الجمعة', short: 'Ven', shortAr: 'جمع' },
  { id: 6, name: 'Samedi', nameAr: 'السبت', short: 'Sam', shortAr: 'سبت' },
  { id: 0, name: 'Dimanche', nameAr: 'الأحد', short: 'Dim', shortAr: 'أحد' },
];

// Generate 30-min markers from 05:00 to 02:00 the following day
export const TIME_MARKERS: string[] = [];
for (let h = TIMETABLE_START_HOUR; h <= TIMETABLE_END_HOUR; h++) {
  const hh = String(h).padStart(2, '0');
  TIME_MARKERS.push(`${hh}:00`);
  if (h < TIMETABLE_END_HOUR) {
    TIME_MARKERS.push(`${hh}:30`);
  }
}

export const timeToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export const minutesToTime = (minutes: number): string => {
  const safeMins = Math.max(0, Math.min(TIMETABLE_END_HOUR * 60, minutes));
  const h = Math.floor(safeMins / 60);
  const m = safeMins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export const minutesToClockInput = (minutes: number): string => minutesToTime(minutes % (24 * 60));
export const displayTimelineTime = (minutes: number): string => minutesToClockInput(minutes);

export const clockInputToTimelineMinutes = (clockValue: string, referenceMinutes: number): number => {
  const clockMinutes = timeToMinutes(clockValue);
  const dayOffset =
    referenceMinutes >= 24 * 60 || (referenceMinutes >= 23 * 60 && clockMinutes < 5 * 60)
      ? 24 * 60
      : 0;
  return clockMinutes + dayOffset;
};

export const formatDurationLabel = (totalMins: number): string => {
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours > 0 && mins > 0) {
    const formattedMins = mins < 10 ? `0${mins}` : `${mins}`;
    return `${hours}h ${formattedMins}min`;
  }
  if (hours > 0) {
    return `${hours}h`;
  }
  return `${mins} min`;
};

export const formatDurationArabic = (totalMins: number): string => {
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours > 0 && mins > 0) {
    const hStr = hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتان' : hours <= 10 ? `${hours} ساعات` : `${hours} ساعة`;
    const mStr = mins === 1 ? 'دقيقة' : mins === 2 ? 'دقيقتان' : mins <= 10 ? `${mins} دقائق` : `${mins} دقيقة`;
    return `${hStr} و ${mStr}`;
  }
  if (hours > 0) {
    return hours === 1 ? 'ساعة واحدة' : hours === 2 ? 'ساعتان' : hours <= 10 ? `${hours} ساعات` : `${hours} ساعة`;
  }
  return mins === 1 ? 'دقيقة واحدة' : mins === 2 ? 'دقيقتان' : mins <= 10 ? `${mins} دقائق` : `${mins} دقيقة`;
};

export const computeDateKeyForDay = (dayOfWeek: number): string => {
  const now = new Date();
  const currentDay = now.getDay();
  const currentMondayOffset = currentDay === 0 ? 6 : currentDay - 1;
  const targetMondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const diffDays = targetMondayOffset - currentMondayOffset;
  const targetDate = new Date(now);
  targetDate.setDate(now.getDate() + diffDays);
  const y = targetDate.getFullYear();
  const m = String(targetDate.getMonth() + 1).padStart(2, '0');
  const d = String(targetDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const isBlockCompletedOnDate = (block: TimeBlock, dateKey: string): boolean => {
  return isTimeBlockOccurrenceCompleted(block, dateKey);
};

const SUBJECT_ARABIC_NAMES: Record<string, string> = {
  'Mathématiques': 'الرياضيات',
  'Français': 'الفرنسية',
  'Arabe': 'اللغة العربية',
  'Anglais': 'اللغة الإنجليزية',
  'Philosophie': 'الفلسفة',
  'Éducation Islamique': 'التربية الإسلامية',
  'Sciences de la Vie et de la Terre': 'علوم الحياة والأرض',
  'Physique Chimie': 'الفيزياء والكيمياء',
  'Histoire & Géographie': 'التاريخ والجغرافيا',
  'Économie & Sociologie': 'الاقتصاد والاجتماع',
  'Informatique': 'الإعلاميات',
  'Révision Générale': 'مراجعة عامة',
  'Activités & Équilibre': 'أنشطة واستراحة',
};

export const getSubjectDisplayName = (name: string, isAr: boolean): string => {
  if (!name || !isAr) return name || '';
  return SUBJECT_ARABIC_NAMES[name] || name;
};

// Natural language fast parser for the top input
export const parseNaturalLanguageTask = (text: string) => {
  const title = text.trim();
  let subject = '';
  let durationMins: number | null = null;
  let dayOffset = 0;

  const lower = text.toLowerCase();
  const normalizedAr = lower
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[\s\-_]+/g, ' ');

  const ARABIC_SUBJECT_MAP: Record<string, string> = {
    'رياضيات': 'Mathématiques',
    'الرياضيات': 'Mathématiques',
    'فرنسية': 'Français',
    'الفرنسية': 'Français',
    'عربية': 'Arabe',
    'العربية': 'Arabe',
    'إنجليزية': 'Anglais',
    'انجليزية': 'Anglais',
    'الانجليزية': 'Anglais',
    'الإنجليزية': 'Anglais',
    'فلسفة': 'Philosophie',
    'الفلسفة': 'Philosophie',
    'إسلامية': 'Éducation Islamique',
    'اسلامية': 'Éducation Islamique',
    'التربية الإسلامية': 'Éducation Islamique',
    'علوم': 'Sciences de la Vie et de la Terre',
    'svt': 'Sciences de la Vie et de la Terre',
    'فيزياء': 'Physique Chimie',
    'الفيزياء': 'Physique Chimie',
    'كيمياء': 'Physique Chimie',
    'تاريخ': 'Histoire & Géographie',
    'جغرافيا': 'Histoire & Géographie',
    'اجتماعيات': 'Histoire & Géographie',
    'اقتصاد': 'Économie & Sociologie',
    'إعلاميات': 'Informatique',
    'اعلاميات': 'Informatique',
  };

  for (const [arKey, subjName] of Object.entries(ARABIC_SUBJECT_MAP)) {
    if (lower.includes(arKey)) {
      subject = subjName;
      break;
    }
  }

  if (!subject) {
    for (const s of BAC_SUBJECTS) {
      if (lower.includes(s.name.toLowerCase()) || lower.includes(s.id.toLowerCase())) {
        subject = s.name;
        break;
      }
    }
  }

  if (lower.includes('demain') || lower.includes('tomorrow') || normalizedAr.includes('غدا')) {
    dayOffset = 1;
  }

  const compoundH = lower.match(/(\d+)\s*h\s*(\d+)?(?:\s*min|\s*m)?/);
  const decimalH = lower.match(/(\d+[.,]\d+)\s*h(?:eures?)?/);
  if (compoundH && compoundH[2]) {
    durationMins = parseInt(compoundH[1], 10) * 60 + parseInt(compoundH[2], 10);
  } else if (decimalH) {
    const val = parseFloat(decimalH[1].replace(',', '.'));
    if (!isNaN(val)) durationMins = Math.round(val * 60);
  } else if (compoundH && !compoundH[2]) {
    durationMins = parseInt(compoundH[1], 10) * 60;
  }

  if (durationMins === null) {
    if (
      normalizedAr.includes('ساعتين ونصف') ||
      normalizedAr.includes('ساعتين و نصف') ||
      normalizedAr.includes('ساعتان ونصف') ||
      normalizedAr.includes('ساعتان و نصف') ||
      normalizedAr.includes('ساعتين ونص') ||
      normalizedAr.includes('ساعتان ونص')
    ) {
      durationMins = 150;
    } else if (
      normalizedAr.includes('ساعتين وربع') ||
      normalizedAr.includes('ساعتين و ربع') ||
      normalizedAr.includes('ساعتان وربع')
    ) {
      durationMins = 135;
    } else if (
      normalizedAr.includes('ساعتين وثلث') ||
      normalizedAr.includes('ساعتين و ثلث') ||
      normalizedAr.includes('ساعتين وتلت') ||
      normalizedAr.includes('ساعتان وثلث')
    ) {
      durationMins = 140;
    } else if (
      normalizedAr.includes('ساعتين') ||
      normalizedAr.includes('ساعتان') ||
      normalizedAr.includes('2 ساعه') ||
      normalizedAr.includes('2 ساعات')
    ) {
      durationMins = 120;
    } else if (
      normalizedAr.includes('ساعه ونصف') ||
      normalizedAr.includes('ساعه و نصف') ||
      normalizedAr.includes('ساعه ونص') ||
      normalizedAr.includes('ساعه و نص')
    ) {
      durationMins = 90;
    } else if (normalizedAr.includes('ساعه وربع') || normalizedAr.includes('ساعه و ربع')) {
      durationMins = 75;
    } else if (
      normalizedAr.includes('ساعه وثلث') ||
      normalizedAr.includes('ساعه و ثلث') ||
      normalizedAr.includes('ساعه وتلت')
    ) {
      durationMins = 80;
    } else if (normalizedAr.includes('نصف ساعه') || normalizedAr.includes('نص ساعه')) {
      durationMins = 30;
    } else if (normalizedAr.includes('ثلث ساعه') || normalizedAr.includes('تلت ساعه')) {
      durationMins = 20;
    } else if (normalizedAr.includes('ربع ساعه')) {
      durationMins = 15;
    }
  }

  if (durationMins === null) {
    const arHourAndM = normalizedAr.match(/ساعه\s*و\s*(\d+)\s*(?:دقيقه|دقائق|د)?/);
    if (arHourAndM) durationMins = 60 + parseInt(arHourAndM[1], 10);
  }

  if (durationMins === null) {
    const arMultiHours = normalizedAr.match(/(\d+)\s*(?:ساعات|ساعه)/);
    if (arMultiHours) durationMins = parseInt(arMultiHours[1], 10) * 60;
  }

  if (durationMins === null) {
    if (normalizedAr.includes('ساعه واحده') || /\bساعه\b/.test(normalizedAr) || lower.includes('1h')) {
      durationMins = 60;
    }
  }

  if (durationMins === null) {
    const minMatch = lower.match(/(\d+)\s*(?:min|mins|دقيقه|دقيقة|دقائق|د\b)/);
    if (minMatch) durationMins = parseInt(minMatch[1], 10);
  }

  return { title, subject, durationMins, dayOffset };
};

const getSubjectCognitivePriority = (subject: string): number => {
  const s = subject.toLowerCase();
  if (s.includes('math') || s.includes('physique') || s.includes('chimie') || s.includes('pc')) return 1;
  if (s.includes('philo') || s.includes('économie') || s.includes('sociolo') || s.includes('inform')) return 2;
  if (
    s.includes('arab') ||
    s.includes('français') ||
    s.includes('anglais') ||
    s.includes('franc') ||
    s.includes('english') ||
    s.includes('langue')
  ) {
    return 3;
  }
  if (
    s.includes('histoir') ||
    s.includes('géograph') ||
    s.includes('islamique') ||
    s.includes('svt') ||
    s.includes('vie') ||
    s.includes('terre') ||
    s.includes('tarbiya') ||
    s.includes('islámi')
  ) {
    return 4;
  }
  if (s.includes('révision') || s.includes('revision') || s.includes('activit') || s.includes('général')) return 5;
  return 3;
};

/** Smart Schedule Optimizer: distributes study blocks by cognitive load around fixed sticker anchors. */
export const smartRedistribute = (
  blocks: TimeBlock[]
): { id: string; startTime: string; endTime: string }[] => {
  if (blocks.length === 0) return [];

  const studyBlocks = blocks
    .filter((b) => b.type === 'study' && !b.isCompleted)
    .sort((a, b) => getSubjectCognitivePriority(a.subject) - getSubjectCognitivePriority(b.subject));

  const stickerBlocks = blocks
    .filter((b) => b.type === 'sticker_activity' || b.isCompleted)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  if (studyBlocks.length === 0) return [];

  const allStarts = blocks.map((b) => timeToMinutes(b.startTime));
  const allEnds = blocks.map((b) => timeToMinutes(b.endTime));
  const windowStart = Math.min(...allStarts);
  const windowEnd = Math.max(...allEnds);

  type Interval = { start: number; end: number };
  const blocked: Interval[] = stickerBlocks.map((b) => ({
    start: timeToMinutes(b.startTime),
    end: timeToMinutes(b.endTime),
  }));

  const freeSlots: Interval[] = [];
  let cursor = windowStart;
  for (const blk of blocked) {
    if (blk.start > cursor) freeSlots.push({ start: cursor, end: blk.start });
    cursor = Math.max(cursor, blk.end);
  }
  if (cursor < windowEnd) freeSlots.push({ start: cursor, end: windowEnd });

  const patches: { id: string; startTime: string; endTime: string }[] = [];
  let slotIdx = 0;
  let slotCursor = freeSlots[0]?.start ?? windowStart;

  for (const sb of studyBlocks) {
    const dur = timeToMinutes(sb.endTime) - timeToMinutes(sb.startTime);
    let placed = false;

    while (slotIdx < freeSlots.length) {
      const slot = freeSlots[slotIdx];
      if (slotCursor < slot.start) slotCursor = slot.start;

      if (slotCursor + dur <= slot.end) {
        patches.push({
          id: sb.id,
          startTime: minutesToTime(slotCursor),
          endTime: minutesToTime(slotCursor + dur),
        });
        slotCursor += dur;
        placed = true;
        break;
      } else {
        slotIdx++;
        if (freeSlots[slotIdx]) slotCursor = freeSlots[slotIdx].start;
      }
    }

    if (!placed) {
      patches.push({ id: sb.id, startTime: sb.startTime, endTime: sb.endTime });
    }
  }

  return patches;
};
