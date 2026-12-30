import { Mail, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const FAQ_ITEMS = [
  {
    q: 'Can Frame Sutra replace monthly tuition?',
    a: 'Not on its own for every student. It has videos and chapter tests for live chapters, with notes and worksheets for some, but there is no live teacher for doubts. Use it for self-study or alongside tuition.',
  },
  {
    q: 'Are all lesson videos and notes really free?',
    a: 'All concept videos, one-shot revisions, and NCERT practice videos are free with no sign-up wall. Where published, chapter Mind Map and Worksheet PDFs are free too. Optional chapter test packs (regularly ₹79 one-time) are currently free for a limited time.',
  },
  {
    q: 'Are the teachers real faculty or animated guides?',
    a: 'Lessons are presented by animated guides (like Varsha Ma’am for Maths) so visuals stay calm and distraction-free. Every script, diagram, worked solution, and answer key is written and checked by our team.',
  },
  {
    q: 'Does this match the new 2026 NCERT books?',
    a: 'Yes. Class 9 Mathematics follows the NCERT Ganita Manjari (Part 1, 2026) textbook chapter by chapter, with exact section and exercise references.',
  },
  {
    q: 'Is there any monthly subscription or auto-renewal?',
    a: 'No. Chapter test packs are regularly a one-time ₹79 purchase (currently free for a limited time) with no subscription or auto-renewal. Final refund and payment terms will be published on the Terms & Privacy page before paid checkout is turned on.',
  },
  {
    q: 'Do students need to create an account to start?',
    a: 'No. Students can watch videos and open free PDFs immediately. Signing in with Google is only needed to sync progress, test reports, and unlocked packs across devices.',
  },
];

export function ParentsPage() {
  return (
    <main className="page">
      <div className="container">
        <div style={{ maxWidth: 680, marginBottom: 24 }}>
          <div className="eyebrow">
            <ShieldCheck size={14} color="var(--track-emerald)" aria-hidden="true" />
            <span>For parents</span>
          </div>
          <h1 className="page-title" style={{ marginTop: 6 }}>
            Honest pricing, real progress, zero distractions
          </h1>
          <p className="muted" style={{ marginTop: 8 }}>
            No pushy sales calls, no monthly auto-debits, and no noisy leaderboards. Know what your child watched,
            how they scored, and what to revise in 30 seconds.
          </p>
        </div>

        {/* Pricing Comparison + Sample Weekly Report */}
        <section aria-label="Pricing and weekly snapshot" style={{ marginBottom: 28 }}>
          <div className="grid-2" style={{ gap: 20, alignItems: 'start' }}>
            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ fontWeight: 700, marginBottom: 10 }}>
                What is free vs Test Pack (<s className="mono price-strike">₹79</s>{' '}
                <span className="price-free-text">Free for a limited time</span>)
              </div>
              <table className="compare-table">
                <thead>
                  <tr>
                    <th>Feature</th>
                    <th>Free</th>
                    <th>
                      <s className="mono price-strike">₹79</s> Free
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>All Hinglish video lessons</td>
                    <td className="compare-yes">Included</td>
                    <td className="compare-yes">Included</td>
                  </tr>
                  <tr>
                    <td>Mind Map &amp; Worksheet PDFs (where published)</td>
                    <td className="compare-yes">Included</td>
                    <td className="compare-yes">Included</td>
                  </tr>
                  <tr>
                    <td>Chapter test with instant score</td>
                    <td className="muted">1 sample Q</td>
                    <td className="compare-yes">Full test</td>
                  </tr>
                  <tr>
                    <td>Worked solutions PDF + video links</td>
                    <td className="muted">—</td>
                    <td className="compare-yes">Included</td>
                  </tr>
                </tbody>
              </table>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
                <Link to="/about" className="btn btn-sm">
                  Who makes Frame Sutra
                </Link>
                <Link to="/legal/terms" className="btn btn-sm btn-ghost">
                  Terms &amp; privacy (draft)
                </Link>
                <a href="mailto:support@framesutra.in" className="btn btn-sm btn-ghost">
                  <Mail size={14} aria-hidden="true" />
                  <span>support@framesutra.in</span>
                </a>
              </div>
            </div>

            <div className="surface-card paper-notebook" style={{ padding: 20, display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 700 }}>Preview: weekly parent snapshot</span>
                <span className="pill">Sample data</span>
              </div>
              <div className="small muted">
                Illustrative numbers only (not live student data). Once signed in, your real weekly summary is generated
                inside <Link to="/account" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>Profile</Link>.
              </div>
              <div className="small muted">Class 9 Maths · Chapter 1 (Coordinates)</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                <div className="surface-paper" style={{ padding: 10 }}>
                  <div className="mono" style={{ fontWeight: 700 }}>5 / 8</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Lessons watched</div>
                </div>
                <div className="surface-paper" style={{ padding: 10 }}>
                  <div className="mono" style={{ fontWeight: 700, color: 'var(--track-emerald)' }}>80%</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Last test score</div>
                </div>
                <div className="surface-paper" style={{ padding: 10 }}>
                  <div className="mono" style={{ fontWeight: 700, color: 'var(--express-amber)' }}>1 topic</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Needs rewatch</div>
                </div>
              </div>
              <div
                className="surface-paper"
                style={{
                  padding: '10px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <span className="small">
                  <strong>Revise next:</strong> Quadrant sign rules
                </span>
                <span className="mono small" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                  L03 · 02:32
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="coord-rule" />

        {/* Why Frame Sutra Is Different */}
        <section aria-label="Why Frame Sutra is different" style={{ marginBottom: 28 }}>
          <div className="eyebrow">Why Frame Sutra is different</div>
          <h2 className="section-title" style={{ marginTop: 4, marginBottom: 14 }}>
            Calm, verifiable study tools—zero coaching hype
          </h2>

          <div className="surface-card" style={{ overflow: 'hidden' }}>
            <div className="diff-row">
              <div>
                <div style={{ fontWeight: 700 }}>Wrong answer? We show you the exact second to rewatch.</div>
                <div className="small muted">Every test question links directly to the moment in the lesson that explains it.</div>
              </div>
              <span className="pill pill-amber mono">Q3 wrong → L03 · 02:32</span>
            </div>

            <div className="diff-row">
              <div>
                <div style={{ fontWeight: 700 }}>Built on the new NCERT books.</div>
                <div className="small muted">Chapter by chapter on <em>Ganita Manjari</em> (Part 1, 2026), not old videos re-labelled.</div>
              </div>
              <span className="pill pill-accent">NCERT 2026</span>
            </div>

            <div className="diff-row">
              <div>
                <div style={{ fontWeight: 700 }}>Free to learn. Optional chapter tests free for a limited time.</div>
                <div className="small muted">All videos, plus mind maps and worksheets where published, are free forever. Optional test packs (regularly ₹79 one-time) are currently free for a limited time, with no subscription.</div>
              </div>
              <span className="pill pill-emerald">
                <s className="mono price-strike-on-pill">₹79</s> Free for a limited time
              </span>
            </div>

            <div className="diff-row">
              <div>
                <div style={{ fontWeight: 700 }}>Animated lessons, checked by people.</div>
                <div className="small muted">Calm animated guides with no ads or noise. Every script and answer key is checked by our team.</div>
              </div>
              <span className="pill pill-emerald">Team reviewed</span>
            </div>
          </div>
        </section>

        <div className="coord-rule" />

        {/* FAQ */}
        <section aria-label="Frequently asked questions">
          <div className="eyebrow">Questions from parents &amp; students</div>
          <h2 className="section-title" style={{ marginTop: 4, marginBottom: 14 }}>
            Frequently asked questions
          </h2>

          <div className="faq-list">
            {FAQ_ITEMS.map((item) => (
              <details key={item.q} className="faq-item surface-card">
                <summary className="faq-summary">{item.q}</summary>
                <p className="small muted faq-answer">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
