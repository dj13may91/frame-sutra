import { BookOpen, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';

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
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="eyebrow">
          <ShieldCheck size={13} color="var(--track-emerald)" />
          <span>Frame Sutra · Editorial &amp; Trust Index</span>
        </div>

        <h1 className="page-title" style={{ marginTop: 8 }}>
          {mode === 'about'
            ? 'About Frame Sutra (@motionpadhai)'
            : mode === 'legal'
            ? `Legal & Access Terms${doc ? ` · ${doc}` : ''}`
            : 'Human-Verified Curriculum & Avatar Standards'}
        </h1>

        <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          <Link to="/methodology" className={`btn btn-sm ${mode === 'methodology' ? 'btn-primary' : ''}`}>
            Methodology
          </Link>
          <Link to="/about" className={`btn btn-sm ${mode === 'about' ? 'btn-primary' : ''}`}>
            About
          </Link>
          <Link to="/legal/terms" className={`btn btn-sm ${mode === 'legal' ? 'btn-primary' : ''}`}>
            Refund &amp; Access Terms
          </Link>
        </div>

        <div className="coord-rule" />

        {mode === 'methodology' && (
          <div style={{ display: 'grid', gap: 18 }}>
            <section className="surface-card" style={{ padding: 22 }}>
              <h2 className="section-title">1. Visual / Avatar Instruction + Human Verification</h2>
              <p className="small muted" style={{ marginTop: 8 }}>
                We use illustrated avatars to keep visual pacing consistent and free of classroom distractions. Every
                concept sequence, coordinate diagram, and worked numerical answer is checked by a human subject
                reviewer before publishing.
              </p>
              <div style={{ marginTop: 14 }}>
                <DeskAvatar role="examiner" size={42} showLabel note="Checks diagrams, sign rules & answer keys" />
              </div>
            </section>

            <section className="surface-card" style={{ padding: 22 }}>
              <h2 className="section-title">2. Textbook Edition Alignment</h2>
              <p className="small muted" style={{ marginTop: 8 }}>
                Class 9 Mathematics is indexed directly to <strong>NCERT Ganita Manjari (Part 1)</strong>. Each
                station on the Syllabus Spine carries an edition tag and exercise cross-reference so students can
                study straight alongside their school textbook.
              </p>
            </section>

            <section className="surface-card" style={{ padding: 22 }}>
              <h2 className="section-title">3. Calm Telemetry (No Coaching Hype)</h2>
              <ul className="small muted" style={{ margin: '10px 0 0', paddingLeft: 18, display: 'grid', gap: 6 }}>
                <li>No countdown urgency banners or fake scarcity timers.</li>
                <li>No public student leaderboards—only private progress, forgiving streaks, and utility stamps.</li>
                <li>Specimen-first test packs: try an interactive math question before unlocking.</li>
              </ul>
            </section>
          </div>
        )}

        {mode === 'about' && (
          <div className="surface-card" style={{ padding: 24, display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <BookOpen size={18} color="var(--accent-primary)" />
              <strong>Built for CBSE Class 9–10 learners in Hinglish</strong>
            </div>
            <p className="small muted" style={{ margin: 0 }}>
              Frame Sutra organizes all free animated lessons from <strong>@motionpadhai</strong> alongside printable
              Mind Maps, Worksheets, and deterministic auto-scored test packs into one calm study desk.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
              <Link to="/chapter/orienting-yourself-coordinates" className="btn btn-primary btn-sm">
                Start Chapter 1
              </Link>
              <Link to="/classes" className="btn btn-sm">
                Browse Catalog
              </Link>
            </div>
          </div>
        )}

        {mode === 'legal' && (
          <div className="surface-card" style={{ padding: 24, display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--track-emerald)', fontWeight: 600 }}>
              <CheckCircle2 size={16} />
              <span>Clear, Parent-Friendly Access Terms</span>
            </div>
            <ul className="small muted" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8 }}>
              <li>
                <strong>Free Tier Forever Open:</strong> YouTube lessons, Chapter Hubs, and Free Study Kit PDFs require
                no payment.
              </li>
              <li>
                <strong>One-Time Study Pass:</strong> Chapter Test Packs are one-time purchases valid for the full
                academic year with no auto-renewals.
              </li>
              <li>
                <strong>7-Day Fair Refund:</strong> If a pack was unlocked by mistake and fewer than 20% of questions
                were attempted, full refunds are processed without friction.
              </li>
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}
