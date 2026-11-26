import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { C } from '../content';
import { Icon } from '../Icon';
import { logEvent } from '../storage';
import { sfx } from '../sound';

// ゴールのあと：物語の外にある「現実の道の向こう側」（多摩の起業拠点）とメルマガ登録
export function newsletterUrl(via: 'qr' | 'tap', choice: string | null) {
  const base = C.config.newsletterUrl;
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}src=${encodeURIComponent(C.config.newsletterSrc)}&via=${via}${choice ? `&type=${choice}` : ''}`;
}

export function Bridge({ onNext }: { onNext: () => void }) {
  const h = C.hub;
  const n = h.newsletter;
  const b = C.story.bridge;
  const [choice, setChoice] = useState<string | null>(null);
  const [qr, setQr] = useState('');
  useEffect(() => {
    logEvent('hub_view');
  }, []);
  useEffect(() => {
    if (!choice) return;
    QRCode.toString(newsletterUrl('qr', choice), { type: 'svg', margin: 0, color: { dark: '#1E3F46', light: '#FFFFFF' }, errorCorrectionLevel: 'M' })
      .then(setQr)
      .catch(() => setQr(''));
  }, [choice]);
  const open = () => {
    sfx.correct();
    logEvent('newsletter_tap', null, choice);
    try {
      window.open(newsletterUrl('tap', choice), '_blank', 'noopener');
    } catch {
      /* noop */
    }
  };
  return (
    <div className="screen-center bridge">
      <article className="dossier dossier-wide bridge-card">
        <div className="dossier-head">
          <span className="label real-label">
            <Icon name="pin" size={16} /> {h.realLabel}
          </span>
        </div>
        <h2 className="bridge-heading">{h.heading}</h2>
        <p className="bridge-lead">{h.lead}</p>

        {!choice && (
          <div className="bridge-choice">
            <p className="bridge-q">{b.question}</p>
            <div className="choice-row">
              {b.choices.map((c, i) => (
                <button
                  key={c.id}
                  className="choice-card pop-in"
                  style={{ animationDelay: `${0.2 + i * 0.15}s` }}
                  onClick={() => {
                    sfx.tap();
                    logEvent('hub_choice', null, c.id);
                    setChoice(c.id);
                  }}
                >
                  <span className="choice-icon">
                    <Icon name={c.id === 'start' ? 'star' : 'flask'} size={28} />
                  </span>
                  <b>{c.title}</b>
                  <small>{c.sub}</small>
                </button>
              ))}
            </div>
          </div>
        )}

        {choice && (
          <div className="bridge-grid">
            {choice === 'start' ? (
              <section className="hub-card pop-in" style={{ animationDelay: '.1s' }}>
                <span className="hub-place">
                  <Icon name="pin" size={18} /> {h.facility.place}
                </span>
                <b className="hub-name">{h.facility.name}</b>
                <span className="hub-sub">{h.facility.sub}</span>
                <ul className="hub-points">
                  {h.facility.points.map((p, i) => (
                    <li key={i}>
                      <Icon name="check" size={16} stroke={3} />
                      {p}
                    </li>
                  ))}
                </ul>
                <span className="hub-catch">{h.facility.line}</span>
                <span className="hub-access">
                  <Icon name="train" size={18} />
                  {h.facility.access}
                </span>
              </section>
            ) : (
              <section className="hub-card hub-field pop-in" style={{ animationDelay: '.1s' }}>
                <span className="hub-place">
                  <Icon name="map" size={18} /> {h.field.place}
                </span>
                <b className="hub-name">{h.field.name}</b>
                <span className="hub-sub">{h.field.sub}</span>
                <ul className="hub-points">
                  {h.field.points.map((p, i) => (
                    <li key={i}>
                      <Icon name="check" size={16} stroke={3} />
                      {p}
                    </li>
                  ))}
                </ul>
                <span className="hub-catch">{h.field.line}</span>
                <span className="hub-access">
                  <Icon name="pin" size={18} />
                  {h.field.access}
                </span>
              </section>
            )}
          <section className="news-card pop-in" style={{ animationDelay: '.35s' }}>
            <span className="label news-label">{n.label}</span>
            <b className="news-heading">{n.heading}</b>
            <p className="news-text">{n.text}</p>
            <div className="news-qr-row">
              {qr && <span className="news-qr" dangerouslySetInnerHTML={{ __html: qr }} />}
              <span className="news-qr-note">
                <Icon name="qr" size={18} />
                {n.qrNote}
              </span>
            </div>
            <button className="btn btn-glow news-btn" onClick={open}>
              {n.button}
              <Icon name="arrow" />
            </button>
            <small className="news-privacy">{n.privacy}</small>
          </section>
            <button className="link-btn rechoose" onClick={() => (sfx.tap(), setChoice(null))}>
              {b.rechoose}
            </button>
          </div>
        )}

        <p className="bridge-line">{h.bridgeLine}</p>
        <div className="dossier-foot">
          <button
            className="btn btn-big btn-ghost"
            onClick={() => {
              sfx.tap();
              onNext();
            }}
          >
            {n.next}
            <Icon name="arrow" />
          </button>
        </div>
      </article>
    </div>
  );
}
