// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LESSONS } from '../data/seed';

const ytCallbacks = vi.hoisted(() => ({
  onReady: undefined as (() => void) | undefined,
  onError: undefined as ((reason: 'error' | 'timeout') => void) | undefined,
}));

vi.mock('../components/YouTubePlayer', async () => {
  const React = await vi.importActual<typeof import('react')>('react');
  return {
    prewarmYouTubeApi: vi.fn(),
    YouTubePlayer: React.forwardRef(function MockYouTubePlayer(
      props: { onReady?: () => void; onError?: (reason: 'error' | 'timeout') => void },
      _ref: React.Ref<unknown>
    ) {
      ytCallbacks.onReady = props.onReady;
      ytCallbacks.onError = props.onError;
      return <div data-testid="mock-yt-player" />;
    }),
  };
});

vi.mock('../state/StudyContext', () => ({
  useStudy: () => ({
    user: null,
    authLoading: false,
    progressLoaded: true,
    signIn: vi.fn(),
    completedLessonIds: [],
    watchHistory: [],
    toggleLessonComplete: vi.fn(),
    markLessonComplete: vi.fn(),
    setLastStudied: vi.fn(),
    lessonNotes: [],
    addLessonNote: vi.fn(),
    deleteLessonNote: vi.fn(),
    defaultPlaybackRate: 1.25,
    defaultVideoQuality: 'auto',
  }),
}));

import { LessonPlayerPage } from './LessonPlayerPage';

describe('LessonPlayerPage', () => {
  afterEach(() => {
    cleanup();
    ytCallbacks.onReady = undefined;
    ytCallbacks.onError = undefined;
  });

  const richLesson =
    LESSONS.find((l) => l.youtube_video_id && l.chapters_json.length > 4) ?? LESSONS[0];

  function renderLesson(search = '?t=0') {
    window.history.replaceState({}, '', `/watch/${richLesson.slug}${search}`);
    return render(
      <BrowserRouter>
        <Routes>
          <Route path="/watch/:lessonSlug" element={<LessonPlayerPage />} />
        </Routes>
      </BrowserRouter>
    );
  }

  it('always expands lesson queue and all timestamps without Show all collapse, and activates player on ?autoplay=1', () => {
    renderLesson('?autoplay=1');

    // No duplicate top Prev / Next controls
    expect(screen.queryByRole('link', { name: /^Prev / })).toBeNull();
    expect(screen.queryByRole('link', { name: /^Next / })).toBeNull();

    // Lesson queue is always expanded (no collapsed toggle)
    expect(screen.getByRole('complementary', { name: /lessons/i })).not.toBeNull();

    // All timestamps are visible immediately (5th timestamp shown, no "Show all" cap)
    expect(screen.queryByRole('button', { name: 'Show all' })).toBeNull();
    expect(screen.getByText(richLesson.chapters_json[4].label)).not.toBeNull();

    // Player is activated immediately on ?autoplay=1
    expect(screen.getByTestId('mock-yt-player')).not.toBeNull();
  });

  it('shows all timestamps on deep-linked ?t= and clears fallback error on onReady', () => {
    const fifthMark = richLesson.chapters_json[4];
    renderLesson(`?t=${fifthMark.time_sec}`);

    // 5th mark is immediately visible without expanding
    expect(screen.getByText(fifthMark.label)).not.toBeNull();

    // Fallback bar hidden until onError fires
    expect(screen.queryByText(/Open on YouTube/i)).toBeNull();

    // Emit player error -> fallback bar appears
    expect(ytCallbacks.onError).toBeDefined();
    act(() => {
      ytCallbacks.onError?.('timeout');
    });
    expect(screen.getByRole('link', { name: /Open on YouTube/i })).not.toBeNull();

    // Emit onReady -> error state clears and fallback bar disappears
    expect(ytCallbacks.onReady).toBeDefined();
    act(() => {
      ytCallbacks.onReady?.();
    });
    expect(screen.queryByText(/Open on YouTube/i)).toBeNull();
  });
});
