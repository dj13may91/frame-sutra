// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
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

  it('collapses lesson queue, removes duplicate top Prev/Next, and caps timestamps at 4 with Show all', () => {
    renderLesson('?t=0');

    // No duplicate top Prev / Next controls
    expect(screen.queryByRole('link', { name: /^Prev / })).toBeNull();
    expect(screen.queryByRole('link', { name: /^Next / })).toBeNull();

    // Queue starts collapsed
    const queueToggle = screen.getByRole('button', { name: /lessons/i });
    expect(queueToggle.getAttribute('aria-expanded')).toBe('false');

    // Timestamps tab is visible by default, capped at 4 + "Show all"
    const showAllBtn = screen.getByRole('button', { name: 'Show all' });
    expect(showAllBtn.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText(richLesson.chapters_json[4].label)).toBeNull();

    fireEvent.click(showAllBtn);
    expect(screen.getByText(richLesson.chapters_json[4].label)).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Show fewer' })).not.toBeNull();
  });

  it('keeps active timestamp visible when collapsed, and clears fallback error on onReady', () => {
    const fifthMark = richLesson.chapters_json[4];
    renderLesson(`?t=${fifthMark.time_sec}`);

    // Active 5th mark stays visible even though list is collapsed to first 4 + active
    expect(screen.getByText(fifthMark.label)).not.toBeNull();

    // Fallback bar hidden until onError fires
    expect(screen.queryByText(/Open on YouTube/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Show all' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show fewer' }));
    expect(screen.getByText(fifthMark.label)).not.toBeNull();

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
    expect(screen.queryByRole('link', { name: /Open on YouTube/i })).toBeNull();
  });
});
