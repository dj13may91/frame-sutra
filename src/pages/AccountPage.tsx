import {
  Award,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FileText,
  Flame,
  Package,
  Play,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Unlock,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PdfViewerDialog, getDriveDownloadUrl } from '../components/PdfViewerDialog';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import {
  BADGE_DEFINITIONS,
  CHAPTERS,
  RESOURCES,
  TEST_PACKS,
  formatDuration,
  getLessonsForChapter,
  pad2,
} from '../data/seed';
import { useStudy, type ColorSchemePref } from '../state/StudyContext';
import type { Resource } from '../types/schema';

type LibraryTab = 'progress' | 'attempts' | 'packs' | 'pdfs';

function formatBoughtDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function formatAttemptDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function getProfileMonogram(displayName?: string | null, email?: string | null): string {
  const raw = (displayName || email || '').trim();
  if (!raw) return '';
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return raw.slice(0, 2).toUpperCase();
}

export function AccountPage() {
  const {
    user,
    signIn,
    signOutUser,
    completedLessonIds,
    lastStudied,
    studyPlan,
    setOnboardingOpen,
    streakDays,
    graceDaysLeft,
    entitlements,
    attempts,
    earnedBadges,
    isPackUnlocked,
    togglePackDemo,
    resetDemoState,
    colorScheme,
    setExplicitTheme,
  } = useStudy();

  const [activeTab, setActiveTab] = useState<LibraryTab>('progress');
  const [viewerResource, setViewerResource] = useState<Resource | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photoURL]);

  const freeResources = RESOURCES.filter((r) => r.access_tier === 'free');
  const monogram = user ? getProfileMonogram(user.displayName, user.email) : '';
  const firstLesson = getLessonsForChapter(CHAPTERS[0].id).find((l) => Boolean(l.youtube_video_id));

  return (
    <main className="page">
      <div className="container">
        {/* Profile Header */}
        <section
          className="surface-card paper-notebook"
          style={{
            padding: 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 24,
            marginBottom: 24,
          }}
        >
          <div style={{ flex: '1 1 360px', display: 'flex', alignItems: 'flex-start', gap: 18, flexWrap: 'wrap' }}>
            <div className="profile-avatar-frame" aria-hidden="true">
              {user?.photoURL && !avatarFailed ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Student avatar'}
                  width={68}
                  height={68}
                  className="profile-avatar-img"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                />
              ) : user && monogram ? (
                <span className="profile-avatar-monogram mono">{monogram}</span>
              ) : (
                <User size={28} color="var(--accent-primary-ink)" aria-hidden="true" />
              )}
            </div>

            <div style={{ flex: '1 1 240px', minWidth: 0 }}>
              <div className="eyebrow">Your study profile</div>
              <h1 className="page-title" style={{ marginTop: 6 }}>
                {user?.displayName ? user.displayName : 'Your study profile'}
              </h1>
              <p className="small muted" style={{ margin: '6px 0 12px', maxWidth: 540 }}>
                {user?.email
                  ? `${user.email} · Progress, test reports, and unlocked chapter packs sync automatically.`
                  : 'Sign in with Google to save your progress, test reports, purchases, and badges across devices.'}
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className="pill pill-amber tabular" style={{ fontWeight: 600 }}>
                  <Flame size={14} color="var(--express-amber)" aria-hidden="true" />
                  <span>{streakDays} day streak</span>
                  <span style={{ opacity: 0.5 }}>·</span>
                  <span className="mono" style={{ fontSize: '0.76rem' }}>
                    {graceDaysLeft} grace days left
                  </span>
                </span>

                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setOnboardingOpen(true)}
                >
                  <SlidersHorizontal size={14} aria-hidden="true" />
                  <span>
                    {studyPlan
                      ? `Class ${studyPlan.classGrade} · ${studyPlan.board} · ${studyPlan.examMonth}`
                      : 'Set class & exam goal'}
                  </span>
                </button>

                {!user && (
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => void signIn()}>
                    Sign in with Google
                  </button>
                )}
              </div>
              <p className="small muted" style={{ margin: '8px 0 0', fontSize: '0.82rem' }}>
                Grace days let you miss up to 2 days without breaking your streak.
              </p>
            </div>
          </div>

          <div style={{ width: 'min(230px, 100%)', flexShrink: 0 }}>
            <DeskAvatar
              role="librarian"
              variant="vignette"
              note="Your progress, unlocked packs & study PDFs"
            />
          </div>
        </section>

        {/* Profile Tabs */}
        <section aria-label="Study profile sections" style={{ marginBottom: 24 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 14,
            }}
          >
            <div className="segmented library-tabs" role="tablist" aria-label="Profile sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'progress'}
                onClick={() => setActiveTab('progress')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Award size={14} aria-hidden="true" />
                  <span>Progress &amp; Badges ({earnedBadges.length}/{BADGE_DEFINITIONS.length})</span>
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'attempts'}
                onClick={() => setActiveTab('attempts')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ClipboardList size={14} aria-hidden="true" />
                  <span>My tests ({attempts.length})</span>
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'packs'}
                onClick={() => setActiveTab('packs')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Package size={14} aria-hidden="true" />
                  <span>Purchases ({entitlements.length})</span>
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'pdfs'}
                onClick={() => setActiveTab('pdfs')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <FileText size={14} aria-hidden="true" />
                  <span>Free PDFs ({freeResources.length})</span>
                </span>
              </button>
            </div>
          </div>

          {/* Tab 1: Progress & Badges */}
          {activeTab === 'progress' && (
            <div role="tabpanel" style={{ display: 'grid', gap: 20 }}>
              <div className="grid-2">
                <div className="surface-card" style={{ padding: 20 }}>
                  <div className="eyebrow">Continue watching</div>
                  {lastStudied ? (
                    <>
                      <div className="mono" style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 10 }}>
                        {lastStudied.code} · {formatDuration(lastStudied.time_sec)}
                      </div>
                      <p className="small muted" style={{ margin: '6px 0 12px' }}>
                        Pick up right where you stopped.
                      </p>
                      <Link
                        to={`/watch/${lastStudied.lesson_slug}?t=${lastStudied.time_sec}`}
                        className="btn btn-sm btn-primary"
                      >
                        <Play size={13} aria-hidden="true" />
                        <span>Resume lesson</span>
                      </Link>
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: 10 }}>
                        No lessons watched yet
                      </div>
                      <p className="small muted" style={{ margin: '6px 0 12px' }}>
                        Start Chapter 1 to track where you stopped across sessions.
                      </p>
                      {firstLesson && (
                        <Link to={`/watch/${firstLesson.slug}`} className="btn btn-sm btn-primary">
                          <Play size={13} aria-hidden="true" />
                          <span>Start Chapter 1</span>
                        </Link>
                      )}
                    </>
                  )}
                </div>

                <div className="surface-card" style={{ padding: 20 }}>
                  <div className="eyebrow">Chapter progress</div>
                  <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
                    {CHAPTERS.filter((c) => c.is_published).map((ch) => {
                      const lessons = getLessonsForChapter(ch.id);
                      const done = lessons.filter((l) => completedLessonIds.includes(l.id)).length;
                      const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
                      return (
                        <div key={ch.id}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '0.88rem',
                              marginBottom: 4,
                              gap: 10,
                            }}
                          >
                            <Link to={`/chapter/${ch.slug}`} style={{ fontWeight: 600 }}>
                              Ch {pad2(ch.number)} · {ch.title}
                            </Link>
                            <span className="mono muted" style={{ flexShrink: 0 }}>
                              {done}/{lessons.length} ({pct}%)
                            </span>
                          </div>
                          <div
                            style={{
                              height: 6,
                              borderRadius: 999,
                              background: 'var(--bg-subtle)',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                background: 'var(--track-emerald)',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="surface-card" style={{ padding: 24 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 14,
                    marginBottom: 18,
                  }}
                >
                  <div>
                    <div className="eyebrow">
                      <span>
                        Badges · {earnedBadges.length}/{BADGE_DEFINITIONS.length} earned
                      </span>
                    </div>
                    <h2 className="section-title" style={{ marginTop: 4 }}>
                      Study milestones
                    </h2>
                  </div>
                  <DeskAvatar
                    role="quartermaster"
                    variant="bust"
                    size={46}
                    showLabel
                    note="Earn badges as you finish lessons & tests"
                  />
                </div>

                <div className="badge-grid">
                  {BADGE_DEFINITIONS.map((badge) => {
                    const earned = earnedBadges.includes(badge.id);
                    return (
                      <div
                        key={badge.id}
                        className={`badge-chip ${earned ? 'earned' : 'locked'}`}
                        title={badge.criteria}
                      >
                        <span className="badge-chip-icon" aria-hidden="true">
                          {earned ? <CheckCircle2 size={16} /> : <Award size={15} />}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.88rem', lineHeight: 1.25 }}>
                            {badge.title}
                          </div>
                          <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                            {badge.requirement_label}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: My Tests */}
          {activeTab === 'attempts' && (
            <div role="tabpanel" className="surface-card" style={{ padding: 22 }}>
              <div className="eyebrow" style={{ marginBottom: 4 }}>Auto-scored tests</div>
              <h2 className="section-title" style={{ marginBottom: 16 }}>
                My test attempts
              </h2>

              {attempts.length === 0 ? (
                <div className="surface-paper" style={{ padding: 20 }}>
                  <div style={{ fontWeight: 600 }}>Abhi koi test attempt nahi hai.</div>
                  <p className="small muted" style={{ margin: '6px 0 14px', maxWidth: 520 }}>
                    Once you complete a chapter test pack, your score, accuracy, test report, and rewatch timestamps
                    appear here.
                  </p>
                  <Link to="/tests" className="btn btn-sm btn-primary">
                    Browse chapter tests
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {attempts.map((att) => {
                    const accuracy = att.total > 0 ? Math.round((att.score / att.total) * 100) : 0;
                    return (
                      <div
                        key={att.id}
                        className="surface-paper"
                        style={{
                          padding: 16,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 14,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{att.pack_title}</div>
                          <div className="small muted" style={{ marginTop: 3 }}>
                            Attempted {formatAttemptDateTime(att.submitted_at)}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <span className="pill pill-emerald mono" style={{ fontWeight: 700 }}>
                            <CheckCircle2 size={13} aria-hidden="true" />
                            <span>
                              {att.score}/{att.total} ({accuracy}%)
                            </span>
                          </span>
                          <Link to={`/attempts/${att.id}`} className="btn btn-sm btn-primary">
                            View test report
                          </Link>
                          <Link to={`/tests/${att.pack_slug}/attempt`} className="btn btn-sm">
                            Retake
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Purchases */}
          {activeTab === 'packs' && (
            <div role="tabpanel" className="surface-card" style={{ padding: 22 }}>
              <div className="eyebrow" style={{ marginBottom: 4 }}>Purchases</div>
              <h2 className="section-title" style={{ marginBottom: 16 }}>
                Unlocked chapter packs
              </h2>

              {entitlements.length === 0 ? (
                <div className="surface-paper" style={{ padding: 20 }}>
                  <div style={{ fontWeight: 600 }}>No paid test packs unlocked yet.</div>
                  <p className="small muted" style={{ margin: '6px 0 14px', maxWidth: 520 }}>
                    All lesson videos and Chapter 1 Study Kit PDFs are free. Unlock a ₹79 Chapter Test Pack whenever
                    you want auto-scored tests, worked solution PDFs, and timestamped revision links.
                  </p>
                  <Link to="/tests" className="btn btn-sm btn-primary">
                    Explore test packs
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 14 }}>
                  {entitlements.map((ent) => {
                    const pack = TEST_PACKS.find((p) => p.id === ent.test_pack_id);
                    if (!pack) return null;
                    const packResources = RESOURCES.filter(
                      (r) => r.chapter_id === pack.chapter_id && r.access_tier === 'paid'
                    );

                    return (
                      <article
                        key={ent.test_pack_id}
                        className="surface-paper"
                        style={{
                          padding: 18,
                          display: 'grid',
                          gap: 14,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            flexWrap: 'wrap',
                            gap: 12,
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span className="pill pill-emerald" style={{ fontSize: '0.76rem' }}>
                                <Unlock size={12} aria-hidden="true" />
                                <span>Unlocked</span>
                              </span>
                            </div>
                            <h3 style={{ margin: '8px 0 2px', fontSize: '1.05rem', fontWeight: 700 }}>
                              {pack.title}
                            </h3>
                            <p className="small muted" style={{ margin: 0 }}>
                              {pack.question_count} questions · {pack.duration_min} min · {pack.subtitle}
                            </p>
                          </div>

                          <Link to={`/tests/${pack.slug}/attempt`} className="btn btn-sm btn-emerald">
                            <Play size={14} aria-hidden="true" />
                            <span>Start test</span>
                          </Link>
                        </div>

                        <div
                          style={{
                            paddingTop: 12,
                            borderTop: '1px solid var(--border-hairline)',
                            display: 'grid',
                            gap: 8,
                          }}
                        >
                          <div className="eyebrow">Included PDFs</div>
                          <ul
                            style={{
                              margin: 0,
                              paddingLeft: 18,
                              display: 'grid',
                              gap: 4,
                              fontSize: '0.88rem',
                              color: 'var(--ink-secondary)',
                            }}
                          >
                            {pack.included_pdfs.map((pdfLabel) => (
                              <li key={pdfLabel}>{pdfLabel}</li>
                            ))}
                          </ul>

                          {packResources.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                              {packResources.map((res) => (
                                <div key={res.id} style={{ display: 'inline-flex', gap: 6 }}>
                                  <button
                                    type="button"
                                    className="btn btn-sm"
                                    onClick={() => setViewerResource(res)}
                                  >
                                    <Eye size={13} aria-hidden="true" />
                                    <span>Preview {res.title}</span>
                                  </button>
                                  <a
                                    href={getDriveDownloadUrl(res.url)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-sm btn-ghost"
                                    aria-label={`Download ${res.title}`}
                                    title="Download PDF"
                                  >
                                    <Download size={13} aria-hidden="true" />
                                  </a>
                                </div>
                              ))}
                            </div>
                          )}

                          <details style={{ marginTop: 4 }}>
                            <summary className="small muted" style={{ cursor: 'pointer' }}>
                              Purchase details
                            </summary>
                            <div className="mono small muted" style={{ marginTop: 6 }}>
                              Purchased {formatBoughtDate(ent.granted_at)} · Ref {ent.source_order_id}
                            </div>
                          </details>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 4: Free PDFs */}
          {activeTab === 'pdfs' && (
            <div role="tabpanel" className="surface-card" style={{ padding: 22 }}>
              <div className="eyebrow" style={{ marginBottom: 4 }}>Open study kit</div>
              <h2 className="section-title" style={{ marginBottom: 16 }}>
                Free printable PDFs
              </h2>

              <div className="grid-3">
                {freeResources.map((res) => (
                  <div key={res.id} className="surface-paper pdf-resource-card">
                    <div className="pdf-resource-card-top">
                      <span className="pill pill-emerald" style={{ fontSize: '0.76rem' }}>
                        Free PDF
                      </span>
                      <a
                        href={getDriveDownloadUrl(res.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-ghost btn-sm"
                        aria-label={`Download ${res.title}`}
                        title="Direct PDF download"
                        style={{ padding: 6 }}
                      >
                        <Download size={14} aria-hidden="true" />
                      </a>
                    </div>

                    <button
                      type="button"
                      className="pdf-resource-card-trigger"
                      onClick={() => setViewerResource(res)}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{res.title}</div>
                        <div className="small muted" style={{ marginTop: 4 }}>
                          {res.subtitle}
                        </div>
                      </div>
                      <div className="pdf-resource-card-foot">
                        <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                          {res.pages_label}
                        </span>
                        <span
                          style={{
                            fontSize: '0.82rem',
                            color: 'var(--accent-primary)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontWeight: 600,
                          }}
                        >
                          <Eye size={13} aria-hidden="true" />
                          <span>Preview</span>
                        </span>
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Settings */}
        <section className="surface-paper" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <div className="eyebrow">
                <Settings size={14} aria-hidden="true" />
                <span>Settings</span>
              </div>
              <div className="small muted" style={{ marginTop: 4 }}>
                Choose your appearance theme{user ? ' or sign out of your account.' : '.'}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <div className="segmented" role="group" aria-label="Appearance theme">
                {(
                  [
                    ['light dark', 'System'],
                    ['light', 'Light'],
                    ['dark', 'Dark'],
                  ] as [ColorSchemePref, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={colorScheme === val}
                    onClick={() => setExplicitTheme(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {user && (
                <button type="button" className="btn btn-sm" onClick={() => void signOutUser()}>
                  Sign out
                </button>
              )}
            </div>
          </div>

          {import.meta.env.DEV && (
            <div
              style={{
                marginTop: 16,
                paddingTop: 14,
                borderTop: '1px dashed var(--border-strong)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <span className="small muted">Dev controls (hidden in production builds)</span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => void togglePackDemo(TEST_PACKS[0].id)}
                >
                  {isPackUnlocked(TEST_PACKS[0].id) ? 'Lock Ch 1 Pack (Dev)' : 'Unlock Ch 1 Pack (Dev)'}
                </button>
                <button type="button" className="btn btn-sm" onClick={() => void resetDemoState()}>
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>Reset Dev State</span>
                </button>
              </div>
            </div>
          )}
        </section>

        <PdfViewerDialog
          resource={viewerResource}
          onClose={() => setViewerResource(null)}
        />
      </div>
    </main>
  );
}
