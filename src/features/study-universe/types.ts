export type UniverseLanguage = 'en' | 'fr' | 'ar';
export type UniverseGraphicsPreset = 'low' | 'medium' | 'high';

export interface LocalizedText {
  en: string;
  fr: string;
  ar: string;
}

export interface PlanetDefinition {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  environment: LocalizedText;
  order: number;
  orbitRadius: number;
  planetRadius: number;
  colors: {
    surface: string;
    land: string;
    accent: string;
    atmosphere: string;
    sky: string;
  };
  requiredBlueprintIds: string[];
}

export type BuildingModelKind =
  | 'habitat'
  | 'reactor'
  | 'laboratory'
  | 'communications'
  | 'spaceport'
  | 'science'
  | 'industrial'
  | 'observatory';

export interface BuildingBlueprint {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  unlockLevel: number;
  durationMinutes: number;
  completionXP: number;
  model: BuildingModelKind;
  requiredForPlanetCompletion: boolean;
  siteIndex: number;
}

export type BuildingStatus = 'locked' | 'available' | 'under-construction' | 'completed';

export interface FocusSessionCredit {
  sessionId: string;
  studySeconds: number;
  buildingId?: string;
  constructionSeconds: number;
  occurredAt: string;
}

export type RewardKind = 'study' | 'milestone' | 'building' | 'planet' | 'achievement';

export interface UniverseReward {
  id: string;
  xp: number;
  kind: RewardKind;
  sourceId: string;
  occurredAt: string;
}

export interface StudyUniverseState {
  version: number;
  currentPlanetId: string;
  unlockedPlanetIds: string[];
  sessionCredits: Record<string, FocusSessionCredit>;
  buildingStudySeconds: Record<string, number>;
  completedBuildingIds: string[];
  completedPlanetIds: string[];
  achievementUnlocks: Record<string, string>;
  xpLedger: Record<string, UniverseReward>;
  totalXP: number;
  level: number;
  xpIntoLevel: number;
  xpToNextLevel: number;
  graphicsPreset: UniverseGraphicsPreset;
  updatedAt: string;
  unsupportedPayload?: Record<string, unknown>;
}

export interface FocusSessionCommit {
  sessionId: string;
  studySeconds: number;
  buildingId?: string;
  constructionSeconds?: number;
}

export interface AchievementDefinition {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  xp: number;
}
