import React, { useState } from 'react';
import {
  Menu,
  PanelLeft,
  Plus,
  Clock,
  Zap,
  Keyboard,
  Sparkles,
  Volume2,
  VolumeX,
  RefreshCw,
  Database,
  Cloud,
  User,
  LogOut,
  Bell,
  Search,
} from 'lucide-react';
import CommandButton from '../kokonutui/command-button';
import GradientButton from '../kokonutui/gradient-button';
import { AppLanguage, AppSettings } from '../../types';
import { ALL_NAV_TABS, MainTabType } from './Sidebar';
import { getT } from '../../utils/i18n';
import { chimePlayer } from '../../utils/audio';
import { DatabaseSyncState } from '../../services/firestoreService';
import { GoogleAuthButton } from './GoogleAuthButton';

interface TopHeaderProps {
  activeTab: MainTabType;
  isSidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobileSidebar: () => void;
  isMobileSidebarOpen?: boolean;
  onOpenQuickAdd: () => void;
  onOpenFocusMode: () => void;
  onOpenShortcuts: () => void;
  onOpenDatabaseModal?: () => void;
  syncState?: DatabaseSyncState;
  onRefresh?: () => void;
  settings: AppSettings;
  language: AppLanguage;
  onToggleSound: () => void;
  daysRemaining: number;
  unreadNotificationCount?: number;
  onOpenNotifications?: () => void;
  onOpenCommandPalette?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab,
  isSidebarCollapsed,
  onToggleSidebar,
  onOpenMobileSidebar,
  isMobileSidebarOpen = false,
  onOpenQuickAdd,
  onOpenFocusMode,
  onOpenShortcuts,
  onOpenDatabaseModal,
  syncState,
  onRefresh,
  settings,
  language,
  onToggleSound,
  daysRemaining,
  unreadNotificationCount = 0,
  onOpenNotifications,
  onOpenCommandPalette,
}) => {
  const t = getT(language);
  const isAr = language === 'ar';
  const currentTab = ALL_NAV_TABS.find((t) => t.id === activeTab) || ALL_NAV_TABS[0];
  const Icon = currentTab.icon;
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshClick = () => {
    setIsRefreshing(true);
    if (onRefresh) {
      onRefresh();
    }
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  const isConnected = syncState?.status === 'synced' || syncState?.status === 'connected';

  return (
    <header className="sticky top-0 z-30 bg-white/85 dark:bg-[#07111F]/85 backdrop-blur-xl border-b border-slate-200/70 dark:border-white/[0.07] transition-colors">
      <div className="px-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-3 min-w-0">
          {/* Zone 1: Navigation Trigger & Current View Title */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
            {/* Animated 3-Bar Mobile Hamburger */}
            <button
              type="button"
              onClick={() => {
                chimePlayer.playChime('click');
                onOpenMobileSidebar();
              }}
              aria-label={isMobileSidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={isMobileSidebarOpen}
              className="md:hidden relative w-9 h-9 flex flex-col items-center justify-center gap-[4.5px] rounded-xl text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-white/[0.06] active:scale-90 border border-slate-200/80 dark:border-white/[0.09] bg-slate-50/70 dark:bg-white/[0.03] transition-all duration-200 shrink-0 group cursor-pointer"
            >
              <span
                className={`block h-[2px] rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] origin-center ${isMobileSidebarOpen
                    ? 'w-4 rotate-45 translate-y-[6.5px]'
                    : 'w-4 group-hover:scale-x-110'
                  }`}
              />
              <span
                className={`block h-[2px] rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${isMobileSidebarOpen
                    ? 'w-4 opacity-0 scale-x-50'
                    : 'w-3 self-start ms-2 group-hover:w-4'
                  }`}
              />
              <span
                className={`block h-[2px] rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] origin-center ${isMobileSidebarOpen
                    ? 'w-4 -rotate-45 -translate-y-[6.5px]'
                    : 'w-4 group-hover:scale-x-110'
                  }`}
              />
            </button>

            <button
              type="button"
              onClick={onToggleSidebar}
              className="hidden md:flex w-9 h-9 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.09] bg-slate-50/70 dark:bg-white/[0.03] transition-colors shrink-0 cursor-pointer"
              title="Menu latéral"
            >
              <PanelLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-500/25 shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate tracking-tight whitespace-nowrap max-w-[115px] sm:max-w-[180px] lg:max-w-none">
                {t(currentTab.labelKey)}
              </h1>
            </div>
          </div>

          {/* Zone 2 & 3: Grouped Utility Dock + Account + Primary CTAs (never wraps or clips) */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 min-w-0 shrink-0">
            {/* Unified Kokonut UI Utility Dock Pill */}
            <div className="flex items-center gap-0.5 p-1 rounded-2xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] shrink-0">
              {onOpenCommandPalette && (
                <CommandButton
                  type="button"
                  shortcut="mod+k"
                  global={false}
                  onClick={() => {
                    chimePlayer.playChime('click');
                    onOpenCommandPalette();
                  }}
                  keycapsClassName="hidden lg:flex [&>kbd]:h-5 [&>kbd]:min-w-5 [&>kbd]:text-[10px] [&>kbd]:bg-white/90 [&>kbd]:dark:bg-white/[0.08] [&>kbd]:border-slate-200 [&>kbd]:dark:border-white/10"
                  className="h-7.5 px-2 lg:px-2.5 py-0 gap-1.5 rounded-xl border-0 bg-transparent dark:bg-transparent hover:bg-white dark:hover:bg-white/[0.08] text-slate-600 dark:text-slate-300 text-xs font-medium shadow-none"
                  title={isAr ? 'بحث سريع وانتقال (Ctrl+K)' : 'Palette de commandes (Ctrl+K / ⌘K)'}
                  aria-label={isAr ? 'بحث سريع' : 'Recherche rapide'}
                >
                  <Search className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                  <span className="hidden xl:inline text-slate-500 dark:text-slate-300 whitespace-nowrap">
                    {isAr ? 'بحث...' : 'Aller à...'}
                  </span>
                </CommandButton>
              )}

              <div className="w-px h-4 bg-slate-200/80 dark:bg-white/[0.08] mx-0.5 hidden sm:block" />

              <button
                type="button"
                onClick={handleRefreshClick}
                className={`h-7.5 w-7.5 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-white dark:hover:bg-white/[0.08] transition-all shrink-0 cursor-pointer ${
                  isRefreshing ? 'animate-spin text-teal-600' : ''
                }`}
                title={isAr ? 'تحديث ومزامنة البيانات' : "Rafraîchir et actualiser l'application"}
                aria-label={isAr ? 'تحديث' : 'Rafraîchir'}
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>

              {!(syncState?.currentUser && !syncState.currentUser.isAnonymous) && onOpenDatabaseModal && (
                <button
                  type="button"
                  onClick={onOpenDatabaseModal}
                  className="relative h-7.5 flex items-center gap-1.5 px-2 rounded-xl text-slate-500 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-white dark:hover:bg-white/[0.08] text-xs font-semibold transition-all shrink-0 cursor-pointer"
                  title="Base de données Cloud Firebase / Supabase"
                  aria-label="Cloud DB"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                  <Database className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                  <span className="hidden 2xl:inline whitespace-nowrap">
                    {isAr ? 'السحابة' : 'Cloud'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  chimePlayer.playChime('click');
                  if (onOpenNotifications) {
                    onOpenNotifications();
                  }
                }}
                className="relative h-7.5 w-7.5 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-white dark:hover:bg-white/[0.08] transition-all shrink-0 cursor-pointer"
                title={t('notif_center_title')}
                aria-label={t('notif_center_title')}
              >
                <Bell className="w-3.5 h-3.5" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-teal-500 text-white font-black text-[9px] tabular-nums shadow-xs">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenShortcuts}
                className="hidden xl:flex h-7.5 w-7.5 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-white/[0.08] transition-colors shrink-0 cursor-pointer"
                title="Guide des raccourcis clavier (Touche ?)"
                aria-label="Raccourcis clavier"
              >
                <Keyboard className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Unified Google Account Pill */}
            {syncState?.currentUser && !syncState.currentUser.isAnonymous ? (
              <button
                type="button"
                onClick={onOpenDatabaseModal}
                className="h-9 flex items-center gap-2 px-2.5 rounded-xl border border-teal-500/30 bg-teal-50/70 dark:bg-teal-950/40 hover:bg-teal-100/80 dark:hover:bg-teal-900/50 text-slate-800 dark:text-slate-200 text-xs font-bold whitespace-nowrap shrink-0 transition-all shadow-2xs cursor-pointer"
                title={isAr ? 'حساب Google وحالة المزامنة السحابية' : 'Compte Google & Synchronisation Cloud active'}
              >
                {syncState.currentUser.photoURL ? (
                  <img
                    src={syncState.currentUser.photoURL}
                    alt="Google Avatar"
                    className="w-5 h-5 rounded-full object-cover border border-teal-500/50 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-5 h-5 rounded-full bg-teal-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">
                    {syncState.currentUser.displayName
                      ? syncState.currentUser.displayName.charAt(0).toUpperCase()
                      : syncState.currentUser.email
                        ? syncState.currentUser.email.charAt(0).toUpperCase()
                        : 'U'}
                  </div>
                )}
                <span className="hidden lg:inline max-w-[110px] truncate text-slate-900 dark:text-white font-medium">
                  {syncState.currentUser.displayName || syncState.currentUser.email?.split('@')[0] || 'Connecté'}
                </span>
                <span className={`inline-flex rounded-full h-2 w-2 shrink-0 ${isConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              </button>
            ) : (
              <GoogleAuthButton variant="header" language={language} />
            )}

            {/* Countdown Badge (wide screens only to prevent header crowding) */}
            <div className="hidden 2xl:flex h-9 items-center gap-2 px-3 rounded-xl text-xs font-bold tabular-nums whitespace-nowrap bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>
                <strong>{daysRemaining}</strong> {t('days')}
              </span>
            </div>

            {/* Focus Mode Trigger */}
            <button
              type="button"
              onClick={onOpenFocusMode}
              className="h-9 flex items-center justify-center gap-1.5 px-2.5 sm:px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white text-xs font-bold whitespace-nowrap shadow-xs shadow-amber-500/20 transition-all active:scale-95 shrink-0 cursor-pointer"
              title="Lancer le mode concentration (Touche F)"
              aria-label="Focus"
            >
              <Zap className="w-3.5 h-3.5 fill-white shrink-0" />
              <span className="hidden lg:inline">Focus</span>
            </button>

            {/* Primary Quick Add CTA via Kokonut UI GradientButton */}
            <GradientButton
              type="button"
              variant="emerald"
              onClick={onOpenQuickAdd}
              icon={<Plus className="w-3.5 h-3.5 shrink-0" />}
              className="h-9 rounded-xl px-2.5 sm:px-3.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="Ajout rapide (+)"
              aria-label={t('add')}
            >
              <span className="hidden sm:inline text-xs font-bold tracking-normal">
                {t('add')}
              </span>
            </GradientButton>
          </div>
        </div>
      </div>
    </header>
  );
};
