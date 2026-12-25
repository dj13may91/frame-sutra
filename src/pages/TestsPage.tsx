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
            <Layers size={13} />
            <span>v1 Auto-Scored Test Series</span>
          </div>
          <h1 className="page-title">
            {focusedPack ? focusedPack.title : 'Chapter Test Packs & Printable Mocks'}
          </h1>
          <p className="muted" style={{ marginTop: 8 }}>
            Every pack includes deterministic auto-scored questions, human-verified worked solutions, printable mock
            PDFs, and exact timestamp links for missed concepts. Try the live specimen before unlocking.
          </p>
        </div>

        {/* Comparison strip: Chapter Pack vs Full Term Bundle */}
        {!focusedPack && (
          <div className="grid-2" style={{ marginBottom: 26 }}>
            <div className="surface-paper" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="eyebrow">Single Chapter Pack</span>
                <span className="mono" style={{ fontWeight: 700 }}>₹79 / chapter</span>
              </div>
              <p className="small muted" style={{ margin: '8px 0 12px' }}>
                Ideal when preparing for a unit test or mastering one chapter at a time.
              </p>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6 }} className="small">
                <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <CheckCircle2 size={14} color="var(--track-emerald)" />
                  <span>Deterministic auto-scored interactive test</span>
                </li>
                <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <CheckCircle2 size={14} color="var(--track-emerald)" />
                  <span>Extra practice bank + worked solution PDFs</span>
                </li>
                <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <CheckCircle2 size={14} color="var(--track-emerald)" />
                  <span>Permanent score history in Account ledger</span>
                </li>
              </ul>
            </div>

            <div className="surface-paper" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="eyebrow">Ganita Manjari Part 1 Bundle</span>
                <span className="pill mono" style={{ fontSize: '0.7rem' }}>COMING WITH CH 3</span>
              </div>
              <p className="small muted" style={{ margin: '8px 0 12px' }}>
                All published Part 1 chapters + combined term mock papers under one Study Pass.
              </p>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6 }} className="small">
                <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <ShieldCheck size={14} color="var(--accent-primary)" />
                  <span>Zero auto-renewing subscriptions</span>
                </li>
                <li style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <ShieldCheck size={14} color="var(--accent-primary)" />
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
