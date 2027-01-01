import { CheckCircle2, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

const TRUST_PILLARS = [
  {
    title: 'Zero Ads & Zero Sales Calls',
    detail: 'No pop-ups, no telemarketer spam, no monthly auto-debits, and no noisy leaderboards.',
  },
  {
    title: 'Exact 2026 NCERT Match',
    detail: 'Class 9 Maths follows NCERT Ganita Manjari (Part 1, 2026) chapter-by-chapter with verified exercise timestamps.',
  },
  {
    title: 'Free Videos & Chapter PDFs',
    detail: 'All bite-sized ~10-min lessons, One-Shot revisions, interactive Mind Maps, and Study Kit PDFs are free—no login wall.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Are all lesson videos, Mind Maps, and worksheets really free?',
    a: 'Yes. All concept lessons, One-Shot revisions, interactive Mind Maps, and chapter Study Kit PDFs are free with zero sign-up wall. Optional Chapter Test Packs (regularly ₹79 one-time, no subscription) are currently free for a limited time.',
  },
  {
    q: 'Can Frame Sutra replace monthly tuition?',
    a: 'It is built for calm, self-paced clarity and exam revision—either as a primary study companion or alongside school/tuition. Every concept is broken into short ~10-min single-topic videos with exact NCERT question timestamps.',
  },
  {
    q: 'How can I check if my child is actually studying?',
    a: 'Once signed in with Google, open Profile to see lessons watched, test scores, weak topics to rewatch, and a 1-click Weekly Parent Summary you can copy or share on WhatsApp.',
  },
  {
    q: 'Are the lessons human-verified for NCERT accuracy?',
    a: 'Yes. Animated guides keep visuals calm and distraction-free while every script, coordinate diagram, worked solution, and answer key is independently checked by our team against NCERT 2026.',
  },
];

export function ParentsPage() {
  return (
    <main className="page">
      <div className="container" style={{ display: 'grid', gap: 24 }}>
        {/* Clean Header */}
        <section style={{ display: 'grid', gap: 8 }}>
          <div className="eyebrow">
            <ShieldCheck size={14} color="var(--track-emerald)" aria-hidden="true" />
            <span>For Parents</span>
          </div>
          <h1 className="page-title" style={{ margin: 0 }}>
            Calm, honest NCERT study — verified in 30 seconds
          </h1>
          <p className="muted" style={{ margin: 0, maxWidth: '62ch' }}>
            Don’t mug it. Frame it. Built so Indian Class 9 &amp; 10 students learn concepts visually — with zero ads or subscription traps.
          </p>
        </section>

        {/* Module 1: 3-Pillar Trust Pledge */}
        <section
          aria-label="Our pledge to parents"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}
        >
          {TRUST_PILLARS.map((pillar) => (
            <div key={pillar.title} className="surface-card" style={{ padding: 18, display: 'grid', gap: 6, alignContent: 'start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} color="var(--track-emerald)" aria-hidden="true" />
                <h2 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700 }}>{pillar.title}</h2>
              </div>
              <p className="small muted" style={{ margin: 0, lineHeight: 1.5 }}>
                {pillar.detail}
              </p>
            </div>
          ))}
        </section>

        {/* Module 2: 30-Second Weekly Progress Snapshot Preview */}
        <section
          className="surface-card paper-notebook"
          aria-label="Weekly student progress preview"
          style={{ padding: 22, display: 'grid', gap: 14 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div className="eyebrow">What you see every week</div>
              <h2 className="section-title" style={{ margin: '4px 0 0', fontSize: '1.12rem' }}>
                30-Second Student Progress Snapshot
              </h2>
            </div>
            <span className="pill">Sample preview</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
            <div className="surface-paper" style={{ padding: 12 }}>
              <div className="mono" style={{ fontWeight: 700, fontSize: '1.1rem' }}>5 / 8</div>
              <div className="small muted">Ch 01 lessons watched</div>
            </div>
            <div className="surface-paper" style={{ padding: 12 }}>
              <div className="mono" style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--track-emerald)' }}>80%</div>
              <div className="small muted">Chapter test score</div>
            </div>
            <div className="surface-paper" style={{ padding: 12 }}>
              <div className="mono" style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--express-amber)' }}>1 topic</div>
              <div className="small muted">Needs 2-min rewatch (L03 · 02:32)</div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span className="small muted">
              Sign in with Google on your child&apos;s device to unlock live weekly reports inside Profile.
            </span>
            <Link to="/account" className="btn btn-sm btn-primary">
              <Sparkles size={14} aria-hidden="true" />
              <span>Open Student Profile</span>
            </Link>
          </div>
        </section>

        {/* Module 3: 4 High-Intent FAQ Accordions + Direct Support */}
        <section className="surface-card" aria-label="Parent FAQs" style={{ padding: 22, display: 'grid', gap: 12 }}>
          <h2 className="section-title" style={{ margin: 0, fontSize: '1.12rem' }}>
            Common parent questions
          </h2>

          <div style={{ display: 'grid', gap: 8 }}>
            {FAQ_ITEMS.map((item, idx) => (
              <details
                key={item.q}
                open={idx === 0}
                className="surface-paper"
                style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)' }}
              >
                <summary style={{ fontWeight: 600, fontSize: '0.94rem', cursor: 'pointer' }}>
                  {item.q}
                </summary>
                <p className="small muted" style={{ margin: '8px 0 0', lineHeight: 1.55 }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              paddingTop: 10,
              borderTop: '1px solid var(--border-hairline)',
            }}
          >
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to="/about" className="btn btn-sm">
                About Frame Sutra
              </Link>
              <Link to="/legal/privacy" className="btn btn-sm btn-ghost">
                Privacy &amp; Terms
              </Link>
            </div>
            <a href="mailto:support@framesutra.in" className="btn btn-sm">
              <Mail size={14} aria-hidden="true" />
              <span>support@framesutra.in</span>
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
