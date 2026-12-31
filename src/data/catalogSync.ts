import syncedCatalog from './catalog.generated.json';
import type { Chapter, Lesson, Resource } from '../types/schema';

interface SyncedChapter {
  id: string;
  course_id: string;
  slug: string;
  number: number;
  title: string;
  is_published: boolean;
}

interface SyncedLesson {
  id: string;
  chapter_id: string;
  slug: string;
  code: string;
  order_index: number;
  title: string;
  duration_sec: number;
  youtube_video_id: string;
  kind: 'lesson' | 'oneshot' | 'practice';
  chapters_json: { time_sec: number; label: string; exercise_ref?: string }[];
}

interface SyncedResource {
  id: string;
  chapter_id: string;
  title: string;
  subtitle: string;
  type: 'mindmap' | 'worksheet' | 'test_pdf' | 'solution_pdf';
  access_tier: 'free' | 'paid';
  url: string;
  pages_label: string;
}

const STATION_VARS = [
  'var(--station-1)',
  'var(--station-2)',
  'var(--station-3)',
  'var(--station-4)',
  'var(--station-5)',
  'var(--station-6)',
  'var(--station-7)',
  'var(--station-8)',
];

export const CHANNEL_META = {
  title: syncedCatalog.channel.title,
  handle: syncedCatalog.channel.handle,
  url: syncedCatalog.channel.url,
  syncedAt: syncedCatalog.synced_at,
  videoCount: syncedCatalog.channel.video_count,
};

export function mergeSyncedChapters(baseChapters: Chapter[]): Chapter[] {
  const byId = new Map<string, Chapter>();
  for (const ch of baseChapters) {
    byId.set(ch.id, { ...ch });
  }

  for (const sc of syncedCatalog.chapters as SyncedChapter[]) {
    const existing = byId.get(sc.id);
    if (existing) {
      const wasPlaceholder = !existing.is_published;
      byId.set(sc.id, {
        ...existing,
        // Replace stale unpublished placeholder metadata when a chapter goes live from YouTube
        title: wasPlaceholder ? sc.title : existing.title,
        slug: wasPlaceholder ? sc.slug : existing.slug,
        summary: wasPlaceholder
          ? `Short, single-topic Hinglish visual lessons, One-Shot revision, and free study kit PDFs for ${sc.title}.`
          : existing.summary,
        diagram_note: wasPlaceholder
          ? 'Visual step-by-step diagrams aligned with NCERT Ganita Manjari.'
          : existing.diagram_note,
        worked_solution_note: wasPlaceholder
          ? `Synced automatically from ${CHANNEL_META.handle} YouTube playlist.`
          : existing.worked_solution_note,
        edition_tag: 'NCERT Ganita Manjari · Part 1 (2026)',
        is_published: true,
      });
    } else {
      byId.set(sc.id, {
        id: sc.id,
        course_id: sc.course_id,
        slug: sc.slug,
        number: sc.number,
        title: sc.title,
        summary: `Animated Hinglish lessons, One-Shot revision, and free study kit PDFs synced live from ${CHANNEL_META.handle}.`,
        edition_tag: 'NCERT Ganita Manjari · Part 1 (2026)',
        diagram_note: 'Visual step-by-step diagrams aligned with NCERT Ganita Manjari.',
        worked_solution_note: `Synced automatically from ${CHANNEL_META.handle} YouTube playlist.`,
        is_published: sc.is_published,
      });
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) =>
      Number(b.is_published) - Number(a.is_published) ||
      a.course_id.localeCompare(b.course_id) ||
      a.number - b.number
  );
}

export function mergeSyncedLessons(
  baseLessons: Lesson[],
  syncedLessons: SyncedLesson[] = syncedCatalog.lessons as SyncedLesson[]
): Lesson[] {
  const merged: Lesson[] = baseLessons.map((l) => ({ ...l }));

  const byVideoId = new Map<string, number>();
  const byChapterCode = new Map<string, number>();
  merged.forEach((l, idx) => {
    if (l.youtube_video_id) byVideoId.set(l.youtube_video_id, idx);
    byChapterCode.set(`${l.chapter_id}::${l.code.toUpperCase()}`, idx);
  });

  for (const sl of syncedLessons) {
    const keyCode = `${sl.chapter_id}::${sl.code.toUpperCase()}`;
    const existingIdx = byVideoId.get(sl.youtube_video_id) ?? byChapterCode.get(keyCode);

    if (existingIdx !== undefined) {
      const cur = merged[existingIdx];
      const nextVideoId = sl.youtube_video_id || cur.youtube_video_id;
      merged[existingIdx] = {
        ...cur,
        youtube_video_id: nextVideoId,
        duration_sec: sl.duration_sec > 0 ? sl.duration_sec : cur.duration_sec,
        chapters_json:
          sl.chapters_json.length > cur.chapters_json.length ? sl.chapters_json : cur.chapters_json,
      };
      if (nextVideoId) byVideoId.set(nextVideoId, existingIdx);
      byChapterCode.set(keyCode, existingIdx);
    } else {
      const stationIdx = Math.max(0, sl.order_index - 1) % STATION_VARS.length;
      const newIdx =
        merged.push({
          id: sl.id,
          chapter_id: sl.chapter_id,
          slug: sl.slug,
          code: sl.code,
          order_index: sl.order_index,
          title: sl.title,
          duration_sec: sl.duration_sec,
          youtube_video_id: sl.youtube_video_id,
          kind: sl.kind === 'oneshot' ? 'revision' : sl.kind,
          station_color_var: STATION_VARS[stationIdx],
          concepts: [],
          summary: `Live Hinglish visual lesson from ${CHANNEL_META.handle}.`,
          verified_by_note: `Synced automatically from ${CHANNEL_META.handle} · Timestamps from YouTube description.`,
          chapters_json:
            sl.chapters_json.length > 0
              ? sl.chapters_json
              : [{ time_sec: 0, label: sl.title }],
        }) - 1;
      if (sl.youtube_video_id) byVideoId.set(sl.youtube_video_id, newIdx);
      byChapterCode.set(keyCode, newIdx);
    }
  }

  return merged.sort(
    (a, b) => a.chapter_id.localeCompare(b.chapter_id) || a.order_index - b.order_index
  );
}

export function mergeSyncedResources(
  baseResources: Resource[],
  syncedResources: SyncedResource[] = syncedCatalog.resources as SyncedResource[]
): Resource[] {
  // A live Google Drive folder kit supersedes all legacy hardcoded individual free PDFs for that chapter.
  // If a chapter only has individual synced file link(s), only supersede matching (chapter_id, type) entries.
  const chaptersWithFolderKit = new Set(
    syncedResources
      .filter((r) => r.url.includes('/drive/folders/'))
      .map((r) => r.chapter_id)
  );
  const syncedChapterTypes = new Set(
    syncedResources.map((r) => `${r.chapter_id}::${r.type}`)
  );

  const retained = baseResources.filter((r) => {
    if (r.access_tier === 'paid') return true;
    if (chaptersWithFolderKit.has(r.chapter_id)) return false;
    return !syncedChapterTypes.has(`${r.chapter_id}::${r.type}`);
  });

  return [...syncedResources, ...retained];
}
