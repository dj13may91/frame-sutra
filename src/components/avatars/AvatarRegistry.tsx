import type { AvatarRole } from '../../types/schema';

/**
 * Department & Desk Cast — Asset-Swap Registry
 * Guardrail: max 1–2 small seated-bust avatars per screen.
 * To swap in custom illustrated portraits later, populate `customSrc` for any role.
 */
export interface AvatarMeta {
  role: AvatarRole;
  name: string;
  deskTitle: string;
  shirtColor: string;
  accentColor: string;
  bgTint: string;
  propLabel: string;
  customSrc?: string; // Drop in '/avatars/faculty.png' later without touching components
}

export const AVATAR_REGISTRY: Record<AvatarRole, AvatarMeta> = {
  faculty: {
    role: 'faculty',
    name: 'Prof. Aarav',
    deskTitle: 'Subject Faculty · Maths',
    shirtColor: '#506CE2',
    accentColor: '#1E293B',
    bgTint: 'rgba(80, 108, 226, 0.12)',
    propLabel: 'Set-square',
  },
  librarian: {
    role: 'librarian',
    name: 'Meera',
    deskTitle: 'Library & Shelf Keeper',
    shirtColor: '#2B7A78',
    accentColor: '#1E293B',
    bgTint: 'rgba(43, 122, 120, 0.13)',
    propLabel: 'Index card',
  },
  bursar: {
    role: 'bursar',
    name: 'Karan',
    deskTitle: 'Study Pass Desk · Bursar',
    shirtColor: '#C95E20',
    accentColor: '#1E293B',
    bgTint: 'rgba(201, 94, 32, 0.12)',
    propLabel: 'Receipt ledger',
  },
  proctor: {
    role: 'proctor',
    name: 'Nisha',
    deskTitle: 'Test Desk · Proctor',
    shirtColor: '#4A5D82',
    accentColor: '#1E293B',
    bgTint: 'rgba(74, 93, 130, 0.13)',
    propLabel: 'Timer',
  },
  examiner: {
    role: 'examiner',
    name: 'Dr. Sen',
    deskTitle: 'Examiner & Checker',
    shirtColor: '#178757',
    accentColor: '#1E293B',
    bgTint: 'rgba(23, 135, 87, 0.13)',
    propLabel: 'Verification stamp',
  },
  quartermaster: {
    role: 'quartermaster',
    name: 'Kabir',
    deskTitle: 'Quartermaster · Badge Clerk',
    shirtColor: '#6D597A',
    accentColor: '#1E293B',
    bgTint: 'rgba(109, 89, 122, 0.14)',
    propLabel: 'Stamp press',
  },
};

interface DeskAvatarProps {
  role: AvatarRole;
  size?: number;
  showLabel?: boolean;
  note?: string;
}

export function DeskAvatar({ role, size = 46, showLabel = false, note }: DeskAvatarProps) {
  const meta = AVATAR_REGISTRY[role];

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
      <div
        aria-hidden="true"
        style={{
          width: size,
          height: size,
          borderRadius: 12,
          background: meta.bgTint,
          border: '1px solid var(--border-hairline)',
          overflow: 'hidden',
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {meta.customSrc ? (
          <img
            src={meta.customSrc}
            alt={meta.deskTitle}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <svg
            viewBox="0 0 64 64"
            width={size}
            height={size}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Seated editorial bust */}
            <path
              d="M12 64C12 50.5 20.5 43 32 43C43.5 43 52 50.5 52 64H12Z"
              fill={meta.shirtColor}
              stroke="#181822"
              strokeWidth="2.4"
            />
            {/* Collar */}
            <path
              d="M25 43L32 51L39 43"
              fill="#FAF9F6"
              stroke="#181822"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Neck */}
            <rect
              x="28"
              y="35"
              width="8"
              height="9"
              rx="3"
              fill="#F1C9A5"
              stroke="#181822"
              strokeWidth="2.2"
            />
            {/* Head */}
            <circle
              cx="32"
              cy="25"
              r="11.5"
              fill="#F5D3B3"
              stroke="#181822"
              strokeWidth="2.4"
            />
            {/* Hair silhouette per role */}
            {role === 'librarian' || role === 'proctor' ? (
              <path
                d="M20 26C20 16 25 12 32 12C39 12 44 16 44 26C42 20 38 18 32 18C26 18 22 20 20 26Z"
                fill="#1E2430"
                stroke="#181822"
                strokeWidth="2"
              />
            ) : (
              <path
                d="M21 23C21 15.5 26 12 32.5 12C39 12 43 16 43 22C39 18.5 27 18.5 21 23Z"
                fill="#1E2430"
                stroke="#181822"
                strokeWidth="2"
              />
            )}
            {/* Glasses for Examiner & Librarian */}
            {(role === 'examiner' || role === 'librarian') && (
              <>
                <rect x="24" y="23" width="6.5" height="4.5" rx="1.5" stroke="#181822" strokeWidth="1.8" />
                <rect x="33.5" y="23" width="6.5" height="4.5" rx="1.5" stroke="#181822" strokeWidth="1.8" />
                <line x1="30.5" y1="25" x2="33.5" y2="25" stroke="#181822" strokeWidth="1.8" />
              </>
            )}
            {/* Calm eyes & smile */}
            <circle cx="27.5" cy="25.2" r="1.2" fill="#181822" />
            <circle cx="36.5" cy="25.2" r="1.2" fill="#181822" />
            <path
              d="M28.5 30.2C30.2 31.6 33.8 31.6 35.5 30.2"
              stroke="#181822"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {/* Desk edge */}
            <line x1="6" y1="62.5" x2="58" y2="62.5" stroke="#181822" strokeWidth="2.4" />
          </svg>
        )}
      </div>
      {showLabel && (
        <div style={{ lineHeight: 1.3 }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{meta.deskTitle}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
            {note ?? `${meta.name} · ${meta.propLabel}`}
          </div>
        </div>
      )}
    </div>
  );
}
