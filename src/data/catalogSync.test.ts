import { describe, expect, it } from 'vitest';
import { mergeSyncedLessons, mergeSyncedResources } from './catalogSync';
import type { Resource } from '../types/schema';

describe('catalogSync', () => {
  it('deduplicates re-uploaded synced lessons sharing chapter_id and code', () => {
    const merged = mergeSyncedLessons([], [
      {
        id: 'ch03-l01',
        chapter_id: 'ch-03',
        slug: 'ch03-l01-old',
        code: 'L01',
        order_index: 1,
        title: 'Old Upload',
        duration_sec: 400,
        youtube_video_id: 'vidOld111',
        kind: 'lesson',
        chapters_json: [{ time_sec: 0, label: 'Intro' }],
      },
      {
        id: 'ch03-l01',
        chapter_id: 'ch-03',
        slug: 'ch03-l01-new',
        code: 'L01',
        order_index: 1,
        title: 'Replacement Upload',
        duration_sec: 520,
        youtube_video_id: 'vidNew222',
        kind: 'lesson',
        chapters_json: [
          { time_sec: 0, label: 'Intro' },
          { time_sec: 120, label: 'Worked Example' },
        ],
      },
    ]);

    expect(merged).toHaveLength(1);
    expect(merged[0].youtube_video_id).toBe('vidNew222');
    expect(merged[0].duration_sec).toBe(520);
    expect(merged[0].chapters_json).toHaveLength(2);
  });

  it('retains unrelated base free resources when only a single file type is synced, but supersedes all on a Drive folder kit', () => {
    const base: Resource[] = [
      {
        id: 'base-mindmap',
        chapter_id: 'ch-01',
        title: 'Mind Map',
        subtitle: 'Old',
        type: 'mindmap',
        access_tier: 'free',
        url: 'https://drive.google.com/file/d/oldMindmap/view',
        pages_label: '1p',
      },
      {
        id: 'base-worksheet',
        chapter_id: 'ch-01',
        title: 'Worksheet',
        subtitle: 'Old',
        type: 'worksheet',
        access_tier: 'free',
        url: 'https://drive.google.com/file/d/oldWorksheet/view',
        pages_label: '4p',
      },
      {
        id: 'base-paid',
        chapter_id: 'ch-01',
        title: 'Paid Solutions',
        subtitle: 'Pack',
        type: 'solution_pdf',
        access_tier: 'paid',
        url: 'https://drive.google.com/file/d/paidSol/view',
        pages_label: '12p',
      },
    ];

    // Case 1: Only a single worksheet PDF is synced -> mindmap & paid are preserved, old worksheet is replaced
    const partial = mergeSyncedResources(base, [
      {
        id: 'synced-ws',
        chapter_id: 'ch-01',
        title: 'New Worksheet',
        subtitle: 'Synced',
        type: 'worksheet',
        access_tier: 'free',
        url: 'https://drive.google.com/file/d/newWorksheet/view',
        pages_label: 'Free PDF',
      },
    ]);
    expect(partial.map((r) => r.id)).toEqual(['synced-ws', 'base-mindmap', 'base-paid']);

    // Case 2: A full Drive folder kit is synced -> replaces all legacy free individual files, preserves paid
    const folderKit = mergeSyncedResources(base, [
      {
        id: 'synced-folder',
        chapter_id: 'ch-01',
        title: 'Chapter 1 Study Kit',
        subtitle: 'Folder',
        type: 'mindmap',
        access_tier: 'free',
        url: 'https://drive.google.com/drive/folders/liveFolder123',
        pages_label: 'Live Folder',
      },
    ]);
    expect(folderKit.map((r) => r.id)).toEqual(['synced-folder', 'base-paid']);
  });
});
