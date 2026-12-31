// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mockState = vi.hoisted(() => ({
  chapters: [] as Array<{
    id: string;
    course_id: string;
    slug: string;
    number: number;
    title: string;
    summary: string;
    edition_tag: string;
    diagram_note: string;
    is_published: boolean;
  }>,
  toggleNotifyChapter: vi.fn(),
}));

vi.mock('../state/StudyContext', () => ({
  useStudy: () => ({
    completedLessonIds: [],
    isPackUnlocked: () => false,
    studyPlan: null,
    notifyChapterIds: [],
    toggleNotifyChapter: mockState.toggleNotifyChapter,
  }),
}));

vi.mock('../data/seed', async () => {
  const actual = await vi.importActual<typeof import('../data/seed')>('../data/seed');
  return {
    ...actual,
    get CHAPTERS() {
      return mockState.chapters;
    },
  };
});

import { CatalogPage } from './CatalogPage';

function renderCatalog(path = '/classes') {
  window.history.replaceState({}, '', path);
  return render(
    <BrowserRouter>
      <Routes>
        <Route path="/classes" element={<CatalogPage onOpenJump={vi.fn()} />} />
        <Route path="/:classSlug/:subjectSlug" element={<CatalogPage onOpenJump={vi.fn()} />} />
      </Routes>
    </BrowserRouter>
  );
}

describe('CatalogPage', () => {
  afterEach(() => {
    cleanup();
    mockState.chapters = [];
    mockState.toggleNotifyChapter.mockClear();
  });

  it('shows Class 10 published chapters when data has them instead of hardcoding coming soon', () => {
    mockState.chapters = [
      {
        id: 'ch-c9-1',
        course_id: 'course-c9-maths',
        slug: 'c9-ch1',
        number: 1,
        title: 'Class 9 Live Chapter',
        summary: 'Summary 9',
        edition_tag: '2026',
        diagram_note: '',
        is_published: true,
      },
      {
        id: 'ch-c10-1',
        course_id: 'course-c10-maths',
        slug: 'c10-real-numbers',
        number: 1,
        title: 'Real Numbers (Class 10)',
        summary: 'Class 10 published chapter',
        edition_tag: '2026',
        diagram_note: '',
        is_published: true,
      },
    ];

    renderCatalog();

    // No duplicate Search lessons / ⌘K button
    expect(screen.queryByText(/Search lessons/i)).toBeNull();
    expect(screen.queryByText(/⌘K/)).toBeNull();

    // Switch to Class 10 -> renders the published chapter, NOT "Coming soon"
    fireEvent.click(screen.getByRole('button', { name: 'Class 10' }));
    expect(screen.getByText('Real Numbers (Class 10)')).not.toBeNull();
    expect(screen.queryByText(/Class 10 — Coming soon/i)).toBeNull();
  });

  it('shows Coming soon state when a class has no published chapters and groups unpublished chapters', () => {
    mockState.chapters = [
      {
        id: 'ch-c9-1',
        course_id: 'course-c9-maths',
        slug: 'c9-ch1',
        number: 1,
        title: 'Published C9 Chapter',
        summary: 'Live',
        edition_tag: '2026',
        diagram_note: '',
        is_published: true,
      },
      {
        id: 'ch-c9-2',
        course_id: 'course-c9-maths',
        slug: 'c9-ch2',
        number: 2,
        title: 'Upcoming C9 Chapter',
        summary: 'Soon',
        edition_tag: '2026',
        diagram_note: '',
        is_published: false,
      },
    ];

    renderCatalog();

    expect(screen.getByText('Published C9 Chapter')).not.toBeNull();
    expect(screen.getByText('Upcoming C9 Chapter')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Notify me' }));
    expect(mockState.toggleNotifyChapter).toHaveBeenCalledWith('ch-c9-2');

    // Class 10 has no published chapters -> shows Coming soon
    fireEvent.click(screen.getByRole('button', { name: 'Class 10' }));
    expect(screen.getByText(/Class 10 Maths — Coming soon/i)).not.toBeNull();
  });
});
