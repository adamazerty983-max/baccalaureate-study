import type { SanctuaryLanguage, SanctuaryState } from './sanctuaryTypes';

export interface BacMilestone {
  id: string;
  color: string;
  title: Record<SanctuaryLanguage, string>;
  description: Record<SanctuaryLanguage, string>;
  unlocked: boolean;
  progressText: string;
}

const SUBJECT_NEON_COLORS: Record<string, string> = {
  math: '#2dd4bf',
  physics: '#f43f5e',
  biology: '#4ade80',
  arabic: '#a855f7',
  french: '#fb923c',
  english: '#60a5fa',
  philosophy: '#e879f9',
  islamic_studies: '#34d399',
  history_geo: '#fbbf24',
  economics: '#38bdf8',
  computer_science: '#818cf8',
  general: '#38bdf8',
};

export function getSubjectNeonColor(subject?: string): string {
  if (!subject) return '#38bdf8';
  const norm = subject.trim().toLowerCase();
  if (SUBJECT_NEON_COLORS[norm]) return SUBJECT_NEON_COLORS[norm];
  if (norm.includes('math')) return SUBJECT_NEON_COLORS.math;
  if (norm.includes('phys')) return SUBJECT_NEON_COLORS.physics;
  if (norm.includes('bio') || norm.includes('svt') || norm.includes('vie')) return SUBJECT_NEON_COLORS.biology;
  if (norm.includes('arab')) return SUBJECT_NEON_COLORS.arabic;
  if (norm.includes('fran') || norm.includes('fren')) return SUBJECT_NEON_COLORS.french;
  if (norm.includes('angl') || norm.includes('eng')) return SUBJECT_NEON_COLORS.english;
  if (norm.includes('philo')) return SUBJECT_NEON_COLORS.philosophy;
  if (norm.includes('islam')) return SUBJECT_NEON_COLORS.islamic_studies;
  if (norm.includes('hist') || norm.includes('geo')) return SUBJECT_NEON_COLORS.history_geo;
  if (norm.includes('econ')) return SUBJECT_NEON_COLORS.economics;
  if (norm.includes('info') || norm.includes('comp')) return SUBJECT_NEON_COLORS.computer_science;
  return '#38bdf8';
}

export function computeBacMilestones(params: {
  sanctuary: SanctuaryState;
  streak: number;
  completedTasksCount?: number;
  reviewedLessonsCount?: number;
}): BacMilestone[] {
  const { sanctuary, streak, completedTasksCount = 0, reviewedLessonsCount = 0 } = params;
  const completedElements = sanctuary.completedElementIds.length;
  const studyHours = Math.floor(sanctuary.totalStudySeconds / 3600);
  const completedZones = sanctuary.completedZoneIds.length;
  const unlockedWorlds = sanctuary.unlockedWorldIds.length;
  const masteryCount = completedTasksCount + reviewedLessonsCount;

  return [
    {
      id: 'first-spark',
      color: '#38bdf8',
      title: { en: 'Colony Pioneer', fr: 'Pionnier de la Colonie', ar: 'بداية الانطلاقة' },
      description: {
        en: 'Complete your first structure in the 3D world',
        fr: 'Terminez votre première structure 3D',
        ar: 'أكمل بناء أول منشأة في عالمك',
      },
      unlocked: completedElements >= 1,
      progressText: `${Math.min(1, completedElements)}/1`,
    },
    {
      id: 'streak-3',
      color: '#fbbf24',
      title: { en: 'Streak Guardian', fr: 'Gardien de Régularité', ar: 'حارس الانضباط' },
      description: {
        en: 'Reach a 3-day consistent study streak',
        fr: 'Atteignez 3 jours consécutifs d’étude',
        ar: 'حافظ على ستريك 3 أيام متتالية',
      },
      unlocked: streak >= 3,
      progressText: `${Math.min(3, streak)}/3`,
    },
    {
      id: 'zone-architect',
      color: '#4ade80',
      title: { en: 'Sector Architect', fr: 'Architecte de Secteur', ar: 'مهندس القطاع' },
      description: {
        en: 'Finish every building in a colony sector',
        fr: 'Complétez tous les bâtiments d’un secteur',
        ar: 'أتمم جميع منشآت قطاع كامل',
      },
      unlocked: completedZones >= 1,
      progressText: `${Math.min(1, completedZones)}/1`,
    },
    {
      id: 'deep-10h',
      color: '#a855f7',
      title: { en: 'Deep Scholar (10h)', fr: 'Érudit du Bac (10h)', ar: 'طالب المعرفة (10 س)' },
      description: {
        en: 'Log 10+ total hours building your colony',
        fr: 'Cumulez 10h d’étude dans votre monde',
        ar: 'سجّل 10 ساعات دراسة في العالم',
      },
      unlocked: studyHours >= 10,
      progressText: `${Math.min(10, studyHours)}/10h`,
    },
    {
      id: 'bac-mastery',
      color: '#f43f5e',
      title: { en: 'Memory & Task Hero', fr: 'Héros Mémoire & Tâches', ar: 'بطل الذاكرة والمهام' },
      description: {
        en: 'Complete 10 tasks or spaced-repetition reviews',
        fr: 'Complétez 10 tâches ou révisions',
        ar: 'أنجز 10 مهام أو مراجعات دراسية',
      },
      unlocked: masteryCount >= 10,
      progressText: `${Math.min(10, masteryCount)}/10`,
    },
    {
      id: 'galaxy-explorer',
      color: '#22d3ee',
      title: { en: 'Interplanetary Explorer', fr: 'Explorateur Planétaire', ar: 'رائد الكواكب' },
      description: {
        en: 'Unlock a second world planet',
        fr: 'Débloquez une deuxième planète',
        ar: 'افتح الكوكب والعالم الثاني',
      },
      unlocked: unlockedWorlds >= 2,
      progressText: `${Math.min(2, unlockedWorlds)}/2`,
    },
  ];
}
