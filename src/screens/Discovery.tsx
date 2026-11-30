import { useEffect, useState } from 'react';
import { C, Puzzle } from '../content';
import { Icon } from '../Icon';
import { sfx } from '../sound';
import { Motto } from './Motto';

function useCount(to: number | undefined, delay: number) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (to == null) return;
    let raf = 0;
    const st = performance.now() + delay;
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - st) / 1100));
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, delay]);
  return v;
}

const factIcons = ['yen', 'users', 'flask'];
const fragIcons: Record<string, string> = { log: 'doc', recording: 'soundOn', memo: 'hint' };

export function Discovery({ puzzle, clues, onNext }: { puzzle: Puzzle; clues: string[]; onNext: () => void }) {
  const d = C.story.discovery;
  const fi = puzzle.factIndex ?? 0;
  const f = C.facts[fi];
  const n = useCount(f?.countTo, 700);
  const [toast, setToast] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setToast(false), 3200);
    return () => window.clearTimeout(t);
  }, []);
  const frag = puzzle.fragment;
  return (
    <div className="side-panel discovery">
      <div className="panel-head">
        <span className="label">
          <Icon name="search" size={16} /> {d.label}
        </span>
        <h2>{puzzle.discoveryHeading}</h2>
      </div>

      {f && (
        <div className="fact fact-hero" style={{ animationDelay: '.4s' }}>
          <span className="fact-icon">
            <Icon name={factIcons[fi % factIcons.length]} size={26} />
          </span>
          <div className="fact-main">
            <span className="fact-label">
              {d.factLabel}：{f.label}
            </span>
            <span className="fact-value">
              <small>{f.pre}</small>
              <b>{f.countTo != null ? n : f.value}</b>
              <small>{f.post}</small>
            </span>
            <span className="fact-detail">{f.detail}</span>
            <span className="fact-src">出典：{f.source}</span>
          </div>
        </div>
      )}

      {frag && (
        <div className={`fragment fragment-${frag.type}`} style={{ animationDelay: '1s' }}>
          <span className="fragment-head">
            <Icon name={fragIcons[frag.type] || 'doc'} size={16} />
            {d.fragmentLabel}｜{frag.label}
          </span>
          {frag.type === 'recording' && (
            <span className="wave" aria-hidden="true">
              {Array.from({ length: 28 }).map((_, i) => (
                <i key={i} style={{ animationDelay: `${(i % 7) * 0.08}s`, height: `${30 + ((i * 37) % 70)}%` }} />
              ))}
            </span>
          )}
          {frag.lines.map((l, i) => (
            <p key={i} style={{ animationDelay: `${1.3 + i * 0.5}s` }}>
              {l}
            </p>
          ))}
        </div>
      )}

      {puzzle.tibSpot && (
        <div className="tib-spot" style={{ animationDelay: '1.8s' }}>
          <span className="tib-spot-head">
            <Icon name="pin" size={15} /> {d.tibLabel}｜{puzzle.floor} {puzzle.tibSpot.name}
          </span>
          <p className="tib-spot-story">{puzzle.tibSpot.story}</p>
          <p className="tib-spot-real">
            <b>実在</b>
            {puzzle.tibSpot.real}
          </p>
        </div>
      )}

      <div className="motto-box" style={{ animationDelay: '2.4s' }}>
        <span className="label">{d.mottoLabel}</span>
        <Motto clues={clues} fresh={puzzle.id} />
      </div>

      {puzzle.ar ? (
        <>
          <a className="btn btn-big btn-glow pop-in ar-cta" style={{ animationDelay: '2.6s' }} href={puzzle.ar.url} onClick={() => sfx.tap()}>
            <Icon name="search" />
            {d.arButton}
          </a>
          <small className="ar-note">{d.arNote}</small>
          <button
            className="link-btn"
            onClick={() => {
              sfx.tap();
              onNext();
            }}
          >
            {d.button}（ARを見ずに進む）
          </button>
        </>
      ) : (
        <button
          className="btn btn-big pop-in"
          style={{ animationDelay: '2.6s' }}
          onClick={() => {
            sfx.tap();
            onNext();
          }}
        >
          {d.button}
          <Icon name="arrow" />
        </button>
      )}
      {toast && (
        <div className="clue-toast">
          <Icon name="check" size={18} stroke={3} /> 「{puzzle.clueName || puzzle.title}」を調査記録に追加
        </div>
      )}
    </div>
  );
}
