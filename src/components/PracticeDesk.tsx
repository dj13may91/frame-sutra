import { Camera, PenLine, Play } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { formatDuration } from '../data/seed';
import { useStudy } from '../state/StudyContext';
import type { TestPack } from '../types/schema';
import { computeConceptMastery } from '../utils/learning';

const NARROW = '(max-width: 820px)';

function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(NARROW);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export function PracticeDesk({ pack }: { pack: TestPack }) {
  const { attempts, isPackUnlocked } = useStudy();
  const { total, mastered, tested, toFix } = computeConceptMastery(pack, attempts);
  const unlocked = isPackUnlocked(pack.id);
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches);
  const fixFirst = narrow && toFix.length > 0;

  const desk = (
    <div className="surface-card desk-panel">
      <h2 className="section-title">Practice desk</h2>
      <div className="desk-options">
        <div className="surface-paper desk-option">
          <PenLine size={28} color="var(--accent-primary)" aria-hidden="true" />
          <strong>Solve in app</strong>
          <span className="small muted">
            {pack.question_count} auto-scored questions · {pack.duration_min} min
          </span>
          <Link
            to={unlocked ? `/tests/${pack.slug}/attempt` : `/tests/${pack.slug}`}
            className="btn btn-primary"
          >
            {unlocked ? 'Start practice' : `View test · ₹${pack.price_inr}`}
          </Link>
        </div>
        <div className="surface-paper desk-option">
          <Camera size={28} color="var(--ink-muted)" aria-hidden="true" />
          <strong>Upload handwritten sheet</strong>
          <span className="small muted">Get feedback on work you solve on paper.</span>
          <span className="pill">Coming soon</span>
        </div>
      </div>
    </div>
  );

  const fixList = (
    <div className="surface-card desk-panel">
      <h2 className="section-title">15-min fix list</h2>
      {toFix.length > 0 ? (
        toFix.map((w) => (
          <div key={w.id} className="surface-paper desk-fix">
            <div style={{ minWidth: 0 }}>
              <span className="pill pill-amber">Needs review</span>
              <div style={{ fontWeight: 700, marginTop: 6 }}>{w.concept_tag}</div>
              <div className="small muted">{w.lesson_title}</div>
            </div>
            <Link to={`/watch/${w.lesson_slug}?t=${w.time_sec}`} className="btn btn-sm">
              <Play size={13} aria-hidden="true" />
              <span>
                Rewatch {w.lesson_code} · {formatDuration(w.time_sec)}
              </span>
            </Link>
          </div>
        ))
      ) : (
        <p className="small muted" style={{ margin: 0 }}>
          {tested
            ? 'Nothing to fix from your latest answers.'
            : 'Take the chapter test and each missed concept will appear here with the exact video time.'}
        </p>
      )}
    </div>
  );

  return (
    <section className="no-print" aria-label="Practice and fix list" style={{ marginBottom: 28 }}>
      <div className="mastery">
        <span style={{ fontWeight: 700 }}>
          {mastered} of {total} concepts mastered
        </span>
        <span className="mastery-blocks" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={i < mastered ? 'mastery-block is-done' : 'mastery-block'} />
          ))}
        </span>
        <span className="small muted">Based on your chapter test answers</span>
      </div>

      <div className="desk-grid">
        {fixFirst ? fixList : desk}
        {fixFirst ? desk : fixList}
      </div>
    </section>
  );
}
