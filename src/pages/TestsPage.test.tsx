// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEST_PACKS } from '../data/seed';

const mockStudy = vi.hoisted(() => ({
  unlockedIds: new Set<string>(),
}));

vi.mock('../state/StudyContext', () => ({
  useStudy: () => ({
    isPackUnlocked: (id: string) => mockStudy.unlockedIds.has(id),
    unlockPack: vi.fn(),
  }),
}));

import { TestsPage } from './TestsPage';

function renderTests(path = '/tests') {
  window.history.replaceState({}, '', path);
  return render(
    <BrowserRouter>
      <Routes>
        <Route path="/tests" element={<TestsPage />} />
        <Route path="/tests/:packSlug" element={<TestsPage />} />
      </Routes>
    </BrowserRouter>
  );
}

describe('TestsPage', () => {
  afterEach(() => {
    cleanup();
    mockStudy.unlockedIds.clear();
  });

  it('renders a single price explanation strip and compact cards on /tests', () => {
    mockStudy.unlockedIds.add(TEST_PACKS[1].id);
    renderTests('/tests');

    expect(screen.getAllByText(/₹79 \/ chapter/i)).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Try free question' }).getAttribute('href')).toBe(
      `/tests/${TEST_PACKS[0].slug}`
    );
    expect(screen.getByRole('link', { name: 'Start test' }).getAttribute('href')).toBe(
      `/tests/${TEST_PACKS[1].slug}/attempt`
    );
    // SpecimenPaywall inline check button should not be repeated on the list view
    expect(screen.queryByRole('button', { name: 'Check answer' })).toBeNull();
  });

  it('renders full SpecimenPaywall and back link on /tests/:packSlug', () => {
    renderTests(`/tests/${TEST_PACKS[0].slug}`);

    expect(screen.getByRole('link', { name: /All tests/i }).getAttribute('href')).toBe('/tests');
    expect(screen.getByRole('button', { name: 'Check answer' })).not.toBeNull();
  });
});
