import { BookOpen, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import { BRAND } from '../config/brand';

export function TrustPage() {
  const { pathname } = useLocation();
  const { doc } = useParams();

  const mode = pathname.startsWith('/legal')
    ? 'legal'
    : pathname === '/about'
    ? 'about'
    : 'methodology';

  return (
    <main className="page">
      <div className="container">
        <div className="eyebrow">
          <ShieldCheck size={14} color="var(--track-emerald)" aria-hidden="true" />
          <span>{BRAND.name} · About &amp; Trust</span>
        </div>

        <h1 className="page-title" style={{ marginTop: 8 }}>
          {mode === 'about'
            ? `About ${BRAND.name} (${BRAND.handle})`
            : mode === 'legal'
            ? doc === 'privacy'
              ? 'Privacy & safety for students'
              : 'Terms, refunds & privacy'
            : 'How we write and check every lesson'}
        </h1>

        <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          <Link to="/about" className={`btn btn-sm ${mode === 'about' ? 'btn-primary' : ''}`}>
            About &amp; team
          </Link>
          <Link to="/methodology" className={`btn btn-sm ${mode === 'methodology' ? 'btn-primary' : ''}`}>
            How we check
          </Link>
          <Link to="/legal/terms" className={`btn btn-sm ${mode === 'legal' && doc !== 'privacy' ? 'btn-primary' : ''}`}>
            Refunds &amp; terms
          </Link>
          <Link to="/legal/privacy" className={`btn btn-sm ${mode === 'legal' && doc === 'privacy' ? 'btn-primary' : ''}`}>
            Privacy
          </Link>
        </div>

        <div className="coord-rule" />

        {mode === 'about' && (
          <div style={{ display: 'grid', gap: 18 }}>
            <section className="surface-card" style={{ padding: 24, display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <BookOpen size={18} color="var(--accent-primary)" aria-hidden="true" />
                <strong>Built for CBSE Class 9–10 students in Hinglish</strong>
              </div>
              <p className="small muted" style={{ margin: 0 }}>
                {BRAND.name} organises all free lessons from{' '}
                <a href={BRAND.youtubeUrl} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700 }}>
                  {BRAND.handle}
                </a>{' '}
                alongside printable Mind Maps, Worksheets, and auto-scored chapter tests—so students spend time
                learning, not hunting through noisy playlists.
              </p>
              <p className="small" style={{ margin: 0 }}>
                <strong>Honest note on presenters:</strong> Lessons are presented by animated guides (like Varsha
                Ma&apos;am for Maths) so visuals stay calm and distraction-free. Every script, diagram, solution, and
                test question is written and checked by our team.
              </p>
            </section>

            {/* Who makes Frame Sutra (placeholder details easy to swap later) */}
            <section className="surface-card" style={{ padding: 24, display: 'grid', gap: 16 }}>
              <div>
                <div className="eyebrow">Who makes Frame Sutra</div>
                <h2 className="section-title" style={{ marginTop: 4 }}>
                  The team behind the lessons
                </h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 16,
                    background: 'var(--accent-primary-soft)',
                    border: '1.5px solid var(--border-strong)',
                    color: 'var(--accent-primary-ink)',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 700,
                    fontSize: '1.15rem',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  AM
                </div>
                <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>Aarav Mehta</div>
                  <div className="small muted">Founder &amp; Maths Curriculum Lead · Frame Sutra</div>
                  <p className="small muted" style={{ margin: '8px 0 0' }}>
                    Writes scripts, redraws coordinate diagrams to scale, and checks every NCERT exercise solution and
                    test key before a chapter goes live.
                  </p>
                </div>
              </div>
            </section>

            {/* Contact & Parent Support */}
            <section className="surface-card" style={{ padding: 24, display: 'grid', gap: 12 }}>
              <div className="eyebrow">Contact &amp; parent support</div>
              <h2 className="section-title">Questions, feedback, or refund help</h2>
              <p className="small muted" style={{ margin: 0 }}>
                Parents and students can reach us directly for curriculum doubts, pack access, or refunds. We reply
                within 24 hours.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                <a href="mailto:support@framesutra.in" className="btn btn-sm">
                  <Mail size={14} aria-hidden="true" />
                  <span>support@framesutra.in</span>
                </a>
              </div>
            </section>
          </div>
        )}

        {mode === 'methodology' && (
          <div style={{ display: 'grid', gap: 18 }}>
            <section className="surface-card" style={{ padding: 22 }}>
              <h2 className="section-title">1. Animated guides, checked by real people</h2>
              <p className="small muted" style={{ marginTop: 8 }}>
                Lessons are presented by animated guides to keep explanations calm, clear, and free of classroom noise.
                Before any chapter is published, our team checks every script, coordinate diagram, and worked answer
                step by step against the NCERT textbook.
              </p>
              <div style={{ marginTop: 14 }}>
                <DeskAvatar role="examiner" size={42} showLabel note="Diagrams & answer keys reviewed before publishing" />
              </div>
            </section>

            <section className="surface-card" style={{ padding: 22 }}>
              <h2 className="section-title">2. Built on the new NCERT books (2025–26)</h2>
              <p className="small muted" style={{ marginTop: 8 }}>
                Class 9 Mathematics follows <strong>NCERT Ganita Manjari (Part 1, 2025–26)</strong> directly. Every
                lesson lists its textbook section and exercise references so students can study right beside their
                school book.
              </p>
            </section>

            <section className="surface-card" style={{ padding: 22 }}>
              <h2 className="section-title">3. Calm study habits, zero coaching hype</h2>
              <ul className="small muted" style={{ margin: '10px 0 0', paddingLeft: 18, display: 'grid', gap: 6 }}>
                <li>No countdown urgency banners or fake scarcity timers.</li>
                <li>No noisy public leaderboards—just private progress, forgiving streaks, and clear badges.</li>
                <li>
                  Try a Quick Concept Check before unlocking any chapter test pack (regularly{' '}
                  <s className="mono">₹79</s>, free for a limited time).
                </li>
              </ul>
            </section>
          </div>
        )}

        {mode === 'legal' && (
          <div style={{ display: 'grid', gap: 18 }}>
            <section className="surface-card" style={{ padding: 24, display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--track-emerald)', fontWeight: 600 }}>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>Clear, parent-friendly terms &amp; refunds</span>
              </div>
              <ul className="small muted" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8 }}>
                <li>
                  <strong>Free to learn:</strong> All lesson videos, chapter pages, and free Mind Map / Worksheet PDFs
                  are open without payment.
                </li>
                <li>
                  <strong>Optional chapter test packs (regularly <s className="mono">₹79</s> · Free for a limited time):</strong>{' '}
                  When paid checkout launches, chapter test packs will be one-time purchases valid for the full academic
                  year—no subscriptions and no auto-renewals.
                </li>
                <li>
                  <strong>7-day fair refund (placeholder policy):</strong> If a pack was unlocked by mistake or isn&apos;t
                  helpful, email <strong>support@framesutra.in</strong> within 7 days for a full refund.
                </li>
              </ul>
            </section>

            <section className="surface-card" style={{ padding: 24, display: 'grid', gap: 12 }}>
              <h2 className="section-title">Privacy for students &amp; minors</h2>
              <ul className="small muted" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8 }}>
                <li>
                  <strong>Minimal data:</strong> You can watch lessons and download free PDFs without creating an
                  account. If you sign in with Google, we store only your progress, test attempts, and unlocked packs.
                </li>
                <li>
                  <strong>Privacy-enhanced embeds:</strong> Videos load via YouTube&apos;s privacy-enhanced domain
                  (<code>youtube-nocookie.com</code>). We do not sell student data or run third-party ad trackers.
                </li>
                <li>
                  <strong>Data deletion:</strong> Parents or students can request full account and progress deletion
                  anytime via <strong>{BRAND.supportEmail}</strong>.
                </li>
              </ul>
            </section>

            <section className="surface-card" style={{ padding: 24, display: 'grid', gap: 8 }}>
              <h2 className="section-title">Content &amp; copyright</h2>
              <p className="small muted" style={{ margin: 0 }}>
                All original videos, diagrams, worksheets, and test packs are © {new Date().getFullYear()}{' '}
                {BRAND.name} ({BRAND.handle}). NCERT textbook references and chapter titles are cited strictly for
                educational alignment with the CBSE syllabus.
              </p>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
