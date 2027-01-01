import { CHANNEL_META } from '../data/catalogSync';

/**
 * Single source of truth for Frame Sutra brand & channel metadata.
 * Hydrated from `catalog.generated.json` (synced from YouTube Data API) so
 * changing channel handle/URL/name updates the entire UI automatically,
 * and can be swapped to a dynamic backend config endpoint cleanly.
 */
export const BRAND = {
  name: CHANNEL_META.title || 'Frame Sutra',
  handle: CHANNEL_META.handle || '@framesutrastudy',
  youtubeUrl: CHANNEL_META.url || 'https://www.youtube.com/@framesutrastudy',
  tagline: 'Don’t mug it. Frame it.',
  supportEmail: 'support@framesutra.in',
  logoPath: '/brand/frame-sutra-icon.webp',
} as const;
