import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getLessonsForChapter } from '../data/seed';
import type { AttemptRecord, BadgeId, Entitlement } from '../types/schema';

export interface LastStudied {
  lesson_slug: string;
  chapter_slug: string;
  code: string;
  time_sec: number;
  updated_at: string;
}

interface PersistedState {
  completedLessonIds: string[];
  lastStudied: LastStudied;
  streakDays: number;
  graceDaysLeft: number;
  entitlements: Entitlement[];
  attempts: AttemptRecord[];
}

const STORAGE_KEY = 'framesutra_v1_state';
const THEME_KEY = 'fs-color-scheme';

const INITIAL_STATE: PersistedState = {
  completedLessonIds: ['ch01-l01', 'ch01-l02', 'ch01-l03'],
  lastStudied: {
    lesson_slug: 'ch01-l04-distance-between-points',
    chapter_slug: 'orienting-yourself-coordinates',
    code: 'L04',
    time_sec: 313,
    updated_at: '2026-12-25T10:00:00Z',
  },
  streakDays: 4,
  graceDaysLeft: 2,
  entitlements: [],
  attempts: [],
};

export type ColorSchemePref = 'light dark' | 'light' | 'dark';

interface StudyContextValue {
  completedLessonIds: string[];
  lastStudied: LastStudied;
  streakDays: number;
  graceDaysLeft: number;
  entitlements: Entitlement[];
  attempts: AttemptRecord[];
  earnedBadges: BadgeId[];
  ch1CompletedCount: number;
  ch1TotalCount: number;
  toggleLessonComplete: (lessonId: string) => void;
  setLastStudied: (entry: Omit<LastStudied, 'updated_at'>) => void;
  isPackUnlocked: (packId: string) => boolean;
  unlockPack: (packId: string) => void;
  togglePackDemo: (packId: string) => void;
  recordAttempt: (attempt: AttemptRecord) => void;
  resetDemoState: () => void;
  colorScheme: ColorSchemePref;
  resolvedTheme: 'light' | 'dark';
  toggleTheme: () => void;
  setExplicitTheme: (pref: ColorSchemePref) => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredScheme(): ColorSchemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'light' || v === 'dark') return v;
  } catch {
    // ignore storage restrictions
  }
  return 'light dark';
}

function applySchemeMeta(pref: ColorSchemePref) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', pref);
  try {
    if (pref === 'light dark') {
      localStorage.removeItem(THEME_KEY);
    } else {
      localStorage.setItem(THEME_KEY, pref);
    }
  } catch {
    // ignore
  }
}

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        return { ...INITIAL_STATE, ...parsed };
      }
    } catch {
      // ignore
    }
    return INITIAL_STATE;
  });

  const [colorScheme, setColorScheme] = useState<ColorSchemePref>(readStoredScheme);
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemTheme);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemTheme(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY) {
        const next = readStoredScheme();
        setColorScheme(next);
        applySchemeMeta(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    colorScheme === 'light dark' ? systemTheme : colorScheme;

  // Modern Web Guidance two-state toggle: flips rendered theme, clears override if matching system
  const toggleTheme = () => {
    const target: 'light' | 'dark' = resolvedTheme === 'dark' ? 'light' : 'dark';
    const nextPref: ColorSchemePref = target === systemTheme ? 'light dark' : target;
    setColorScheme(nextPref);
    applySchemeMeta(nextPref);
  };

  const setExplicitTheme = (pref: ColorSchemePref) => {
    setColorScheme(pref);
    applySchemeMeta(pref);
  };

  const toggleLessonComplete = (lessonId: string) => {
    setState((prev) => {
      const exists = prev.completedLessonIds.includes(lessonId);
      const completedLessonIds = exists
        ? prev.completedLessonIds.filter((id) => id !== lessonId)
        : [...prev.completedLessonIds, lessonId];
      const streakDays = exists ? prev.streakDays : Math.max(prev.streakDays, 5);
      return { ...prev, completedLessonIds, streakDays };
    });
  };

  const setLastStudied = (entry: Omit<LastStudied, 'updated_at'>) => {
    setState((prev) => ({
      ...prev,
      lastStudied: { ...entry, updated_at: new Date().toISOString() },
    }));
  };

  const isPackUnlocked = (packId: string) =>
    state.entitlements.some((e) => e.test_pack_id === packId);

  const unlockPack = (packId: string) => {
    setState((prev) => {
      if (prev.entitlements.some((e) => e.test_pack_id === packId)) return prev;
      const ent: Entitlement = {
        user_id: 'demo-student-01',
        test_pack_id: packId,
        granted_at: new Date().toISOString(),
        source_order_id: `FS-PASS-${Math.floor(1000 + Math.random() * 9000)}`,
      };
      return { ...prev, entitlements: [ent, ...prev.entitlements] };
    });
  };

  const togglePackDemo = (packId: string) => {
    setState((prev) => {
      const has = prev.entitlements.some((e) => e.test_pack_id === packId);
      if (has) {
        return {
          ...prev,
          entitlements: prev.entitlements.filter((e) => e.test_pack_id !== packId),
        };
      }
      return {
        ...prev,
        entitlements: [
          {
            user_id: 'demo-student-01',
            test_pack_id: packId,
            granted_at: new Date().toISOString(),
            source_order_id: 'FS-DEMO-PASS',
          },
          ...prev.entitlements,
        ],
      };
    });
  };

  const recordAttempt = (attempt: AttemptRecord) => {
    setState((prev) => ({
      ...prev,
      attempts: [attempt, ...prev.attempts],
      streakDays: Math.max(prev.streakDays, 5),
    }));
  };

  const resetDemoState = () => {
    setState(INITIAL_STATE);
  };

  const ch1Lessons = useMemo(() => getLessonsForChapter('ch-01'), []);
  const ch1CompletedCount = ch1Lessons.filter((l) =>
    state.completedLessonIds.includes(l.id)
  ).length;

  const earnedBadges = useMemo<BadgeId[]>(() => {
    const done = new Set(state.completedLessonIds);
    const list: BadgeId[] = [];
    if (['ch01-l01', 'ch01-l02', 'ch01-l03', 'ch01-l04', 'ch01-l05'].every((id) => done.has(id))) {
      list.push('spine_complete');
    }
    if (done.has('ch01-l06')) list.push('oneshot_ready');
    if (done.has('ch01-l07')) list.push('exercise_clear');
    if (state.attempts.length > 0) list.push('paper_finisher');
    if (ch1Lessons.every((l) => done.has(l.id))) list.push('syllabus_anchor');
    return list;
  }, [state.completedLessonIds, state.attempts.length, ch1Lessons]);

  return (
    <StudyContext.Provider
      value={{
        completedLessonIds: state.completedLessonIds,
        lastStudied: state.lastStudied,
        streakDays: state.streakDays,
        graceDaysLeft: state.graceDaysLeft,
        entitlements: state.entitlements,
        attempts: state.attempts,
        earnedBadges,
        ch1CompletedCount,
        ch1TotalCount: ch1Lessons.length,
        toggleLessonComplete,
        setLastStudied,
        isPackUnlocked,
        unlockPack,
        togglePackDemo,
        recordAttempt,
        resetDemoState,
        colorScheme,
        resolvedTheme,
        toggleTheme,
        setExplicitTheme,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
