import { useEffect, useState } from 'react';
import { C, puzzles, FLOOR_IDS } from '../content';
import { Icon } from '../Icon';
import { sfx } from '../sound';
import { Motto } from './Motto';
import { Novel } from '../Novel';

// 事件の全容：合言葉 → 最後の記録（手紙）→ 本部長の告白 → 道が開く
export function Finale({ onOpened, onNext }: { onOpened: () => void; onNext: () => void }) {
  const f = C.story.finale;
  const [step, setStep] = useState(0);
  const all = FLOOR_IDS.map((id) => puzzles[id]?.clueId).filter(Boolean) as string[];
  useEffect(() => {
    if (step === 4) {
      onOpened();
      sfx.correct();
      const t = window.setTimeout(() => setStep(5), 2600);
      return () => window.clearTimeout(t);
    }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => {
    sfx.tap();
    setStep((s) => s + 1);
  };

  return (
    <div className={`screen-center finale finale-step-${step}`}>
      {step === 0 && (
        <article className="finale-card pop-in" key="motto">
          <span className="label">{f.mottoHeading}</span>
          <Motto clues={all} big />
          <button className="btn btn-big pop-in" style={{ animationDelay: '1.8s' }} onClick={next}>
            記録を再生する <Icon name="arrow" />
          </button>
        </article>
      )}
      {step === 1 && <Novel lines={(f as any).twist} speaker={C.story.characters.chief.name} finishLabel="装置に残された記録を読む" onDone={next} dark />}
      {step === 2 && (
        <article className="letter pop-in" key="letter">
          <span className="label">{f.letterLabel}</span>
          <div className="letter-body">
            {f.letter.map((l, i) => (
              <p key={i} style={{ animationDelay: `${0.3 + i * 0.7}s` }}>
                {l}
              </p>
            ))}
          </div>
          <p className="letter-sign" style={{ animationDelay: `${0.3 + f.letter.length * 0.7}s` }}>
            {f.signature}
          </p>
          <button className="btn btn-big pop-in" style={{ animationDelay: `${1 + f.letter.length * 0.7}s` }} onClick={next}>
            次へ <Icon name="arrow" />
          </button>
        </article>
      )}
      {step === 3 && <Novel lines={f.chief} speaker={C.story.characters.chief.name} finishLabel={f.openButton} onDone={next} dark />}
      {step >= 4 && (
        <div className="opened">
          <p className="opened-text">{f.opened}</p>
          {step === 5 && (
            <button className="btn btn-big pop-in" onClick={onNext}>
              {f.button} <Icon name="arrow" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
