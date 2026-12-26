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
    deskTitle: 'Animated Maths guide',
    outfitLabel: 'Varsha — Pine Mandarin (π pin)',
    sourceSheet: 'Varsha Character Sheet',
    sceneImage: '/cast/faculty-varsha.webp',
    accentColor: '#2E6B55',
    defaultNote: 'Animated presenter · Scripts & solutions checked by our team',
  },
  examiner: {
    name: "Varsha Ma'am",
    deskTitle: 'Animated Maths guide',
    outfitLabel: 'Varsha — Coral Yoke (√ pin)',
    sourceSheet: 'Varsha Character Sheet',
    sceneImage: '/cast/examiner-varsha.webp',
    accentColor: '#178757',
    defaultNote: 'Answer keys and diagrams checked before publishing',
  },
  librarian: {
    name: 'Study shelf',
    deskTitle: 'Notes & PDFs',
    outfitLabel: 'Presenter Sheet — Inkwell',
    sourceSheet: 'Presenter Sheet 1',
    sceneImage: '/cast/librarian-inkwell.webp',
    accentColor: '#2B7A78',
    defaultNote: 'Your unlocked packs and printable PDFs',
  },
  bursar: {
    name: 'One-time pass',
    deskTitle: 'No auto-renewal',
    outfitLabel: 'Presenter Sheet — Ledger',
    sourceSheet: 'Presenter Sheet 1',
    sceneImage: '/cast/bursar-ledger.webp',
    accentColor: '#C95E20',
    defaultNote: 'One-time purchase · No subscription',
  },
  proctor: {
    name: 'Practice desk',
    deskTitle: 'Timed test',
    outfitLabel: 'Presenter Sheet — Quill',
    sourceSheet: 'Presenter Sheet 1',
    sceneImage: '/cast/proctor-quill.webp',
    accentColor: '#4A5D82',
    defaultNote: 'Quiet test view · Keyboard shortcuts enabled',
  },
  quartermaster: {
    name: 'Progress tracker',
    deskTitle: 'Badges',
    outfitLabel: 'Presenter Sheet — Compass',
    sourceSheet: 'Presenter Sheet 1',
    sceneImage: '/cast/quartermaster-compass.webp',
    accentColor: '#6D597A',
    defaultNote: 'Earn badges as you finish lessons and tests',
  },
};
