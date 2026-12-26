import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { getLessonsForChapter } from '../data/seed';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  signInWithGoogle,
  signOutFromApp,
} from '../lib/firebase';
import type { AttemptRecord, BadgeId, Entitlement } from '../types/schema';

export interface LastStudied {
  lesson_slug: string;
  chapter_slug: string;
  code: string;
  time_sec: number;
  updated_at: string;
}

export interface StudyPlan {
  classGrade: 9 | 10;
  board: 'CBSE' | 'State Board' | 'ICSE';
  subjects: ('Maths' | 'Science')[];
  examGoal: 'Unit test' | 'Half-yearly' | 'Annual / Board';
  examMonth: string;
  language: 'Hinglish' | 'English';
  updatedAt: string;
}

const THEME_KEY = 'fs-color-scheme';
const HISTORY_KEY = 'fs-watch-history';
const PLAN_KEY = 'fs-study-plan';
const MAX_WATCH_HISTORY = 10;

function planKey(uid?: string | null): string {
  return uid ? `${PLAN_KEY}:${uid}` : `${PLAN_KEY}:guest`;
}

function historyKey(uid?: string | null): string {
  return uid ? `${HISTORY_KEY}:${uid}` : `${HISTORY_KEY}:guest`;
}

function readStoredPlan(uid?: string | null): StudyPlan | null {
  try {
    const raw = localStorage.getItem(planKey(uid));
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || (p.classGrade !== 9 && p.classGrade !== 10)) return null;
    return {
      classGrade: p.classGrade,
      board: p.board === 'State Board' || p.board === 'ICSE' ? p.board : 'CBSE',
      subjects: Array.isArray(p.subjects) && p.subjects.length > 0 ? p.subjects : ['Maths'],
      examGoal:
        p.examGoal === 'Unit test' || p.examGoal === 'Half-yearly' || p.examGoal === 'Annual / Board'
          ? p.examGoal
          : 'Annual / Board',
      examMonth: typeof p.examMonth === 'string' && p.examMonth ? p.examMonth : 'Mar 2027',
      language: p.language === 'English' ? 'English' : 'Hinglish',
      updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function writeStoredPlan(plan: StudyPlan | null, uid?: string | null) {
  try {
    if (!plan) {
      localStorage.removeItem(planKey(uid));
    } else {
      localStorage.setItem(planKey(uid), JSON.stringify(plan));
    }
  } catch {
    // ignore storage restrictions
  }
}

function readStoredHistory(uid?: string | null): LastStudied[] {
  try {
    const raw = localStorage.getItem(historyKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is LastStudied =>
          Boolean(item) &&
          typeof item.lesson_slug === 'string' &&
          typeof item.chapter_slug === 'string' &&
          typeof item.code === 'string' &&
          typeof item.time_sec === 'number' &&
          typeof item.updated_at === 'string'
      )
      .slice(0, MAX_WATCH_HISTORY);
  } catch {
    return [];
  }
}

function writeStoredHistory(items: LastStudied[], uid?: string | null) {
  try {
    if (items.length === 0) {
      localStorage.removeItem(historyKey(uid));
    } else {
      localStorage.setItem(historyKey(uid), JSON.stringify(items.slice(0, MAX_WATCH_HISTORY)));
    }
  } catch {
    // ignore storage restrictions
  }
}

function upsertHistory(prev: LastStudied[], entry: LastStudied): LastStudied[] {
  const filtered = prev.filter((item) => item.lesson_slug !== entry.lesson_slug);
  return [entry, ...filtered].slice(0, MAX_WATCH_HISTORY);
}

export type ColorSchemePref = 'light dark' | 'light' | 'dark';

interface StudyContextValue {
  user: User | null;
  authLoading: boolean;
  authFallbackUrl: string | null;
  clearAuthFallback: () => void;
  signIn: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  completedLessonIds: string[];
  lastStudied: LastStudied | null;
  watchHistory: LastStudied[];
  studyPlan: StudyPlan | null;
  saveStudyPlan: (plan: Omit<StudyPlan, 'updatedAt'>) => void;
  onboardingOpen: boolean;
  setOnboardingOpen: (open: boolean) => void;
  streakDays: number;
  graceDaysLeft: number;
  entitlements: Entitlement[];
  attempts: AttemptRecord[];
  earnedBadges: BadgeId[];
  ch1CompletedCount: number;
  ch1TotalCount: number;
  toggleLessonComplete: (lessonId: string) => Promise<void>;
  setLastStudied: (entry: Omit<LastStudied, 'updated_at'>) => void;
  isPackUnlocked: (packId: string) => boolean;
  unlockPack: (packId: string) => Promise<void>;
  togglePackDemo: (packId: string) => Promise<void>;
  recordAttempt: (attempt: AttemptRecord) => Promise<void>;
  resetDemoState: () => Promise<void>;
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
    if (v === 'light' || v === 'dark' || v === 'light dark') return v;
  } catch {
    // ignore storage restrictions
  }
  return 'light';
}

function applySchemeMeta(pref: ColorSchemePref) {
  const mode = pref === 'dark' ? 'dark' : pref === 'light dark' ? 'system' : 'light';
  document.documentElement.setAttribute('data-theme', mode);
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', pref);
  try {
    localStorage.setItem(THEME_KEY, pref);
  } catch {
    // ignore
  }
}

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authFallbackUrl, setAuthFallbackUrl] = useState<string | null>(null);

  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);
  const [watchHistory, setWatchHistory] = useState<LastStudied[]>(readStoredHistory);
  const [lastStudied, setLastStudiedState] = useState<LastStudied | null>(
    () => readStoredHistory()[0] ?? null
  );
  const [studyPlan, setStudyPlanState] = useState<StudyPlan | null>(readStoredPlan);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [streakDays, setStreakDays] = useState<number>(0);
  const [graceDaysLeft, setGraceDaysLeft] = useState<number>(2);
  const [entitlements, setEntitlements] = useState<Entitlement[]>([]);
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);

  const [colorScheme, setColorScheme] = useState<ColorSchemePref>(readStoredScheme);
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemTheme);

  // Sync theme on mount
  useEffect(() => {
    applySchemeMeta(colorScheme);
  }, [colorScheme]);

  // Auth & scoped Firestore listeners (never run unauthenticated Firestore queries)
  useEffect(() => {
    let unsubProgress: Unsubscribe | null = null;
    let unsubEntitlements: Unsubscribe | null = null;
    let unsubAttempts: Unsubscribe | null = null;

    const cleanupListeners = () => {
      unsubProgress?.();
      unsubEntitlements?.();
      unsubAttempts?.();
      unsubProgress = null;
      unsubEntitlements = null;
      unsubAttempts = null;
    };

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      cleanupListeners();
      setUser(currentUser);
      setAuthLoading(false);

      if (!currentUser) {
        const guestHistory = readStoredHistory(null);
        setCompletedLessonIds([]);
        setWatchHistory(guestHistory);
        setLastStudiedState(guestHistory[0] ?? null);
        setStudyPlanState(readStoredPlan(null));
        setStreakDays(0);
        setGraceDaysLeft(2);
        setEntitlements([]);
        setAttempts([]);
        return;
      }

      const uid = currentUser.uid;
      const userHistory = readStoredHistory(uid);
      setWatchHistory(userHistory);
      setLastStudiedState(userHistory[0] ?? null);
      setStudyPlanState(readStoredPlan(uid));

      const progressPath = `study_progress/${uid}`;
      unsubProgress = onSnapshot(
        doc(db, 'study_progress', uid),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            setCompletedLessonIds(Array.isArray(data.completedLessonIds) ? data.completedLessonIds : []);
            setStreakDays(typeof data.streakDays === 'number' ? data.streakDays : 0);
            setGraceDaysLeft(typeof data.graceDaysLeft === 'number' ? data.graceDaysLeft : 2);
            if (typeof data.lastStudiedLessonSlug === 'string') {
              const synced: LastStudied = {
                lesson_slug: data.lastStudiedLessonSlug,
                chapter_slug: data.lastStudiedChapterSlug || 'orienting-yourself-coordinates',
                code: data.lastStudiedCode || 'L01',
                time_sec: typeof data.lastStudiedTimeSec === 'number' ? data.lastStudiedTimeSec : 0,
                updated_at: data.updatedAt || new Date().toISOString(),
              };
              setLastStudiedState(synced);
              setWatchHistory((prev) => {
                const next = upsertHistory(prev, synced);
                writeStoredHistory(next, uid);
                return next;
              });
            } else {
              const localHistory = readStoredHistory(uid);
              setLastStudiedState(localHistory[0] ?? null);
            }
          } else {
            const localHistory = readStoredHistory(uid);
            setCompletedLessonIds([]);
            setLastStudiedState(localHistory[0] ?? null);
            setStreakDays(0);
            setGraceDaysLeft(2);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, progressPath)
      );

      unsubEntitlements = onSnapshot(
        query(collection(db, 'entitlements'), where('ownerId', '==', currentUser.uid)),
        (snap) => {
          const items: Entitlement[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              user_id: data.ownerId,
              test_pack_id: data.testPackId,
              granted_at: data.grantedAt,
              source_order_id: data.sourceOrderId,
            };
          });
          setEntitlements(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'entitlements')
      );

      unsubAttempts = onSnapshot(
        query(collection(db, 'attempts'), where('ownerId', '==', currentUser.uid)),
        (snap) => {
          const items: AttemptRecord[] = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                test_pack_id: data.testPackId,
                pack_slug: data.packSlug,
                pack_title: data.packTitle,
                chapter_slug: data.chapterSlug,
                submitted_at: data.submittedAt,
                score: data.score,
                total: data.total,
                answers: Array.isArray(data.answers) ? data.answers : [],
              };
            })
            .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
          setAttempts(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'attempts')
      );
    });

    return () => {
      cleanupListeners();
      unsubAuth();
    };
  }, []);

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

  const toggleTheme = () => {
    const target: 'light' | 'dark' = resolvedTheme === 'dark' ? 'light' : 'dark';
    setColorScheme(target);
    applySchemeMeta(target);
  };

  const setExplicitTheme = (pref: ColorSchemePref) => {
    setColorScheme(pref);
    applySchemeMeta(pref);
  };

  const saveStudyPlan = (plan: Omit<StudyPlan, 'updatedAt'>) => {
    const next: StudyPlan = { ...plan, updatedAt: new Date().toISOString() };
    setStudyPlanState(next);
    writeStoredPlan(next, auth.currentUser?.uid ?? null);
  };

  const signIn = async (): Promise<User | null> => {
    setAuthFallbackUrl(null);
    const res = await signInWithGoogle();
    if (res.needsStandaloneUrl) {
      setAuthFallbackUrl(res.needsStandaloneUrl);
    }
    if (res.user && !readStoredPlan(res.user.uid)) {
      setOnboardingOpen(true);
    }
    return res.user;
  };

  const ensureSignedIn = async (): Promise<User | null> => {
    if (auth.currentUser) return auth.currentUser;
    return signIn();
  };

  const signOutUser = async () => {
    // Clear active & legacy un-scoped history so logged-out state starts completely clean
    try {
      localStorage.removeItem(HISTORY_KEY);
      localStorage.removeItem(PLAN_KEY);
    } catch {
      // ignore
    }
    writeStoredHistory([], null);
    writeStoredPlan(null, null);
    setWatchHistory([]);
    setLastStudiedState(null);
    setStudyPlanState(null);
    setCompletedLessonIds([]);
    await signOutFromApp();
  };

  const saveProgressDoc = async (
    uid: string,
    nextCompleted: string[],
    nextLast: LastStudied | null,
    nextStreak: number,
    nextGrace: number
  ) => {
    const path = `study_progress/${uid}`;
    const payload: Record<string, unknown> = {
      ownerId: uid,
      completedLessonIds: nextCompleted,
      streakDays: nextStreak,
      graceDaysLeft: nextGrace,
      updatedAt: new Date().toISOString(),
    };
    if (nextLast) {
      payload.lastStudiedLessonSlug = nextLast.lesson_slug;
      payload.lastStudiedChapterSlug = nextLast.chapter_slug;
      payload.lastStudiedCode = nextLast.code;
      payload.lastStudiedTimeSec = nextLast.time_sec;
    }
    try {
      await setDoc(doc(db, 'study_progress', uid), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const toggleLessonComplete = async (lessonId: string) => {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;

    const exists = completedLessonIds.includes(lessonId);
    const nextCompleted = exists
      ? completedLessonIds.filter((id) => id !== lessonId)
      : [...completedLessonIds, lessonId];
    const nextStreak = exists ? streakDays : Math.max(streakDays, 1);

    await saveProgressDoc(activeUser.uid, nextCompleted, lastStudied, nextStreak, graceDaysLeft);
  };

  const setLastStudied = (entry: Omit<LastStudied, 'updated_at'>) => {
    const uid = auth.currentUser?.uid ?? null;
    const nextLast: LastStudied = { ...entry, updated_at: new Date().toISOString() };
    setLastStudiedState(nextLast);
    setWatchHistory((prev) => {
      const next = upsertHistory(prev, nextLast);
      writeStoredHistory(next, uid);
      return next;
    });

    if (auth.currentUser) {
      void saveProgressDoc(
        auth.currentUser.uid,
        completedLessonIds,
        nextLast,
        streakDays,
        graceDaysLeft
      );
    }
  };

  const isPackUnlocked = (packId: string) =>
    entitlements.some((e) => e.test_pack_id === packId);

  const unlockPack = async (packId: string) => {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    if (entitlements.some((e) => e.test_pack_id === packId)) return;

    const entId = `${activeUser.uid}_${packId}`;
    const path = `entitlements/${entId}`;
    try {
      await setDoc(doc(db, 'entitlements', entId), {
        ownerId: activeUser.uid,
        testPackId: packId,
        grantedAt: new Date().toISOString(),
        sourceOrderId: `FS-PASS-${Math.floor(1000 + Math.random() * 9000)}`,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const togglePackDemo = async (packId: string) => {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;

    const entId = `${activeUser.uid}_${packId}`;
    const path = `entitlements/${entId}`;
    if (entitlements.some((e) => e.test_pack_id === packId)) {
      try {
        await deleteDoc(doc(db, 'entitlements', entId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    } else {
      await unlockPack(packId);
    }
  };

  const recordAttempt = async (attempt: AttemptRecord) => {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;

    const path = `attempts/${attempt.id}`;
    try {
      await setDoc(doc(db, 'attempts', attempt.id), {
        ownerId: activeUser.uid,
        testPackId: attempt.test_pack_id,
        packSlug: attempt.pack_slug,
        packTitle: attempt.pack_title,
        chapterSlug: attempt.chapter_slug,
        submittedAt: attempt.submitted_at,
        score: attempt.score,
        total: attempt.total,
        answers: attempt.answers,
      });
      await saveProgressDoc(
        activeUser.uid,
        completedLessonIds,
        lastStudied,
        Math.max(streakDays, 1),
        graceDaysLeft
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const resetDemoState = async () => {
    writeStoredHistory([]);
    setWatchHistory([]);
    setLastStudiedState(null);
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    await saveProgressDoc(activeUser.uid, [], null, 0, 2);
  };

  const ch1Lessons = useMemo(() => getLessonsForChapter('ch-01'), []);
  const ch1CompletedCount = ch1Lessons.filter((l) => completedLessonIds.includes(l.id)).length;

  const earnedBadges = useMemo<BadgeId[]>(() => {
    const done = new Set(completedLessonIds);
    const list: BadgeId[] = [];
    if (
      ['ch01-l01', 'ch01-l02', 'ch01-l03', 'ch01-l04', 'ch01-l05'].every((id) => done.has(id))
    ) {
      list.push('spine_complete');
    }
    if (done.has('ch01-l06')) list.push('oneshot_ready');
    if (done.has('ch01-l07')) list.push('exercise_clear');
    if (attempts.length > 0) list.push('paper_finisher');
    if (ch1Lessons.every((l) => done.has(l.id))) list.push('syllabus_anchor');
    return list;
  }, [completedLessonIds, attempts.length, ch1Lessons]);

  return (
    <StudyContext.Provider
      value={{
        user,
        authLoading,
        authFallbackUrl,
        clearAuthFallback: () => setAuthFallbackUrl(null),
        signIn,
        signOutUser,
        completedLessonIds,
        lastStudied,
        watchHistory,
        studyPlan,
        saveStudyPlan,
        onboardingOpen,
        setOnboardingOpen,
        streakDays,
        graceDaysLeft,
        entitlements,
        attempts,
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
