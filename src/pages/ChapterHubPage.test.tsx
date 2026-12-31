// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChapterHubPage } from './ChapterHubPage';

vi.mock('../state/StudyContext', () => ({
  useStudy: () => ({
    completedLessonIds: [],
    lastStudied: null,
    isPackUnlocked: () => false,
    unlockPack: vi.fn(),
    attempts: [],
  }),
}));

function renderChapterHub(initialPath = '/chapter/orienting-yourself-coordinates') {
  window.history.replaceState({}, '', initialPath);
  return render(
    <BrowserRouter>
      <Routes>
        <Route path="/chapter/:slug" element={<ChapterHubPage />} />
      </Routes>
    </BrowserRouter>
  );
}

describe('ChapterHubPage tabs', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/chapter/orienting-yourself-coordinates');
  });

  afterEach(() => {
    cleanup();
  });

  it('wires accessible tab/tabpanel relationships and roving tabIndex', () => {
    renderChapterHub();

    const tabs = [
      { label: 'Lessons', panelId: 'chapter-panel-lessons', tabId: 'chapter-tab-lessons', selected: true },
      { label: 'Mind Map', panelId: 'chapter-panel-mindmap', tabId: 'chapter-tab-mindmap', selected: false },
      { label: 'Notes', panelId: 'chapter-panel-notes', tabId: 'chapter-tab-notes', selected: false },
      { label: 'Test', panelId: 'chapter-panel-test', tabId: 'chapter-tab-test', selected: false },
    ];

    for (const { label, panelId, tabId, selected } of tabs) {
      const tab = screen.getByRole('tab', { name: label });
      expect(tab.id).toBe(tabId);
      expect(tab.getAttribute('aria-selected')).toBe(String(selected));
      expect(tab.getAttribute('aria-controls')).toBe(panelId);
      expect(tab.tabIndex).toBe(selected ? 0 : -1);

      const panel = document.getElementById(panelId);
      expect(panel).not.toBeNull();
      expect(panel?.getAttribute('role')).toBe('tabpanel');
      expect(panel?.getAttribute('aria-labelledby')).toBe(tabId);
      expect(panel?.hidden).toBe(!selected);
      expect(panel?.tabIndex).toBe(selected ? 0 : -1);
    }
  });

  it('supports keyboard navigation (ArrowRight, ArrowLeft, Home, End) and moves focus', () => {
    renderChapterHub();

    const lessonsTab = screen.getByRole('tab', { name: 'Lessons' });
    const mindMapTab = screen.getByRole('tab', { name: 'Mind Map' });
    const notesTab = screen.getByRole('tab', { name: 'Notes' });
    const testTab = screen.getByRole('tab', { name: 'Test' });

    lessonsTab.focus();
    fireEvent.keyDown(lessonsTab, { key: 'ArrowRight' });
    expect(mindMapTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(mindMapTab);
    expect(window.location.search).toBe('?tab=mindmap');

    fireEvent.keyDown(mindMapTab, { key: 'End' });
    expect(testTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(testTab);
    expect(window.location.search).toBe('?tab=test');

    fireEvent.keyDown(testTab, { key: 'ArrowLeft' });
    expect(notesTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(notesTab);
    expect(window.location.search).toBe('?tab=notes');

    fireEvent.keyDown(notesTab, { key: 'Home' });
    expect(lessonsTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(lessonsTab);
    expect(window.location.search).toBe('');
  });

  it('supports Back and Forward browser history across tab changes without duplicate entries', async () => {
    renderChapterHub();
    const startLength = window.history.length;

    const lessonsTab = screen.getByRole('tab', { name: 'Lessons' });
    const notesTab = screen.getByRole('tab', { name: 'Notes' });
    const testTab = screen.getByRole('tab', { name: 'Test' });

    // Clicking already-active tab should not push a duplicate entry
    fireEvent.click(lessonsTab);
    expect(window.history.length).toBe(startLength);

    fireEvent.click(notesTab);
    expect(window.location.search).toBe('?tab=notes');
    expect(window.history.length).toBe(startLength + 1);

    fireEvent.click(testTab);
    expect(window.location.search).toBe('?tab=test');
    expect(window.history.length).toBe(startLength + 2);

    // Back -> Notes
    await act(async () => {
      window.history.back();
      await new Promise((resolve) => setTimeout(resolve, 25));
    });
    expect(window.location.search).toBe('?tab=notes');
    expect(notesTab.getAttribute('aria-selected')).toBe('true');

    // Back -> Lessons
    await act(async () => {
      window.history.back();
      await new Promise((resolve) => setTimeout(resolve, 25));
    });
    expect(window.location.search).toBe('');
    expect(lessonsTab.getAttribute('aria-selected')).toBe('true');

    // Forward -> Notes
    await act(async () => {
      window.history.forward();
      await new Promise((resolve) => setTimeout(resolve, 25));
    });
    expect(window.location.search).toBe('?tab=notes');
    expect(notesTab.getAttribute('aria-selected')).toBe('true');
  });

  it('preserves SpecimenPaywall state in the Test tab when switching away and back', () => {
    renderChapterHub('/chapter/orienting-yourself-coordinates?tab=test');

    const testPanel = document.getElementById('chapter-panel-test')!;
    const checkBtn = screen.getByRole('button', { name: 'Check answer' });
    expect((checkBtn as HTMLButtonElement).disabled).toBe(true);

    // Pick option A inside the Test panel and check answer
    const optionButtons = Array.from(testPanel.querySelectorAll('button')).filter((btn) =>
      btn.textContent?.trim().startsWith('A')
    );
    expect(optionButtons.length).toBeGreaterThan(0);
    fireEvent.click(optionButtons[0]);
    expect((checkBtn as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(checkBtn);

    // Feedback should appear after checking
    const feedback = testPanel.textContent ?? '';
    expect(feedback).toMatch(/Correct!|Not quite/);

    // Switch to Lessons, then Notes, then back to Test
    fireEvent.click(screen.getByRole('tab', { name: 'Lessons' }));
    expect(testPanel.hidden).toBe(true);

    fireEvent.click(screen.getByRole('tab', { name: 'Notes' }));
    expect(testPanel.hidden).toBe(true);

    fireEvent.click(screen.getByRole('tab', { name: 'Test' }));
    expect(testPanel.hidden).toBe(false);

    // Checked answer state is still present
    expect(testPanel.textContent).toMatch(/Correct!|Not quite/);
    expect((screen.getByRole('button', { name: 'Check answer' }) as HTMLButtonElement).disabled).toBe(false);
  });
});
