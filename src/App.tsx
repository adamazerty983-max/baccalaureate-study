import React, { Component, useState, useEffect, useCallback, useMemo, useRef, Suspense, lazy } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Sidebar, MainTabType, ALL_NAV_TABS } from './components/shared/Sidebar';
import { TopHeader } from './components/shared/TopHeader';
import { Dashboard } from './components/Dashboard';
import { TabLoadingSkeleton } from './components/shared/TabLoadingSkeleton';
import { tabLoaders, startIdleTabPreloading, preloadTab } from './utils/tabPreloader';

// Code-split secondary tabs connected to preloader cache
const TasksTab = lazy(() => tabLoaders.tasks().then((m: any) => ({ default: m.TasksTab })));
const QuizzesTab = lazy(() => tabLoaders.quizzes().then((m: any) => ({ default: m.QuizzesTab })));
const HomeworkTab = lazy(() => tabLoaders.homework().then((m: any) => ({ default: m.HomeworkTab })));
const LectureNotesTab = lazy(() => tabLoaders.notes().then((m: any) => ({ default: m.LectureNotesTab })));
const TimeBlockingTab = lazy(() => tabLoaders.timeblocking().then((m: any) => ({ default: m.TimeBlockingTab })));
const StudyUniverseTab = lazy<typeof import('./features/study-universe/StudyUniverseTab').StudyUniverseTab>(
  () => tabLoaders.studyuniverse().then((module) => ({
    default: (module as typeof import('./features/study-universe/StudyUniverseTab')).StudyUniverseTab,
  }))
);
const RevisionTab = lazy(() => tabLoaders.revision().then((m: any) => ({ default: m.RevisionTab })));
const AverageTab = lazy(() => tabLoaders.average().then((m: any) => ({ default: m.AverageTab })));
const GoalsTab = lazy(() => tabLoaders.goals().then((m: any) => ({ default: m.GoalsTab })));
const HabitsTab = lazy(() => tabLoaders.habits().then((m: any) => ({ default: m.HabitsTab })));
const WeeklyReviewTab = lazy(() => tabLoaders.review().then((m: any) => ({ default: m.WeeklyReviewTab })));
const SettingsTab = lazy(() => tabLoaders.settings().then((m: any) => ({ default: m.SettingsTab })));
const PluginsTab = lazy(() => tabLoaders.plugins().then((m: any) => ({ default: m.PluginsTab })));

// Code-split heavy on-demand modals so they don't bloat the initial main bundle
const FocusModeModal = lazy(() =>
  import('./components/shared/FocusModeModal').then((m) => ({ default: m.FocusModeModal }))
);
const KeyboardShortcutsModal = lazy(() =>
  import('./components/shared/KeyboardShortcutsModal').then((m) => ({ default: m.KeyboardShortcutsModal }))
);
const QuickAddModal = lazy(() =>
  import('./components/shared/QuickAddModal').then((m) => ({ default: m.QuickAddModal }))
);
const DatabaseModal = lazy(() =>
  import('./components/shared/DatabaseModal').then((m) => ({ default: m.DatabaseModal }))
);
const NotificationCenterModal = lazy(() =>
  import('./components/shared/NotificationCenterModal').then((m) => ({ default: m.NotificationCenterModal }))
);
const CommandPaletteModal = lazy(() =>
  import('./components/shared/CommandPaletteModal').then((m) => ({ default: m.CommandPaletteModal }))
);

class TabErrorBoundary extends Component<
  { children: ReactNode; onRetry?: () => void },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[TabErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-8 text-center space-y-3">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            تعذر تحميل هذا التبويب
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onRetry?.();
            }}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
          >
            إعادة المحاولة
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

import { findActiveTimeBlock, loadActiveFocusSession, saveActiveFocusSession, clearActiveFocusSession } from './utils/focusSession';
import { LoadingScreen } from './components/shared/LoadingScreen';
import { NotificationPermissionBanner } from './components/shared/NotificationPermissionBanner';
import { SystemNotificationHUD } from './components/shared/SystemNotificationHUD';
import { UpdateBanner } from './components/shared/UpdateBanner';
import { useToast } from './components/shared/Toast';
import { PlannerCursor } from './components/shared/PlannerCursor';
import { OfflineBanner } from './components/shared/OfflineBanner';
import { notificationService } from './services/notificationService';
import type { DatabaseSyncState } from './services/supabaseService';

import {
  AppLanguage,
  AppSettings,
  FontSizeOption,
  FullAppData,
  GoalItem,
  GradeItem,
  HabitItem,
  HomeworkItem,
  LectureNote,
  LessonItem,
  QuizItem,
  TaskItem,
  TimeBlock,
  WeeklyReviewData,
  MonthlyReviewData,
  InAppNotification,
} from './types';
import {
  getInitialAppData,
  loadStoredAppData,
  saveStoredAppData,
  loadFromIndexedDB,
} from './utils/storage';
import { mergeAppData, stampNow } from './utils/merge';
import { chimePlayer } from './utils/audio';
import { getT } from './utils/i18n';
import { calculateDailyStreak, getLocalDateStr, isTimeBlockOccurrenceCompleted } from './utils/streak';
import {
  createInitialStudyUniverseState,
  migrateStudyUniverseState,
  recordFocusSession,
} from './features/study-universe/progression';
import {
  createInitialSanctuaryState,
  migrateSanctuaryState,
  recordSanctuarySession,
  syncCompletedTimeBlocksToBank,
} from './features/study-universe/sanctuaryProgression';
import type {
  SanctuarySessionCommit,
  SanctuaryState,
  WorldFocusLaunchPayload,
} from './features/study-universe/sanctuaryTypes';
import type { FocusSessionCommit, StudyUniverseState } from './features/study-universe/types';

export default function App() {
  const [appData, setAppData] = useState<FullAppData>(() => loadStoredAppData());
  const [activeTab, setActiveTab] = useState<MainTabType>('dashboard');
  const [visitedTabs, setVisitedTabs] = useState<Set<MainTabType>>(() => new Set<MainTabType>(['dashboard']));
  const [pendingWorldLaunch, setPendingWorldLaunch] = useState<WorldFocusLaunchPayload | null>(null);

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(activeTab)) return prev;
      const next = new Set(prev);
      next.add(activeTab);
      return next;
    });
  }, [activeTab]);
  const [showSplash, setShowSplash] = useState(true);
  const [isSplashFading, setIsSplashFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setIsSplashFading(true);
    }, 450);

    const removeTimer = setTimeout(() => {
      setShowSplash(false);
    }, 950);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  // Idle background preloader for secondary tabs (starts after splash settles)
  useEffect(() => {
    const cancel = startIdleTabPreloading(2500);
    return () => cancel();
  }, []);

  // Database and Auth State
  const [syncState, setSyncState] = useState<DatabaseSyncState>({
    status: 'offline',
    currentUser: null,
    lastSyncedAt: null,
    errorMessage: null,
    isAnonymous: false,
  });
  const [isDatabaseModalOpen, setIsDatabaseModalOpen] = useState(false);

  // Sidebar collapse & mobile state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('bac_hub_sidebar_collapsed');
      return saved === 'true';
    } catch {
      return false;
    }
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Focus Mode State
  const [isFocusModeOpen, setIsFocusModeOpen] = useState(false);
  const [isFocusMinimized, setIsFocusMinimized] = useState(false);
  const [customFocusBlock, setCustomFocusBlock] = useState<TimeBlock | null>(null);

  // Keyboard Shortcuts Modal State
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // Quick Add Modal State
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddDefaultType, setQuickAddDefaultType] = useState<
    'task' | 'quiz' | 'homework' | 'note' | 'timeblock'
  >('task');

  // Notification Center State
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);
  const [inAppNotifications, setInAppNotifications] = useState<InAppNotification[]>([]);
  // Live On-Screen System Notification HUD Queue
  const [hudQueue, setHudQueue] = useState<InAppNotification[]>([]);

  // Initialize Notification Service and background scheduler loop
  useEffect(() => {
    notificationService.init().catch(console.warn);

    const unsubscribe = notificationService.subscribe((list) => {
      setInAppNotifications(list);
    });

    const unsubHUD = notificationService.onHUD((item) => {
      setHudQueue((prev) => {
        if (prev.some((n) => n.id === item.id)) return prev;
        return [...prev, item];
      });
    });

    notificationService.startScheduler(appData);

    // Listen to deep-link navigation messages from Service Worker notification clicks
    const handleSwMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'NAVIGATE_TO_NOTIFICATION') {
        const tab = event.data.tab as MainTabType;
        if (tab && ALL_NAV_TABS.some((t) => t.id === tab)) {
          handleNavigateTab(tab);
        }
      }
    };

    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    return () => {
      unsubscribe();
      unsubHUD();
      notificationService.stopScheduler();
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, []);

  // Update Notification Service when appData changes
  useEffect(() => {
    notificationService.updateAppData(appData);
  }, [appData]);

  const language = appData.settings.language || 'fr';
  const t = getT(language);
  const toast = useToast();

  // Handle post-update toast with silent first run guard (SHOULD-FIX 9)
  useEffect(() => {
    try {
      const currentVer = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
      const lastSeen = localStorage.getItem('mybac:last-seen-version');

      if (lastSeen === null) {
        // First run on this device/browser: record version silently without toast
        localStorage.setItem('mybac:last-seen-version', currentVer);
      } else if (lastSeen !== currentVer) {
        // App was freshly updated to a new version: record and celebrate
        localStorage.setItem('mybac:last-seen-version', currentVer);
        toast.success(
          t('desktop_update_toast_success', { v: currentVer }),
          t('desktop_update_desc_ready', { v: currentVer }),
          6000
        );
      }
    } catch {
      // Storage unavailable in restricted environment
    }
  }, [t, toast]);

  // 0. IndexedDB Dual Hydration: merge (not replace) so a stale snapshot
  // can never erase a completion written by the sync localStorage copy.
  useEffect(() => {
    loadFromIndexedDB()
      .then((idbData) => {
        if (idbData && idbData.updatedAt) {
          setAppData((prev) => mergeAppData(prev, idbData));
        }
      })
      .catch((err) => {
        console.warn('IndexedDB initial hydration note:', err);
      });
  }, []);

  // 0b. Cross-tab protection: if another tab saved while this one was open,
  // merge its snapshot instead of letting the next local save silently drop
  // whatever the other tab changed (completions included).
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'baccalaureate_study_hub_fresh_v4' || !e.newValue) return;
      try {
        const incoming = JSON.parse(e.newValue) as FullAppData;
        setAppData((prev) => {
          const merged = mergeAppData(prev, incoming);
          if (merged === prev) {
            // Merge rejected the incoming snapshot as stale — re-assert the
            // winning state so the stale blob cannot win a future boot.
            saveStoredAppData(prev);
            return prev;
          }
          return merged;
        });
      } catch {
        /* malformed write from an old tab — ignore */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // 1. Firebase Auth → Supabase Data Sync (dynamically loaded after initial paint)
  useEffect(() => {
    let isCancelled = false;
    let unsubscribeAuth: (() => void) | null = null;
    let unsubscribeSupabase: (() => void) | null = null;

    const bootTimer = setTimeout(async () => {
      try {
        const [{ initAuthListener }, { subscribeToUserData }] = await Promise.all([
          import('./services/firestoreService'),
          import('./services/supabaseService'),
        ]);
        if (isCancelled) return;

        unsubscribeAuth = initAuthListener(
          (user) => {
            currentUserIdRef.current = user?.uid ?? null;
            // Clean up previous Supabase subscription
            if (unsubscribeSupabase) {
              unsubscribeSupabase();
              unsubscribeSupabase = null;
            }

            if (user) {
              // Firebase auth succeeded → attach Supabase real-time listener
              unsubscribeSupabase = subscribeToUserData(
                user.uid,
                (remoteData) => {
                  if (remoteData) {
                    setAppData((prev) => {
                      const merged = mergeAppData(prev, remoteData);
                      return merged === prev ? prev : merged;
                    });
                  }
                },
                (status) => {
                  setSyncState({
                    ...status,
                    // Inject Firebase user info so DatabaseModal can display name/uid/email
                    currentUser: {
                      uid: user.uid,
                      email: user.email,
                      displayName: user.displayName,
                      isAnonymous: user.isAnonymous,
                    },
                  });
                }
              );

              // Also set initial connected state with user info immediately
              setSyncState({
                status: 'connected',
                lastSyncedAt: null,
                errorMessage: null,
                isAnonymous: user.isAnonymous,
                currentUser: {
                  uid: user.uid,
                  email: user.email,
                  displayName: user.displayName,
                  isAnonymous: user.isAnonymous,
                },
              });
            } else {
              setSyncState({
                status: 'offline',
                lastSyncedAt: null,
                errorMessage: null,
                isAnonymous: true,
                currentUser: null,
              });
            }
          },
          (_remoteData) => {
            // Firebase Firestore data callback — no longer used (Supabase handles data)
          },
          (_status) => {
            // Firebase sync status — no longer used
          }
        );
      } catch (err) {
        console.warn('Deferred cloud sync init note:', err);
      }
    }, 250);

    return () => {
      isCancelled = true;
      clearTimeout(bootTimer);
      if (unsubscribeSupabase) unsubscribeSupabase();
      if (unsubscribeAuth) unsubscribeAuth();
    };
  }, []);




  // Toggle Sidebar Collapse & Persist
  const handleToggleSidebarCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('bac_hub_sidebar_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Language Change & Direction
  const handleChangeLanguage = (newLang: AppLanguage) => {
    setAppData((prev) => ({
      ...prev,
      settings: { ...prev.settings, language: newLang },
    }));
  };

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  // Keep the application in its single supported dark appearance.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('dark');
    root.dataset.uiStyle = 'mybac';
    root.style.colorScheme = 'dark';
    if (appData.settings.theme !== 'dark' || appData.settings.uiStyle !== 'mybac') {
      setAppData((prev) => ({ ...prev, settings: { ...prev.settings, theme: 'dark', uiStyle: 'mybac' } }));
    }
  }, [appData.settings.theme, appData.settings.uiStyle]);

  // Audio Engine Sound & Volume Sync
  useEffect(() => {
    chimePlayer.setVolume(appData.settings.soundVolume ?? 0.45);
    chimePlayer.setEnabled(appData.settings.chimeSoundEnabled ?? true);
    chimePlayer.initGlobalListeners();
  }, [appData.settings.soundVolume, appData.settings.chimeSoundEnabled]);

  // Persistent LocalStorage & Cloud Database Auto-Save (Supabase)
  // lastPushedRef skips Supabase pushes for states that came FROM the cloud
  // (echoes) — otherwise the echo loop forces every device to adopt a potentially stale snapshot.
  const lastPushedRef = useRef<FullAppData | null>(null);
  const currentUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    saveStoredAppData(appData);

    const userId = currentUserIdRef.current;
    if (userId) {
      if (lastPushedRef.current === appData) return;
      const timer = setTimeout(async () => {
        try {
          lastPushedRef.current = appData;
          const { saveUserData } = await import('./services/supabaseService');
          await saveUserData(userId, appData);
          setSyncState((prev) => ({
            ...prev,
            status: 'synced',
            lastSyncedAt: new Date().toLocaleTimeString(),
          }));
        } catch (err: any) {
          console.warn('Supabase auto-save notification:', err);
        }
      }, 1200);

      return () => clearTimeout(timer);
    }
  }, [appData]);


  // 4. Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      // Don't trigger if user is typing in input or textarea
      const target = e.target as HTMLElement;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        if (e.key === 'Escape') {
          setIsFocusModeOpen(false);
          setIsShortcutsOpen(false);
          setIsQuickAddOpen(false);
        }
        return;
      }

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        setFocusClockNow(Date.now());
        setIsFocusModeOpen((prev) => !prev);
      } else if (e.key === '?' || e.key === '/') {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleToggleSound();
      } else if (e.key === 'Escape') {
        setIsFocusModeOpen(false);
        setIsShortcutsOpen(false);
        setIsQuickAddOpen(false);
      } else if (['1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(e.key)) {
        const tabs: MainTabType[] = [
          'dashboard',
          'quizzes',
          'homework',
          'notes',
          'timeblocking',
          'revision',
          'average',
          'goals',
          'habits',
        ];
        const idx = parseInt(e.key, 10) - 1;
        if (tabs[idx]) {
          handleNavigateTab(tabs[idx]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [appData.settings.chimeSoundEnabled, activeTab]);

  // Calculate days remaining to Baccalaureate
  const daysRemaining = Math.max(
    0,
    Math.ceil(
      (new Date(appData.settings.baccalaureateDate || '2026-06-10').getTime() - new Date().getTime()) /
      (1000 * 60 * 60 * 24)
    )
  );

  // Directional Navigation with View Transitions API
  const handleNavigateTab = useCallback(
    (newTab: MainTabType) => {
      if (newTab === activeTab) return;

      const currentIndex = ALL_NAV_TABS.findIndex((t) => t.id === activeTab);
      const nextIndex = ALL_NAV_TABS.findIndex((t) => t.id === newTab);
      const isForward = nextIndex > currentIndex;
      const direction = isForward ? 'forward' : 'backward';

      // Feature detect View Transitions API
      if (!('startViewTransition' in document)) {
        setActiveTab(newTab);
        return;
      }

      try {
        // Modern View Transitions API with directional types
        (document as any).startViewTransition({
          update: () => {
            setActiveTab(newTab);
          },
          types: [direction],
        });
      } catch {
        // Fallback for browsers with startViewTransition without types support
        try {
          (document as any).startViewTransition(() => {
            setActiveTab(newTab);
          });
        } catch {
          setActiveTab(newTab);
        }
      }
    },
    [activeTab]
  );

  const handleToggleSound = () => {
    const nextVal = !appData.settings.chimeSoundEnabled;
    if (nextVal) {
      chimePlayer.setEnabled(true);
      chimePlayer.playChime('click');
    } else {
      chimePlayer.playChime('click');
      setTimeout(() => chimePlayer.setEnabled(false), 80);
    }
    setAppData((prev) => ({
      ...prev,
      settings: { ...prev.settings, chimeSoundEnabled: nextVal },
    }));
  };

  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    setAppData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...newSettings },
      updatedAt: new Date().toISOString(),
    }));
  };

  // Task Handlers & Streak Confirmation Logic
  const handleAddTask = (newTask: Omit<TaskItem, 'id' | 'createdAt'>) => {
    const item: TaskItem = {
      ...newTask,
      id: `task-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setAppData((prev) => ({
      ...prev,
      tasks: [item, ...(prev.tasks || [])],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateTask = (updatedTask: TaskItem) => {
    setAppData((prev) => ({
      ...prev,
      tasks: (prev.tasks || []).map((t) => (t.id === updatedTask.id ? updatedTask : t)),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    setAppData((prev) => ({
      ...prev,
      tasks: (prev.tasks || []).filter((t) => t.id !== taskId),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleToggleTaskComplete = (taskId: string) => {
    setAppData((prev) => {
      const now = new Date().toISOString();
      const updated = (prev.tasks || []).map((t) => {
        if (t.id !== taskId) return t;
        const isNowCompleted = t.status !== 'completed';
        return stampNow(
          {
            ...t,
            status: (isNowCompleted ? 'completed' : 'todo') as any,
            completedAt: isNowCompleted ? now : undefined,
          },
          now
        );
      });
      return {
        ...prev,
        tasks: updated,
        updatedAt: now,
      };
    });
  };

  // Exam / Quiz Handlers
  const handleAddQuiz = (newQuiz: Omit<QuizItem, 'id' | 'createdAt'>) => {
    const item: QuizItem = {
      ...newQuiz,
      id: `quiz-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setAppData((prev) => ({
      ...prev,
      quizzes: [item, ...prev.quizzes],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateQuiz = (updatedQuiz: QuizItem) => {
    setAppData((prev) => ({
      ...prev,
      quizzes: prev.quizzes.map((q) => (q.id === updatedQuiz.id ? updatedQuiz : q)),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteQuiz = (quizId: string) => {
    setAppData((prev) => ({
      ...prev,
      quizzes: prev.quizzes.filter((q) => q.id !== quizId),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleToggleQuizStatus = (quizId: string) => {
    setAppData((prev) => ({
      ...prev,
      quizzes: prev.quizzes.map((q) =>
        q.id === quizId
          ? {
            ...q,
            status: q.status === 'completed' ? 'upcoming' : 'completed',
          }
          : q
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Homework Handlers
  const handleAddHomework = (newHw: Omit<HomeworkItem, 'id' | 'createdAt'>) => {
    const item: HomeworkItem = {
      ...newHw,
      id: `hw-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setAppData((prev) => ({
      ...prev,
      homework: [item, ...prev.homework],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateHomework = (updatedHw: HomeworkItem) => {
    setAppData((prev) => ({
      ...prev,
      homework: prev.homework.map((h) => (h.id === updatedHw.id ? updatedHw : h)),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteHomework = (hwId: string) => {
    setAppData((prev) => ({
      ...prev,
      homework: prev.homework.filter((h) => h.id !== hwId),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleToggleHomeworkStatus = (hwId: string) => {
    setAppData((prev) => ({
      ...prev,
      homework: prev.homework.map((h) =>
        h.id === hwId
          ? {
            ...h,
            status: h.status === 'submitted' ? 'pending' : 'submitted',
          }
          : h
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Lecture Note Handlers
  const handleAddNote = (newNote: Omit<LectureNote, 'id' | 'createdAt'>) => {
    const item: LectureNote = {
      ...newNote,
      id: `note-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setAppData((prev) => ({
      ...prev,
      notes: [item, ...prev.notes],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateNote = (updatedNote: LectureNote) => {
    setAppData((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === updatedNote.id ? updatedNote : n)),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteNote = (noteId: string) => {
    setAppData((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== noteId),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Time Block Handlers
  const handleAddTimeBlock = (newBlock: Omit<TimeBlock, 'id'>) => {
    const today = new Date().toISOString().slice(0, 10);
    const item: TimeBlock = {
      ...newBlock,
      id: `tb-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      dateKey: newBlock.dateKey || today,
      createdAt: newBlock.createdAt || new Date().toISOString(),
    };
    setAppData((prev) => ({
      ...prev,
      timeBlocks: [...prev.timeBlocks, item],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateTimeBlock = (updatedBlock: TimeBlock) => {
    setAppData((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.map((b) => (b.id === updatedBlock.id ? stampNow(updatedBlock) : b)),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteTimeBlock = (blockId: string) => {
    setAppData((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.filter((b) => b.id !== blockId),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleToggleBlockComplete = (
    blockId: string,
    occurrenceDateKey?: string,
    nextOccurrenceCompleted?: boolean,
    useSelectedDate = false,
  ) => {
    setAppData((prev) => {
      const completedAt = new Date();
      const now = completedAt.toISOString();
      const today = getLocalDateStr(completedAt);
      const requestedDateKey = occurrenceDateKey || today;
      return {
        ...prev,
        timeBlocks: prev.timeBlocks.map((b) => {
          if (b.id !== blockId) return b;
          const scheduledDateKey = useSelectedDate ? requestedDateKey : (b.dateKey || requestedDateKey);
          const completedDateKey = scheduledDateKey > today ? today : scheduledDateKey;
          const occurrenceAlreadyCompleted = isTimeBlockOccurrenceCompleted(b, completedDateKey);
          const willBeCompleted = nextOccurrenceCompleted ?? !occurrenceAlreadyCompleted;
          const existingOccurrences = b.completedOccurrences || (b.isCompleted
            ? [{
                dateKey: b.dateKey || (b.completedAt ? getLocalDateStr(new Date(b.completedAt)) : today),
                completedAt: b.completedAt || now,
              }]
            : []);
          const completedOccurrences = willBeCompleted
            ? [
                ...existingOccurrences.filter((occurrence) => occurrence.dateKey !== completedDateKey),
                { dateKey: completedDateKey, completedAt: now },
              ]
            : existingOccurrences.filter((occurrence) => occurrence.dateKey !== completedDateKey);
          const mostRecentOccurrence = [...completedOccurrences]
            .sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0];
          return stampNow(
            {
              ...b,
              isCompleted: completedOccurrences.length > 0,
              completedAt: mostRecentOccurrence?.completedAt,
              completedOccurrences,
            },
            now
          );
        }),
        updatedAt: now,
      };
    });
  };

  // Lessons (Spaced Repetition) Handlers
  const handleAddLesson = (newLesson: Omit<LessonItem, 'id' | 'createdAt'>) => {
    const item: LessonItem = {
      ...newLesson,
      id: `ls-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setAppData((prev) => ({
      ...prev,
      lessons: [item, ...(prev.lessons || [])],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleReviewLesson = (lessonId: string, easeRating: 1 | 2 | 3 | 4 | 5) => {
    setAppData((prev) => {
      const today = new Date().toISOString().slice(0, 10);
      const updated = (prev.lessons || []).map((l) => {
        if (l.id !== lessonId) return l;
        const currentStage = l.stage;
        let nextStage = Math.min(5, currentStage + 1);
        if (easeRating <= 2) {
          nextStage = Math.max(1, currentStage - 1);
        }

        // Intervals in days: J+1, J+3, J+7, J+14, J+30
        const intervalDays = [1, 3, 7, 14, 30][nextStage - 1] || 14;
        const nextReviewDate = new Date();
        nextReviewDate.setDate(nextReviewDate.getDate() + intervalDays);

        return {
          ...l,
          stage: nextStage,
          lastReviewed: today,
          nextReviewDate: nextReviewDate.toISOString().slice(0, 10),
          masteryLevel: Math.min(100, Math.max(20, easeRating * 20)),
          isMemorized: nextStage >= 4,
        };
      });
      return { ...prev, lessons: updated, updatedAt: new Date().toISOString() };
    });
  };

  const handleDeleteLesson = (lessonId: string) => {
    setAppData((prev) => ({
      ...prev,
      lessons: (prev.lessons || []).filter((l) => l.id !== lessonId),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Grades Handlers
  const handleAddGrade = (grade: Omit<GradeItem, 'id'>) => {
    const item: GradeItem = { ...grade, id: `gr-${Date.now()}` };
    setAppData((prev) => ({
      ...prev,
      grades: [item, ...(prev.grades || [])],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteGrade = (gradeId: string) => {
    setAppData((prev) => ({
      ...prev,
      grades: (prev.grades || []).filter((g) => g.id !== gradeId),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Goals Handlers
  const handleAddGoal = (goal: Omit<GoalItem, 'id'>) => {
    const item: GoalItem = { ...goal, id: `gl-${Date.now()}` };
    setAppData((prev) => ({
      ...prev,
      goals: [item, ...(prev.goals || [])],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleToggleGoal = (goalId: string) => {
    setAppData((prev) => ({
      ...prev,
      goals: (prev.goals || []).map((g) =>
        g.id === goalId ? { ...g, done: !g.done } : g
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteGoal = (goalId: string) => {
    setAppData((prev) => ({
      ...prev,
      goals: (prev.goals || []).filter((g) => g.id !== goalId),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Habits Handlers
  const handleToggleHabitDay = (habitId: string, dateStr: string) => {
    setAppData((prev) => {
      const updated = (prev.habits || []).map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.history.includes(dateStr);
        const newHistory = exists
          ? h.history.filter((d) => d !== dateStr)
          : [...h.history, dateStr];

        // Recalculate streak
        const streak = newHistory.length;
        return {
          ...h,
          history: newHistory,
          streak,
        };
      });
      return { ...prev, habits: updated, updatedAt: new Date().toISOString() };
    });
  };

  const handleAddHabit = (name: string, subject: string, icon: string) => {
    const item: HabitItem = {
      id: `hb-${Date.now()}`,
      name,
      subject,
      icon,
      streak: 1,
      history: [new Date().toISOString().slice(0, 10)],
      frequency: 'daily',
    };
    setAppData((prev) => ({
      ...prev,
      habits: [...(prev.habits || []), item],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteHabit = (habitId: string) => {
    setAppData((prev) => ({
      ...prev,
      habits: (prev.habits || []).filter((h) => h.id !== habitId),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Weekly & Monthly Review Handlers
  const handleSaveWeeklyReview = (weekMondayKey: string, review: WeeklyReviewData) => {
    setAppData((prev) => ({
      ...prev,
      weeklyReviews: {
        ...(prev.weeklyReviews || {}),
        [weekMondayKey]: review,
      },
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSaveMonthlyReview = (monthKey: string, review: MonthlyReviewData) => {
    setAppData((prev) => ({
      ...prev,
      monthlyReviews: {
        ...(prev.monthlyReviews || {}),
        [monthKey]: review,
      },
      updatedAt: new Date().toISOString(),
    }));
  };

  // Full Data Import & Reset Handlers
  const handleImportData = (importedData: FullAppData) => {
    setAppData((previous) => ({
      ...importedData,
      // A backup created before Study Universe existed has no feature field.
      // Keep the local universe in that case instead of erasing its progress.
      studyUniverse: migrateStudyUniverseState(importedData.studyUniverse ?? previous.studyUniverse),
      sanctuary: migrateSanctuaryState(importedData.sanctuary ?? previous.sanctuary),
    }));
  };

  const handleStudyUniverseChange = (studyUniverse: StudyUniverseState) => {
    setAppData((previous) => {
      if (previous.studyUniverse === studyUniverse) return previous;
      return { ...previous, studyUniverse, updatedAt: studyUniverse.updatedAt };
    });
  };

  const handleStudyUniverseFocusCommit = (commit: FocusSessionCommit) => {
    setAppData((previous) => {
      const current = migrateStudyUniverseState(previous.studyUniverse);
      const next = recordFocusSession(current, commit);
      if (next === current) return previous;
      return { ...previous, studyUniverse: next, updatedAt: next.updatedAt };
    });
  };

  const handleSanctuaryChange = (sanctuary: SanctuaryState) => {
    setAppData((previous) => {
      if (previous.sanctuary === sanctuary) return previous;
      return { ...previous, sanctuary, updatedAt: sanctuary.updatedAt };
    });
  };

  const handleSanctuarySessionCommit = (commit: SanctuarySessionCommit) => {
    setAppData((previous) => {
      const nowDate = new Date();
      const nowIso = nowDate.toISOString();
      const today = commit.dateKey || getLocalDateStr(nowDate);
      const currentSanctuary = migrateSanctuaryState(previous.sanctuary);

      let nextTimeBlocks = previous.timeBlocks;
      let linkedBlockId = commit.timeBlockId;
      let linkedDateKey = commit.occurrenceDateKey || today;

      if (linkedBlockId) {
        nextTimeBlocks = previous.timeBlocks.map((b) => {
          if (b.id !== linkedBlockId) return b;
          const scheduledDateKey = b.dateKey || linkedDateKey;
          const completedDateKey = scheduledDateKey > today ? today : scheduledDateKey;
          linkedDateKey = completedDateKey;
          const existingOccurrences = b.completedOccurrences || (b.isCompleted
            ? [{
                dateKey: b.dateKey || (b.completedAt ? getLocalDateStr(new Date(b.completedAt)) : today),
                completedAt: b.completedAt || nowIso,
              }]
            : []);
          const completedOccurrences = [
            ...existingOccurrences.filter((occ) => occ.dateKey !== completedDateKey),
            { dateKey: completedDateKey, completedAt: nowIso },
          ];
          return stampNow(
            {
              ...b,
              isCompleted: true,
              completedAt: nowIso,
              completedOccurrences,
            },
            nowIso
          );
        });
      } else {
        const mins = Math.max(1, Math.round(commit.studySeconds / 60));
        const endHours = nowDate.getHours();
        const endMinutes = nowDate.getMinutes();
        const startTotalMins = Math.max(0, endHours * 60 + endMinutes - mins);
        const startH = Math.floor(startTotalMins / 60);
        const startM = startTotalMins % 60;
        const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
        linkedBlockId = `sanctuary-block-${commit.sessionId}`;
        linkedDateKey = today;

        const newBlock: TimeBlock = stampNow<TimeBlock>(
          {
            id: linkedBlockId,
            title: commit.title || commit.subject,
            subject: commit.subject,
            type: 'study',
            startTime: `${pad(startH)}:${pad(startM)}`,
            endTime: `${pad(endHours)}:${pad(endMinutes)}`,
            dayOfWeek: nowDate.getDay(),
            dateKey: today,
            isCompleted: true,
            completedAt: nowIso,
            completedOccurrences: [{ dateKey: today, completedAt: nowIso }],
            createdAt: nowIso,
          },
          nowIso
        );
        nextTimeBlocks = [...previous.timeBlocks, newBlock];
      }

      const nextSanctuary = recordSanctuarySession(
        currentSanctuary,
        {
          ...commit,
          timeBlockId: linkedBlockId,
          occurrenceDateKey: linkedDateKey,
          dateKey: linkedDateKey,
        },
        nowIso
      );

      return {
        ...previous,
        timeBlocks: nextTimeBlocks,
        sanctuary: nextSanctuary,
        updatedAt: nowIso,
      };
    });
  };

  const handleLaunchBlockInWorld = (payload: WorldFocusLaunchPayload) => {
    setPendingWorldLaunch(payload);
    handleNavigateTab('studyuniverse');
  };

  const syncedSanctuary = useMemo(() => {
    const base = appData.sanctuary || createInitialSanctuaryState();
    return syncCompletedTimeBlocksToBank(base, appData.timeBlocks || []);
  }, [appData.sanctuary, appData.timeBlocks]);

  const currentStreak = useMemo(() => {
    return calculateDailyStreak(appData.tasks || [], [], appData.timeBlocks || []).currentStreak;
  }, [appData.tasks, appData.timeBlocks]);

  const handleResetData = () => {
    const initial = getInitialAppData();
    setAppData(initial);
  };

  // Counts for sidebar badges
  const todayStr = new Date().toISOString().slice(0, 10);
  const dueRevisionsCount = useMemo(() => {
    return (appData.lessons || []).filter((l) => l.nextReviewDate <= todayStr).length;
  }, [appData.lessons, todayStr]);

  const itemCounts = useMemo(
    () => ({
      upcomingQuizzes: appData.quizzes.filter((q) => q.status !== 'completed').length,
      pendingHomework: appData.homework.filter((h) => h.status !== 'submitted').length,
      pendingTasks: (appData.tasks || []).filter((t) => t.status !== 'completed').length,
      dueRevisions: dueRevisionsCount,
    }),
    [appData.quizzes, appData.homework, appData.tasks, dueRevisionsCount]
  );

  // Restore persisted active focus session on mount if one is running
  useEffect(() => {
    const saved = loadActiveFocusSession();
    if (saved && (Date.now() < saved.endTimestamp + 60000 || saved.isPaused)) {
      const now = new Date(saved.startTimestamp);
      const end = new Date(saved.endTimestamp);
      const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
      setCustomFocusBlock({
        id: saved.id,
        title: saved.title,
        subject: saved.subject,
        type: 'study',
        startTime: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
        endTime: `${pad(end.getHours())}:${pad(end.getMinutes())}`,
        dayOfWeek: now.getDay(),
        dateKey: now.toISOString().slice(0, 10),
        isCompleted: false,
        createdAt: new Date(saved.startTimestamp).toISOString(),
      });
    }
  }, []);

  // Live clock tick so activeFocusBlock never goes stale as time crosses into/out of a block
  const [focusClockNow, setFocusClockNow] = useState<number>(() => Date.now());
  useEffect(() => {
    setFocusClockNow(Date.now());
    const interval = setInterval(() => setFocusClockNow(Date.now()), 15000);
    return () => clearInterval(interval);
  }, [isFocusModeOpen, isFocusMinimized]);

  // Active timeblock for Focus Mode: checks real-time status and date/day validity
  const activeFocusBlock = useMemo(() => {
    if (customFocusBlock) return customFocusBlock;
    return findActiveTimeBlock(appData.timeBlocks, new Date(focusClockNow));
  }, [appData.timeBlocks, customFocusBlock, focusClockNow]);

  // Start Focus Mode with optional preset subject
  const handleStartFocusMode = (subjectName?: string) => {
    if (subjectName) {
      const now = new Date();
      const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
      const sh = pad(now.getHours());
      const sm = pad(now.getMinutes());
      const endTotal = now.getHours() * 60 + now.getMinutes() + 25;
      const eh = pad(Math.floor(endTotal / 60) % 24);
      const em = pad(endTotal % 60);

      const block: TimeBlock = {
        id: `focus-${Date.now()}`,
        title: `Focus Session — ${subjectName}`,
        subject: subjectName,
        type: 'study',
        startTime: `${sh}:${sm}`,
        endTime: `${eh}:${em}`,
        dayOfWeek: now.getDay(),
        dateKey: now.toISOString().slice(0, 10),
        isCompleted: false,
        createdAt: now.toISOString(),
      };
      setCustomFocusBlock(block);
      saveActiveFocusSession({
        id: block.id,
        title: block.title,
        subject: block.subject,
        startTimestamp: Date.now(),
        durationSeconds: 25 * 60,
        endTimestamp: Date.now() + 25 * 60 * 1000,
        isPaused: false,
        pausedAt: null,
        totalPausedMs: 0,
      });
    } else {
      // Clear custom block so activeFocusBlock can resolve timetable block or empty state
      const saved = loadActiveFocusSession();
      if (!saved) {
        setCustomFocusBlock(null);
      }
    }
    setFocusClockNow(Date.now());
    chimePlayer.playChime('modal_open');
    setIsFocusMinimized(false);
    setIsFocusModeOpen(true);
  };

  // Log custom focus session directly to study hours & planner
  const handleLogCustomSession = (subject: string, minutes: number, title?: string) => {
    const now = new Date();
    const today = getLocalDateStr(now);
    const endHours = now.getHours();
    const endMinutes = now.getMinutes();
    const startTotalMins = Math.max(0, endHours * 60 + endMinutes - minutes);
    const startH = Math.floor(startTotalMins / 60);
    const startM = startTotalMins % 60;
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

    handleAddTimeBlock({
      title: title || `Session Focus — ${subject}`,
      subject,
      type: 'study',
      startTime: `${pad(startH)}:${pad(startM)}`,
      endTime: `${pad(endHours)}:${pad(endMinutes)}`,
      dayOfWeek: now.getDay(),
      dateKey: today,
      isCompleted: true,
      completedAt: now.toISOString(),
      createdAt: now.toISOString(),
    });
    clearActiveFocusSession();
    setCustomFocusBlock(null);
  };

  const handleRefreshApp = () => {
    // Merge instead of replace: reads back the persisted copy without letting a
    // stale snapshot erase anything done since it was written.
    const refreshed = loadStoredAppData();
    setAppData((prev) => mergeAppData(prev, refreshed));
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-[#0E1522] dark:text-slate-100 transition-colors font-sans">
      {/* Smooth trailing cursor — only revealed inside the planner task list */}
      <PlannerCursor />

      {/* 1. Left Vertical Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={handleNavigateTab}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleSidebarCollapse}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        settings={appData.settings}
        language={language}
        onChangeLanguage={handleChangeLanguage}
        onToggleSound={handleToggleSound}
        daysRemaining={daysRemaining}
        counts={itemCounts}
        syncState={syncState}
        onOpenDatabaseModal={() => setIsDatabaseModalOpen(true)}
      />

      {/* 2. Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        <TopHeader
          activeTab={activeTab}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={handleToggleSidebarCollapse}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          isMobileSidebarOpen={isMobileSidebarOpen}
          onOpenQuickAdd={() => {
            chimePlayer.playChime('modal_open');
            setQuickAddDefaultType('task');
            setIsQuickAddOpen(true);
          }}
          onOpenFocusMode={() => {
            setFocusClockNow(Date.now());
            chimePlayer.playChime('modal_open');
            setIsFocusMinimized(false);
            setIsFocusModeOpen(true);
          }}
          onOpenShortcuts={() => {
            chimePlayer.playChime('modal_open');
            setIsShortcutsOpen(true);
          }}
          onOpenDatabaseModal={() => {
            chimePlayer.playChime('modal_open');
            setIsDatabaseModalOpen(true);
          }}
          syncState={syncState}
          onRefresh={handleRefreshApp}
          settings={appData.settings}
          language={language}
          onToggleSound={handleToggleSound}
          daysRemaining={daysRemaining}
          unreadNotificationCount={inAppNotifications.filter((n) => !n.read).length}
          onOpenNotifications={() => {
            setIsNotificationCenterOpen(true);
          }}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        />

        {/* Desktop Application Auto-Update Banner (Electron only) */}
        <UpdateBanner language={language} isFocusModeOpen={isFocusModeOpen} />

        {/* Proactive Notification Permission Banner (non-blocking, dismissible) */}
        <NotificationPermissionBanner language={language} />

        {/* Offline Mode Banner */}
        <OfflineBanner language={language} />

        {/* Tab View Container with View Transitions API isolation */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 main-tab-content">
          {visitedTabs.has('dashboard') && (
            <div className={activeTab === 'dashboard' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'dashboard'}>
              <Dashboard
                appData={appData}
                language={language}
                onNavigateTab={(tab) => handleNavigateTab(tab as MainTabType)}
                onToggleHomework={handleToggleHomeworkStatus}
                onToggleTaskComplete={handleToggleTaskComplete}
                onAddTask={handleAddTask}
                onDeleteTask={handleDeleteTask}
                onOpenFocusMode={() => {
                  setFocusClockNow(Date.now());
                  chimePlayer.playChime('modal_open');
                  setIsFocusMinimized(false);
                  setIsFocusModeOpen(true);
                }}
                onUpdateBacDate={(newDate, newStartDate) =>
                  handleUpdateSettings({
                    baccalaureateDate: newDate,
                    ...(newStartDate ? { academicYearStartDate: newStartDate } : {}),
                  })
                }
              />
            </div>
          )}

          {visitedTabs.has('tasks') && (
            <div className={activeTab === 'tasks' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'tasks'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <TasksTab
                  tasks={appData.tasks || []}
                  timeBlocks={appData.timeBlocks || []}
                  language={language}
                  onAddTask={handleAddTask}
                  onUpdateTask={handleUpdateTask}
                  onDeleteTask={handleDeleteTask}
                  onToggleTaskComplete={handleToggleTaskComplete}
                />
              </Suspense>
            </div>
          )}

          {visitedTabs.has('quizzes') && (
            <div className={activeTab === 'quizzes' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'quizzes'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <QuizzesTab
                  language={language}
                  quizzes={appData.quizzes}
                  onAddQuiz={handleAddQuiz}
                  onUpdateQuiz={handleUpdateQuiz}
                  onDeleteQuiz={handleDeleteQuiz}
                  onToggleStatus={handleToggleQuizStatus}
                />
              </Suspense>
            </div>
          )}

          {visitedTabs.has('homework') && (
            <div className={activeTab === 'homework' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'homework'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <HomeworkTab
                  language={language}
                  homework={appData.homework}
                  onAddHomework={handleAddHomework}
                  onUpdateHomework={handleUpdateHomework}
                  onDeleteHomework={handleDeleteHomework}
                  onToggleStatus={handleToggleHomeworkStatus}
                />
              </Suspense>
            </div>
          )}

          {visitedTabs.has('notes') && (
            <div className={activeTab === 'notes' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'notes'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <LectureNotesTab
                  notes={appData.notes}
                  homework={appData.homework}
                  onAddNote={handleAddNote}
                  onUpdateNote={handleUpdateNote}
                  onDeleteNote={handleDeleteNote}
                />
              </Suspense>
            </div>
          )}

          {visitedTabs.has('timeblocking') && (
            <div className={activeTab === 'timeblocking' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'timeblocking'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <TimeBlockingTab
                  timeBlocks={appData.timeBlocks}
                  tasks={appData.tasks || []}
                  language={language}
                  onAddTimeBlock={handleAddTimeBlock}
                  onUpdateTimeBlock={handleUpdateTimeBlock}
                  onDeleteTimeBlock={handleDeleteTimeBlock}
                  onToggleComplete={handleToggleBlockComplete}
                  onLaunchBlockInWorld={handleLaunchBlockInWorld}
                  onOpenWorldTab={() => handleNavigateTab('studyuniverse')}
                />
              </Suspense>
            </div>
          )}

          {visitedTabs.has('studyuniverse') && (
            <div className={activeTab === 'studyuniverse' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'studyuniverse'}>
              <TabErrorBoundary>
                <Suspense fallback={<TabLoadingSkeleton />}>
                  <StudyUniverseTab
                    state={appData.studyUniverse || createInitialStudyUniverseState()}
                    sanctuary={syncedSanctuary}
                    pendingWorldLaunch={pendingWorldLaunch}
                    language={language}
                    isActive={activeTab === 'studyuniverse' && !isFocusModeOpen}
                    streak={currentStreak}
                    completedTasksCount={(appData.tasks || []).filter((t) => t.status === 'completed').length}
                    reviewedLessonsCount={(appData.lessons || []).reduce((sum, l) => sum + (l.reviewCount || 0), 0)}
                    ambientEnabled={appData.settings.worldAmbientEnabled ?? true}
                    ambientVolume={appData.settings.worldAmbientVolume ?? 0.35}
                    onToggleAmbient={() =>
                      handleUpdateSettings({
                        worldAmbientEnabled: !(appData.settings.worldAmbientEnabled ?? true),
                      })
                    }
                    onChange={handleStudyUniverseChange}
                    onSanctuaryChange={handleSanctuaryChange}
                    onCommitSanctuarySession={handleSanctuarySessionCommit}
                    onClearPendingWorldLaunch={() => setPendingWorldLaunch(null)}
                    onOpenFocusMode={() => {
                      setFocusClockNow(Date.now());
                      setIsFocusMinimized(false);
                      setIsFocusModeOpen(true);
                    }}
                  />
                </Suspense>
              </TabErrorBoundary>
            </div>
          )}

          {visitedTabs.has('revision') && (
            <div className={activeTab === 'revision' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'revision'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <RevisionTab
                  lessons={appData.lessons || []}
                  language={language}
                  onAddLesson={handleAddLesson}
                  onReviewLesson={handleReviewLesson}
                  onDeleteLesson={handleDeleteLesson}
                />
              </Suspense>
            </div>
          )}

          {visitedTabs.has('average') && (
            <div className={activeTab === 'average' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'average'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <AverageTab
                  grades={appData.grades || []}
                  language={language}
                  customCoefficients={appData.settings.customCoefficients}
                  onAddGrade={handleAddGrade}
                  onDeleteGrade={handleDeleteGrade}
                />
              </Suspense>
            </div>
          )}

          {visitedTabs.has('goals') && (
            <div className={activeTab === 'goals' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'goals'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <GoalsTab
                  goals={appData.goals || []}
                  language={language}
                  onAddGoal={handleAddGoal}
                  onToggleGoal={handleToggleGoal}
                  onDeleteGoal={handleDeleteGoal}
                />
              </Suspense>
            </div>
          )}

          {visitedTabs.has('habits') && (
            <div className={activeTab === 'habits' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'habits'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <HabitsTab
                  habits={appData.habits || []}
                  habitLogs={appData.habitLogs || {}}
                  tasks={appData.tasks || []}
                  timeBlocks={appData.timeBlocks || []}
                  language={language}
                  onToggleHabitDay={handleToggleHabitDay}
                  onToggleHabit={handleToggleHabitDay}
                  onAddHabit={handleAddHabit}
                  onDeleteHabit={handleDeleteHabit}
                />
              </Suspense>
            </div>
          )}

          {visitedTabs.has('review') && (
            <div className={activeTab === 'review' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'review'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <WeeklyReviewTab
                  appData={appData}
                  language={language}
                  onSaveWeeklyReview={handleSaveWeeklyReview}
                  onSaveMonthlyReview={handleSaveMonthlyReview}
                  onAddTimeBlock={handleAddTimeBlock}
                  onStartFocusMode={handleStartFocusMode}
                  onNavigateTab={(tab) => handleNavigateTab(tab)}
                />
              </Suspense>
            </div>
          )}

          {visitedTabs.has('plugins') && (
            <div className={activeTab === 'plugins' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'plugins'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <PluginsTab
                  plugins={appData.settings.plugins || []}
                  language={language}
                  onChange={(plugins) => handleUpdateSettings({ plugins })}
                />
              </Suspense>
            </div>
          )}

          {visitedTabs.has('settings') && (
            <div className={activeTab === 'settings' ? 'w-full animate-fade-in' : 'hidden'} aria-hidden={activeTab !== 'settings'}>
              <Suspense fallback={<TabLoadingSkeleton />}>
                <SettingsTab
                  settings={appData.settings}
                  fullData={appData}
                  language={language}
                  onUpdateSettings={handleUpdateSettings}
                  onImportData={handleImportData}
                  onResetData={handleResetData}
                  onNavigateToPlugins={() => handleNavigateTab('plugins')}
                  syncState={syncState}
                  onOpenDatabaseModal={() => {
                    chimePlayer.playChime('modal_open');
                    setIsDatabaseModalOpen(true);
                  }}
                />
              </Suspense>
            </div>
          )}
        </main>
      </div>

      {/* 3. Deep Focus Mode Modal & PIP Widget */}
      {(isFocusModeOpen || isFocusMinimized) && (
        <Suspense fallback={null}>
          <FocusModeModal
            isOpen={isFocusModeOpen}
            isMinimized={isFocusMinimized}
            activeBlock={activeFocusBlock}
            language={language}
            studyUniverse={appData.studyUniverse}
            onCommitStudySession={handleStudyUniverseFocusCommit}
            onClose={() => {
              chimePlayer.playChime('modal_close');
              setIsFocusModeOpen(false);
            }}
            onToggleMinimize={() => setIsFocusMinimized(!isFocusMinimized)}
            onCompleteBlock={handleToggleBlockComplete}
            onLogCustomSession={handleLogCustomSession}
            onStartCustomSession={(block) => setCustomFocusBlock(block)}
            onDiscardSession={() => {
              setCustomFocusBlock(null);
              clearActiveFocusSession();
            }}
            onNavigateToPlanning={() => {
              setIsFocusModeOpen(false);
              handleNavigateTab('timeblocking');
            }}
          />
        </Suspense>
      )}

      {/* 4. Keyboard Shortcuts Modal */}
      {isShortcutsOpen && (
        <Suspense fallback={null}>
          <KeyboardShortcutsModal
            isOpen={isShortcutsOpen}
            language={language}
            onClose={() => {
              chimePlayer.playChime('modal_close');
              setIsShortcutsOpen(false);
            }}
          />
        </Suspense>
      )}

      {/* 4b. Global ⌘K Command Palette (Kokonut UI ActionSearchBar) */}
      {isCommandPaletteOpen && (
        <Suspense fallback={null}>
          <CommandPaletteModal
            isOpen={isCommandPaletteOpen}
            language={language}
            soundEnabled={appData.settings.chimeSoundEnabled}
            onClose={() => setIsCommandPaletteOpen(false)}
            onNavigateTab={handleNavigateTab}
            onOpenQuickAdd={() => {
              chimePlayer.playChime('modal_open');
              setQuickAddDefaultType('task');
              setIsQuickAddOpen(true);
            }}
            onOpenFocusMode={() => {
              setFocusClockNow(Date.now());
              chimePlayer.playChime('modal_open');
              setIsFocusMinimized(false);
              setIsFocusModeOpen(true);
            }}
            onOpenDatabaseModal={() => {
              chimePlayer.playChime('modal_open');
              setIsDatabaseModalOpen(true);
            }}
            onOpenShortcuts={() => {
              chimePlayer.playChime('modal_open');
              setIsShortcutsOpen(true);
            }}
            onToggleSound={handleToggleSound}
            onChangeLanguage={handleChangeLanguage}
          />
        </Suspense>
      )}

      {/* 5. Universal Quick Add Modal */}
      {isQuickAddOpen && (
        <Suspense fallback={null}>
          <QuickAddModal
            isOpen={isQuickAddOpen}
            onClose={() => {
              chimePlayer.playChime('modal_close');
              setIsQuickAddOpen(false);
            }}
            defaultType={quickAddDefaultType}
            onAddTask={handleAddTask}
            onAddQuiz={handleAddQuiz}
            onAddHomework={handleAddHomework}
            onAddNote={handleAddNote}
            onAddTimeBlock={handleAddTimeBlock}
          />
        </Suspense>
      )}

      {/* 6. Cloud Database & Sync Modal */}
      {isDatabaseModalOpen && (
        <Suspense fallback={null}>
          <DatabaseModal
            isOpen={isDatabaseModalOpen}
            onClose={() => {
              chimePlayer.playChime('modal_close');
              setIsDatabaseModalOpen(false);
            }}
            syncState={syncState}
            appData={appData}
            language={language}
            onDataLoaded={(loadedData) => setAppData(loadedData)}
          />
        </Suspense>
      )}

      {/* 7. In-App Notification Center Modal */}
      {isNotificationCenterOpen && (
        <Suspense fallback={null}>
          <NotificationCenterModal
            isOpen={isNotificationCenterOpen}
            onClose={() => setIsNotificationCenterOpen(false)}
            notifications={inAppNotifications}
            language={language}
            onMarkAsRead={(id) => notificationService.markAsRead(id)}
            onMarkAllAsRead={() => notificationService.markAllAsRead()}
            onClearAll={() => notificationService.clearAll()}
            onNavigateTab={(tab) => handleNavigateTab(tab)}
          />
        </Suspense>
      )}

      {/* 8. On-Screen Floating System Notification HUD (Dynamic Island Banner) */}
      <SystemNotificationHUD
        queue={hudQueue}
        language={language}
        onDismiss={(id) => setHudQueue((prev) => prev.filter((n) => n.id !== id))}
        onNavigate={(tab) => handleNavigateTab(tab)}
      />

      {/* 9. Initial App Boot Splash with TwinOrbit */}
      {showSplash && (
        <LoadingScreen
          isArabic={language === 'ar'}
          fadeOut={isSplashFading}
        />
      )}
    </div>
  );
}
