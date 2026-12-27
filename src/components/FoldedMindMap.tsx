import { BookOpen, ChevronsDownUp, ChevronsUpDown, Eye, FileText, Layers, Play, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { pad2, RESOURCES } from '../data/seed';
import type { Resource } from '../types/schema';
import { MathText } from './MathText';

interface MindMapBranch {
  id: string;
  code: string;
  title: string;
  accentVar: string;
  pills: { label: string; formula: string }[];
  quickCheckQuestion: string;
  quickCheckAnswer: string;
  watchUrl: string;
  watchLabel: string;
}

const mindMapModules = import.meta.glob<MindMapBranch[]>('../data/mindmaps/*.json', {
  eager: true,
  import: 'default',
});

const CHAPTER_MINDMAPS: Record<string, MindMapBranch[]> = Object.fromEntries(
  Object.entries(mindMapModules).flatMap(([path, branches]) => {
    const match = path.match(/\/([^/]+)\.json$/);
    if (!match || !Array.isArray(branches)) return [];
    return [[match[1], branches]];
  })
);

interface FoldedMindMapProps {
  chapterId: string;
  chapterNumber: number;
  onOpenPdf: (resource: Resource) => void;
}

export function FoldedMindMap({ chapterId, chapterNumber, onOpenPdf }: FoldedMindMapProps) {
  const branches = CHAPTER_MINDMAPS[chapterId] ?? [];
  const [openBranches, setOpenBranches] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(branches.map((b, index) => [b.id, index === 0]))
  );
  const [recallMode, setRecallMode] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});

  if (branches.length === 0) {
    return null;
  }

  const mindMapResource = RESOURCES.find((r) => r.chapter_id === chapterId && r.type === 'mindmap');
  const allExpanded = branches.every((b) => openBranches[b.id]);

  const toggleExpandAll = () => {
    const nextState = !allExpanded;
    const updated: Record<string, boolean> = {};
    for (const b of branches) {
      updated[b.id] = nextState;
    }
    setOpenBranches(updated);
  };

  const toggleRecallMode = () => {
    setRecallMode((prev) => !prev);
    setRevealedKeys({});
  };

  const revealItem = (key: string) => {
    setRevealedKeys((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <section
      className="surface-card paper-notebook mindmap-sheet"
      aria-labelledby="folded-mindmap-heading"
      style={{ marginBottom: 28 }}
    >
      <div className="mindmap-header">
        <div>
          <div className="mindmap-eyebrow-row">
            <div className="eyebrow">
              <BookOpen size={13} aria-hidden="true" />
              <span>Chapter {pad2(chapterNumber)} · Tactile Folded Revision Sheet</span>
            </div>
            <span className="pill pill-accent mindmap-interactive-badge">
              <Layers size={12} aria-hidden="true" />
              <span>Interactive · Tap to fold &amp; recall</span>
            </span>
          </div>
          <h2 id="folded-mindmap-heading" className="section-title" style={{ marginTop: 6 }}>
            Interactive Folded Mind Map
          </h2>
        </div>

        <div className="mindmap-controls">
          <button
            type="button"
            role="switch"
            aria-checked={recallMode}
            onClick={toggleRecallMode}
            className={`btn btn-sm mindmap-recall-switch ${recallMode ? 'active' : ''}`}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>Recall Mode</span>
            <span className="mindmap-switch-track" aria-hidden="true">
              <span className="mindmap-switch-thumb" />
            </span>
          </button>

          <button
            type="button"
            className="btn btn-sm mindmap-expand-btn"
            aria-expanded={allExpanded}
            onClick={toggleExpandAll}
          >
            {allExpanded ? (
              <ChevronsDownUp size={14} aria-hidden="true" />
            ) : (
              <ChevronsUpDown size={14} aria-hidden="true" />
            )}
            <span>{allExpanded ? 'Collapse all' : 'Expand all'}</span>
          </button>

          {mindMapResource && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onOpenPdf(mindMapResource)}
            >
              <FileText size={14} aria-hidden="true" />
              <span>Open Mind Map PDF</span>
            </button>
          )}
        </div>
      </div>

      {recallMode && (
        <div className="mindmap-recall-banner small">
          <strong>Recall Mode active:</strong> Key formulas and Quick Check answers are folded away. Recite each one
          first, then tap to verify.
        </div>
      )}

      <div className="mindmap-branches">
        {branches.map((branch) => {
          const isOpen = Boolean(openBranches[branch.id]);
          const checkKey = `${branch.id}-check`;
          const checkVisible = !recallMode || Boolean(revealedKeys[checkKey]);

          return (
            <details
              key={branch.id}
              className="mindmap-branch"
              open={isOpen}
              onToggle={(e) => {
                const next = e.currentTarget.open;
                setOpenBranches((prev) => (prev[branch.id] === next ? prev : { ...prev, [branch.id]: next }));
              }}
              style={{ ['--branch-accent' as string]: branch.accentVar }}
            >
              <summary className="mindmap-summary">
                <span className="mindmap-summary-text">
                  <span className="mono mindmap-branch-code">{branch.code}</span>
                  <span className="mindmap-branch-title">{branch.title}</span>
                </span>
                <span className="mono mindmap-pill-count">{branch.pills.length} rules</span>
              </summary>

              <div className="mindmap-branch-body">
                <div className="mindmap-pill-grid">
                  {branch.pills.map((pill, idx) => {
                    const pillKey = `${branch.id}-pill-${idx}`;
                    const pillVisible = !recallMode || Boolean(revealedKeys[pillKey]);

                    return (
                      <div key={pillKey} className="mindmap-formula-card">
                        <div className="mindmap-formula-label">
                          <MathText text={pill.label} />
                        </div>
                        {pillVisible ? (
                          <div className="mindmap-formula-value">
                            <MathText text={pill.formula} />
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm mindmap-reveal-btn"
                            onClick={() => revealItem(pillKey)}
                          >
                            <Eye size={13} />
                            <span>Tap to reveal</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mindmap-quickcheck">
                  <div className="mindmap-quickcheck-content">
                    <span className="pill pill-amber mono" style={{ fontSize: '0.68rem' }}>
                      QUICK CHECK
                    </span>
                    <span className="small" style={{ fontWeight: 600 }}>
                      <MathText text={branch.quickCheckQuestion} />
                    </span>
                    <span className="muted" aria-hidden="true">
                      →
                    </span>
                    {checkVisible ? (
                      <span className="pill pill-emerald small" style={{ fontWeight: 600 }}>
                        <MathText text={branch.quickCheckAnswer} />
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm mindmap-reveal-btn"
                        onClick={() => revealItem(checkKey)}
                      >
                        <Eye size={13} />
                        <span>Tap to reveal</span>
                      </button>
                    )}
                  </div>

                  <Link to={branch.watchUrl} className="btn btn-sm">
                    <Play size={13} />
                    <span>{branch.watchLabel}</span>
                  </Link>
                </div>
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
