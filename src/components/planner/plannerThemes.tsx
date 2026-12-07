import React from 'react';
import {
  Clock,
  Coffee,
  Dumbbell,
  Footprints,
  Moon,
  MoonStar,
  User,
  Utensils,
} from 'lucide-react';

export const STICKER_ICONS: Record<string, React.ReactNode> = {
  praying: <MoonStar className="w-3.5 h-3.5 text-indigo-400" />,
  rest: <Coffee className="w-3.5 h-3.5 text-amber-400" />,
  pause: <Clock className="w-3.5 h-3.5 text-yellow-400" />,
  repas: <Utensils className="w-3.5 h-3.5 text-amber-300" />,
  walking: <Footprints className="w-3.5 h-3.5 text-emerald-400" />,
  sport: <Dumbbell className="w-3.5 h-3.5 text-teal-400" />,
  perso: <User className="w-3.5 h-3.5 text-pink-400" />,
  sleeping: <Moon className="w-3.5 h-3.5 text-purple-400" />,
};

export const STICKER_THEMES: Record<string, { bg: string; border: string; text: string; iconColor: string }> = {
  praying: {
    bg: 'bg-indigo-50/90 dark:bg-indigo-950/40',
    border: 'border-indigo-200/80 dark:border-indigo-800/60',
    text: 'text-indigo-800 dark:text-indigo-200',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
  rest: {
    bg: 'bg-amber-50/90 dark:bg-amber-950/40',
    border: 'border-amber-200/80 dark:border-amber-800/60',
    text: 'text-amber-800 dark:text-amber-200',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  pause: {
    bg: 'bg-yellow-50/90 dark:bg-yellow-950/40',
    border: 'border-yellow-200/80 dark:border-yellow-800/60',
    text: 'text-yellow-800 dark:text-yellow-200',
    iconColor: 'text-yellow-600 dark:text-yellow-400',
  },
  repas: {
    bg: 'bg-orange-50/90 dark:bg-orange-950/40',
    border: 'border-orange-200/80 dark:border-orange-800/60',
    text: 'text-orange-800 dark:text-orange-200',
    iconColor: 'text-orange-600 dark:text-orange-400',
  },
  walking: {
    bg: 'bg-emerald-50/90 dark:bg-emerald-950/40',
    border: 'border-emerald-200/80 dark:border-emerald-800/60',
    text: 'text-emerald-800 dark:text-emerald-200',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  sport: {
    bg: 'bg-teal-50/90 dark:bg-teal-950/40',
    border: 'border-teal-200/80 dark:border-teal-800/60',
    text: 'text-teal-800 dark:text-teal-200',
    iconColor: 'text-teal-600 dark:text-teal-400',
  },
  perso: {
    bg: 'bg-pink-50/90 dark:bg-pink-950/40',
    border: 'border-pink-200/80 dark:border-pink-800/60',
    text: 'text-pink-800 dark:text-pink-200',
    iconColor: 'text-pink-600 dark:text-pink-400',
  },
  sleeping: {
    bg: 'bg-purple-50/90 dark:bg-purple-950/40',
    border: 'border-purple-200/80 dark:border-purple-800/60',
    text: 'text-purple-800 dark:text-purple-200',
    iconColor: 'text-purple-600 dark:text-purple-400',
  },
};

const FALLBACK_STICKER_THEME = {
  bg: 'bg-slate-100 dark:bg-slate-800',
  border: 'border-slate-200 dark:border-slate-700',
  text: 'text-slate-700 dark:text-slate-300',
  iconColor: 'text-slate-600 dark:text-slate-400',
};

export const getStickerTheme = (type?: string) => (type && STICKER_THEMES[type]) || FALLBACK_STICKER_THEME;

export interface TimeBlockTheme {
  bg: string;
  border: string;
  text: string;
  badgeBg: string;
  badgeText: string;
  accent: string;
  dot: string;
}

const SUBJECT_CARD_THEMES: { match: string[]; theme: TimeBlockTheme }[] = [
  {
    match: ['math'],
    theme: {
      bg: 'bg-teal-50/80 dark:bg-teal-950/35',
      border: 'border-teal-200/80 dark:border-teal-800/50',
      text: 'text-teal-950 dark:text-teal-100',
      badgeBg: 'bg-teal-500/15 dark:bg-teal-500/20 border-teal-500/30',
      badgeText: 'text-teal-700 dark:text-teal-300',
      accent: 'text-teal-600 dark:text-teal-400',
      dot: 'bg-teal-500',
    },
  },
  {
    match: ['phys'],
    theme: {
      bg: 'bg-sky-50/80 dark:bg-sky-950/35',
      border: 'border-sky-200/80 dark:border-sky-800/50',
      text: 'text-sky-950 dark:text-sky-100',
      badgeBg: 'bg-sky-500/15 dark:bg-sky-500/20 border-sky-500/30',
      badgeText: 'text-sky-700 dark:text-sky-300',
      accent: 'text-sky-600 dark:text-sky-400',
      dot: 'bg-sky-500',
    },
  },
  {
    match: ['vie', 'svt', 'terre', 'islam'],
    theme: {
      bg: 'bg-emerald-50/80 dark:bg-emerald-950/35',
      border: 'border-emerald-200/80 dark:border-emerald-800/50',
      text: 'text-emerald-950 dark:text-emerald-100',
      badgeBg: 'bg-emerald-500/15 dark:bg-emerald-500/20 border-emerald-500/30',
      badgeText: 'text-emerald-700 dark:text-emerald-300',
      accent: 'text-emerald-600 dark:text-emerald-400',
      dot: 'bg-emerald-500',
    },
  },
  {
    match: ['philo'],
    theme: {
      bg: 'bg-purple-50/80 dark:bg-purple-950/35',
      border: 'border-purple-200/80 dark:border-purple-800/50',
      text: 'text-purple-950 dark:text-purple-100',
      badgeBg: 'bg-purple-500/15 dark:bg-purple-500/20 border-purple-500/30',
      badgeText: 'text-purple-700 dark:text-purple-300',
      accent: 'text-purple-600 dark:text-purple-400',
      dot: 'bg-purple-500',
    },
  },
  {
    match: ['fran'],
    theme: {
      bg: 'bg-amber-50/80 dark:bg-amber-950/35',
      border: 'border-amber-200/80 dark:border-amber-800/50',
      text: 'text-amber-950 dark:text-amber-100',
      badgeBg: 'bg-amber-500/15 dark:bg-amber-500/20 border-amber-500/30',
      badgeText: 'text-amber-700 dark:text-amber-300',
      accent: 'text-amber-600 dark:text-amber-400',
      dot: 'bg-amber-500',
    },
  },
  {
    match: ['ang', 'engl', 'arab'],
    theme: {
      bg: 'bg-indigo-50/80 dark:bg-indigo-950/35',
      border: 'border-indigo-200/80 dark:border-indigo-800/50',
      text: 'text-indigo-950 dark:text-indigo-100',
      badgeBg: 'bg-indigo-500/15 dark:bg-indigo-500/20 border-indigo-500/30',
      badgeText: 'text-indigo-700 dark:text-indigo-300',
      accent: 'text-indigo-600 dark:text-indigo-400',
      dot: 'bg-indigo-500',
    },
  },
  {
    match: ['hist', 'géo'],
    theme: {
      bg: 'bg-orange-50/80 dark:bg-orange-950/35',
      border: 'border-orange-200/80 dark:border-orange-800/50',
      text: 'text-orange-950 dark:text-orange-100',
      badgeBg: 'bg-orange-500/15 dark:bg-orange-500/20 border-orange-500/30',
      badgeText: 'text-orange-700 dark:text-orange-300',
      accent: 'text-orange-600 dark:text-orange-400',
      dot: 'bg-orange-500',
    },
  },
];

const FALLBACK_SUBJECT_THEME: TimeBlockTheme = {
  bg: 'bg-slate-50/90 dark:bg-slate-900/60',
  border: 'border-slate-200/80 dark:border-white/10',
  text: 'text-slate-900 dark:text-slate-100',
  badgeBg: 'bg-teal-500/15 dark:bg-teal-500/20 border-teal-500/30',
  badgeText: 'text-teal-700 dark:text-teal-300',
  accent: 'text-teal-600 dark:text-teal-400',
  dot: 'bg-teal-500',
};

export const getSubjectCardTheme = (subjectName: string): TimeBlockTheme => {
  const s = subjectName?.toLowerCase() || '';
  const found = SUBJECT_CARD_THEMES.find((entry) => entry.match.some((kw) => s.includes(kw)));
  return found ? found.theme : FALLBACK_SUBJECT_THEME;
};
