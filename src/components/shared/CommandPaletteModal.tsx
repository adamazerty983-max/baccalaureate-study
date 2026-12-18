import React, { useMemo } from 'react';
import {
  Database,
  Globe,
  Keyboard,
  Plus,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import ActionSearchBar, { type CommandItem } from '../kokonutui/action-search-bar';
import { ALL_NAV_TABS, type MainTabType } from './Sidebar';
import { type AppLanguage } from '../../types';
import { getT } from '../../utils/i18n';

interface CommandPaletteModalProps {
  isOpen: boolean;
  language: AppLanguage;
  soundEnabled: boolean;
  onClose: () => void;
  onNavigateTab: (tab: MainTabType) => void;
  onOpenQuickAdd: () => void;
  onOpenFocusMode: () => void;
  onOpenDatabaseModal: () => void;
  onOpenShortcuts: () => void;
  onToggleSound: () => void;
  onChangeLanguage: (lang: AppLanguage) => void;
}

const TAB_KEYWORDS: Record<MainTabType, string[]> = {
  dashboard: ['dashboard', 'home', 'accueil', 'لوحة', 'الرئيسية'],
  tasks: ['tasks', 'todo', 'taches', 'مهام', 'واجبات يومية'],
  quizzes: ['exams', 'quiz', 'controles', 'فروض', 'امتحانات'],
  homework: ['homework', 'devoirs', 'واجبات', 'فروض منزلية'],
  notes: ['notes', 'cours', 'lectures', 'ملخصات', 'دروس'],
  timeblocking: ['planner', 'planning', 'schedule', 'emploi', 'مخطط', 'تخطيط', 'جدول'],
  studyuniverse: ['study universe', 'universe', 'solar system', 'space', 'univers', 'espace', 'عالم الدراسة', 'الفضاء'],
  revision: ['revision', 'leitner', 'memorize', 'مراجعة', 'تكرار'],
  average: ['average', 'moyenne', 'grades', 'notes', 'معدل', 'نقط'],
  goals: ['goals', 'objectifs', 'أهداف', 'طموحات'],
  habits: ['habits', 'habitudes', 'streak', 'عادات', 'سلسلة'],
  review: ['review', 'analytics', 'bilan', 'تقييم', 'أسبوعي'],
  plugins: ['plugins', 'extensions', 'إضافات'],
  settings: ['settings', 'parametres', 'config', 'إعدادات'],
};

/** Global ⌘K / Ctrl+K command palette powered by Kokonut UI ActionSearchBar. */
export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  language,
  soundEnabled,
  onClose,
  onNavigateTab,
  onOpenQuickAdd,
  onOpenFocusMode,
  onOpenDatabaseModal,
  onOpenShortcuts,
  onToggleSound,
  onChangeLanguage,
}) => {
  const isAr = language === 'ar';
  const isEn = language === 'en';
  const t = getT(language);

  const items = useMemo<CommandItem[]>(() => {
    const actionsGroup = isAr ? 'إجراءات سريعة' : isEn ? 'Quick Actions' : 'Actions rapides';
    const navGroup = isAr ? 'التنقل في التطبيق' : isEn ? 'Navigation' : 'Navigation';

    const actionItems: CommandItem[] = [
      {
        id: 'action-focus',
        label: isAr ? 'بدء جلسة تركيز عميق' : isEn ? 'Start Focus Mode' : 'Lancer le mode Focus',
        icon: <Zap className="size-4 text-amber-500" />,
        group: actionsGroup,
        keywords: ['focus', 'pomodoro', 'timer', 'تركيز', 'مؤقت'],
        shortcut: ['F'],
      },
      {
        id: 'action-quick-add',
        label: isAr ? 'إضافة سريعة (مهمة / فرض / حصة)' : isEn ? 'Universal Quick Add' : 'Ajout rapide universel',
        icon: <Plus className="size-4 text-teal-500" />,
        group: actionsGroup,
        keywords: ['add', 'new', 'create', 'task', 'إضافة', 'جديد'],
      },
      {
        id: 'action-cloud',
        label: isAr ? 'حساب Google والمزامنة السحابية' : isEn ? 'Cloud Sync & Backup' : 'Synchro Cloud & Sauvegarde',
        icon: <Database className="size-4 text-sky-500" />,
        group: actionsGroup,
        keywords: ['cloud', 'sync', 'google', 'database', 'backup', 'سحابة', 'مزامنة'],
      },
      {
        id: 'action-sound',
        label: soundEnabled
          ? isAr ? 'كتم المؤثرات الصوتية' : isEn ? 'Mute Sound Effects' : 'Couper les sons'
          : isAr ? 'تفعيل المؤثرات الصوتية' : isEn ? 'Enable Sound Effects' : 'Activer les sons',
        icon: soundEnabled ? <VolumeX className="size-4" /> : <Volume2 className="size-4 text-teal-500" />,
        group: actionsGroup,
        keywords: ['sound', 'audio', 'mute', 'son', 'صوت'],
        shortcut: ['M'],
      },
      {
        id: 'action-shortcuts',
        label: isAr ? 'دليل اختصارات لوحة المفاتيح' : isEn ? 'Keyboard Shortcuts' : 'Raccourcis clavier',
        icon: <Keyboard className="size-4" />,
        group: actionsGroup,
        keywords: ['shortcuts', 'keys', 'help', 'اختصارات'],
        shortcut: ['?'],
      },
      {
        id: 'action-language',
        label: isAr ? 'تغيير لغة التطبيق' : isEn ? 'Switch Language' : 'Changer de langue',
        icon: <Globe className="size-4 text-emerald-500" />,
        group: actionsGroup,
        keywords: ['language', 'langue', 'arabic', 'french', 'english', 'لغة', 'عربية'],
        placeholder: isAr ? 'اختر اللغة...' : isEn ? 'Choose a language...' : 'Choisir la langue...',
        children: [
          {
            id: 'lang-ar',
            label: 'العربية (RTL)',
            icon: <Globe className="size-4 text-emerald-500" />,
            keywords: ['arabic', 'ar', 'العربية'],
          },
          {
            id: 'lang-fr',
            label: 'Français',
            icon: <Globe className="size-4 text-teal-500" />,
            keywords: ['french', 'fr', 'français'],
          },
          {
            id: 'lang-en',
            label: 'English',
            icon: <Globe className="size-4 text-sky-500" />,
            keywords: ['english', 'en'],
          },
        ],
      },
    ];

    const navItems: CommandItem[] = ALL_NAV_TABS.map((tab, idx) => {
      const Icon = tab.icon;
      return {
        id: `nav-${tab.id}`,
        label: t(tab.labelKey),
        icon: <Icon className="size-4" />,
        group: navGroup,
        keywords: TAB_KEYWORDS[tab.id],
        shortcut: idx < 9 ? [String(idx + 1)] : undefined,
      };
    });

    return [...actionItems, ...navItems];
  }, [isAr, isEn, soundEnabled, t]);

  if (!isOpen) return null;

  const handleSelect = (item: CommandItem) => {
    if (item.id === 'action-focus') {
      onOpenFocusMode();
      return;
    }
    if (item.id === 'action-quick-add') {
      onOpenQuickAdd();
      return;
    }
    if (item.id === 'action-cloud') {
      onOpenDatabaseModal();
      return;
    }
    if (item.id === 'action-sound') {
      onToggleSound();
      return;
    }
    if (item.id === 'action-shortcuts') {
      onOpenShortcuts();
      return;
    }
    if (item.id === 'lang-ar') {
      onChangeLanguage('ar');
      return;
    }
    if (item.id === 'lang-fr') {
      onChangeLanguage('fr');
      return;
    }
    if (item.id === 'lang-en') {
      onChangeLanguage('en');
      return;
    }
    if (item.id.startsWith('nav-')) {
      const tabId = item.id.replace('nav-', '') as MainTabType;
      onNavigateTab(tabId);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 backdrop-blur-sm px-4 pt-[12vh] animate-fade-in"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isAr ? 'لوحة الأوامر السريعة' : isEn ? 'Command Palette' : 'Palette de commandes'}
      >
        <ActionSearchBar
          items={items}
          defaultOpen
          autoFocus
          defaultRecent={['nav-timeblocking', 'action-focus']}
          className="max-w-xl"
          label={isAr ? 'ابحث عن صفحة أو إجراء' : isEn ? 'Search pages or actions' : 'Rechercher une page ou action'}
          placeholder={
            isAr
              ? 'ابحث للانتقال إلى أي صفحة أو إجراء سريع...'
              : isEn
                ? 'Jump to any tab or quick action…'
                : 'Aller à un onglet ou action rapide…'
          }
          recentLabel={isAr ? 'الأخيرة' : isEn ? 'Recent' : 'Récents'}
          navigateLabel={isAr ? 'تنقل' : isEn ? 'Navigate' : 'Naviguer'}
          openLabel={isAr ? 'فتح' : isEn ? 'Open' : 'Ouvrir'}
          runLabel={isAr ? 'تنفيذ' : isEn ? 'Run' : 'Exécuter'}
          backLabel={isAr ? 'رجوع' : isEn ? 'Back' : 'Retour'}
          closeLabel={isAr ? 'إغلاق' : isEn ? 'Close' : 'Fermer'}
          onSelect={handleSelect}
          onOpenChange={(open) => {
            if (!open) onClose();
          }}
        />
      </div>
    </div>
  );
};
