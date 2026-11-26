import { useEffect, useState } from 'react';
import { C } from '../content';
import { Icon } from '../Icon';
import { sfx } from '../sound';

// 最後の一コマ：天狗の羽団扇の影と、杉の葉（説明はしない）
function Feather() {
  return (
    <div className="feather" aria-hidden="true">
      <svg viewBox="0 0 120 160" width="120" height="160">
        <path d="M60 8 C 98 18 114 52 104 86 C 96 112 76 124 60 126 C 44 124 24 112 16 86 C 6 52 22 18 60 8Z" fill="currentColor" />
        <path d="M60 126 V156" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
        <path d="M60 22 V118 M60 50 L34 34 M60 50 L86 34 M60 76 L28 60 M60 76 L92 60 M60 100 L34 88 M60 100 L86 88" stroke="rgba(255,255,255,.35)" strokeWidth="3" fill="none" />
      </svg>
      <span className="leaf" />
    </div>
  );
}

export function Goal({ venue, onNext }: { venue: boolean; onNext: () => void }) {
  const g = C.goal;
  const s = C.story.goal;
  const [step, setStep] = useState(0);
  useEffect(() => {
    const ts = [window.setTimeout(() => setStep(1), 900), window.setTimeout(() => (setStep(2), sfx.reveal()), 2600), window.setTimeout(() => setStep(3), 5200)];
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, []);
  const finish = () => {
    sfx.tap();
    onNext();
  };
  return (
    <>
    <div className="side-panel goal">
      <div className="panel-head">
        <span className="label">
          <Icon name="pin" size={16} /> {s.label}
        </span>
        <h2 className={step >= 1 ? 'type-in' : 'invisible'}>{s.heading}</h2>
      </div>
      {step >= 2 && (
        <div className="goal-place pop-in">
          <span className="goal-big">{g.place}</span>
          <span className="goal-spot">{g.spot}</span>
          <p className="goal-desc">{g.description}</p>
        </div>
      )}
      {step >= 2 && (
        <div className="goal-info">
          <div className="info-row pop-in" style={{ animationDelay: '.3s' }}>
            <Icon name="train" size={26} />
            <span>
              <small>{g.access.from}から電車で</small>
              <b className="num">{g.access.minutes}</b>
              <small>分</small>
              <em>{g.access.route}</em>
            </span>
          </div>
          <div className="info-row pop-in" style={{ animationDelay: '.5s' }}>
            <Icon name="gift" size={26} />
            <span className="perk">{g.perk}</span>
          </div>
        </div>
      )}
      {!venue && step >= 3 && (
        <p className="closing goal-closing">
          {g.closingLine}
          <small>本部長「{s.chief}」</small>
        </p>
      )}
      {!venue && step >= 2 && (
        <button
          className="btn btn-big pop-in"
          style={{ animationDelay: '.8s' }}
          onClick={finish}
        >
          {s.button}
          <Icon name="arrow" />
        </button>
      )}
    </div>
    {step >= 3 && <Feather />}
    {venue && step >= 3 && (
      <div className="venue-reveal">
        <div className="venue-band">
          {g.venueLines.map((l, i) => (
            <p key={i} className={i === 0 ? 'venue-1' : 'venue-2'} style={{ animationDelay: `${i * 1.1}s` }}>
              {l}
            </p>
          ))}
          <button className="btn btn-big pop-in" style={{ animationDelay: '2.4s' }} onClick={finish}>
            {s.button}
            <Icon name="arrow" />
          </button>
        </div>
      </div>
    )}
    </>
  );
}
