import { ArrowRight, CheckCircle2, Layers, Play } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { SpecimenPaywall } from '../components/SpecimenPaywall';
import { CHAPTERS, TEST_PACKS, getPackBySlug, pad2 } from '../data/seed';
import { useStudy } from '../state/StudyContext';

export function TestsPage() {
  const { packSlug } = useParams();
  const { isPackUnlocked } = useStudy();
  const focusedPack = packSlug ? getPackBySlug(packSlug) : undefined;

  if (focusedPack) {
    return (
      <main className="page">
        <div className="container">
          <div style={{ marginBottom: 14 }}>
            <Link to="/tests" className="btn btn-sm btn-ghost">
              ← All tests
            </Link>
          </div>

          <div style={{ maxWidth: 680, marginBottom: 24 }}>
            <div className="eyebrow">
              <Layers size={13} aria-hidden="true" />
              <span>Auto-scored chapter tests</span>
            </div>
            <h1 className="page-title">{focusedPack.title}</h1>
            <p className="muted" style={{ marginTop: 8 }}>
              {focusedPack.subtitle}
            </p>
          </div>

          <SpecimenPaywall pack={focusedPack} />
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="container">
        <div style={{ maxWidth: 680, marginBottom: 20 }}>
          <div className="eyebrow">
            <Layers size={13} aria-hidden="true" />
            <span>Auto-scored chapter tests</span>
          </div>
          <h1 className="page-title">Chapter test packs &amp; printable mocks</h1>
        </div>

        {/* Single compact price & contents strip */}
        <div
          className="surface-paper"
          style={{
            marginBottom: 22,
            padding: '14px 18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="mono pill pill-amber" style={{ fontWeight: 700 }}>
              ₹79 / chapter
            </span>
            <span className="small" style={{ fontWeight: 500 }}>
              One-time unlock · Auto-scored test, worked solution &amp; mock PDFs, and lesson timestamp links
            </span>
          </div>
          <span className="small muted">Try the free sample question before unlocking.</span>
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          {TEST_PACKS.map((pack) => {
            const unlocked = isPackUnlocked(pack.id);
            const chapter = CHAPTERS.find((c) => c.id === pack.chapter_id);

            return (
              <article key={pack.id} className="surface-card catalog-row-card">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {chapter && (
                      <span className="mono pill pill-accent" style={{ fontSize: '0.76rem' }}>
                        CH{pad2(chapter.number)}
                      </span>
                    )}
                    {unlocked ? (
                      <span className="pill pill-emerald" style={{ fontSize: '0.78rem' }}>
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>Unlocked</span>
                      </span>
                    ) : (
                      <span className="mono pill pill-amber" style={{ fontSize: '0.78rem' }}>
                        ₹{pack.price_inr} one-time
                      </span>
                    )}
                    <span className="small muted tabular">
                      {pack.question_count} questions · {pack.duration_min} min
                    </span>
                  </div>

                  <h2 style={{ margin: '10px 0 4px', fontSize: '1.12rem', fontWeight: 700 }}>
                    {chapter ? chapter.title : pack.title}
                  </h2>
                  <p className="small muted" style={{ margin: 0 }}>
                    {pack.title}
                  </p>
                </div>

                <div className="catalog-row-actions" style={{ display: 'flex', alignItems: 'center' }}>
                  {unlocked ? (
                    <Link to={`/tests/${pack.slug}/attempt`} className="btn btn-sm btn-emerald">
                      <Play size={14} aria-hidden="true" />
                      <span>Start test</span>
                    </Link>
                  ) : (
                    <Link to={`/tests/${pack.slug}`} className="btn btn-sm btn-primary">
                      <span>Try free question</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
