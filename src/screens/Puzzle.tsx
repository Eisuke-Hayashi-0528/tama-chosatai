import { useEffect, useRef, useState } from 'react';
import { C, FLOOR_IDS, Puzzle, resolveAsset } from '../content';
import { isCorrect } from '../normalize';
import { logEvent } from '../storage';
import { sfx } from '../sound';
import { Icon } from '../Icon';

type Phase = 'play' | 'flash' | 'card';

export function PuzzleScreen({ puzzle, onSolvedStage, onDone }: { puzzle: Puzzle; onSolvedStage: () => void; onDone: () => void }) {
  const t = C.story.puzzle;
  const [input, setInput] = useState('');
  const [hintsShown, setHintsShown] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [wrong, setWrong] = useState(0);
  const [phase, setPhase] = useState<Phase>('play');
  const [flipped, setFlipped] = useState(false);
  const startAt = useRef(Date.now());
  const img = resolveAsset(puzzle.image);
  const mark = ['①', '②', '③'][Math.max(0, FLOOR_IDS.indexOf(puzzle.floor))];

  const solve = (byReveal: boolean) => {
    if (!byReveal) {
      logEvent('puzzle_solved', puzzle.id, Math.round((Date.now() - startAt.current) / 100) / 10);
      sfx.correct();
    } else sfx.reveal();
    (document.activeElement as HTMLElement | null)?.blur?.();
    onSolvedStage();
    setPhase('flash');
    window.setTimeout(() => setPhase('card'), 750);
    window.setTimeout(() => {
      setFlipped(true);
      sfx.flip();
    }, 1250);
  };

  const submit = (value: string) => {
    if (phase !== 'play') return;
    if (isCorrect(value, puzzle.answers)) solve(false);
    else {
      sfx.wrong();
      setWrong((w) => w + 1);
    }
  };

  const showHint = () => {
    sfx.tap();
    logEvent('hint_used', puzzle.id, hintsShown + 1);
    setHintsShown((n) => n + 1);
  };

  const reveal = () => {
    sfx.tap();
    logEvent('answer_revealed', puzzle.id, hintsShown);
    setRevealed(true);
  };

  useEffect(() => {
    if (!wrong) return;
    const tm = window.setTimeout(() => setWrong(0), 2200);
    return () => window.clearTimeout(tm);
  }, [wrong]);

  const allHints = hintsShown >= puzzle.hints.length;

  return (
    <div className={`puzzle ${phase !== 'play' ? 'is-solved' : ''}`}>
      <section className="puzzle-visual">
        <div className="puzzle-visual-head">
          <span className="label">
            {puzzle.floor} {puzzle.spotName} ／ 調査ポイント{mark}
          </span>
          <span className="puzzle-note">
            <Icon name="doc" size={14} /> {t.imageNote}
          </span>
        </div>
        {puzzle.phenomenon && (
          <div className="phenomenon">
            <span className="phenomenon-tag">{t.phenomenonLabel}</span>
            <span className="glitch" data-text={puzzle.phenomenon}>
              {puzzle.phenomenon}
            </span>
          </div>
        )}
        {puzzle.search && (
          <div className="search-hint">
            <Icon name="pin" size={16} />
            {puzzle.search}
          </div>
        )}
        <div className="puzzle-figure">
          {img?.svg && <div className="svg-wrap" dangerouslySetInnerHTML={{ __html: img.svg }} />}
          {img?.url && <img src={img.url} alt="" />}
        </div>
        <div className="puzzle-qbox">
          <h2 className="puzzle-title">
            <span className="q-badge">Q</span>
            {puzzle.title}
          </h2>
          <p className="puzzle-q">{puzzle.question}</p>
        </div>
      </section>

      <section className={`puzzle-panel ${wrong ? 'shake' : ''}`} key={wrong ? 'w' + wrong : 'p'}>
        <span className="label">回答</span>

        {puzzle.answerType === 'choice' ? (
          <div className="choices">
            {puzzle.choices.map((c) => (
              <button key={c} className="choice" onClick={() => submit(c)}>
                {c}
              </button>
            ))}
          </div>
        ) : (
          <form
            className="answer-row"
            onSubmit={(e) => {
              e.preventDefault();
              submit(input);
            }}
          >
            <input
              className="answer-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.inputPlaceholder}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="done"
              aria-label={t.inputPlaceholder}
            />
            <button className="btn" type="submit" disabled={!input.trim()}>
              {t.submit}
            </button>
          </form>
        )}
        <p className={`wrong-msg ${wrong ? 'on' : ''}`}>{t.wrong}</p>

        <div className="hints">
          {puzzle.hints.slice(0, hintsShown).map((h, i) => (
            <div key={i} className="hint pop-in">
              <span className="hint-no">
                {t.hintLabel}
                {i + 1}
              </span>
              <span>{h}</span>
            </div>
          ))}
          {revealed && (
            <div className="hint hint-answer pop-in">
              <span className="hint-no">{t.revealedLabel}</span>
              <span>{puzzle.solution}</span>
            </div>
          )}
        </div>

        <div className="hint-actions">
          {!allHints && (
            <button className="btn btn-ghost" onClick={showHint}>
              <Icon name="hint" size={20} />
              {t.hintButton}
              <span className="count">
                {hintsShown}/{puzzle.hints.length}
              </span>
            </button>
          )}
          {allHints && !revealed && (
            <button className="btn btn-ghost pop-in" onClick={reveal}>
              <Icon name="search" size={20} />
              {t.revealButton}
            </button>
          )}
          {revealed && (
            <button className="btn pop-in" onClick={() => solve(true)}>
              {t.proceedAfterReveal}
              <Icon name="arrow" />
            </button>
          )}
        </div>
      </section>

      {phase !== 'play' && (
        <div className="solved-layer">
          <div className="flash" />
          <div className="burst">
            {Array.from({ length: 18 }).map((_, i) => (
              <i key={i} style={{ ['--a' as any]: `${(i / 18) * 360}deg`, ['--d' as any]: `${(i % 3) * 40 + 160}px` }} />
            ))}
          </div>
          {phase === 'card' && (
            <div className="clue-wrap">
              <p className="solved-word">{C.story.solved.flash}</p>
              <div className="clue-card-in">
              <div className={`clue-card ${flipped ? 'flipped' : ''}`}>
                <div className="clue-face clue-back">
                  <span className="clue-emblem">
                    <Icon name="search" size={64} stroke={1.6} />
                  </span>
                  <span>TAMA調査隊</span>
                </div>
                <div className="clue-face clue-front">
                  <span className="label">{C.story.solved.cardLabel}</span>
                  <span className="clue-no">手がかり {mark}</span>
                  <span className="clue-name">{puzzle.clueName || puzzle.title}</span>
                  <span className="clue-floor">
                    {puzzle.floor} {puzzle.spotName}
                  </span>
                </div>
              </div>
              </div>
              {flipped && (
                <button className="btn btn-big pop-in" style={{ animationDelay: '.5s' }} onClick={onDone}>
                  {C.story.solved.button}
                  <Icon name="arrow" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
