// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockStudy = vi.hoisted(() => ({
  user: null as null | { uid: string; displayName: string; email: string; photoURL: null },
  watchHistory: [] as Array<{ lesson_slug: string; chapter_slug: string; code: string; time_sec: number; updated_at: string }>,
  lessonNotes: [] as Array<{ id: string; lesson_slug: string; chapter_slug: string; lesson_code: string; lesson_title: string; time_sec: number; text: string; created_at: string }>,
  completedLessonIds: [] as string[],
  attempts: [] as unknown[],
  streakDays: 0,
  earnedBadges: [] as string[],
  weakTopics: [] as unknown[],
}));

vi.mock('../state/StudyContext', () => ({
  useStudy: () => ({
    user: mockStudy.user,
    signIn: vi.fn(),
    signOutUser: vi.fn(),
    completedLessonIds: mockStudy.completedLessonIds,
    watchHistory: mockStudy.watchHistory,
    lastStudied: null,
    studyPlan: null,
    lessonNotes: mockStudy.lessonNotes,
    deleteLessonNote: vi.fn(),
    weakTopics: mockStudy.weakTopics,
    setOnboardingOpen: vi.fn(),
    streakDays: mockStudy.streakDays,
    graceDaysLeft: 2,
    entitlements: [],
    attempts: mockStudy.attempts,
    earnedBadges: mockStudy.earnedBadges,
    isPackUnlocked: () => false,
    togglePackDemo: vi.fn(),
    resetDemoState: vi.fn(),
    deleteAccountData: vi.fn(),
    colorScheme: 'light',
    setExplicitTheme: vi.fn(),
  }),
}));

import { AccountPage } from './AccountPage';

function renderAccount(path = '/account') {
  window.history.replaceState({}, '', path);
  return render(
    <BrowserRouter>
      <AccountPage />
    </BrowserRouter>
  );
}

describe('AccountPage', () => {
  beforeEach(() => {
    mockStudy.user = null;
    mockStudy.watchHistory = [];
    mockStudy.lessonNotes = [];
    mockStudy.completedLessonIds = [];
    mockStudy.attempts = [];
    mockStudy.streakDays = 0;
    mockStudy.earnedBadges = [];
    mockStudy.weakTopics = [];
  });

  afterEach(() => {
    cleanup();
  });

  it('shows Guest Preview Bento UI with non-blocking Google sync banner when signed out with no local data', () => {
    renderAccount('/account');

    expect(screen.getByText(/Guest Mode — Saved locally on this device/i)).not.toBeNull();
    expect(screen.getByRole('button', { name: /Sign in with Google \(Optional\)/i })).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Start Ch 01' })).not.toBeNull();
    expect(screen.getByRole('tablist')).not.toBeNull();
    expect(screen.queryByText(/grace days/i)).toBeNull();
    expect(screen.queryByText(/Badges/i)).toBeNull();
  });

  it('preserves local guest notes/progress with fixed 3 tabs and hides empty streak/badges/report', () => {
    mockStudy.lessonNotes = [
      {
        id: 'n1',
        lesson_slug: 'ch01-l01-origin-axes',
        chapter_slug: 'orienting-yourself-coordinates',
        lesson_code: 'L01',
        lesson_title: 'Origin and Axes',
        time_sec: 45,
        text: 'Remember origin is (0, 0)',
        created_at: '2026-12-27T10:00:00.000Z',
      },
    ];

    renderAccount('/account?tab=notes');

    // Fixed 3 tabs: Progress, Tests, Settings
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent?.trim())).toEqual(['Progress', 'Tests', 'Settings']);
    // Legacy ?tab=notes maps to Progress
    expect(screen.getByRole('tab', { name: 'Progress' }).getAttribute('aria-selected')).toBe('true');

    // Collapsible My Notes (1) inside Progress
    const summary = screen.getByText('My Notes (1)');
    expect(summary).not.toBeNull();
    fireEvent.click(summary);
    expect(screen.getByText('Remember origin is (0, 0)')).not.toBeNull();

    // Empty streak/grace/badges/parent report remain hidden
    expect(screen.queryByText(/day streak/i)).toBeNull();
    expect(screen.queryByText(/Badges/i)).toBeNull();
    expect(screen.queryByText(/weekly parent report/i)).toBeNull();
  });

  it('maps legacy ?tab=packs to the Tests tab', () => {
    mockStudy.user = { uid: 'u1', displayName: 'Test Student', email: 't@example.com', photoURL: null };
    renderAccount('/account?tab=packs');

    expect(screen.getByRole('tab', { name: 'Tests' }).getAttribute('aria-selected')).toBe('true');
  });
});
