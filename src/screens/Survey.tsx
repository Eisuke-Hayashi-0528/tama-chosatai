import { useEffect, useState } from 'react';
import { C } from '../content';
import { logEvent } from '../storage';
import { sfx } from '../sound';

// 5段階の表情（線画）
function Face({ level }: { level: number }) {
  const mouth = ['M8 16.5c1.2-1.6 2.6-2.2 4-2.2s2.8.6 4 2.2', 'M8.5 15.8c1-.8 2.2-1.1 3.5-1.1s2.5.3 3.5 1.1', 'M8.5 15h7', 'M8.5 14.4c1 .9 2.2 1.3 3.5 1.3s2.5-.4 3.5-1.3', 'M7.8 13.6c1.1 2 2.6 2.9 4.2 2.9s3.1-.9 4.2-2.9'][level];
  return (
    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M9 10h.01M15 10h.01" strokeWidth="2.6" />
      <path d={mouth} />
    </svg>
  );
}

export function Survey({ onDone }: { onDone: () => void }) {
  const s = C.story.survey;
  const [answer, setAnswer] = useState<number | null>(null);
  const [left, setLeft] = useState(C.config.surveyReturnSeconds);
  useEffect(() => {
    if (answer == null) return;
    if (left <= 0) {
      onDone();
      return;
    }
    const t = window.setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [answer, left, onDone]);

  return (
    <div className="screen-center survey">
      <article className="dossier dossier-wide">
        {answer == null ? (
          <>
            <div className="dossier-head">
              <span className="label">最後に1問だけ</span>
              <span className="dossier-no">匿名・個人情報なし</span>
            </div>
            <h2 className="survey-q">{s.question}</h2>
            <div className="scale">
              {s.scale.map((label, i) => (
                <button
                  key={i}
                  className={`scale-btn lv${i}`}
                  onClick={() => {
                    sfx.correct();
                    logEvent('survey', null, i + 1);
                    setAnswer(i + 1);
                  }}
                >
                  <Face level={i} />
                  <span className="scale-n">{i + 1}</span>
                  <span className="scale-label">{label}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="thanks pop-in">
            <div className="thanks-badge">
              <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" />
              </svg>
            </div>
            <h2>{s.thanks}</h2>
            <p className="disclaimer">{C.story.common.disclaimer}</p>
            <p>
              <b>{left}</b>
              {s.returning}
            </p>
          </div>
        )}
      </article>
    </div>
  );
}
