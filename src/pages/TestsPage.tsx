import { CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { SpecimenPaywall } from '../components/SpecimenPaywall';
import { TEST_PACKS, getPackBySlug } from '../data/seed';

export function TestsPage() {
  const { packSlug } = useParams();
  const focusedPack = packSlug ? getPackBySlug(packSlug) : undefined;
  const packsToShow = focusedPack ? [focusedPack] : TEST_PACKS;

  return (
    <main className="page">
      <div className="container">
        <div style={{ maxWidth: 680, marginBottom: 24 }}>
          <div className="eyebrow">
            <Layers size={13} aria-hidden="true" />
            <span>Auto-scored chapter tests</span>
          </div>
          <h1 className="page-title">
            {focusedPack ? focusedPack.title : 'Chapter test packs & printable mocks'}
          </h1>
          <p className="muted" style={{ marginTop: 8 }}>
            Every pack includes auto-scored questions, checked worked solutions, printable mock PDFs, and direct
            timestamp links for any question you miss. Try the free sample question before unlocking.
          </p>
        </div>

        {/* Comparison strip: Chapter Pack vs Full Term Bundle */}
        {!focusedPack && (
          <div className="grid-2" style={{ marginBottom: 26 }}>
            <div className="surface-paper" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="eyebrow">Single chapter pack</span>
                <span className="mono" style={{ fontWeight: 700 }}>₹79 / chapter</span>
              </div>
              <p className="small muted" style={{ margin: '8px 0 12px' }}>
                Ideal when preparing for a unit test or mastering one chapter at a time.
              </p>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6 }} className="small">
                <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <CheckCircle2 size={14} color="var(--track-emerald)" aria-hidden="true" />
                  <span>Auto-scored interactive test</span>
                </li>
                <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <CheckCircle2 size={14} color="var(--track-emerald)" aria-hidden="true" />
                  <span>Extra practice bank + worked solution PDFs</span>
                </li>
                <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <CheckCircle2 size={14} color="var(--track-emerald)" aria-hidden="true" />
                  <span>Full test history saved in your Profile</span>
                </li>
              </ul>
            </div>

            <div className="surface-paper" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="eyebrow">Ganita Manjari Part 1 bundle</span>
                <span className="pill" style={{ fontSize: '0.76rem' }}>Coming with Ch 3</span>
              </div>
              <p className="small muted" style={{ margin: '8px 0 12px' }}>
                All published Part 1 chapters plus combined term mock papers in one one-time purchase.
              </p>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6 }} className="small">
                <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <ShieldCheck size={14} color="var(--accent-primary)" aria-hidden="true" />
                  <span>No auto-renewing subscriptions</span>
                </li>
                <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <ShieldCheck size={14} color="var(--accent-primary)" aria-hidden="true" />
                  <span>Existing single-chapter purchases credited toward bundle</span>
                </li>
              </ul>
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gap: 22 }}>
          {packsToShow.map((pack) => (
            <SpecimenPaywall key={pack.id} pack={pack} />
          ))}
        </div>
      </div>
    </main>
  );
}
