import type {
  SanctuaryElementBlueprint,
  SanctuaryLocalizedText,
  SanctuaryWorldDefinition,
  SanctuaryZoneDefinition,
} from './sanctuaryTypes';

export const SANCTUARY_VERSION = 1;
export const MINIMUM_VALID_SANCTUARY_SECONDS = 60;
export const SANCTUARY_XP_PER_5_MINUTES = 5;

export function makeSanctuaryElementKey(worldId: string, zoneId: string, elementId: string): string {
  return `${worldId}::${zoneId}::${elementId}`;
}

export function splitSanctuaryElementKey(
  key: string
): { worldId: string; zoneId: string; elementId: string } | null {
  const parts = key.split('::');
  if (parts.length !== 3 || parts.some((p) => !p)) return null;
  return { worldId: parts[0], zoneId: parts[1], elementId: parts[2] };
}

export const SANCTUARY_ELEMENTS: SanctuaryElementBlueprint[] = [
  // =========================================================================
  // WORLD 1: Nova Terra Lush Colony — Zone 1: Colony Landing Sector
  // =========================================================================
  {
    id: 'desk-lamp',
    worldId: 'cozy-valley',
    zoneId: 'study-cabin',
    name: { en: 'Energy Power Core', fr: 'Cœur d’Énergie', ar: 'وحدة الطاقة الفضائية' },
    description: {
      en: 'Compact plasma reactor powering your new colony landing zone.',
      fr: 'Réacteur à plasma alimentant votre zone d’atterrissage.',
      ar: 'مفاعل طاقة بلازمي مدمج يزوّد مستعمرتك بالكهرباء.',
    },
    durationMinutes: 20,
    completionXP: 25,
    kind: 'reactor',
    siteIndex: 0,
  },
  {
    id: 'bookshelf',
    worldId: 'cozy-valley',
    zoneId: 'study-cabin',
    name: { en: 'Bio-Research Lab', fr: 'Laboratoire Bio-Spatial', ar: 'مختبر الأبحاث العلمية' },
    description: {
      en: 'Geodesic glass dome module for deep analysis and study.',
      fr: 'Dôme de verre géodésique dédié aux recherches.',
      ar: 'قبة زجاجية علمية لإجراء الأبحاث والتركيز العميق.',
    },
    durationMinutes: 30,
    completionXP: 35,
    kind: 'lab',
    siteIndex: 1,
  },
  {
    id: 'fireplace',
    worldId: 'cozy-valley',
    zoneId: 'study-cabin',
    name: { en: 'Defense Ion Turret', fr: 'Tour de Défense Ionique', ar: 'برج الحماية والدرع' },
    description: {
      en: 'Shield emitter tower safeguarding your study sector.',
      fr: 'Tour émettrice protégeant votre secteur d’étude.',
      ar: 'برج طاقة أيوني يحمي قطاع مستعمرتك.',
    },
    durationMinutes: 40,
    completionXP: 45,
    kind: 'defense',
    siteIndex: 2,
  },
  {
    id: 'pine-grove',
    worldId: 'cozy-valley',
    zoneId: 'study-cabin',
    name: { en: 'Solar Array Park', fr: 'Station Solaire & Jardin', ar: 'محطة الألواح الشمسية' },
    description: {
      en: 'Twin cobalt solar collectors framed by terraformed pines.',
      fr: 'Panneaux solaires cobalt entourés de pins terraformés.',
      ar: 'ألواح شمسية فضائية وسط أشجار خضراء مؤكسجة.',
    },
    durationMinutes: 20,
    completionXP: 25,
    kind: 'garden',
    siteIndex: 3,
  },
  {
    id: 'wooden-cabin',
    worldId: 'cozy-valley',
    zoneId: 'study-cabin',
    name: { en: 'Colony Habitat Alpha', fr: 'Habitat Spatial Alpha', ar: 'سكن الرواد المركزي' },
    description: {
      en: 'Modular white-and-amber crew habitat with glowing viewports.',
      fr: 'Module d’habitation spatial blanc et ambré.',
      ar: 'مبنى سكني فضائي متطور بنوافذ زرقاء مضيئة.',
    },
    durationMinutes: 60,
    completionXP: 70,
    kind: 'habitat',
    siteIndex: 4,
  },

  // =========================================================================
  // WORLD 1: Nova Terra Lush Colony — Zone 2: Canal & Spaceport Sector
  // =========================================================================
  {
    id: 'wooden-bridge',
    worldId: 'cozy-valley',
    zoneId: 'lakeside-garden',
    name: { en: 'Alloy Canal Crossing', fr: 'Passerelle d’Alliage', ar: 'جسر المستعمرة المعدني' },
    description: {
      en: 'Armored colony crossing span above the glowing crystal canal.',
      fr: 'Passerelle blindée au-dessus du canal cristallin.',
      ar: 'جسر فضائي متين يعبر فوق القناة المائية الصافية.',
    },
    durationMinutes: 30,
    completionXP: 35,
    kind: 'bridge',
    siteIndex: 0,
  },
  {
    id: 'reading-bench',
    worldId: 'cozy-valley',
    zoneId: 'lakeside-garden',
    name: { en: 'Telemetry Comms Relay', fr: 'Relais de Télémétrie', ar: 'مركز الاتصالات والرادار' },
    description: {
      en: 'Rotating parabolic dish linking colony science uplinks.',
      fr: 'Antenne parabolique reliant les données de la colonie.',
      ar: 'طبق رادار فضائي دوار لاستقبال إشارات الأبحاث.',
    },
    durationMinutes: 20,
    completionXP: 25,
    kind: 'comms',
    siteIndex: 1,
  },
  {
    id: 'rowboat',
    worldId: 'cozy-valley',
    zoneId: 'lakeside-garden',
    name: { en: 'Orbital Spaceport Hangar', fr: 'Hangar Spatioport', ar: 'حظيرة المكوك الفضائي' },
    description: {
      en: 'Armored shuttle bay with docking cradle and landing pad.',
      fr: 'Hangar de navette équipé d’une piste d’atterrissage.',
      ar: 'حظيرة فضائية مدرعة تحتضن مكوك النقل السريع.',
    },
    durationMinutes: 40,
    completionXP: 45,
    kind: 'spaceport',
    siteIndex: 2,
  },
  {
    id: 'greenhouse',
    worldId: 'cozy-valley',
    zoneId: 'lakeside-garden',
    name: { en: 'Hydroponic Biodome', fr: 'Biodôme Hydroponique', ar: 'القبة البيئية الزجاجية' },
    description: {
      en: 'Large faceted blue-glass conservatory growing colony flora.',
      fr: 'Grande coupole de verre abritant la flore coloniale.',
      ar: 'قبة زجاجية ضخمة لزراعة النباتات وتنقية الهواء.',
    },
    durationMinutes: 60,
    completionXP: 75,
    kind: 'greenhouse',
    siteIndex: 3,
  },

  // =========================================================================
  // WORLD 1: Nova Terra Lush Colony — Zone 3: Command & Launch Plaza
  // =========================================================================
  {
    id: 'fountain',
    worldId: 'cozy-valley',
    zoneId: 'village-square',
    name: { en: 'Holo-Globe Nexus', fr: 'Place Holographique', ar: 'ساحة الهولوغرام المركزي' },
    description: {
      en: '3D holographic planetary emitter illuminating the central square.',
      fr: 'Émetteur planétaire holographique au cœur de la place.',
      ar: 'منصة هولوغرام كوكبية مضيئة تتوسط الساحة الرئيسية.',
    },
    durationMinutes: 30,
    completionXP: 35,
    kind: 'holo_hub',
    siteIndex: 0,
  },
  {
    id: 'book-cafe',
    worldId: 'cozy-valley',
    zoneId: 'village-square',
    name: { en: 'Industrial Fabricator', fr: 'Usine de Synthèse', ar: 'مصنع المواد المتقدم' },
    description: {
      en: 'Clean twin-stack matter fabricator building colony parts.',
      fr: 'Unité industrielle propre fabriquant les modules spatiaux.',
      ar: 'منشأة تصنيع فضائية متطورة لإنتاج أجزاء المستعمرة.',
    },
    durationMinutes: 60,
    completionXP: 75,
    kind: 'factory',
    siteIndex: 1,
  },
  {
    id: 'village-library',
    worldId: 'cozy-valley',
    zoneId: 'village-square',
    name: { en: 'Galactic Archive Lab', fr: 'Archive Galactique', ar: 'مكتبة الأرشيف المداري' },
    description: {
      en: 'Grand knowledge citadel storing every study milestone.',
      fr: 'Citadelle du savoir archivant chaque heure d’étude.',
      ar: 'منشأة معرفية كبرى لحفظ أبحاثك ومواد البكالوريا.',
    },
    durationMinutes: 90,
    completionXP: 110,
    kind: 'library',
    siteIndex: 2,
  },
  {
    id: 'clock-tower',
    worldId: 'cozy-valley',
    zoneId: 'village-square',
    name: { en: 'Orbital Rocket Launchpad', fr: 'Pas de Tir Orbital', ar: 'منصة إطلاق الصاروخ' },
    description: {
      en: 'Heavy orbital rocket and launch gantry crowning Nova Terra.',
      fr: 'Fusée orbitale et tour de lancement couronnant la colonie.',
      ar: 'صاروخ فضائي عملاق مع برج الإطلاق لتتويج أول مستعمرة.',
    },
    durationMinutes: 120,
    completionXP: 150,
    kind: 'rocket',
    siteIndex: 3,
  },

  // =========================================================================
  // WORLD 2: Helios Solar Desert Colony (IDs preserved!)
  // =========================================================================
  {
    id: 'pier-deck',
    worldId: 'pastel-coast',
    zoneId: 'boardwalk-cove',
    name: { en: 'Landing Pad Sector B', fr: 'Piste d’Atterrissage B', ar: 'منصة الهبوط الصحراوية' },
    description: {
      en: 'Reinforced desert landing pad with perimeter guidance beacons.',
      fr: 'Piste désertique renforcée équipée de balises lumineuses.',
      ar: 'مهبط فضائي مدرع على الرمال الذهبية مع منارات إرشاد.',
    },
    durationMinutes: 30,
    completionXP: 40,
    kind: 'platform',
    siteIndex: 0,
  },
  {
    id: 'dune-bench',
    worldId: 'pastel-coast',
    zoneId: 'boardwalk-cove',
    name: { en: 'Solar Collector Station', fr: 'Centrale Solaire Dunes', ar: 'محطة الطاقة الشمسية' },
    description: {
      en: 'High-output photovoltaic panels harvesting desert starlight.',
      fr: 'Panneaux photovoltaïques captant la chaleur du désert.',
      ar: 'ألواح شمسية عالية الكفاءة تستمد الطاقة من شمس الصحراء.',
    },
    durationMinutes: 30,
    completionXP: 40,
    kind: 'reactor',
    siteIndex: 1,
  },
  {
    id: 'harbor-boat',
    worldId: 'pastel-coast',
    zoneId: 'boardwalk-cove',
    name: { en: 'Canyon Shuttle Hangar', fr: 'Hangar du Canyon', ar: 'مرآب المركبات والمكوك' },
    description: {
      en: 'Armored desert hangar housing fast reconnaissance shuttles.',
      fr: 'Hangar du désert abritant les navettes rapides.',
      ar: 'حظيرة صحراوية لمركبات الاستطلاع والمكوكات السريعة.',
    },
    durationMinutes: 45,
    completionXP: 55,
    kind: 'spaceport',
    siteIndex: 2,
  },
  {
    id: 'coastal-cafe',
    worldId: 'pastel-coast',
    zoneId: 'boardwalk-cove',
    name: { en: 'Desert Ore Refinery', fr: 'Raffinerie Solaire', ar: 'مصفاة الموارد والمعادن' },
    description: {
      en: 'Precision industrial refinery purifying canyon minerals.',
      fr: 'Raffinerie industrielle purifiant les minerais.',
      ar: 'مجمع صناعي حديث لمعالجة وتكرير المعادن النادرة.',
    },
    durationMinutes: 60,
    completionXP: 80,
    kind: 'factory',
    siteIndex: 3,
  },
  {
    id: 'cliff-garden',
    worldId: 'pastel-coast',
    zoneId: 'cliff-observatory',
    name: { en: 'Deep-Space Comms Array', fr: 'Antenne Spatiale Dunes', ar: 'مصفوفة الرادار العميق' },
    description: {
      en: 'Twin dishes scanning neighboring planets across the galaxy.',
      fr: 'Antennes scrutant les planètes voisines de la galaxie.',
      ar: 'محطة رادار متقدمة للاتصال بالكواكب والمستعمرات المجاورة.',
    },
    durationMinutes: 30,
    completionXP: 40,
    kind: 'comms',
    siteIndex: 0,
  },
  {
    id: 'cliff-lighthouse',
    worldId: 'pastel-coast',
    zoneId: 'cliff-observatory',
    name: { en: 'Quantum Beacon Tower', fr: 'Phare Quantique', ar: 'برج المنارة الكمية' },
    description: {
      en: 'Towering ion beacon guiding shuttles through cosmic dust.',
      fr: 'Phare ionique guidant les vaisseaux à travers les étoiles.',
      ar: 'منارة طاقة عالية ترشد السفن الفضائية في الأفق.',
    },
    durationMinutes: 90,
    completionXP: 115,
    kind: 'lighthouse',
    siteIndex: 1,
  },
  {
    id: 'sky-observatory',
    worldId: 'pastel-coast',
    zoneId: 'cliff-observatory',
    name: { en: 'Star Observatory Dome', fr: 'Observatoire Stellaire', ar: 'مرصد النجوم الفضائي' },
    description: {
      en: 'Rotating slotted telescope dome charting constellations.',
      fr: 'Coupole à télescope rotatif cartographiant les étoiles.',
      ar: 'قبة تلسكوب فلكي دوارة لرصد المجرات والكواكب.',
    },
    durationMinutes: 120,
    completionXP: 150,
    kind: 'observatory',
    siteIndex: 2,
  },

  // =========================================================================
  // WORLD 3: Cryo Glacies Ice Colony (IDs preserved!)
  // =========================================================================
  {
    id: 'warm-platform',
    worldId: 'snowy-station',
    zoneId: 'station-express',
    name: { en: 'Cryo Thermal Pad', fr: 'Quai Cryo-Thermique', ar: 'منصة القاعدة الجليدية' },
    description: {
      en: 'Heated orbital transit platform glowing above icy crystals.',
      fr: 'Quai chauffé brillant au-dessus des cristaux de glace.',
      ar: 'منصة فضائية مدفأة محاطة بالثلوج وكريستالات الجليد.',
    },
    durationMinutes: 40,
    completionXP: 50,
    kind: 'platform',
    siteIndex: 0,
  },
  {
    id: 'study-train',
    worldId: 'snowy-station',
    zoneId: 'station-express',
    name: { en: 'Maglev Cryo Express', fr: 'Train Maglev Polaire', ar: 'قطار ماجليف الجليدي' },
    description: {
      en: 'Streamlined pressurized magnetic monorail gliding in the snow.',
      fr: 'Monorail magnétique pressurisé glissant sur la glace.',
      ar: 'قطار مغناطيسي فضائي مضيء يعبر المحطة الثلجية.',
    },
    durationMinutes: 90,
    completionXP: 120,
    kind: 'train',
    siteIndex: 1,
  },
  {
    id: 'alpine-hearth',
    worldId: 'snowy-station',
    zoneId: 'station-express',
    name: { en: 'Cryo Fusion Reactor', fr: 'Réacteur Cryo-Fusion', ar: 'مفاعل الانصهار الجليدي' },
    description: {
      en: 'Sub-zero fusion tower keeping the polar outpost energized.',
      fr: 'Tour de fusion alimentant l’avant-poste polaire.',
      ar: 'برج مفاعل حراري يحفظ دفء وطاقة القاعدة القطبية.',
    },
    durationMinutes: 60,
    completionXP: 80,
    kind: 'reactor',
    siteIndex: 2,
  },
  {
    id: 'alpine-lodge',
    worldId: 'snowy-station',
    zoneId: 'station-express',
    name: { en: 'Arctic Science Citadel', fr: 'Citadelle Polaire', ar: 'القلعة العلمية الجليدية' },
    description: {
      en: 'Twin-level cryo research dome crowned by glowing ice crystals.',
      fr: 'Citadelle scientifique polaire couronnée de cristaux.',
      ar: 'مجمع أبحاث ثلجي ضخم يجمع بين الدفء والتكنولوجيا الفضائية.',
    },
    durationMinutes: 120,
    completionXP: 180,
    kind: 'lodge',
    siteIndex: 3,
  },

  // =========================================================================
  // WORLD 4: Pyros Volcanic Magma Forge (NEW!)
  // =========================================================================
  {
    id: 'magma-tap',
    worldId: 'magma-forge',
    zoneId: 'magma-foundry',
    name: { en: 'Geothermal Plasma Tap', fr: 'Centrale Géothermique', ar: 'محطة الطاقة البركانية' },
    description: {
      en: 'Harnesses deep volcanic heat into clean colony electricity.',
      fr: 'Transforme la chaleur volcanique en énergie propre.',
      ar: 'محطة تستخرج الطاقة النظيفة مباشرة من حرارة الحمم.',
    },
    durationMinutes: 40,
    completionXP: 60,
    kind: 'reactor',
    siteIndex: 0,
  },
  {
    id: 'basalt-foundry',
    worldId: 'magma-forge',
    zoneId: 'magma-foundry',
    name: { en: 'Volcanic Alloy Forge', fr: 'Forge Basaltique', ar: 'مصنع الصهر البركاني' },
    description: {
      en: 'Heavy smelter forging starship titanium from magma ore.',
      fr: 'Fonderie lourde forgeant le titane des vaisseaux.',
      ar: 'منشأة صهر متطورة لتصنيع سبائك المركبات الفضائية.',
    },
    durationMinutes: 60,
    completionXP: 90,
    kind: 'factory',
    siteIndex: 1,
  },
  {
    id: 'obsidian-habitat',
    worldId: 'magma-forge',
    zoneId: 'magma-foundry',
    name: { en: 'Shielded Basalt Base', fr: 'Base Blindée Basalte', ar: 'قاعدة البازلت المدرعة' },
    description: {
      en: 'Heat-shielded engineering quarters along the lava rim.',
      fr: 'Quartiers thermiques protégés au bord de la lave.',
      ar: 'مقر مهندسين محصّن حرارياً على حافة الوادي البركاني.',
    },
    durationMinutes: 75,
    completionXP: 110,
    kind: 'habitat',
    siteIndex: 2,
  },
  {
    id: 'pyros-rocket',
    worldId: 'magma-forge',
    zoneId: 'magma-foundry',
    name: { en: 'Titan Orbital Rocket', fr: 'Fusée Orbitale Titan', ar: 'منصة صاروخ تيتان' },
    description: {
      en: 'Colossal interplanetary launchpad propelled from Pyros.',
      fr: 'Gigantesque fusée interplanétaire prête au décollage.',
      ar: 'منصة إطلاق صاروخية عملاقة تنطلق من الكوكب البركاني.',
    },
    durationMinutes: 120,
    completionXP: 200,
    kind: 'rocket',
    siteIndex: 3,
  },

  // =========================================================================
  // WORLD 5: Aether Purple Crystal Citadel (NEW!)
  // =========================================================================
  {
    id: 'crystal-harvester',
    worldId: 'crystal-nebula',
    zoneId: 'crystal-outpost',
    name: { en: 'Aether Crystal Mine', fr: 'Extracteur de Cristaux', ar: 'منجم الكريستال البنفسجي' },
    description: {
      en: 'Extracts luminous violet quantum crystals from cosmic bedrock.',
      fr: 'Extrait les cristaux violets quantiques du sol cosmique.',
      ar: 'محطة متطورة لاستخراج بلورات الإيثر البنفسجية المضيئة.',
    },
    durationMinutes: 45,
    completionXP: 75,
    kind: 'crystal_extractor',
    siteIndex: 0,
  },
  {
    id: 'crystal-lab',
    worldId: 'crystal-nebula',
    zoneId: 'crystal-outpost',
    name: { en: 'Quantum Crystal Lab', fr: 'Labo Quantique Éther', ar: 'مختبر البلورات الكمي' },
    description: {
      en: 'Researches crystalline light energy inside a violet dome.',
      fr: 'Étudie l’énergie cristalline sous un dôme violet.',
      ar: 'مختبر فضائي فائق التطور لدراسة طاقة الكريستال.',
    },
    durationMinutes: 75,
    completionXP: 115,
    kind: 'lab',
    siteIndex: 1,
  },
  {
    id: 'crystal-defense',
    worldId: 'crystal-nebula',
    zoneId: 'crystal-outpost',
    name: { en: 'Aether Defense Spire', fr: 'Flèche Défensive Éther', ar: 'برج النبض الكريستالي' },
    description: {
      en: 'Projects a crystalline energy barrier across the nebula.',
      fr: 'Projette un bouclier cristallin autour de la cité.',
      ar: 'برج حماية يشع طاقة سماوية لحماية مستعمرة السديم.',
    },
    durationMinutes: 90,
    completionXP: 145,
    kind: 'defense',
    siteIndex: 2,
  },
  {
    id: 'aether-holo-citadel',
    worldId: 'crystal-nebula',
    zoneId: 'crystal-outpost',
    name: { en: 'Ascension Holo-Citadel', fr: 'Citadelle Holographique', ar: 'القلعة المجرّية العظمى' },
    description: {
      en: 'The crowning stellar monument projecting an orbital hologram.',
      fr: 'Le monument suprême projetant un hologramme galactique.',
      ar: 'أعظم منشآت المجرة: قلعة هولوغرامية تتوّج رحلة البكالوريا.',
    },
    durationMinutes: 120,
    completionXP: 240,
    kind: 'holo_hub',
    siteIndex: 3,
  },
];

export const SANCTUARY_ZONES: SanctuaryZoneDefinition[] = [
  {
    id: 'study-cabin',
    worldId: 'cozy-valley',
    order: 0,
    name: { en: 'Study Cabin Corner', fr: 'Coin Chalet d’Étude', ar: 'ركن الكوخ والمكتب' },
    description: {
      en: 'Build your warm study desk, bookshelf, and cozy cabin.',
      fr: 'Construisez votre bureau, votre bibliothèque et votre chalet.',
      ar: 'ابدأ ببناء مكتبك ومكتبتك وكوخ المذاكرة الدافئ.',
    },
    elementIds: ['desk-lamp', 'bookshelf', 'fireplace', 'pine-grove', 'wooden-cabin'],
  },
  {
    id: 'lakeside-garden',
    worldId: 'cozy-valley',
    order: 1,
    name: { en: 'Lakeside Garden', fr: 'Jardin du Lac', ar: 'ضفة البحيرة والحديقة' },
    description: {
      en: 'Expand to a peaceful creek bridge, boat, and greenhouse.',
      fr: 'Débloquez le pont en bois, la barque et la serre.',
      ar: 'توسّع إلى الجسر الخشبي والقارب والبيت الزجاجي.',
    },
    elementIds: ['wooden-bridge', 'reading-bench', 'rowboat', 'greenhouse'],
  },
  {
    id: 'village-square',
    worldId: 'cozy-valley',
    order: 2,
    name: { en: 'Village Square & Café', fr: 'Place du Village', ar: 'ساحة القرية والمقهى' },
    description: {
      en: 'Complete the valley with a book café, library, and clock tower.',
      fr: 'Terminez la vallée avec le café, la bibliothèque et l’horloge.',
      ar: 'أتمم الوادي بمقهى الكتب والمكتبة وبرج الساعة.',
    },
    elementIds: ['fountain', 'book-cafe', 'village-library', 'clock-tower'],
  },
  {
    id: 'boardwalk-cove',
    worldId: 'pastel-coast',
    order: 0,
    name: { en: 'Boardwalk Cove', fr: 'Crique du Ponton', ar: 'الرصيف البحري والمرسى' },
    description: {
      en: 'Craft a tranquil coastal boardwalk and tea house.',
      fr: 'Construisez une promenade côtière et son salon de thé.',
      ar: 'ابنِ رصيفاً خشبياً ومقهى شاي على شاطئ هادئ.',
    },
    elementIds: ['pier-deck', 'dune-bench', 'harbor-boat', 'coastal-cafe'],
  },
  {
    id: 'cliff-observatory',
    worldId: 'pastel-coast',
    order: 1,
    name: { en: 'Lighthouse & Observatory', fr: 'Phare et Observatoire', ar: 'المنارة والمرصد' },
    description: {
      en: 'Illuminate the island cliff with a lighthouse and star dome.',
      fr: 'Éclairez la falaise avec un phare et un observatoire.',
      ar: 'أضئ جزيرة الساحل بالمنارة الكهرمانية ومرصد النجوم.',
    },
    elementIds: ['cliff-garden', 'cliff-lighthouse', 'sky-observatory'],
  },
  {
    id: 'station-express',
    worldId: 'snowy-station',
    order: 0,
    name: { en: 'Cryo Polar Base', fr: 'Base Cryo-Polaire', ar: 'القاعدة الجليدية القطبية' },
    description: {
      en: 'Assemble the cryo landing pad, maglev express, and science citadel.',
      fr: 'Bâtissez le quai cryo, le train maglev et la citadelle polaire.',
      ar: 'شيّد منصة الجليد وقطار ماجليف والقلعة العلمية القطبية.',
    },
    elementIds: ['warm-platform', 'study-train', 'alpine-hearth', 'alpine-lodge'],
  },
  {
    id: 'magma-foundry',
    worldId: 'magma-forge',
    order: 0,
    name: { en: 'Volcanic Magma Forge', fr: 'Forge Volcanique', ar: 'قطاع الحمم والمصاهر' },
    description: {
      en: 'Harness lava heat, forge alloys, and launch the Titan rocket.',
      fr: 'Exploitez la lave, forgez le titane et lancez la fusée Titan.',
      ar: 'استثمر طاقة البراكين، شيّد المصاهر، وأطلق صاروخ تيتان.',
    },
    elementIds: ['magma-tap', 'basalt-foundry', 'obsidian-habitat', 'pyros-rocket'],
  },
  {
    id: 'crystal-outpost',
    worldId: 'crystal-nebula',
    order: 0,
    name: { en: 'Aether Crystal Citadel', fr: 'Citadelle de Cristaux', ar: 'قطاع الكريستال المجرّي' },
    description: {
      en: 'Harvest purple aether crystals and crown your galaxy with the Holo-Citadel.',
      fr: 'Récoltez les cristaux violets et élevez la Citadelle Holographique.',
      ar: 'استخرج بلورات الإيثر وأتمم قلعة الهولوغرام المجرّية.',
    },
    elementIds: ['crystal-harvester', 'crystal-lab', 'crystal-defense', 'aether-holo-citadel'],
  },
];

export const SANCTUARY_WORLDS: SanctuaryWorldDefinition[] = [
  {
    id: 'cozy-valley',
    order: 0,
    biome: 'lush',
    name: { en: 'Nova Terra Colony', fr: 'Colonie Nova Terra', ar: 'مستعمرة نوفا الخضراء' },
    description: {
      en: 'A lush floating space-colony island with solar domes, crystal canal, and launchpad.',
      fr: 'Une île spatiale verdoyante avec dômes solaires, canal cristallin et pas de tir.',
      ar: 'جزيرة فضائية خضراء عائمة تضم مختبرات زجاجية وقناة مائية ومنصة إطلاق.',
    },
    environment: {
      en: 'Terraformed greenery, crystal canal, and titanium space modules',
      fr: 'Verdure terraformée, canal cristallin et modules en titane',
      ar: 'طبيعة خضراء، قناة صافية، ومبانٍ فضائية بيضاء وزرقاء',
    },
    colors: {
      skyDay: '#7fbce0',
      skyNight: '#060c24',
      ground: '#59a662',
      water: '#38bdf8',
      wood: '#94a3b8',
      accent: '#f59e0b',
    },
    zoneIds: ['study-cabin', 'lakeside-garden', 'village-square'],
  },
  {
    id: 'pastel-coast',
    order: 1,
    biome: 'desert',
    name: { en: 'Helios Solar Dunes', fr: 'Dunes Solaires Helios', ar: 'مستعمرة هيليوس الصحراوية' },
    description: {
      en: 'A sunlit canyon-sand colony powered by solar arrays, star observatories, and beacons.',
      fr: 'Une colonie désertique alimentée par l’énergie solaire et son observatoire.',
      ar: 'جزيرة رملية ذهبية مدعومة بالألواح الشمسية والمنارات والمراصد الفلكية.',
    },
    environment: {
      en: 'Golden sandstone dunes, turquoise oasis canal, and solar arrays',
      fr: 'Dunes dorées, canal turquoise et centrales solaires',
      ar: 'رمال ذهبية، واحة فيروزية، ومراصد شمسية متطورة',
    },
    colors: {
      skyDay: '#9ecae8',
      skyNight: '#080e24',
      ground: '#d99e5b',
      water: '#2dd4bf',
      wood: '#b47a4c',
      accent: '#fbbf24',
    },
    zoneIds: ['boardwalk-cove', 'cliff-observatory'],
  },
  {
    id: 'snowy-station',
    order: 2,
    biome: 'snow',
    name: { en: 'Cryo Ice Outpost', fr: 'Avant-Poste Cryo-Glace', ar: 'القاعدة الجليدية القطبية' },
    description: {
      en: 'A frozen crystalline colony featuring ice spires, Maglev Express, and fusion towers.',
      fr: 'Une colonie polaire ornée de cristaux de glace, du Maglev et de réacteurs.',
      ar: 'قرية ثلجية فضائية تلمع ببلورات الجليد وقطار ماجليف السريع.',
    },
    environment: {
      en: 'Crisp glacial snow, glowing ice crystals, and frost-steel platforms',
      fr: 'Neige glaciale, cristaux bleus lumineux et quais thermiques',
      ar: 'ثلوج ناصعة، بلورات جليدية زرقاء مضيئة، ومنصات قطبية',
    },
    colors: {
      skyDay: '#a9cbe8',
      skyNight: '#05091c',
      ground: '#dbeafe',
      water: '#7dd3fc',
      wood: '#64748b',
      accent: '#38bdf8',
    },
    zoneIds: ['station-express'],
  },
  {
    id: 'magma-forge',
    order: 3,
    biome: 'volcanic',
    name: { en: 'Pyros Magma Forge', fr: 'Forge Volcanique Pyros', ar: 'القرية البركانية والحمم' },
    description: {
      en: 'A dramatic volcanic colony tapping glowing lava rivers and launching Titan rockets.',
      fr: 'Une colonie volcanique puisant son énergie de la lave jusqu’à la fusée Titan.',
      ar: 'مستعمرة بركانية مثيرة تعبرها أنهار الحمم المضيئة وتنطلق منها الصواريخ.',
    },
    environment: {
      en: 'Dark obsidian stone, glowing orange lava river, and volcanic heat vents',
      fr: 'Roche basaltique sombre, fleuve de lave et cheminées thermiques',
      ar: 'صخور بازلتية داكنة، أنهار حمم متوهجة، ومصاهر فضائية',
    },
    colors: {
      skyDay: '#7c5c6b',
      skyNight: '#12070c',
      ground: '#3b3342',
      water: '#f97316',
      wood: '#57534e',
      accent: '#fb923c',
    },
    zoneIds: ['magma-foundry'],
  },
  {
    id: 'crystal-nebula',
    order: 4,
    biome: 'crystal',
    name: { en: 'Aether Crystal Citadel', fr: 'Citadelle Cristaux Éther', ar: 'قرية الكريستال البنفسجي' },
    description: {
      en: 'The supreme cosmic sanctuary sparkling with amethyst spires and orbital holograms.',
      fr: 'Le sanctuaire suprême parsemé de cristaux d’améthyste et d’hologrammes.',
      ar: 'المستعمرة الأعلى في المجرة: أرض بنفسجية متألقة بالكريستال والهولوغرام.',
    },
    environment: {
      en: 'Violet nebula stone, luminous amethyst crystal clusters, and cyan plasma',
      fr: 'Roche violette cosmique, cristaux d’améthyste et plasma cyan',
      ar: 'صخور فضائية بنفسجية، بلورات متوهجة، وطاقة سماوية ساحرة',
    },
    colors: {
      skyDay: '#6d5cae',
      skyNight: '#09051d',
      ground: '#4c3575',
      water: '#22d3ee',
      wood: '#6366f1',
      accent: '#c084fc',
    },
    zoneIds: ['crystal-outpost'],
  },
];

export const FIRST_SANCTUARY_WORLD_ID = SANCTUARY_WORLDS[0].id;
export const FIRST_SANCTUARY_ZONE_ID = SANCTUARY_ZONES[0].id;

export function localizeSanctuary(text: SanctuaryLocalizedText, language: string): string {
  if (language === 'ar' || language === 'fr') return text[language];
  return text.en;
}

export function getSanctuaryWorldById(worldId: string): SanctuaryWorldDefinition | undefined {
  return SANCTUARY_WORLDS.find((world) => world.id === worldId);
}

export function getSanctuaryZoneById(zoneId: string): SanctuaryZoneDefinition | undefined {
  return SANCTUARY_ZONES.find((zone) => zone.id === zoneId);
}

export function getWorldZones(worldId: string): SanctuaryZoneDefinition[] {
  const world = getSanctuaryWorldById(worldId);
  if (!world) return [];
  return world.zoneIds
    .map((zoneId) => getSanctuaryZoneById(zoneId))
    .filter((zone): zone is SanctuaryZoneDefinition => Boolean(zone));
}

export function getZoneElements(zoneId: string): Array<{
  key: string;
  blueprint: SanctuaryElementBlueprint;
}> {
  const zone = getSanctuaryZoneById(zoneId);
  if (!zone) return [];
  return zone.elementIds
    .map((elementId) => {
      const blueprint = SANCTUARY_ELEMENTS.find(
        (item) => item.worldId === zone.worldId && item.zoneId === zone.id && item.id === elementId
      );
      if (!blueprint) return null;
      return {
        key: makeSanctuaryElementKey(zone.worldId, zone.id, blueprint.id),
        blueprint,
      };
    })
    .filter((entry): entry is { key: string; blueprint: SanctuaryElementBlueprint } => Boolean(entry));
}

export function getSanctuaryElementByKey(key: string): {
  key: string;
  world: SanctuaryWorldDefinition;
  zone: SanctuaryZoneDefinition;
  blueprint: SanctuaryElementBlueprint;
} | undefined {
  const parts = splitSanctuaryElementKey(key);
  if (!parts) return undefined;
  const world = getSanctuaryWorldById(parts.worldId);
  const zone = getSanctuaryZoneById(parts.zoneId);
  const blueprint = SANCTUARY_ELEMENTS.find(
    (item) => item.worldId === parts.worldId && item.zoneId === parts.zoneId && item.id === parts.elementId
  );
  if (!world || !zone || !blueprint) return undefined;
  return { key, world, zone, blueprint };
}
