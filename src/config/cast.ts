import type { AvatarRole } from '../types/schema';

/**
 * Editable Desk Cast Configuration
 * Single source of truth for teacher/desk clerk names, titles, artwork, and notes.
 * Swap any `name` or `sceneImage` (in /public/cast/) without touching page components.
 */
export interface CastMemberConfig {
  name: string;
  deskTitle: string;
  outfitLabel: string;
  sourceSheet: string;
  sceneImage: string;
  accentColor: string;
  defaultNote: string;
}

export const CAST_CONFIG: Record<AvatarRole, CastMemberConfig> = {
  faculty: {
    name: "Varsha Ma'am",
    deskTitle: 'Subject Faculty · Maths',
    outfitLabel: 'Varsha — Pine Mandarin (π pin)',
    sourceSheet: 'Varsha Character Sheet',
    sceneImage: '/cast/faculty-varsha.jpg',
    accentColor: '#2E6B55',
    defaultNote: 'Avatar-taught visuals · Human-verified solutions',
  },
  examiner: {
    name: "Varsha Ma'am (Examiner)",
    deskTitle: 'Examiner & Key Checker',
    outfitLabel: 'Varsha — Coral Yoke (√ pin)',
    sourceSheet: 'Varsha Character Sheet',
    sceneImage: '/cast/examiner-varsha.jpg',
    accentColor: '#178757',
    defaultNote: 'Checks diagrams, sign rules & answer keys',
  },
  librarian: {
    name: 'Meera (Inkwell)',
    deskTitle: 'Library & Shelf Keeper',
    outfitLabel: 'Presenter Sheet — Inkwell',
    sourceSheet: 'Presenter Sheet 1',
    sceneImage: '/cast/librarian-inkwell.jpg',
    accentColor: '#2B7A78',
    defaultNote: 'Manages unlocked packs, PDFs & bookmarks',
  },
  bursar: {
    name: 'Karan (Ledger)',
    deskTitle: 'Study Pass Desk · Bursar',
    outfitLabel: 'Presenter Sheet — Ledger',
    sourceSheet: 'Presenter Sheet 1',
    sceneImage: '/cast/bursar-ledger.jpg',
    accentColor: '#C95E20',
    defaultNote: 'Calm receipt · No auto-renewal',
  },
  proctor: {
    name: 'Rohan (Quill)',
    deskTitle: 'Test Desk · Proctor',
    outfitLabel: 'Presenter Sheet — Quill',
    sourceSheet: 'Presenter Sheet 1',
    sceneImage: '/cast/proctor-quill.jpg',
    accentColor: '#4A5D82',
    defaultNote: 'Quiet desk · Keyboard shortcuts enabled',
  },
  quartermaster: {
    name: 'Asha (Compass)',
    deskTitle: 'Lesson Tracker · Stamp Clerk',
    outfitLabel: 'Presenter Sheet — Compass',
    sourceSheet: 'Presenter Sheet 1',
    sceneImage: '/cast/quartermaster-compass.jpg',
    accentColor: '#6D597A',
    defaultNote: 'Stamps utility milestones',
  },
};
