import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  GripHorizontal,
  Maximize2,
  Minimize2,
  Moon,
  Play,
  ShieldCheck,
  StickyNote,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PdfViewerDialog, getDriveDownloadUrl } from '../components/PdfViewerDialog';
import {
  YouTubePlayer,
  prewarmYouTubeApi,
  type YouTubePlayerHandle,
} from '../components/YouTubePlayer';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import {
  CHAPTERS,
  LESSONS,
  RESOURCES,
  formatDuration,
  getLessonBySlug,
  getLessonsForChapter,
  pad2,
} from '../data/seed';
import { useStudy } from '../state/StudyContext';
import type { Resource } from '../types/schema';

type DetailTab = 'bookmarks' | 'notes' | 'pdfs' | 'verification';

function parseTimestampInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }
  const parts = trimmed.split(':');
  if (parts.length === 2 && /^\d+$/.test(parts[0]) && /^[0-5]?\d$/.test(parts[1])) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  if (
    parts.length === 3 &&
    /^\d+$/.test(parts[0]) &&
    /^[0-5]?\d$/.test(parts[1]) &&
    /^[0-5]?\d$/.test(parts[2])
  ) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  return null;
}

export function LessonPlayerPage() {
  const { lessonSlug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const lesson = getLessonBySlug(lessonSlug ?? '') ?? LESSONS[0];
  const chapter = CHAPTERS.find((c) => c.id === lesson.chapter_id) ?? CHAPTERS[0];
  const chapterLessons = getLessonsForChapter(chapter.id);
  const freeResources = RESOURCES.filter((r) => r.chapter_id === chapter.id && r.access_tier === 'free');

  const initialSec = Number(searchParams.get('t') ?? 0) || 0;
  const initialAutoplay = searchParams.get('autoplay') === '1';
  const [seekSec, setSeekSec] = useState<number>(initialSec);
  const [shouldAutoplay, setShouldAutoplay] = useState<boolean>(initialAutoplay);
  const [playerActive, setPlayerActive] = useState<boolean>(initialSec > 0 || initialAutoplay);
  const [playerError, setPlayerError] = useState<'error' | 'timeout' | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('bookmarks');
  const [viewerResource, setViewerResource] = useState<Resource | null>(null);

  const [noteTimeInput, setNoteTimeInput] = useState<string>(() => formatDuration(initialSec));
  const [noteText, setNoteText] = useState<string>('');
  const [noteError, setNoteError] = useState<string | null>(null);
  const [isStudyFullscreen, setIsStudyFullscreen] = useState(false);
  const [fsNoteOpen, setFsNoteOpen] = useState(false);
  const [fsNoteText, setFsNoteText] = useState('');
  const [fsNoteSec, setFsNoteSec] = useState(0);
  const [fsNoteSavedMsg, setFsNoteSavedMsg] = useState(false);
  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<string | null>(null);
  const [noteBtnPos, setNoteBtnPos] = useState<{ x: number; y: number } | null>(null);
  const [noteDrawerPos, setNoteDrawerPos] = useState<{ x: number; y: number } | null>(null);
  const noteBtnDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const noteDrawerDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const baseId = useId();
  const noteTimeInputId = `${baseId}-note-time`;
  const noteMarkSelectId = `${baseId}-note-mark`;
  const noteTextInputId = `${baseId}-note-text`;
  const tabButtonRefs = useRef<Record<DetailTab, HTMLButtonElement | null>>({
    bookmarks: null,
    notes: null,
    pdfs: null,
    verification: null,
  });
  const playerShellRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YouTubePlayerHandle | null>(null);
  const resumeAppliedForRef = useRef<string | null>(null);
  const lastRemoteSyncRef = useRef<number>(0);
  const latestTimeRef = useRef<number | null>(null);
  const dirtyRemoteRef = useRef<boolean>(false);

  const {
    user,
    authLoading,
    progressLoaded,
    signIn,
    completedLessonIds,
    watchHistory,
    toggleLessonComplete,
    markLessonComplete,
    setLastStudied,
    lessonNotes,
    addLessonNote,
    deleteLessonNote,
    resolvedTheme,
    toggleTheme,
    defaultPlaybackRate,
    defaultVideoQuality,
  } = useStudy();
  const watchHistoryRef = useRef(watchHistory);
  watchHistoryRef.current = watchHistory;
  const isDone = completedLessonIds.includes(lesson.id);

  const currentLessonNotes = useMemo(
    () =>
      lessonNotes
        .filter((n) => n.lesson_slug === lesson.slug)
        .sort((a, b) => a.time_sec - b.time_sec || b.created_at.localeCompare(a.created_at)),
    [lessonNotes, lesson.slug]
  );

  const visibleTimestamps = lesson.chapters_json;

  // Strictly derived from lessons.order_index
  const currentIdx = chapterLessons.findIndex((l) => l.id === lesson.id);
  const nextLesson =
    currentIdx >= 0 && currentIdx < chapterLessons.length - 1 ? chapterLessons[currentIdx + 1] : null;
  const hasLiveNext = Boolean(nextLesson && nextLesson.youtube_video_id);

  // Pre-warm YouTube API immediately when entering any lesson page
  useEffect(() => {
    prewarmYouTubeApi();
  }, []);

  // Track browser fullscreen state for Study Fullscreen + Floating Notes overlay
  useEffect(() => {
    const onFsChange = () => {
      const active = document.fullscreenElement === playerShellRef.current;
      setIsStudyFullscreen(active);
      if (!active) {
        setFsNoteOpen(false);
        setNoteBtnPos(null);
        setNoteDrawerPos(null);
      }
    };
    const onResize = () => {
      if (isStudyFullscreen) {
        setNoteBtnPos(null);
        setNoteDrawerPos(null);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('resize', onResize);
    };
  }, [isStudyFullscreen]);

  const handleToggleStudyFullscreen = async () => {
    const shell = playerShellRef.current;
    if (!shell) return;
    try {
      if (document.fullscreenElement === shell) {
        await document.exitFullscreen();
      } else {
        setPlayerActive(true);
        await shell.requestFullscreen();
      }
    } catch {
      // Fallback for browsers (e.g. iOS Safari) where requestFullscreen is restricted
      setIsStudyFullscreen((prev) => !prev);
    }
  };

  const handleOpenFsNote = () => {
    const liveSec = ytPlayerRef.current?.getCurrentTime();
    const captured = liveSec !== null && liveSec !== undefined ? liveSec : (latestTimeRef.current ?? seekSec);
    ytPlayerRef.current?.pauseVideo();
    setFsNoteSec(Math.max(0, Math.floor(captured)));
    setFsNoteSavedMsg(false);
    setFsNoteOpen(true);
  };

  const handleSaveFsNote = () => {
    const cleaned = fsNoteText.trim();
    if (!cleaned) return;
    addLessonNote({
      lesson_slug: lesson.slug,
      chapter_slug: chapter.slug,
      lesson_code: lesson.code,
      lesson_title: lesson.title,
      time_sec: fsNoteSec,
      text: cleaned,
    });
    setFsNoteText('');
    setFsNoteSavedMsg(true);
    window.setTimeout(() => {
      setFsNoteSavedMsg(false);
      setFsNoteOpen(false);
    }, 900);
  };

  // Reset autoplay, error, and facade whenever navigating to a different lesson
  useEffect(() => {
    const t = Number(searchParams.get('t') ?? 0) || 0;
    const auto = searchParams.get('autoplay') === '1';
    setShouldAutoplay(auto);
    setPlayerActive(t > 0 || auto);
    setPlayerError(null);
    setNoteTimeInput(formatDuration(t));
    setNoteError(null);
  }, [lesson.slug]);

  useEffect(() => {
    if (authLoading || !progressLoaded) return;

    const hasTimeParam = searchParams.has('t');
    const t = Number(searchParams.get('t') ?? 0) || 0;
    const key = hasTimeParam ? `${lesson.slug}?t=${t}` : lesson.slug;
    if (resumeAppliedForRef.current === key) return;
    resumeAppliedForRef.current = key;

    const existingEntry = watchHistoryRef.current.find((w) => w.lesson_slug === lesson.slug);
    const resumeSec = hasTimeParam ? t : (existingEntry?.time_sec ?? 0);

    setSeekSec(resumeSec);
    if (hasTimeParam && t > 0) {
      setPlayerActive(true);
    }
    setNoteTimeInput(formatDuration(resumeSec));
    setLastStudied(
      {
        lesson_slug: lesson.slug,
        chapter_slug: chapter.slug,
        code: lesson.code,
        time_sec: resumeSec,
      },
      { syncRemote: false }
    );
  }, [authLoading, progressLoaded, lesson.slug, chapter.slug, lesson.code, searchParams]);

  // Flush unsynced playback progress to Firestore when leaving the page or hiding the tab
  useEffect(() => {
    latestTimeRef.current = null;
    dirtyRemoteRef.current = false;

    const flushProgress = () => {
      if (!dirtyRemoteRef.current || latestTimeRef.current === null) return;
      dirtyRemoteRef.current = false;
      lastRemoteSyncRef.current = Date.now();
      setLastStudied(
        {
          lesson_slug: lesson.slug,
          chapter_slug: chapter.slug,
          code: lesson.code,
          time_sec: latestTimeRef.current,
        },
        { syncRemote: true }
      );
    };

    window.addEventListener('pagehide', flushProgress);
    return () => {
      window.removeEventListener('pagehide', flushProgress);
      flushProgress();
    };
  }, [lesson.slug, chapter.slug, lesson.code]);

  const jumpToTimestamp = (sec: number) => {
    const wasActive = playerActive;
    setPlayerActive(true);
    setShouldAutoplay(true);
    setSeekSec(sec);
    setNoteTimeInput(formatDuration(sec));
    if (wasActive) {
      ytPlayerRef.current?.seekTo(sec, true);
    }
    setSearchParams({ t: String(sec) }, { replace: true });
    setLastStudied({
      lesson_slug: lesson.slug,
      chapter_slug: chapter.slug,
      code: lesson.code,
      time_sec: sec,
    });
  };

  const handleCompleteAndNext = async () => {
    if (!isDone) {
      await toggleLessonComplete(lesson.id);
    }
    if (nextLesson && nextLesson.youtube_video_id) {
      navigate(`/watch/${nextLesson.slug}`);
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setNoteError('Please sign in to save notes to your account.');
      return;
    }
    const parsedSec = parseTimestampInput(noteTimeInput);
    if (parsedSec === null || parsedSec < 0) {
      setNoteError('Enter a valid time like 2:15 or 0:45.');
      return;
    }
    const trimmed = noteText.trim().slice(0, 280);
    if (!trimmed) {
      setNoteError('Write a short note before saving.');
      return;
    }

    setNoteError(null);
    addLessonNote({
      lesson_slug: lesson.slug,
      chapter_slug: chapter.slug,
      lesson_code: lesson.code,
      lesson_title: lesson.title,
      time_sec: parsedSec,
      text: trimmed,
    });
    setNoteText('');
  };

  const tabOrder: DetailTab[] = ['bookmarks', 'notes', 'pdfs', 'verification'];
  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = tabOrder.indexOf(activeTab);
    if (idx === -1) return;
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabOrder.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabOrder.length) % tabOrder.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabOrder.length - 1;
    else return;

    e.preventDefault();
    const nextTab = tabOrder[nextIdx];
    setActiveTab(nextTab);
    tabButtonRefs.current[nextTab]?.focus();
  };

  const kindLabel =
    lesson.kind === 'revision'
      ? 'One-shot revision'
      : lesson.kind === 'practice'
      ? 'Practice'
      : lesson.kind === 'short'
      ? 'PDF guide'
      : 'Concept lesson';

  const youtubeWatchUrl = lesson.youtube_video_id
    ? `https://www.youtube.com/watch?v=${lesson.youtube_video_id}${seekSec > 0 ? `&t=${seekSec}s` : ''}`
    : '';

  return (
    <main className="page" style={{ paddingTop: 24 }}>
      <div className="container">
        {/* Top breadcrumb */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <Link to={`/chapter/${chapter.slug}`} className="btn btn-sm btn-ghost">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>
              Ch {pad2(chapter.number)} · {chapter.title}
            </span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {lesson.youtube_video_id && (
              <button
                type="button"
                className="player-fs-btn"
                onClick={() => void handleToggleStudyFullscreen()}
                aria-label="Enter Study Fullscreen with floating notes"
                title="Watch fullscreen with 1-click timestamp notes"
              >
                <Maximize2 size={14} aria-hidden="true" />
                <span>Fullscreen + Notes</span>
              </button>
            )}
            <button
              type="button"
              className="player-theme-btn"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Switch to Day theme' : 'Switch to Night theme'}
            >
              {resolvedTheme === 'dark' ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
              <span>{resolvedTheme === 'dark' ? 'Day' : 'Night'}</span>
            </button>
          </div>
        </div>

        <div className="player-layout">
          {/* Left: Click-to-play 16:9 YouTube Player + Study Fullscreen Wrapper + Tabs */}
          <div>
            <div
              ref={playerShellRef}
              style={
                isStudyFullscreen
                  ? {
                      position: 'fixed',
                      inset: 0,
                      zIndex: 100,
                      background: '#090d16',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }
                  : { position: 'relative' }
              }
            >
              <div
                className="video-frame"
                style={
                  isStudyFullscreen
                    ? { width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }
                    : undefined
                }
              >
                {lesson.youtube_video_id ? (
                  playerActive ? (
                    <YouTubePlayer
                      key={lesson.youtube_video_id}
                      ref={ytPlayerRef}
                      videoId={lesson.youtube_video_id}
                      title={`${lesson.code} — ${lesson.title}`}
                      startSec={seekSec}
                      autoplay={shouldAutoplay}
                      defaultPlaybackRate={defaultPlaybackRate}
                      defaultVideoQuality={defaultVideoQuality}
                      onReady={() => setPlayerError(null)}
                      onError={(reason) => setPlayerError(reason)}
                      onProgress={(currentTime, duration) => {
                        latestTimeRef.current = currentTime;
                        const now = Date.now();
                        const shouldSyncRemote = now - lastRemoteSyncRef.current >= 60000;
                        if (shouldSyncRemote) {
                          lastRemoteSyncRef.current = now;
                          dirtyRemoteRef.current = false;
                        } else {
                          dirtyRemoteRef.current = true;
                        }
                        setLastStudied(
                          {
                            lesson_slug: lesson.slug,
                            chapter_slug: chapter.slug,
                            code: lesson.code,
                            time_sec: currentTime,
                          },
                          { syncRemote: shouldSyncRemote }
                        );
                        const totalSec = duration > 0 ? duration : lesson.duration_sec;
                        if (totalSec > 0 && currentTime / totalSec >= 0.9) {
                          void markLessonComplete(lesson.id);
                        }
                      }}
                      onPause={(currentTime) => {
                        latestTimeRef.current = currentTime;
                        dirtyRemoteRef.current = false;
                        lastRemoteSyncRef.current = Date.now();
                        setLastStudied(
                          {
                            lesson_slug: lesson.slug,
                            chapter_slug: chapter.slug,
                            code: lesson.code,
                            time_sec: currentTime,
                          },
                          { syncRemote: true }
                        );
                      }}
                      onEnded={() => {
                        latestTimeRef.current = 0;
                        dirtyRemoteRef.current = false;
                        lastRemoteSyncRef.current = Date.now();
                        setLastStudied(
                          {
                            lesson_slug: lesson.slug,
                            chapter_slug: chapter.slug,
                            code: lesson.code,
                            time_sec: 0,
                          },
                          { syncRemote: true }
                        );
                        void markLessonComplete(lesson.id);
                      }}
                    />
                  ) : (
                  <button
                    type="button"
                    className="yt-facade"
                    style={{ border: 0, borderRadius: 0 }}
                    onClick={() => {
                      setPlayerActive(true);
                      setShouldAutoplay(true);
                    }}
                    aria-label={`Play ${lesson.code}: ${lesson.title} (${formatDuration(lesson.duration_sec)})`}
                  >
                    <img
                      src={`https://i.ytimg.com/vi/${lesson.youtube_video_id}/hqdefault.jpg`}
                      alt=""
                      width={1280}
                      height={720}
                      loading="eager"
                      decoding="async"
                    />
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg, rgba(10, 14, 22, 0.28) 0%, rgba(10, 14, 22, 0.42) 45%, rgba(10, 14, 22, 0.86) 100%)',
                        pointerEvents: 'none',
                      }}
                    />
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: 'rgba(15, 23, 42, 0.84)',
                        border: '1px solid rgba(255, 255, 255, 0.22)',
                        color: '#e2e8f0',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        pointerEvents: 'none',
                      }}
                    >
                      <ShieldCheck size={13} />
                      <span>Privacy-enhanced YouTube player</span>
                    </span>
                    <span className="yt-facade-play" aria-hidden="true">
                      <Play size={24} fill="currentColor" style={{ marginLeft: 2 }} />
                    </span>
                    <span
                      className="yt-facade-badge"
                      style={{
                        right: 12,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        textAlign: 'left',
                      }}
                    >
                      <span
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          minWidth: 0,
                        }}
                      >
                        {lesson.code} · {lesson.title}
                      </span>
                      <span className="mono" style={{ flexShrink: 0, opacity: 0.92 }}>
                        {formatDuration(lesson.duration_sec)}
                      </span>
                    </span>
                  </button>
                )
              ) : (
                <div
                  style={{
                    height: '100%',
                    display: 'grid',
                    placeItems: 'center',
                    color: '#e4e8ee',
                    padding: 24,
                    textAlign: 'center',
                  }}
                >
                  <div>
                    <div className="mono">Lesson {lesson.code} · Coming soon</div>
                    <div style={{ marginTop: 8, fontWeight: 600 }}>{lesson.title}</div>
                  </div>
                </div>
              )}
              </div>

              {!isStudyFullscreen && playerActive && lesson.youtube_video_id && (
                <button
                  type="button"
                  onClick={() => void handleToggleStudyFullscreen()}
                  aria-label="Fullscreen with floating notes"
                  title="Open Study Fullscreen with floating notes"
                  style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    zIndex: 20,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 11px',
                    borderRadius: 'var(--radius-pill)',
                    background: 'rgba(15, 23, 42, 0.84)',
                    color: '#f8fafc',
                    border: '1px solid rgba(127, 163, 255, 0.65)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
                    cursor: 'pointer',
                  }}
                >
                  <Maximize2 size={13} aria-hidden="true" />
                  <span>Fullscreen + Notes</span>
                </button>
              )}

              {isStudyFullscreen && (
                <>
                  {/* Stationary top-right Exit button */}
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => void handleToggleStudyFullscreen()}
                    aria-label="Exit Study Fullscreen"
                    style={{
                      position: 'absolute',
                      top: 16,
                      right: 16,
                      zIndex: 120,
                      background: 'rgba(15, 23, 42, 0.86)',
                      color: '#f8fafc',
                      border: '1px solid rgba(255, 255, 255, 0.22)',
                    }}
                  >
                    <Minimize2 size={14} aria-hidden="true" />
                    <span>Exit</span>
                  </button>

                  {/* Draggable floating Add Note pill (move anywhere in fullscreen) */}
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    title="Click to add a note · Drag to move anywhere"
                    aria-label="Add Note (drag to move anywhere)"
                    onPointerDown={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const shellRect = playerShellRef.current?.getBoundingClientRect();
                      if (!shellRect) return;
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      noteBtnDragRef.current = {
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: rect.left - shellRect.left,
                        origY: rect.top - shellRect.top,
                        moved: false,
                      };
                    }}
                    onPointerMove={(e) => {
                      const drag = noteBtnDragRef.current;
                      const shellRect = playerShellRef.current?.getBoundingClientRect();
                      if (!drag || !shellRect) return;
                      const dx = e.clientX - drag.startX;
                      const dy = e.clientY - drag.startY;
                      if (Math.hypot(dx, dy) > 5) drag.moved = true;
                      const btnRect = e.currentTarget.getBoundingClientRect();
                      const maxX = Math.max(12, shellRect.width - btnRect.width - 12);
                      const maxY = Math.max(12, shellRect.height - btnRect.height - 12);
                      setNoteBtnPos({
                        x: Math.min(maxX, Math.max(12, drag.origX + dx)),
                        y: Math.min(maxY, Math.max(12, drag.origY + dy)),
                      });
                    }}
                    onPointerUp={() => {
                      const drag = noteBtnDragRef.current;
                      noteBtnDragRef.current = null;
                      if (drag && !drag.moved) {
                        handleOpenFsNote();
                      }
                    }}
                    onPointerCancel={() => {
                      noteBtnDragRef.current = null;
                    }}
                    onClick={(e) => {
                      // Keyboard activation (Enter / Space) triggers click with detail === 0
                      if (e.detail === 0) handleOpenFsNote();
                    }}
                    style={{
                      position: 'absolute',
                      ...(noteBtnPos
                        ? { left: noteBtnPos.x, top: noteBtnPos.y }
                        : { top: 16, right: 100 }),
                      zIndex: 125,
                      cursor: 'grab',
                      touchAction: 'none',
                      userSelect: 'none',
                      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.45)',
                    }}
                  >
                    <GripHorizontal size={13} aria-hidden="true" style={{ opacity: 0.78 }} />
                    <StickyNote size={14} aria-hidden="true" />
                    <span>Add Note</span>
                  </button>

                  {/* Draggable Floating Quick-Note Drawer over fullscreen video */}
                  {fsNoteOpen && (
                    <div
                      role="dialog"
                      aria-label="Add timestamp note in fullscreen"
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          e.stopPropagation();
                          setFsNoteOpen(false);
                        }
                      }}
                      style={{
                        position: 'absolute',
                        ...(noteDrawerPos
                          ? { left: noteDrawerPos.x, top: noteDrawerPos.y }
                          : { top: 60, right: 12 }),
                        width: 'min(360px, calc(100vw - 24px))',
                        maxHeight: 'calc(100% - 76px)',
                        overflowY: 'auto',
                        zIndex: 130,
                        padding: 16,
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-card)',
                        color: 'var(--ink-primary)',
                        border: '1px solid var(--border-strong)',
                        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.5)',
                        display: 'grid',
                        gap: 10,
                      }}
                    >
                      <div
                        title="Drag to reposition Quick Note"
                        onPointerDown={(e) => {
                          if ((e.target as HTMLElement).closest('button')) return;
                          const dialogEl = e.currentTarget.parentElement;
                          const shellRect = playerShellRef.current?.getBoundingClientRect();
                          if (!dialogEl || !shellRect) return;
                          const rect = dialogEl.getBoundingClientRect();
                          e.currentTarget.setPointerCapture?.(e.pointerId);
                          noteDrawerDragRef.current = {
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: rect.left - shellRect.left,
                            origY: rect.top - shellRect.top,
                          };
                        }}
                        onPointerMove={(e) => {
                          const drag = noteDrawerDragRef.current;
                          const dialogEl = e.currentTarget.parentElement;
                          const shellRect = playerShellRef.current?.getBoundingClientRect();
                          if (!drag || !dialogEl || !shellRect) return;
                          const rect = dialogEl.getBoundingClientRect();
                          const maxX = Math.max(12, shellRect.width - rect.width - 12);
                          const maxY = Math.max(12, shellRect.height - rect.height - 12);
                          setNoteDrawerPos({
                            x: Math.min(maxX, Math.max(12, drag.origX + (e.clientX - drag.startX))),
                            y: Math.min(maxY, Math.max(12, drag.origY + (e.clientY - drag.startY))),
                          });
                        }}
                        onPointerUp={() => {
                          noteDrawerDragRef.current = null;
                        }}
                        onPointerCancel={() => {
                          noteDrawerDragRef.current = null;
                        }}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          cursor: 'grab',
                          touchAction: 'none',
                          userSelect: 'none',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <GripHorizontal size={14} aria-hidden="true" style={{ color: 'var(--ink-muted)' }} />
                          <StickyNote size={15} color="var(--accent-primary)" aria-hidden="true" />
                          <strong style={{ fontSize: '0.9rem' }}>Quick Note</strong>
                          <span className="mono pill pill-accent" style={{ fontSize: '0.75rem' }}>
                            @ {formatDuration(fsNoteSec)}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => setFsNoteOpen(false)}
                          aria-label="Close quick note"
                          style={{ padding: 4 }}
                        >
                          <X size={15} aria-hidden="true" />
                        </button>
                      </div>

                      <textarea
                        rows={3}
                        value={fsNoteText}
                        onChange={(e) => setFsNoteText(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && fsNoteText.trim()) {
                            e.preventDefault();
                            handleSaveFsNote();
                          }
                        }}
                        placeholder="Jot down a formula, theorem, or doubt without leaving fullscreen…"
                        autoFocus
                        style={{
                          width: '100%',
                          padding: 10,
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-strong)',
                          background: 'var(--bg-paper)',
                          color: 'var(--ink-primary)',
                          fontSize: '0.88rem',
                          resize: 'vertical',
                        }}
                      />

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span className="small muted" style={{ fontSize: '0.75rem' }}>
                          {fsNoteSavedMsg
                            ? 'Saved to My Notes ✓'
                            : user
                              ? 'Synced to your account'
                              : 'Saved on this device'}
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={handleSaveFsNote}
                          disabled={!fsNoteText.trim()}
                        >
                          <Check size={14} aria-hidden="true" />
                          <span>Save Note</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {lesson.youtube_video_id && playerError && (
              <div
                role="status"
                style={{
                  marginTop: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 8,
                  fontSize: '0.8rem',
                  color: 'var(--ink-muted)',
                }}
              >
                <span>
                  {playerError === 'timeout'
                    ? 'The embedded player is taking longer than expected to load.'
                    : "The embedded player couldn't load on this network."}
                </span>
                <a
                  href={youtubeWatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    color: 'var(--accent-primary)',
                    fontWeight: 600,
                  }}
                >
                  <span>Open on YouTube</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </div>
            )}

            {/* Lesson Title & Single Primary Action */}
            <div
              style={{
                marginTop: 18,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: 14,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="pill pill-accent mono" style={{ fontSize: '0.76rem' }}>
                    {lesson.code}
                  </span>
                  <span className="mono small muted">{formatDuration(lesson.duration_sec)}</span>
                  <span className="pill" style={{ fontSize: '0.76rem' }}>
                    {kindLabel}
                  </span>
                </div>
                <h1 style={{ margin: '8px 0 4px', fontSize: '1.45rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
                  {lesson.title}
                </h1>
                <p className="small muted" style={{ margin: 0, maxWidth: 640 }}>
                  {lesson.summary}
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                {hasLiveNext && nextLesson ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => void handleCompleteAndNext()}
                  >
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>{isDone ? `Next: ${nextLesson.code}` : `Mark complete & next (${nextLesson.code})`}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`btn ${isDone ? 'btn-emerald' : 'btn-primary'}`}
                    onClick={() => void toggleLessonComplete(lesson.id)}
                  >
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>{isDone ? 'Watched' : 'Mark as watched'}</span>
                  </button>
                )}

                {isDone && hasLiveNext && (
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => void toggleLessonComplete(lesson.id)}
                  >
                    Undo watched
                  </button>
                )}

                {lesson.youtube_video_id && (
                  <a
                    href={`https://www.youtube.com/watch?v=${lesson.youtube_video_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm btn-ghost"
                  >
                    <span>Ask a doubt on YouTube</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            {/* Tabs: Timestamps | My Notes | Notes & PDFs | How this was checked */}
            <div style={{ marginTop: 22 }}>
              <div
                className="segmented"
                role="tablist"
                aria-label="Lesson details"
                onKeyDown={handleTabKeyDown}
              >
                <button
                  ref={(el) => {
                    tabButtonRefs.current.bookmarks = el;
                  }}
                  id={`${baseId}-tab-bookmarks`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'bookmarks'}
                  tabIndex={activeTab === 'bookmarks' ? 0 : -1}
                  onClick={() => setActiveTab('bookmarks')}
                >
                  Timestamps ({lesson.chapters_json.length})
                </button>
                <button
                  ref={(el) => {
                    tabButtonRefs.current.notes = el;
                  }}
                  id={`${baseId}-tab-notes`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'notes'}
                  tabIndex={activeTab === 'notes' ? 0 : -1}
                  onClick={() => setActiveTab('notes')}
                >
                  My Notes ({currentLessonNotes.length})
                </button>
                <button
                  ref={(el) => {
                    tabButtonRefs.current.pdfs = el;
                  }}
                  id={`${baseId}-tab-pdfs`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'pdfs'}
                  tabIndex={activeTab === 'pdfs' ? 0 : -1}
                  onClick={() => setActiveTab('pdfs')}
                >
                  Notes &amp; PDFs
                </button>
                <button
                  ref={(el) => {
                    tabButtonRefs.current.verification = el;
                  }}
                  id={`${baseId}-tab-verification`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'verification'}
                  tabIndex={activeTab === 'verification' ? 0 : -1}
                  onClick={() => setActiveTab('verification')}
                >
                  How this was checked
                </button>
              </div>

              <div
                className="surface-card"
                role="tabpanel"
                aria-labelledby={`${baseId}-tab-${activeTab}`}
                style={{ marginTop: 12, padding: 18 }}
              >
                {activeTab === 'bookmarks' && (
                  <div style={{ display: 'grid', gap: 10 }}>
                    <div style={{ display: 'grid', gap: 8, maxHeight: 420, overflowY: 'auto', paddingRight: 2 }}>
                      {visibleTimestamps.map((mark) => {
                        const active = seekSec === mark.time_sec;
                        return (
                          <button
                            key={`${mark.time_sec}-${mark.label}`}
                            type="button"
                            onClick={() => jumpToTimestamp(mark.time_sec)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 12,
                              padding: '10px 12px',
                              borderRadius: 10,
                              border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
                              background: active ? 'var(--accent-primary-soft)' : 'var(--bg-paper)',
                              textAlign: 'left',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <Clock size={14} color="var(--accent-primary)" aria-hidden="true" />
                              <span className="mono" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                                {formatDuration(mark.time_sec)}
                              </span>
                              <span className="small" style={{ fontWeight: 500 }}>
                                {mark.label}
                              </span>
                            </div>
                            {mark.exercise_ref && (
                              <span className="pill pill-emerald mono" style={{ fontSize: '0.72rem' }}>
                                Ex {mark.exercise_ref}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeTab === 'notes' && (
                  <div style={{ display: 'grid', gap: 16 }}>
                    {!user ? (
                      <div
                        className="surface-paper"
                        style={{
                          padding: '20px 18px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                          <StickyNote size={16} color="var(--accent-primary)" aria-hidden="true" />
                          <span>Sign in to save timestamp notes</span>
                        </div>
                        <p className="small muted" style={{ margin: 0, maxWidth: 460 }}>
                          Personal notes are saved to your Frame Sutra account so you can jump back to the exact second from any device.
                        </p>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => void signIn()}
                        >
                          <span>Sign in with Google</span>
                        </button>
                      </div>
                    ) : (
                    <form onSubmit={handleAddNote} style={{ display: 'grid', gap: 12 }}>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: 12,
                          alignItems: 'flex-end',
                        }}
                      >
                        <div style={{ display: 'grid', gap: 4 }}>
                          <label
                            htmlFor={noteTimeInputId}
                            className="small"
                            style={{ fontWeight: 600, fontSize: '0.8rem' }}
                          >
                            Timestamp (mm:ss)
                          </label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <input
                              id={noteTimeInputId}
                              type="text"
                              inputMode="numeric"
                              value={noteTimeInput}
                              onChange={(e) => {
                                setNoteTimeInput(e.target.value);
                                if (noteError) setNoteError(null);
                              }}
                              placeholder="0:00"
                              className="mono"
                              style={{
                                width: 96,
                                padding: '7px 10px',
                                borderRadius: 'var(--radius-xs)',
                                border: '1px solid var(--border-strong)',
                                background: 'var(--bg-paper)',
                                fontSize: '0.88rem',
                              }}
                            />
                            {playerActive && (
                              <button
                                type="button"
                                className="btn btn-sm btn-ghost"
                                style={{ padding: '6px 8px', fontSize: '0.78rem' }}
                                onClick={() => {
                                  const t = ytPlayerRef.current?.getCurrentTime();
                                  if (t !== null && t !== undefined) {
                                    setNoteTimeInput(formatDuration(t));
                                    if (noteError) setNoteError(null);
                                  }
                                }}
                              >
                                Use current
                              </button>
                            )}
                          </div>
                        </div>

                        {lesson.chapters_json.length > 0 && (
                          <div style={{ display: 'grid', gap: 4, flex: '1 1 220px', minWidth: 0 }}>
                            <label
                              htmlFor={noteMarkSelectId}
                              className="small"
                              style={{ fontWeight: 600, fontSize: '0.8rem' }}
                            >
                              Or pick a section mark
                            </label>
                            <select
                              id={noteMarkSelectId}
                              value=""
                              onChange={(e) => {
                                if (!e.target.value) return;
                                setNoteTimeInput(formatDuration(Number(e.target.value)));
                                if (noteError) setNoteError(null);
                              }}
                              style={{
                                width: '100%',
                                padding: '7px 10px',
                                borderRadius: 'var(--radius-xs)',
                                border: '1px solid var(--border-strong)',
                                background: 'var(--bg-paper)',
                                fontSize: '0.85rem',
                              }}
                            >
                              <option value="">Choose a timestamp from this lesson…</option>
                              {lesson.chapters_json.map((mark) => (
                                <option key={`${mark.time_sec}-${mark.label}`} value={mark.time_sec}>
                                  {formatDuration(mark.time_sec)} — {mark.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'grid', gap: 4 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <label
                            htmlFor={noteTextInputId}
                            className="small"
                            style={{ fontWeight: 600, fontSize: '0.8rem' }}
                          >
                            Personal note
                          </label>
                          <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                            {noteText.length}/280
                          </span>
                        </div>
                        <textarea
                          id={noteTextInputId}
                          rows={2}
                          maxLength={280}
                          value={noteText}
                          onChange={(e) => {
                            setNoteText(e.target.value);
                            if (noteError) setNoteError(null);
                          }}
                          placeholder="Save a formula, shortcut, or doubt to jump back to later…"
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: 'var(--radius-xs)',
                            border: '1px solid var(--border-strong)',
                            background: 'var(--bg-paper)',
                            font: 'inherit',
                            fontSize: '0.9rem',
                            resize: 'vertical',
                          }}
                        />
                      </div>

                      {noteError && (
                        <div role="alert" className="small" style={{ color: 'var(--danger)', fontWeight: 500 }}>
                          {noteError}
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <span className="small muted">
                          Saved to your account and synced across devices.
                        </span>
                        <button
                          type="submit"
                          className="btn btn-sm"
                          disabled={!noteText.trim()}
                        >
                          <StickyNote size={14} aria-hidden="true" />
                          <span>Save note</span>
                        </button>
                      </div>
                    </form>
                    )}

                    <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: 14 }}>
                      {currentLessonNotes.length > 0 ? (
                        <ul
                          style={{
                            listStyle: 'none',
                            padding: 0,
                            margin: 0,
                            display: 'grid',
                            gap: 8,
                          }}
                        >
                          {currentLessonNotes.map((note) => (
                            <li key={note.id} className="note-item">
                              <div className="note-item-body">
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    className="btn btn-sm"
                                    onClick={() => jumpToTimestamp(note.time_sec)}
                                    aria-label={`Jump to ${formatDuration(note.time_sec)} and play`}
                                    style={{ padding: '4px 9px' }}
                                  >
                                    <Clock size={12} color="var(--accent-primary)" aria-hidden="true" />
                                    <span className="mono">{formatDuration(note.time_sec)}</span>
                                  </button>
                                </div>
                                <p style={{ margin: '2px 0 0', fontSize: '0.9rem' }}>{note.text}</p>
                              </div>
                              <div className="note-item-actions">
                                {confirmDeleteNoteId === note.id ? (
                                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                    <button
                                      type="button"
                                      className="btn btn-sm"
                                      onClick={() => {
                                        deleteLessonNote(note.id);
                                        setConfirmDeleteNoteId(null);
                                      }}
                                      aria-label={`Confirm delete note at ${formatDuration(note.time_sec)}`}
                                      style={{
                                        padding: '4px 8px',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        color: '#ffffff',
                                        background: 'var(--danger)',
                                        borderColor: 'var(--danger)',
                                      }}
                                    >
                                      Delete
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-ghost"
                                      onClick={() => setConfirmDeleteNoteId(null)}
                                      style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-ghost"
                                    onClick={() => setConfirmDeleteNoteId(note.id)}
                                    aria-label={`Delete note at ${formatDuration(note.time_sec)}`}
                                    title="Delete note"
                                    style={{ padding: 6 }}
                                  >
                                    <Trash2 size={14} aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="small muted" style={{ margin: 0 }}>
                          No personal notes on {lesson.code} yet. Bookmark a timestamp above to revise fast before tests.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'pdfs' && (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {freeResources.length > 0 ? (
                      freeResources.map((res) => (
                        <div
                          key={res.id}
                          className="surface-paper"
                          style={{
                            padding: 12,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            flexWrap: 'wrap',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setViewerResource(res)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              border: 'none',
                              background: 'transparent',
                              padding: 0,
                              textAlign: 'left',
                              flex: 1,
                              minWidth: 0,
                            }}
                          >
                            <FileText size={16} color="var(--track-emerald)" style={{ flexShrink: 0 }} aria-hidden="true" />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{res.title}</div>
                              <div className="small muted">{res.subtitle}</div>
                            </div>
                          </button>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => setViewerResource(res)}
                            >
                              <Eye size={14} aria-hidden="true" />
                              <span>Preview</span>
                            </button>
                            <a
                              href={getDriveDownloadUrl(res.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm btn-ghost"
                              aria-label={`Download ${res.title}`}
                              title="Download PDF"
                              style={{ padding: 6 }}
                            >
                              <Download size={14} aria-hidden="true" />
                            </a>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="small muted">Chapter PDFs are being prepared for this chapter.</div>
                    )}
                  </div>
                )}

                {activeTab === 'verification' && (
                  <div style={{ display: 'grid', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--track-emerald)', fontWeight: 600 }}>
                      <ShieldCheck size={16} aria-hidden="true" />
                      <span>Checked against NCERT textbook</span>
                    </div>
                    <p className="small" style={{ margin: 0 }}>
                      {lesson.verified_by_note}
                    </p>
                    <p className="small muted" style={{ margin: 0 }}>
                      Edition: {chapter.edition_tag}. {chapter.diagram_note}
                    </p>
                    <div style={{ paddingTop: 10, borderTop: '1px solid var(--border-hairline)' }}>
                      <DeskAvatar role="examiner" size={38} showLabel note="Diagrams & answer keys reviewed by our team" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Always-Expanded Chapter Lesson List */}
          <aside className="surface-card player-sidebar" aria-label={`Chapter ${pad2(chapter.number)} lessons`}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                padding: '14px 16px 10px',
                borderBottom: '1px solid var(--border-hairline)',
              }}
            >
              <div style={{ minWidth: 0, textAlign: 'left' }}>
                <div className="eyebrow">Chapter {pad2(chapter.number)} lessons</div>
                <div style={{ fontWeight: 700, fontSize: '0.96rem', marginTop: 2 }}>
                  {chapterLessons.length} lessons
                </div>
              </div>
              <span className="mono small" style={{ color: 'var(--track-emerald)', fontWeight: 700 }}>
                {chapterLessons.filter((l) => completedLessonIds.includes(l.id)).length}/{chapterLessons.length} done
              </span>
            </div>

            <div className="player-lesson-list">
              {chapterLessons.map((item) => {
                const active = item.id === lesson.id;
                const done = completedLessonIds.includes(item.id);
                const upcoming = !item.youtube_video_id;

                return (
                  <Link
                    key={item.id}
                    to={upcoming ? '#' : `/watch/${item.slug}?autoplay=1`}
                    aria-current={active ? 'page' : undefined}
                    onClick={(e) => {
                      if (upcoming) e.preventDefault();
                    }}
                    className={`player-lesson-row${active ? ' is-active' : ''}${upcoming ? ' is-upcoming' : ''}`}
                  >
                    <span
                      className={`mono player-lesson-badge${done ? ' is-done' : ''}${active && !done ? ' is-active' : ''}`}
                    >
                      {done ? <Check size={13} strokeWidth={2.8} /> : item.code}
                    </span>
                    <div className="player-lesson-meta">
                      <div className="player-lesson-title">{item.title}</div>
                      <div className="mono player-lesson-duration">
                        {upcoming ? 'Coming soon' : formatDuration(item.duration_sec)}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </aside>
        </div>

        <PdfViewerDialog
          resource={viewerResource}
          onClose={() => setViewerResource(null)}
        />
      </div>
    </main>
  );
}
