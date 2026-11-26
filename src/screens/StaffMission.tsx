import { useState } from 'react';
import { C } from '../content';
import { Icon } from '../Icon';
import { normalizeAnswer } from '../normalize';
import { logEvent } from '../storage';
import { sfx } from '../sound';

// 特命：コミュニティマネージャーに声をかけて合言葉をもらう（任意・ゲームの進行には影響しない）
export function StaffMission({ done, onDone }: { done: boolean; onDone: () => void }) {
  const s = C.story.staff;
  const [open, setOpen] = useState(false);
  const [v, setV] = useState('');
  const [wrong, setWrong] = useState(false);
  if (done)
    return (
      <div className="staff staff-done pop-in">
        <span className="staff-badge">
          <Icon name="users" size={22} />
        </span>
        <span>
          <b>{s.done}</b>
          <small>{s.doneNote}</small>
        </span>
      </div>
    );
  const submit = () => {
    const ok = C.config.staffCodes.some((c) => normalizeAnswer(c) === normalizeAnswer(v));
    if (ok) {
      sfx.correct();
      logEvent('staff_mission');
      onDone();
    } else {
      sfx.wrong();
      setWrong(true);
    }
  };
  return (
    <div className={`staff ${open ? 'open' : ''}`}>
      <button className="staff-head" onClick={() => (sfx.tap(), setOpen((o) => !o))}>
        <span className="staff-badge">
          <Icon name="users" size={22} />
        </span>
        <span className="staff-title">
          <small>{s.label}</small>
          <b>{s.heading}</b>
        </span>
        <Icon name={open ? 'close' : 'arrow'} size={18} />
      </button>
      {open && (
        <div className="staff-body">
          <p>{s.text}</p>
          <form
            className="staff-form"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <input
              value={v}
              placeholder={s.placeholder}
              onChange={(e) => (setV(e.target.value), setWrong(false))}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
            <button className="btn btn-sm" type="submit" disabled={!v.trim()}>
              {s.submit}
            </button>
          </form>
          {wrong && <small className="staff-wrong">{s.wrong}</small>}
        </div>
      )}
    </div>
  );
}
