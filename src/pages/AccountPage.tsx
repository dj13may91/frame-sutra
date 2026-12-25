import { ArrowUpRight, FileText, Flame, Play, RotateCcw, ShieldCheck, Unlock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import {
  BADGE_DEFINITIONS,
  CHAPTERS,
  RESOURCES,
  TEST_PACKS,
  formatDuration,
  getLessonsForChapter,
} from '../data/seed';
import { useStudy, type ColorSchemePref } from '../state/StudyContext';

export function AccountPage() {
  const {
    user,
    signIn,
    signOutUser,
    completedLessonIds,
    lastStudied,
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

  return (
    <main className="page">
      <div className="container">
        {/* Profile & Desk Header */}
        <section
          className="surface-card"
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
          <div style={{ flex: '1 1 320px' }}>
            <div className="eyebrow">Account &amp; Study-Pass Ledger</div>
            <h1 className="page-title" style={{ marginTop: 6 }}>
              {user?.displayName ? `${user.displayName}'s Study Desk` : 'Your Study Desk'}
            </h1>
            <p className="small muted" style={{ margin: '6px 0 12px', maxWidth: 520 }}>
              {user?.email
                ? `Signed in as ${user.email} · Progress and Study Passes sync automatically.`
                : 'Sign in with Google to save your lesson progress, streaks, badges, and Study Passes.'}
            </p>
            {user ? (
              <button type="button" className="btn btn-sm" onClick={() => void signOutUser()}>
                Sign out
              </button>
            ) : (
              <button type="button" className="btn btn-sm btn-primary" onClick={() => void signIn()}>
                Sign in with Google
              </button>
            )}
          </div>

          <div style={{ width: 'min(260px, 100%)', flexShrink: 0 }}>
            <DeskAvatar
              role="librarian"
              variant="vignette"
              note="Manages unlocked packs, PDFs & bookmarks"
            />
          </div>
        </section>

        {/* Progress & Forgiving Streak Row */}
        <section className="grid-3" style={{ marginBottom: 24 }}>
          <div className="surface-card" style={{ padding: 20 }}>
            <div className="eyebrow">Forgiving Streak</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 10 }}>
              <Flame size={22} color="var(--express-amber)" />
              <span className="mono" style={{ fontSize: '1.8rem', fontWeight: 700 }}>
                {streakDays} days
              </span>
            </div>
            <p className="small muted" style={{ margin: '6px 0 0' }}>
              Increments on lesson completion or test submission. <strong className="mono">{graceDaysLeft}</strong> grace
              days ready so rest days never punish you.
            </p>
          </div>

          <div className="surface-card" style={{ padding: 20 }}>
            <div className="eyebrow">Last Studied Pointer</div>
            <div className="mono" style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 10 }}>
              {lastStudied.code} · {formatDuration(lastStudied.time_sec)}
            </div>
            <p className="small muted" style={{ margin: '6px 0 12px' }}>
              Pick up right where you paused on the syllabus spine.
            </p>
            <Link
              to={`/watch/${lastStudied.lesson_slug}?t=${lastStudied.time_sec}`}
              className="btn btn-sm btn-primary"
            >
              <Play size={13} />
              <span>Resume Station</span>
            </Link>
          </div>

          <div className="surface-card" style={{ padding: 20 }}>
            <div className="eyebrow">Chapter Progress</div>
            <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
              {CHAPTERS.filter((c) => c.is_published).map((ch) => {
                const lessons = getLessonsForChapter(ch.id);
                const done = lessons.filter((l) => completedLessonIds.includes(l.id)).length;
                const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
                return (
                  <div key={ch.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
                      <Link to={`/chapter/${ch.slug}`} style={{ fontWeight: 600 }}>
                        Ch 0{ch.number}
                      </Link>
                      <span className="mono muted">
                        {done}/{lessons.length}
                      </span>
                    </div>
                    <div style={{ height: 5, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: 'var(--track-emerald)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Tactile Credential Milestone Badge Shelf */}
        <section className="surface-card" style={{ padding: 24, marginBottom: 24 }}>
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
              <div className="eyebrow">Credential Stamps · {earnedBadges.length}/{BADGE_DEFINITIONS.length} Earned</div>
              <h2 className="section-title" style={{ marginTop: 4 }}>
                Milestone Stamp Shelf
              </h2>
            </div>
            <DeskAvatar role="quartermaster" variant="bust" size={46} showLabel note="Stamps utility milestones" />
          </div>

          <div className="grid-3">
            {BADGE_DEFINITIONS.map((badge) => {
              const earned = earnedBadges.includes(badge.id);
              return (
                <div key={badge.id} className={`stamp ${earned ? 'earned' : 'locked'}`}>
                  <div>
                    <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                      {badge.serial} · {badge.requirement_label}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '1rem', marginTop: 4 }}>{badge.title}</div>
                  </div>
                  <div className="small muted">{badge.criteria}</div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Study-Pass Ledger & Quiz History */}
        <div className="grid-2" style={{ marginBottom: 24 }}>
          <section className="surface-card" style={{ padding: 22 }}>
            <div className="eyebrow" style={{ marginBottom: 6 }}>Study-Pass Ledger</div>
            <h2 className="section-title" style={{ marginBottom: 14 }}>Unlocked Packs &amp; PDF Shelf</h2>

            {entitlements.length === 0 ? (
              <div className="surface-paper" style={{ padding: 16 }}>
                <div className="small" style={{ fontWeight: 600 }}>No paid packs unlocked yet.</div>
                <p className="small muted" style={{ margin: '4px 0 10px' }}>
                  All free YouTube lessons and Chapter 1 Study Kit PDFs are open below.
                </p>
                <Link to="/tests" className="btn btn-sm btn-primary">
                  Try a Specimen Question
                </Link>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {entitlements.map((ent) => {
                  const pack = TEST_PACKS.find((p) => p.id === ent.test_pack_id);
                  if (!pack) return null;
                  return (
                    <div
                      key={ent.test_pack_id}
                      className="surface-paper"
                      style={{
                        padding: 14,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Unlock size={14} color="var(--track-emerald)" />
                          <strong style={{ fontSize: '0.92rem' }}>{pack.title}</strong>
                        </div>
                        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 3 }}>
                          Receipt {ent.source_order_id}
                        </div>
                      </div>
                      <Link to={`/tests/${pack.slug}/attempt`} className="btn btn-sm btn-emerald">
                        Open Test
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="coord-rule" style={{ margin: '18px 0' }} />

            <div className="eyebrow" style={{ marginBottom: 10 }}>Pinned Free PDFs</div>
            <div style={{ display: 'grid', gap: 8 }}>
              {RESOURCES.filter((r) => r.access_tier === 'free').map((res) => (
                <a
                  key={res.id}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-paper"
                  style={{
                    padding: '10px 12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.86rem',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
                    <FileText size={14} color="var(--accent-primary)" />
                    {res.title}
                  </span>
                  <ArrowUpRight size={14} color="var(--ink-muted)" />
                </a>
              ))}
            </div>
          </section>

          <section className="surface-card" style={{ padding: 22 }}>
            <div className="eyebrow" style={{ marginBottom: 6 }}>Auto-Scored Records</div>
            <h2 className="section-title" style={{ marginBottom: 14 }}>Quiz Attempt History</h2>

            {attempts.length === 0 ? (
              <div className="surface-paper" style={{ padding: 16 }}>
                <div className="small" style={{ fontWeight: 600 }}>No attempts submitted yet.</div>
                <p className="small muted" style={{ margin: '4px 0 0' }}>
                  Once you finish a chapter test pack, your Examiner report and missed-concept links appear here.
                </p>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {attempts.map((att) => (
                  <Link
                    key={att.id}
                    to={`/attempts/${att.id}`}
                    className="surface-paper"
                    style={{
                      padding: 14,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{att.pack_title}</div>
                      <div className="small muted">
                        {new Date(att.submitted_at).toLocaleString()}
                      </div>
                    </div>
                    <span className="pill pill-emerald mono" style={{ fontWeight: 700 }}>
                      {att.score}/{att.total}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Appearance & Prototype Demo Controls */}
        <section className="surface-paper" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <div className="eyebrow">
                <ShieldCheck size={13} />
                <span>Theme &amp; v1 Prototype Controls</span>
              </div>
              <div className="small muted" style={{ marginTop: 4 }}>
                Test locked vs. unlocked pack states or switch between Chalk-Paper, Blueprint Slate, and System theme.
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <div className="segmented" role="group" aria-label="Color scheme preference">
                {(
                  [
                    ['light dark', 'System'],
                    ['light', 'Chalk-Paper'],
                    ['dark', 'Blueprint'],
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

              <button
                type="button"
                className="btn btn-sm"
                onClick={() => togglePackDemo(TEST_PACKS[0].id)}
              >
                {isPackUnlocked(TEST_PACKS[0].id) ? 'Lock Ch 1 Pack (Demo)' : 'Unlock Ch 1 Pack (Demo)'}
              </button>

              <button type="button" className="btn btn-sm" onClick={resetDemoState}>
                <RotateCcw size={13} />
                <span>Reset Demo</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
