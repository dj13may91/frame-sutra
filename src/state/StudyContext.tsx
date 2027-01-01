import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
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
import type {
  AttemptRecord,
  BadgeId,
  Entitlement,
  LastStudied,
  LessonNote,
  StudyPlan,
  WeakTopic,
} from '../types/schema';
import type { VideoQualityPref } from '../components/YouTubePlayer';
import { computeWeakTopics } from '../utils/learning';

export type { LastStudied, StudyPlan, VideoQualityPref };
export type PlaybackRatePref = 0.75 | 1 | 1.25 | 1.5 | 1.75 | 2;

const THEME_KEY = 'fs-color-scheme';
const PLAYBACK_RATE_KEY = 'fs-playback-rate';
const VIDEO_QUALITY_KEY = 'fs-video-quality';
const HISTORY_KEY = 'fs-watch-history';
const COMPLETED_KEY = 'fs-completed-lessons';
const PLAN_KEY = 'fs-study-plan';
const NOTES_KEY = 'fs-lesson-notes';
const NOTIFY_KEY = 'fs-notify-chapters';
const MAX_WATCH_HISTORY = 10;
const MAX_LESSON_NOTES = 50;
const MAX_NOTIFY_CHAPTERS = 50;
const MAX_NOTIFY_ID_LEN = 80;

function planKey(uid?: string | null): string {
  return uid ? `${PLAN_KEY}:${uid}` : `${PLAN_KEY}:guest`;
}

function historyKey(uid?: string | null): string {
  return uid ? `${HISTORY_KEY}:${uid}` : `${HISTORY_KEY}:guest`;
}

function completedKey(uid?: string | null): string {
  return uid ? `${COMPLETED_KEY}:${uid}` : `${COMPLETED_KEY}:guest`;
}

function readStoredCompletedIds(uid?: string | null): string[] {
  try {
    const raw = localStorage.getItem(completedKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((id): id is string => typeof id === 'string' && id.length > 0)));
  } catch {
    return [];
  }
}

function writeStoredCompletedIds(ids: string[], uid?: string | null) {
  try {
    if (ids.length === 0) {
      localStorage.removeItem(completedKey(uid));
    } else {
      localStorage.setItem(completedKey(uid), JSON.stringify(Array.from(new Set(ids))));
    }
  } catch {
    // ignore storage restrictions
  }
}

const UNMARKED_KEY = 'fs-manually-unmarked';

function unmarkedKey(uid?: string | null): string {
  return uid ? `${UNMARKED_KEY}:${uid}` : `${UNMARKED_KEY}:guest`;
}

function readStoredUnmarkedIds(uid?: string | null): string[] {
  try {
    const raw = localStorage.getItem(unmarkedKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((id): id is string => typeof id === 'string' && id.length > 0)));
  } catch {
    return [];
  }
}

function writeStoredUnmarkedIds(ids: string[], uid?: string | null) {
  try {
    if (ids.length === 0) {
      localStorage.removeItem(unmarkedKey(uid));
    } else {
      localStorage.setItem(unmarkedKey(uid), JSON.stringify(Array.from(new Set(ids))));
    }
  } catch {
    // ignore storage restrictions
  }
}

function notesKey(uid?: string | null): string {
  return uid ? `${NOTES_KEY}:${uid}` : `${NOTES_KEY}:guest`;
}

function notifyKey(uid?: string | null): string {
  return uid ? `${NOTIFY_KEY}:${uid}` : `${NOTIFY_KEY}:guest`;
}

function sanitizeNotifyIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > MAX_NOTIFY_ID_LEN || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= MAX_NOTIFY_CHAPTERS) break;
  }
  return out;
}

function sanitizeStudyPlan(raw: unknown): StudyPlan | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  if (p.classGrade !== 9 && p.classGrade !== 10) return null;
  return {
    classGrade: p.classGrade,
    board: p.board === 'State Board' || p.board === 'ICSE' ? p.board : 'CBSE',
    subjects:
      Array.isArray(p.subjects) && p.subjects.length > 0
        ? (p.subjects.filter(
            (s) => s === 'Maths' || s === 'Science' || s === 'SST' || s === 'English'
          ) as StudyPlan['subjects'])
        : ['Maths'],
    examGoal:
      p.examGoal === 'Unit test' || p.examGoal === 'Half-yearly' || p.examGoal === 'Annual / Board'
        ? p.examGoal
        : 'Annual / Board',
    examMonth: typeof p.examMonth === 'string' && p.examMonth ? p.examMonth : 'Mar 2027',
    language: p.language === 'English' ? 'English' : 'Hinglish',
    updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
  };
}

function sanitizeLessonNotes(raw: unknown): LessonNote[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is LessonNote =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as LessonNote).id === 'string' &&
        typeof (item as LessonNote).lesson_slug === 'string' &&
        typeof (item as LessonNote).chapter_slug === 'string' &&
        typeof (item as LessonNote).lesson_code === 'string' &&
        typeof (item as LessonNote).lesson_title === 'string' &&
        typeof (item as LessonNote).time_sec === 'number' &&
        typeof (item as LessonNote).text === 'string' &&
        typeof (item as LessonNote).created_at === 'string'
    )
    .slice(0, MAX_LESSON_NOTES);
}

function readStoredPlan(uid?: string | null): StudyPlan | null {
  try {
    const raw = localStorage.getItem(planKey(uid));
    if (!raw) return null;
    const parsed = sanitizeStudyPlan(JSON.parse(raw));
    if (!parsed) return null;
    if (parsed.subjects.length === 0) {
      parsed.subjects = ['Maths'];
    }
    return parsed;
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

function readStoredNotes(uid?: string | null): LessonNote[] {
  try {
    const raw = localStorage.getItem(notesKey(uid));
    if (!raw) return [];
    return sanitizeLessonNotes(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeStoredNotes(notes: LessonNote[], uid?: string | null) {
  try {
    if (notes.length === 0) {
      localStorage.removeItem(notesKey(uid));
    } else {
      localStorage.setItem(notesKey(uid), JSON.stringify(notes.slice(0, MAX_LESSON_NOTES)));
    }
  } catch {
    // ignore storage restrictions
  }
}

function readStoredNotifyIds(uid?: string | null): string[] {
  try {
    const raw = localStorage.getItem(notifyKey(uid));
    if (!raw) return [];
    return sanitizeNotifyIds(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeStoredNotifyIds(ids: string[], uid?: string | null) {
  try {
    const clean = sanitizeNotifyIds(ids);
    if (clean.length === 0) {
      localStorage.removeItem(notifyKey(uid));
    } else {
      localStorage.setItem(notifyKey(uid), JSON.stringify(clean));
    }
  } catch {
    // ignore storage restrictions
  }
}

function clearLocalStudyStorage(scope: 'guest' | 'all') {
  try {
    if (scope === 'guest') {
      localStorage.removeItem(HISTORY_KEY);
      localStorage.removeItem(COMPLETED_KEY);
      localStorage.removeItem(UNMARKED_KEY);
      localStorage.removeItem(PLAN_KEY);
      localStorage.removeItem(NOTES_KEY);
      localStorage.removeItem(NOTIFY_KEY);
      localStorage.removeItem('fs-chapter-notify');
      localStorage.removeItem(historyKey(null));
      localStorage.removeItem(completedKey(null));
      localStorage.removeItem(unmarkedKey(null));
      localStorage.removeItem(planKey(null));
      localStorage.removeItem(notesKey(null));
      localStorage.removeItem(notifyKey(null));
      return;
    }

    const keys = Object.keys(localStorage);
    for (const key of keys) {
      if (
        key === HISTORY_KEY ||
        key === COMPLETED_KEY ||
        key === UNMARKED_KEY ||
        key === PLAN_KEY ||
        key === NOTES_KEY ||
        key === NOTIFY_KEY ||
        key === 'fs-chapter-notify' ||
        key.startsWith(`${HISTORY_KEY}:`) ||
        key.startsWith(`${COMPLETED_KEY}:`) ||
        key.startsWith(`${UNMARKED_KEY}:`) ||
        key.startsWith(`${PLAN_KEY}:`) ||
        key.startsWith(`${NOTES_KEY}:`) ||
        key.startsWith(`${NOTIFY_KEY}:`)
      ) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // ignore storage restrictions
  }
}

function upsertHistory(prev: LastStudied[], entry: LastStudied): LastStudied[] {
  const filtered = prev.filter((item) => item.lesson_slug !== entry.lesson_slug);
  return [entry, ...filtered].slice(0, MAX_WATCH_HISTORY);
}

export type ColorSchemePref = 'light dark' | 'light' | 'dark' | 'paper';

interface StudyContextValue {
  user: User | null;
  authLoading: boolean;
  progressLoaded: boolean;
  authFallbackUrl: string | null;
  clearAuthFallback: () => void;
  signIn: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  completedLessonIds: string[];
  lastStudied: LastStudied | null;
  watchHistory: LastStudied[];
  studyPlan: StudyPlan | null;
  saveStudyPlan: (plan: Omit<StudyPlan, 'updatedAt'>) => void;
  lessonNotes: LessonNote[];
  addLessonNote: (note: Omit<LessonNote, 'id' | 'created_at'>) => void;
  deleteLessonNote: (id: string) => void;
  notifyChapterIds: string[];
  toggleNotifyChapter: (id: string) => void;
  weakTopics: WeakTopic[];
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
  markLessonComplete: (lessonId: string) => Promise<void>;
  setLastStudied: (entry: Omit<LastStudied, 'updated_at'>, options?: { syncRemote?: boolean }) => void;
  isPackUnlocked: (packId: string) => boolean;
  unlockPack: (packId: string) => Promise<void>;
  togglePackDemo: (packId: string) => Promise<void>;
  recordAttempt: (attempt: AttemptRecord) => Promise<void>;
  resetDemoState: () => Promise<void>;
  deleteAccountData: () => Promise<void>;
  colorScheme: ColorSchemePref;
  resolvedTheme: 'light' | 'dark';
  toggleTheme: () => void;
  setExplicitTheme: (pref: ColorSchemePref) => void;
  defaultPlaybackRate: PlaybackRatePref;
  setDefaultPlaybackRate: (rate: PlaybackRatePref) => void;
  defaultVideoQuality: VideoQualityPref;
  setDefaultVideoQuality: (quality: VideoQualityPref) => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

function readStoredPlaybackRate(): PlaybackRatePref {
  try {
    const raw = Number(localStorage.getItem(PLAYBACK_RATE_KEY));
    if (raw === 0.75 || raw === 1 || raw === 1.25 || raw === 1.5 || raw === 1.75 || raw === 2) {
      return raw;
    }
  } catch {
    // ignore storage restrictions
  }
  return 1.25;
}

function readStoredVideoQuality(): VideoQualityPref {
  try {
    const raw = localStorage.getItem(VIDEO_QUALITY_KEY);
    if (raw === 'auto' || raw === 'medium' || raw === 'large' || raw === 'hd720' || raw === 'hd1080') {
      return raw;
    }
  } catch {
    // ignore storage restrictions
  }
  return 'auto';
}

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredScheme(): ColorSchemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'light' || v === 'dark' || v === 'paper' || v === 'light dark') return v;
  } catch {
    // ignore storage restrictions
  }
  return 'light';
}

function applySchemeMeta(pref: ColorSchemePref) {
  const mode =
    pref === 'dark' ? 'dark' : pref === 'paper' ? 'paper' : pref === 'light dark' ? 'system' : 'light';
  document.documentElement.setAttribute('data-theme', mode);
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', pref === 'paper' ? 'light' : pref);
  }
  try {
    localStorage.setItem(THEME_KEY, pref);
  } catch {
    // ignore
  }
}

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [authFallbackUrl, setAuthFallbackUrl] = useState<string | null>(null);

  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);
  const [watchHistory, setWatchHistory] = useState<LastStudied[]>(readStoredHistory);
  const [lastStudied, setLastStudiedState] = useState<LastStudied | null>(
    () => readStoredHistory()[0] ?? null
  );
  const [studyPlan, setStudyPlanState] = useState<StudyPlan | null>(readStoredPlan);
  const [lessonNotes, setLessonNotes] = useState<LessonNote[]>(readStoredNotes);
  const [notifyChapterIds, setNotifyChapterIds] = useState<string[]>(readStoredNotifyIds);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [streakDays, setStreakDays] = useState<number>(0);
  const [graceDaysLeft, setGraceDaysLeft] = useState<number>(2);
  const [entitlements, setEntitlements] = useState<Entitlement[]>([]);
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);

  const [colorScheme, setColorScheme] = useState<ColorSchemePref>(readStoredScheme);
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemTheme);
  const [defaultPlaybackRate, setDefaultPlaybackRateState] =
    useState<PlaybackRatePref>(readStoredPlaybackRate);
  const [defaultVideoQuality, setDefaultVideoQualityState] =
    useState<VideoQualityPref>(readStoredVideoQuality);

  const setDefaultPlaybackRate = (rate: PlaybackRatePref) => {
    setDefaultPlaybackRateState(rate);
    try {
      localStorage.setItem(PLAYBACK_RATE_KEY, String(rate));
    } catch {
      // ignore storage restrictions
    }
  };

  const setDefaultVideoQuality = (quality: VideoQualityPref) => {
    setDefaultVideoQualityState(quality);
    try {
      localStorage.setItem(VIDEO_QUALITY_KEY, quality);
    } catch {
      // ignore storage restrictions
    }
  };

  const progressRef = useRef({
    completedLessonIds,
    lastStudied,
    streakDays,
    graceDaysLeft,
    lessonNotes,
    studyPlan,
    notifyChapterIds,
  });
  const manuallyUnmarkedRef = useRef<Set<string>>(new Set(readStoredUnmarkedIds()));
  const progressWriteQueueRef = useRef<Promise<void>>(Promise.resolve());
  progressRef.current = {
    completedLessonIds,
    lastStudied,
    streakDays,
    graceDaysLeft,
    lessonNotes,
    studyPlan,
    notifyChapterIds,
  };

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
        manuallyUnmarkedRef.current = new Set(readStoredUnmarkedIds(null));
        setCompletedLessonIds(readStoredCompletedIds(null));
        setWatchHistory(guestHistory);
        setLastStudiedState(guestHistory[0] ?? null);
        setStudyPlanState(readStoredPlan(null));
        setLessonNotes(readStoredNotes(null));
        setNotifyChapterIds(readStoredNotifyIds(null));
        setStreakDays(0);
        setGraceDaysLeft(2);
        setEntitlements([]);
        setAttempts([]);
        setProgressLoaded(true);
        return;
      }

      const uid = currentUser.uid;
      const userHistory = readStoredHistory(uid);
      manuallyUnmarkedRef.current = new Set(readStoredUnmarkedIds(uid));
      setProgressLoaded(false);
      setCompletedLessonIds(readStoredCompletedIds(uid));
      setWatchHistory(userHistory);
      setLastStudiedState(userHistory[0] ?? null);
      setStudyPlanState(readStoredPlan(uid));
      setLessonNotes(readStoredNotes(uid));
      setNotifyChapterIds(readStoredNotifyIds(uid));

      const progressPath = `study_progress/${uid}`;
      let mergedGuestOnce = false;
      unsubProgress = onSnapshot(
        doc(db, 'study_progress', uid),
        (snap) => {
          const guestCompleted = !mergedGuestOnce ? readStoredCompletedIds(null) : [];
          mergedGuestOnce = true;

          if (snap.exists()) {
            const data = snap.data();
            const remoteCompleted = Array.isArray(data.completedLessonIds) ? data.completedLessonIds : [];
            const mergedCompleted =
              guestCompleted.length > 0
                ? Array.from(new Set([...remoteCompleted, ...guestCompleted]))
                : remoteCompleted;
            setCompletedLessonIds(mergedCompleted);
            writeStoredCompletedIds(mergedCompleted, uid);
            if (guestCompleted.length > 0) {
              writeStoredCompletedIds([], null);
              if (mergedCompleted.length > remoteCompleted.length) {
                void setDoc(
                  doc(db, 'study_progress', uid),
                  {
                    ...data,
                    ownerId: uid,
                    completedLessonIds: mergedCompleted,
                    updatedAt: new Date().toISOString(),
                  },
                  { merge: true }
                ).catch((err) => {
                  console.warn('Firestore guest completion merge failed:', err);
                });
              }
            }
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
            if (Array.isArray(data.lessonNotes)) {
              const syncedNotes = sanitizeLessonNotes(data.lessonNotes);
              setLessonNotes(syncedNotes);
              writeStoredNotes(syncedNotes, uid);
            }
            if (data.studyPlan) {
              const syncedPlan = sanitizeStudyPlan(data.studyPlan);
              if (syncedPlan) {
                setStudyPlanState(syncedPlan);
                writeStoredPlan(syncedPlan, uid);
              }
            }
            if (Array.isArray(data.notifyChapterIds)) {
              const syncedNotify = sanitizeNotifyIds(data.notifyChapterIds);
              setNotifyChapterIds(syncedNotify);
              writeStoredNotifyIds(syncedNotify, uid);
            }
          } else {
            const localHistory = readStoredHistory(uid);
            const mergedCompleted = Array.from(
              new Set([...readStoredCompletedIds(uid), ...guestCompleted])
            );
            setCompletedLessonIds(mergedCompleted);
            writeStoredCompletedIds(mergedCompleted, uid);
            if (guestCompleted.length > 0) {
              writeStoredCompletedIds([], null);
              void setDoc(
                doc(db, 'study_progress', uid),
                {
                  ownerId: uid,
                  completedLessonIds: mergedCompleted,
                  streakDays: mergedCompleted.length > 0 ? 1 : 0,
                  graceDaysLeft: 2,
                  updatedAt: new Date().toISOString(),
                },
                { merge: true }
              ).catch((err) => {
                console.warn('Firestore initial guest completion merge failed:', err);
              });
            }
            setLastStudiedState(localHistory[0] ?? null);
            setStreakDays(mergedCompleted.length > 0 ? 1 : 0);
            setGraceDaysLeft(2);
          }
          setProgressLoaded(true);
        },
        (err) => {
          setProgressLoaded(true);
          handleFirestoreError(err, OperationType.GET, progressPath);
        }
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
    colorScheme === 'light dark'
      ? systemTheme
      : colorScheme === 'dark'
        ? 'dark'
        : 'light';

  const toggleTheme = () => {
    const target: 'light' | 'dark' = resolvedTheme === 'dark' ? 'light' : 'dark';
    setColorScheme(target);
    applySchemeMeta(target);
  };

  const setExplicitTheme = (pref: ColorSchemePref) => {
    setColorScheme(pref);
    applySchemeMeta(pref);
  };

  const saveProgressDoc = (
    uid: string,
    _nextCompleted: string[],
    _nextLast: LastStudied | null,
    _nextStreak: number,
    _nextGrace: number,
    _nextNotes: LessonNote[] = progressRef.current.lessonNotes,
    _nextPlan: StudyPlan | null = progressRef.current.studyPlan,
    _nextNotify: string[] = progressRef.current.notifyChapterIds
  ): Promise<void> => {
    const run = async () => {
      const snap = progressRef.current;
      const payload: Record<string, unknown> = {
        ownerId: uid,
        completedLessonIds: snap.completedLessonIds,
        streakDays: snap.streakDays,
        graceDaysLeft: snap.graceDaysLeft,
        lessonNotes: snap.lessonNotes.slice(0, MAX_LESSON_NOTES),
        notifyChapterIds: sanitizeNotifyIds(snap.notifyChapterIds),
        updatedAt: new Date().toISOString(),
      };
      if (snap.lastStudied) {
        payload.lastStudiedLessonSlug = snap.lastStudied.lesson_slug;
        payload.lastStudiedChapterSlug = snap.lastStudied.chapter_slug;
        payload.lastStudiedCode = snap.lastStudied.code;
        payload.lastStudiedTimeSec = snap.lastStudied.time_sec;
      }
      if (snap.studyPlan) {
        payload.studyPlan = snap.studyPlan;
      }
      try {
        await setDoc(doc(db, 'study_progress', uid), payload);
      } catch (err) {
        console.warn('Firestore study_progress write failed (local state preserved):', err);
      }
    };

    const queued = progressWriteQueueRef.current.then(run, run);
    progressWriteQueueRef.current = queued;
    return queued;
  };

  const saveStudyPlan = (plan: Omit<StudyPlan, 'updatedAt'>) => {
    const uid = auth.currentUser?.uid ?? null;
    const next: StudyPlan = { ...plan, updatedAt: new Date().toISOString() };
    progressRef.current.studyPlan = next;
    setStudyPlanState(next);
    writeStoredPlan(next, uid);

    if (auth.currentUser) {
      const snap = progressRef.current;
      void saveProgressDoc(
        auth.currentUser.uid,
        snap.completedLessonIds,
        snap.lastStudied,
        snap.streakDays,
        snap.graceDaysLeft,
        snap.lessonNotes,
        next,
        snap.notifyChapterIds
      );
    }
  };

  const addLessonNote = (note: Omit<LessonNote, 'id' | 'created_at'>) => {
    const trimmedText = note.text.trim();
    if (!trimmedText) return;

    const uid = auth.currentUser?.uid ?? null;
    const created: LessonNote = {
      ...note,
      text: trimmedText,
      id: `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      created_at: new Date().toISOString(),
    };

    const next = [created, ...progressRef.current.lessonNotes].slice(0, MAX_LESSON_NOTES);
    progressRef.current.lessonNotes = next;
    setLessonNotes(next);
    writeStoredNotes(next, uid);

    if (auth.currentUser) {
      const snap = progressRef.current;
      void saveProgressDoc(
        auth.currentUser.uid,
        snap.completedLessonIds,
        snap.lastStudied,
        snap.streakDays,
        snap.graceDaysLeft,
        next,
        snap.studyPlan,
        snap.notifyChapterIds
      );
    }
  };

  const deleteLessonNote = (id: string) => {
    const uid = auth.currentUser?.uid ?? null;
    const next = progressRef.current.lessonNotes.filter((n) => n.id !== id);
    progressRef.current.lessonNotes = next;
    setLessonNotes(next);
    writeStoredNotes(next, uid);

    if (auth.currentUser) {
      const snap = progressRef.current;
      void saveProgressDoc(
        auth.currentUser.uid,
        snap.completedLessonIds,
        snap.lastStudied,
        snap.streakDays,
        snap.graceDaysLeft,
        next,
        snap.studyPlan,
        snap.notifyChapterIds
      );
    }
  };

  const toggleNotifyChapter = (id: string) => {
    const trimmed = id.trim();
    if (!trimmed || trimmed.length > MAX_NOTIFY_ID_LEN) return;

    const uid = auth.currentUser?.uid ?? null;
    const prev = progressRef.current.notifyChapterIds;
    const exists = prev.includes(trimmed);
    const next = exists
      ? prev.filter((item) => item !== trimmed)
      : [trimmed, ...prev].slice(0, MAX_NOTIFY_CHAPTERS);

    progressRef.current.notifyChapterIds = next;
    setNotifyChapterIds(next);
    writeStoredNotifyIds(next, uid);

    if (auth.currentUser) {
      const snap = progressRef.current;
      void saveProgressDoc(
        auth.currentUser.uid,
        snap.completedLessonIds,
        snap.lastStudied,
        snap.streakDays,
        snap.graceDaysLeft,
        snap.lessonNotes,
        snap.studyPlan,
        next
      );
    }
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
    clearLocalStudyStorage('guest');
    progressRef.current.notifyChapterIds = [];
    setWatchHistory([]);
    setLastStudiedState(null);
    setStudyPlanState(null);
    setLessonNotes([]);
    setNotifyChapterIds([]);
    setCompletedLessonIds([]);
    await signOutFromApp();
  };

  const toggleLessonComplete = async (lessonId: string) => {
    const uid = auth.currentUser?.uid ?? null;
    const exists = progressRef.current.completedLessonIds.includes(lessonId);
    const nextCompleted = exists
      ? progressRef.current.completedLessonIds.filter((id) => id !== lessonId)
      : [...progressRef.current.completedLessonIds, lessonId];
    const nextStreak = exists ? progressRef.current.streakDays : Math.max(progressRef.current.streakDays, 1);

    if (exists) {
      manuallyUnmarkedRef.current.add(lessonId);
    } else {
      manuallyUnmarkedRef.current.delete(lessonId);
    }
    writeStoredUnmarkedIds(Array.from(manuallyUnmarkedRef.current), uid);

    progressRef.current.completedLessonIds = nextCompleted;
    progressRef.current.streakDays = nextStreak;
    setCompletedLessonIds(nextCompleted);
    writeStoredCompletedIds(nextCompleted, uid);
    setStreakDays(nextStreak);

    if (auth.currentUser) {
      await saveProgressDoc(
        auth.currentUser.uid,
        nextCompleted,
        progressRef.current.lastStudied,
        nextStreak,
        progressRef.current.graceDaysLeft,
        progressRef.current.lessonNotes,
        progressRef.current.studyPlan
      );
    }
  };

  const markLessonComplete = async (lessonId: string) => {
    if (
      !lessonId ||
      progressRef.current.completedLessonIds.includes(lessonId) ||
      manuallyUnmarkedRef.current.has(lessonId)
    ) {
      return;
    }

    const uid = auth.currentUser?.uid ?? null;
    const nextCompleted = [...progressRef.current.completedLessonIds, lessonId];
    const nextStreak = Math.max(progressRef.current.streakDays, 1);

    progressRef.current.completedLessonIds = nextCompleted;
    progressRef.current.streakDays = nextStreak;
    setCompletedLessonIds(nextCompleted);
    writeStoredCompletedIds(nextCompleted, uid);
    setStreakDays(nextStreak);

    if (auth.currentUser) {
      await saveProgressDoc(
        auth.currentUser.uid,
        nextCompleted,
        progressRef.current.lastStudied,
        nextStreak,
        progressRef.current.graceDaysLeft,
        progressRef.current.lessonNotes,
        progressRef.current.studyPlan
      );
    }
  };

  const setLastStudied = (
    entry: Omit<LastStudied, 'updated_at'>,
    options: { syncRemote?: boolean } = {}
  ) => {
    const syncRemote = options.syncRemote ?? true;
    const uid = auth.currentUser?.uid ?? null;
    const nextLast: LastStudied = { ...entry, updated_at: new Date().toISOString() };
    progressRef.current.lastStudied = nextLast;
    setLastStudiedState(nextLast);
    setWatchHistory((prev) => {
      const next = upsertHistory(prev, nextLast);
      writeStoredHistory(next, uid);
      return next;
    });

    if (syncRemote && auth.currentUser) {
      const snap = progressRef.current;
      void saveProgressDoc(
        auth.currentUser.uid,
        snap.completedLessonIds,
        nextLast,
        snap.streakDays,
        snap.graceDaysLeft,
        snap.lessonNotes,
        snap.studyPlan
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

    setAttempts((prev) =>
      [attempt, ...prev.filter((a) => a.id !== attempt.id)].sort((a, b) =>
        b.submitted_at.localeCompare(a.submitted_at)
      )
    );

    const nextStreak = Math.max(progressRef.current.streakDays, 1);
    progressRef.current.streakDays = nextStreak;
    setStreakDays(nextStreak);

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
    } catch (err) {
      console.warn('Firestore attempt write failed (local state preserved):', err);
    }

    await saveProgressDoc(
      activeUser.uid,
      progressRef.current.completedLessonIds,
      progressRef.current.lastStudied,
      nextStreak,
      progressRef.current.graceDaysLeft,
      progressRef.current.lessonNotes,
      progressRef.current.studyPlan
    );
  };

  const resetDemoState = async () => {
    const uid = auth.currentUser?.uid ?? null;
    writeStoredHistory([], uid);
    writeStoredCompletedIds([], uid);
    manuallyUnmarkedRef.current.clear();
    progressRef.current.completedLessonIds = [];
    progressRef.current.lastStudied = null;
    progressRef.current.streakDays = 0;
    progressRef.current.graceDaysLeft = 2;
    setWatchHistory([]);
    setLastStudiedState(null);
    setCompletedLessonIds([]);
    setStreakDays(0);
    setGraceDaysLeft(2);
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    await saveProgressDoc(
      activeUser.uid,
      [],
      null,
      0,
      2,
      progressRef.current.lessonNotes,
      progressRef.current.studyPlan
    );
  };

  const deleteAccountData = async () => {
    const currentUser = auth.currentUser;

    if (currentUser) {
      const uid = currentUser.uid;

      try {
        await deleteDoc(doc(db, 'study_progress', uid));
      } catch {
        // best-effort deletion
      }

      try {
        const entSnap = await getDocs(
          query(collection(db, 'entitlements'), where('ownerId', '==', uid))
        );
        await Promise.allSettled(entSnap.docs.map((d) => deleteDoc(d.ref)));
      } catch {
        // best-effort deletion
      }

      try {
        const attSnap = await getDocs(
          query(collection(db, 'attempts'), where('ownerId', '==', uid))
        );
        await Promise.allSettled(attSnap.docs.map((d) => deleteDoc(d.ref)));
      } catch {
        // best-effort deletion
      }

      clearLocalStudyStorage('all');
    } else {
      clearLocalStudyStorage('guest');
    }

    progressRef.current = {
      completedLessonIds: [],
      lastStudied: null,
      streakDays: 0,
      graceDaysLeft: 2,
      lessonNotes: [],
      studyPlan: null,
      notifyChapterIds: [],
    };
    setCompletedLessonIds([]);
    setWatchHistory([]);
    setLastStudiedState(null);
    setStudyPlanState(null);
    setLessonNotes([]);
    setNotifyChapterIds([]);
    setStreakDays(0);
    setGraceDaysLeft(2);
    setEntitlements([]);
    setAttempts([]);
    setOnboardingOpen(false);

    if (currentUser) {
      try {
        await signOutFromApp();
      } catch {
        // best-effort sign-out
      }
    }
  };

  const ch1Lessons = useMemo(() => getLessonsForChapter('ch-01'), []);
  const ch1CompletedCount = ch1Lessons.filter((l) => completedLessonIds.includes(l.id)).length;
  const weakTopics = useMemo<WeakTopic[]>(() => computeWeakTopics(attempts), [attempts]);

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
        progressLoaded,
        authFallbackUrl,
        clearAuthFallback: () => setAuthFallbackUrl(null),
        signIn,
        signOutUser,
        completedLessonIds,
        lastStudied,
        watchHistory,
        studyPlan,
        saveStudyPlan,
        lessonNotes,
        addLessonNote,
        deleteLessonNote,
        notifyChapterIds,
        toggleNotifyChapter,
        weakTopics,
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
        markLessonComplete,
        setLastStudied,
        isPackUnlocked,
        unlockPack,
        togglePackDemo,
        recordAttempt,
        resetDemoState,
        deleteAccountData,
        colorScheme,
        resolvedTheme,
        toggleTheme,
        setExplicitTheme,
        defaultPlaybackRate,
        setDefaultPlaybackRate,
        defaultVideoQuality,
        setDefaultVideoQuality,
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
