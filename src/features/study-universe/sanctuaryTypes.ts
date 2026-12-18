export type SanctuaryLanguage = 'en' | 'fr' | 'ar';
export type SanctuaryDayNightMode = 'day' | 'night';
export type SanctuaryBiome = 'lush' | 'desert' | 'snow' | 'volcanic' | 'crystal';

export interface SanctuaryLocalizedText {
  en: string;
  fr: string;
  ar: string;
}

export type SanctuaryElementKind =
  | 'desk'
  | 'bookshelf'
  | 'hearth'
  | 'garden'
  | 'cabin'
  | 'bridge'
  | 'bench'
  | 'boat'
  | 'greenhouse'
  | 'fountain'
  | 'cafe'
  | 'library'
  | 'tower'
  | 'boardwalk'
  | 'lighthouse'
  | 'observatory'
  | 'platform'
  | 'train'
  | 'lodge'
  | 'reactor'
  | 'lab'
  | 'spaceport'
  | 'comms'
  | 'factory'
  | 'habitat'
  | 'rocket'
  | 'defense'
  | 'crystal_extractor'
  | 'holo_hub';

export type SanctuaryElementStatus = 'locked' | 'available' | 'under-construction' | 'completed';

export interface SanctuaryElementBlueprint {
  id: string;
  worldId: string;
  zoneId: string;
  name: SanctuaryLocalizedText;
  description: SanctuaryLocalizedText;
  durationMinutes: number;
  completionXP: number;
  kind: SanctuaryElementKind;
  siteIndex: number;
}

export interface SanctuaryZoneDefinition {
  id: string;
  worldId: string;
  order: number;
  name: SanctuaryLocalizedText;
  description: SanctuaryLocalizedText;
  elementIds: string[];
}

export interface SanctuaryWorldDefinition {
  id: string;
  order: number;
  biome: SanctuaryBiome;
  name: SanctuaryLocalizedText;
  description: SanctuaryLocalizedText;
  environment: SanctuaryLocalizedText;
  colors: {
    skyDay: string;
    skyNight: string;
    ground: string;
    water: string;
    wood: string;
    accent: string;
  };
  zoneIds: string[];
}

export interface SanctuaryStudySession {
  sessionId: string;
  studySeconds: number;
  elementId?: string;
  appliedSeconds: number;
  timeBlockId?: string;
  occurrenceDateKey?: string;
  subject: string;
  title: string;
  dateKey: string;
  occurredAt: string;
}

export interface SanctuarySessionCommit {
  sessionId: string;
  studySeconds: number;
  elementId?: string;
  timeBlockId?: string;
  occurrenceDateKey?: string;
  subject: string;
  title: string;
  dateKey: string;
}

export interface WorldFocusLaunchPayload {
  launchId: string;
  timeBlockId: string;
  occurrenceDateKey: string;
  title: string;
  subject: string;
  plannedMinutes: number;
  startTime: string;
  endTime: string;
}

export interface SanctuaryState {
  version: number;
  currentWorldId: string;
  currentZoneId: string;
  unlockedWorldIds: string[];
  unlockedZoneIds: string[];
  completedElementIds: string[];
  completedZoneIds: string[];
  completedWorldIds: string[];
  elementStudySeconds: Record<string, number>;
  sessions: Record<string, SanctuaryStudySession>;
  /** Unallocated build seconds earned from overflow or completed Planner blocks. */
  bankedBuildSeconds: number;
  /** Tracks Planner block occurrence keys ("blockId::dateKey") already synced to bankedBuildSeconds. */
  syncedPlannerCredits: Record<string, number>;
  totalStudySeconds: number;
  totalXP: number;
  level: number;
  xpIntoLevel: number;
  xpToNextLevel: number;
  dayNightMode: SanctuaryDayNightMode;
  updatedAt: string;
  unsupportedPayload?: Record<string, unknown>;
}
