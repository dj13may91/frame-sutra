import { CAST_CONFIG } from '../../config/cast';
import type { AvatarRole } from '../../types/schema';

export type AvatarVariant = 'bust' | 'vignette';

interface DeskAvatarProps {
  role: AvatarRole;
  variant?: AvatarVariant;
  size?: number;
  showLabel?: boolean;
  note?: string;
  className?: string;
  priority?: boolean;
}

export function DeskAvatar({
  role,
  variant = 'bust',
  size = 46,
  showLabel = false,
  note,
  className = '',
  priority = false,
}: DeskAvatarProps) {
  const meta = CAST_CONFIG[role];
  const caption = note ?? meta.defaultNote;

  if (variant === 'vignette') {
    return (
      <figure
        className={`cast-vignette ${className}`.trim()}
        style={{ ['--cast-accent' as string]: meta.accentColor }}
      >
        <div className="cast-vignette-frame">
          <img
            src={meta.sceneImage}
            alt={`${meta.name} — ${meta.deskTitle}`}
            width={720}
            height={540}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding={priority ? undefined : 'async'}
            className="cast-vignette-img"
          />
        </div>
        <figcaption className="cast-vignette-caption">
          <div className="cast-vignette-head">
            <span className="cast-vignette-name">{meta.name}</span>
            <span className="cast-vignette-role">{meta.deskTitle}</span>
          </div>
          {caption && <p className="cast-vignette-note">{caption}</p>}
        </figcaption>
      </figure>
    );
  }

  return (
    <div
      className={`cast-bust ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 12,
        ['--cast-accent' as string]: meta.accentColor,
      }}
    >
      <div
        className="cast-bust-thumb"
        style={{
          width: size,
          height: size,
          borderRadius: 12,
          border: '1px solid var(--border-strong)',
          overflow: 'hidden',
          flexShrink: 0,
          background: 'var(--bg-subtle)',
          boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.08)',
        }}
      >
        <img
          src={meta.sceneImage}
          alt={showLabel ? '' : `${meta.name} — ${meta.deskTitle}`}
          aria-hidden={showLabel ? true : undefined}
          width={size}
          height={size}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding={priority ? undefined : 'async'}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center 22%',
            display: 'block',
          }}
        />
      </div>
      {showLabel && (
        <div style={{ lineHeight: 1.35, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--ink-primary)' }}>
              {meta.name}
            </span>
            <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', fontWeight: 500 }}>
              · {meta.deskTitle}
            </span>
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
            {caption}
          </div>
        </div>
      )}
    </div>
  );
}
