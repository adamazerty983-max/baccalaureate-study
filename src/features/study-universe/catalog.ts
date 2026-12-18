import type {
  BuildingBlueprint,
  LocalizedText,
  PlanetDefinition,
} from './types';

export const UNIVERSE_VERSION = 1;

export const BUILDING_BLUEPRINTS: BuildingBlueprint[] = [
  {
    id: 'habitat',
    name: { en: 'Habitat', fr: 'Habitat', ar: 'الموطن' },
    description: {
      en: 'A calm first home for the planet’s pioneers.',
      fr: 'Un premier foyer paisible pour les pionniers de la planète.',
      ar: 'موطن هادئ للأوائل الذين يستكشفون الكوكب.',
    },
    unlockLevel: 1,
    durationMinutes: 30,
    completionXP: 30,
    model: 'habitat',
    requiredForPlanetCompletion: true,
    siteIndex: 0,
  },
  {
    id: 'energy-center',
    name: { en: 'Energy Center', fr: 'Centre énergétique', ar: 'مركز الطاقة' },
    description: {
      en: 'A compact reactor that brings a steady glow to the settlement.',
      fr: 'Un réacteur compact qui alimente la colonie en énergie.',
      ar: 'مفاعل صغير يمدّ المستعمرة بالطاقة.',
    },
    unlockLevel: 2,
    durationMinutes: 60,
    completionXP: 45,
    model: 'reactor',
    requiredForPlanetCompletion: true,
    siteIndex: 1,
  },
  {
    id: 'research-lab',
    name: { en: 'Research Laboratory', fr: 'Laboratoire de recherche', ar: 'مختبر الأبحاث' },
    description: {
      en: 'A glass-roofed lab for studying a new world.',
      fr: 'Un laboratoire vitré pour étudier un nouveau monde.',
      ar: 'مختبر بواجهة زجاجية لدراسة عالم جديد.',
    },
    unlockLevel: 3,
    durationMinutes: 120,
    completionXP: 60,
    model: 'laboratory',
    requiredForPlanetCompletion: true,
    siteIndex: 2,
  },
  {
    id: 'communications-center',
    name: { en: 'Communications Center', fr: 'Centre de communication', ar: 'مركز الاتصالات' },
    description: {
      en: 'A signal tower keeps the settlement connected across the system.',
      fr: 'Une tour relais relie la colonie au reste du système.',
      ar: 'برج اتصالات يربط المستعمرة ببقية النظام.',
    },
    unlockLevel: 4,
    durationMinutes: 180,
    completionXP: 80,
    model: 'communications',
    requiredForPlanetCompletion: false,
    siteIndex: 3,
  },
  {
    id: 'spaceport',
    name: { en: 'Spaceport', fr: 'Spatioport', ar: 'الميناء الفضائي' },
    description: {
      en: 'A landing deck ready for careful journeys between worlds.',
      fr: 'Une aire d’atterrissage pour voyager entre les mondes.',
      ar: 'منصة هبوط لرحلات آمنة بين العوالم.',
    },
    unlockLevel: 5,
    durationMinutes: 240,
    completionXP: 100,
    model: 'spaceport',
    requiredForPlanetCompletion: false,
    siteIndex: 4,
  },
  {
    id: 'advanced-science-center',
    name: { en: 'Advanced Science Center', fr: 'Centre scientifique avancé', ar: 'مركز العلوم المتقدم' },
    description: {
      en: 'A bright observatory lab for ambitious experiments.',
      fr: 'Un laboratoire-observatoire pour les expériences ambitieuses.',
      ar: 'مختبر ومرصد للتجارب العلمية المتقدمة.',
    },
    unlockLevel: 6,
    durationMinutes: 360,
    completionXP: 135,
    model: 'science',
    requiredForPlanetCompletion: false,
    siteIndex: 5,
  },
  {
    id: 'industrial-complex',
    name: { en: 'Industrial Complex', fr: 'Complexe industriel', ar: 'المجمّع الصناعي' },
    description: {
      en: 'A precise fabrication yard that makes remote building easier.',
      fr: 'Un atelier de fabrication pour bâtir plus loin.',
      ar: 'ورشة تصنيع تساعد على البناء في العوالم البعيدة.',
    },
    unlockLevel: 8,
    durationMinutes: 480,
    completionXP: 175,
    model: 'industrial',
    requiredForPlanetCompletion: false,
    siteIndex: 6,
  },
  {
    id: 'planetary-observatory',
    name: { en: 'Planetary Observatory', fr: 'Observatoire planétaire', ar: 'المرصد الكوكبي' },
    description: {
      en: 'A ringed telescope maps the stars beyond the frontier.',
      fr: 'Un télescope annelé cartographie les étoiles au-delà des frontières.',
      ar: 'مرصد ذو حلقات يرسم خرائط النجوم البعيدة.',
    },
    unlockLevel: 10,
    durationMinutes: 600,
    completionXP: 220,
    model: 'observatory',
    requiredForPlanetCompletion: false,
    siteIndex: 7,
  },
];

const REQUIRED_BLUEPRINT_IDS = BUILDING_BLUEPRINTS
  .filter((building) => building.requiredForPlanetCompletion)
  .map((building) => building.id);

export const PLANETS: PlanetDefinition[] = [
  {
    id: 'terra-nova',
    name: { en: 'Terra Nova', fr: 'Terra Nova', ar: 'تيرا نوفا' },
    description: {
      en: 'A quiet blue world ready for its first settlement.',
      fr: 'Un monde bleu paisible, prêt pour sa première colonie.',
      ar: 'عالم أزرق هادئ ينتظر مستعمرته الأولى.',
    },
    environment: {
      en: 'Sea-glass plains and gentle teal ridges',
      fr: 'Plaines de verre marin et douces crêtes turquoise',
      ar: 'سهول بلون الزجاج البحري وتلال تركوازية هادئة',
    },
    order: 0,
    orbitRadius: 4.1,
    planetRadius: 0.57,
    colors: { surface: '#183548', land: '#548b83', accent: '#a5dfc6', atmosphere: '#6bc9c7', sky: '#101d2b' },
    requiredBlueprintIds: REQUIRED_BLUEPRINT_IDS,
  },
  {
    id: 'helios',
    name: { en: 'Helios Reach', fr: 'Étendue d’Hélios', ar: 'امتداد هيليوس' },
    description: {
      en: 'A warm amber world shaped by long copper ridges.',
      fr: 'Un monde ambré sculpté par de longues crêtes cuivrées.',
      ar: 'عالم كهرماني تشكّله تلال نحاسية طويلة.',
    },
    environment: { en: 'Copper dunes and sunlit mesas', fr: 'Dunes cuivrées et plateaux ensoleillés', ar: 'كثبان نحاسية وهضاب مضاءة' },
    order: 1,
    orbitRadius: 6.2,
    planetRadius: 0.43,
    colors: { surface: '#493029', land: '#b56b45', accent: '#f1bb68', atmosphere: '#eea064', sky: '#241720' },
    requiredBlueprintIds: REQUIRED_BLUEPRINT_IDS,
  },
  {
    id: 'viridis',
    name: { en: 'Viridis', fr: 'Viridis', ar: 'فيريديس' },
    description: {
      en: 'A lush frontier with jade forests and soft cloud bands.',
      fr: 'Une frontière verdoyante aux forêts de jade et nuages légers.',
      ar: 'عالم أخضر بُعيد بغابات اليشم وغيوم رقيقة.',
    },
    environment: { en: 'Jade terraces and luminous groves', fr: 'Terrasses de jade et bosquets lumineux', ar: 'مصاطب من اليشم وبساتين مضيئة' },
    order: 2,
    orbitRadius: 8.2,
    planetRadius: 0.49,
    colors: { surface: '#1e382e', land: '#467b58', accent: '#a8da86', atmosphere: '#78c68b', sky: '#10201c' },
    requiredBlueprintIds: REQUIRED_BLUEPRINT_IDS,
  },
  {
    id: 'cinder',
    name: { en: 'Cinder', fr: 'Cendre', ar: 'سيندر' },
    description: {
      en: 'A rugged volcanic world with glowing mineral seams.',
      fr: 'Un monde volcanique aux veines minérales lumineuses.',
      ar: 'عالم بركاني وعر بعروق معدنية متوهجة.',
    },
    environment: { en: 'Basalt shelves and ember crystals', fr: 'Falaises basaltiques et cristaux braise', ar: 'مدرجات بازلتية وبلورات جمرية' },
    order: 3,
    orbitRadius: 10.3,
    planetRadius: 0.4,
    colors: { surface: '#36252b', land: '#79505b', accent: '#f08265', atmosphere: '#db8170', sky: '#1c1724' },
    requiredBlueprintIds: REQUIRED_BLUEPRINT_IDS,
  },
  {
    id: 'nivara',
    name: { en: 'Nivara', fr: 'Nivara', ar: 'نيفارا' },
    description: {
      en: 'A quiet ice moon with lilac skies and deep blue water.',
      fr: 'Une lune glacée aux ciels lilas et aux eaux bleu profond.',
      ar: 'قمر جليدي هادئ بسماء بنفسجية ومياه زرقاء عميقة.',
    },
    environment: { en: 'Glacier gardens and blue crystal shelves', fr: 'Jardins glaciaires et cristaux bleus', ar: 'حدائق جليدية ورفوف من البلور الأزرق' },
    order: 4,
    orbitRadius: 12.4,
    planetRadius: 0.37,
    colors: { surface: '#27344b', land: '#7295b5', accent: '#c7ccf0', atmosphere: '#9abceb', sky: '#151c31' },
    requiredBlueprintIds: REQUIRED_BLUEPRINT_IDS,
  },
  {
    id: 'tethys',
    name: { en: 'Tethys', fr: 'Téthys', ar: 'تيثيس' },
    description: {
      en: 'A pale ocean moon surrounded by fine rings of ice.',
      fr: 'Une lune océanique pâle, bordée de fins anneaux de glace.',
      ar: 'قمر محيطي فاتح تحيط به حلقات جليدية رفيعة.',
    },
    environment: { en: 'Pearl reefs and silvery ridges', fr: 'Récifs nacrés et crêtes argentées', ar: 'شعاب لؤلؤية وتلال فضية' },
    order: 5,
    orbitRadius: 14.5,
    planetRadius: 0.53,
    colors: { surface: '#344152', land: '#8f9a9c', accent: '#e6c782', atmosphere: '#adc7d0', sky: '#172430' },
    requiredBlueprintIds: REQUIRED_BLUEPRINT_IDS,
  },
  {
    id: 'aetheris',
    name: { en: 'Aetheris', fr: 'Aetheris', ar: 'إيثيريس' },
    description: {
      en: 'A distant violet world at the edge of the mapped system.',
      fr: 'Un monde violet lointain, aux limites du système cartographié.',
      ar: 'عالم بنفسجي بعيد عند حافة النظام المعروف.',
    },
    environment: { en: 'Floating basalt isles and quiet auroras', fr: 'Îlots basaltiques et aurores tranquilles', ar: 'جزر بازلتية عائمة وشفق هادئ' },
    order: 6,
    orbitRadius: 16.6,
    planetRadius: 0.46,
    colors: { surface: '#332947', land: '#71528c', accent: '#d8a6df', atmosphere: '#bb91df', sky: '#1d1730' },
    requiredBlueprintIds: REQUIRED_BLUEPRINT_IDS,
  },
];

export const ACHIEVEMENTS = [
  { id: 'first-focus', name: { en: 'First Focus', fr: 'Premier focus', ar: 'أول جلسة تركيز' }, description: { en: 'Complete a valid Focus session.', fr: 'Terminer une session Focus valide.', ar: 'أكمل جلسة تركيز صالحة.' }, xp: 10 },
  { id: 'first-construction', name: { en: 'First Foundations', fr: 'Premières fondations', ar: 'الأساسات الأولى' }, description: { en: 'Add your first study time to a building.', fr: 'Consacrer du temps d’étude à un bâtiment.', ar: 'أضف أول وقت دراسة إلى مبنى.' }, xp: 8 },
  { id: 'first-building', name: { en: 'First Building', fr: 'Premier bâtiment', ar: 'أول مبنى' }, description: { en: 'Finish your first building.', fr: 'Terminer votre premier bâtiment.', ar: 'أكمل أول مبنى.' }, xp: 20 },
  { id: 'first-planet', name: { en: 'Homeworld Complete', fr: 'Monde natal achevé', ar: 'اكتمل العالم الأول' }, description: { en: 'Complete every required building on a planet.', fr: 'Terminer tous les bâtiments requis d’une planète.', ar: 'أكمل جميع المباني المطلوبة على كوكب.' }, xp: 50 },
  { id: 'ten-hours', name: { en: 'Steady Orbit', fr: 'Orbite régulière', ar: 'مدار ثابت' }, description: { en: 'Record 10 hours of valid Focus study.', fr: 'Comptabiliser 10 heures de Focus valide.', ar: 'سجّل 10 ساعات من التركيز الصالح.' }, xp: 30 },
  { id: 'twenty-five-hours', name: { en: 'Deep Space', fr: 'Espace profond', ar: 'الفضاء العميق' }, description: { en: 'Record 25 hours of valid Focus study.', fr: 'Comptabiliser 25 heures de Focus valide.', ar: 'سجّل 25 ساعة من التركيز الصالح.' }, xp: 60 },
  { id: 'fifty-hours', name: { en: 'Star Navigator', fr: 'Navigateur stellaire', ar: 'مستكشف النجوم' }, description: { en: 'Record 50 hours of valid Focus study.', fr: 'Comptabiliser 50 heures de Focus valide.', ar: 'سجّل 50 ساعة من التركيز الصالح.' }, xp: 100 },
  { id: 'hundred-hours', name: { en: 'Centurion', fr: 'Centurion', ar: 'مئويّ الساعات' }, description: { en: 'Record 100 hours of valid Focus study.', fr: 'Comptabiliser 100 heures de Focus valide.', ar: 'سجّل 100 ساعة من التركيز الصالح.' }, xp: 200 },
  { id: 'space-explorer', name: { en: 'Space Explorer', fr: 'Explorateur spatial', ar: 'مستكشف الفضاء' }, description: { en: 'Unlock three planets.', fr: 'Déverrouiller trois planètes.', ar: 'افتح ثلاثة كواكب.' }, xp: 40 },
  { id: 'master-builder', name: { en: 'Master Builder', fr: 'Maître bâtisseur', ar: 'البنّاء الماهر' }, description: { en: 'Complete eight buildings.', fr: 'Terminer huit bâtiments.', ar: 'أكمل ثمانية مبانٍ.' }, xp: 70 },
] satisfies Array<{ id: string; name: LocalizedText; description: LocalizedText; xp: number }>;

export const CONSTRUCTION_MILESTONES = [
  { percent: 25, xp: 5 },
  { percent: 50, xp: 8 },
  { percent: 75, xp: 10 },
] as const;

export const MINIMUM_VALID_FOCUS_SECONDS = 5 * 60;
export const XP_PER_STUDY_MINUTES = 5;
export const FIRST_PLANET_ID = PLANETS[0].id;

export function localize(text: LocalizedText, language: string): string {
  if (language === 'ar' || language === 'fr') return text[language];
  return text.en;
}

export function getPlanetById(id: string): PlanetDefinition | undefined {
  return PLANETS.find((planet) => planet.id === id);
}

export function makeBuildingId(planetId: string, blueprintId: string): string {
  return `${planetId}::${blueprintId}`;
}

export function splitBuildingId(buildingId: string): { planetId: string; blueprintId: string } | null {
  const splitAt = buildingId.indexOf('::');
  if (splitAt < 1) return null;
  return { planetId: buildingId.slice(0, splitAt), blueprintId: buildingId.slice(splitAt + 2) };
}

export function getBuildingById(buildingId: string): {
  planet: PlanetDefinition;
  blueprint: BuildingBlueprint;
} | undefined {
  const parts = splitBuildingId(buildingId);
  if (!parts) return undefined;
  const planet = getPlanetById(parts.planetId);
  const blueprint = BUILDING_BLUEPRINTS.find((building) => building.id === parts.blueprintId);
  return planet && blueprint ? { planet, blueprint } : undefined;
}

export function getPlanetBuildings(planetId: string) {
  const planet = getPlanetById(planetId);
  if (!planet) return [];
  return BUILDING_BLUEPRINTS.map((blueprint) => ({
    id: makeBuildingId(planet.id, blueprint.id),
    planetId: planet.id,
    blueprint,
  }));
}
