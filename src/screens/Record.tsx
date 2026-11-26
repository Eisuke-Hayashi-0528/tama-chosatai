import { C, FLOOR_IDS, puzzles } from '../content';
import { Icon } from '../Icon';
import { sfx } from '../sound';
import { Motto } from './Motto';
import { StaffMission } from './StaffMission';

export function RecordScreen({ clues, staffDone, onStaffDone, onNext, onComplete, onFastForward }: { clues: string[]; staffDone: boolean; onStaffDone: () => void; onNext: () => void; onComplete: () => void; onFastForward: () => void }) {
  const r = C.story.record;
  const slots = FLOOR_IDS.map((f, i) => ({ f, i, p: puzzles[f] }));
  const got = slots.filter((s) => s.p && clues.includes(s.p.clueId)).length;
  const complete = got === slots.length;
  const marks = ['①', '②', '③'];
  return (
    <div className="screen-center record">
      <article className="dossier dossier-wide">
        <div className="dossier-clip" />
        <div className="dossier-head">
          <span className="label">
            <Icon name="doc" size={16} /> {r.heading}
          </span>
          <span className="progress-text">
            <b>{got}</b>/{slots.length} {r.progressSuffix}
          </span>
        </div>
        <div className="progress-bar">
          <span style={{ width: `${(got / slots.length) * 100}%` }} />
        </div>
        <div className="slots">
          {slots.map(({ f, i, p }) => {
            const has = !!p && clues.includes(p.clueId);
            return (
              <div key={f} className={`slot ${has ? 'has' : 'empty'}`} style={{ animationDelay: `${0.2 + i * 0.15}s` }}>
                <span className="slot-floor">
                  {f} {p?.spotName}
                </span>
                <span className="slot-icon">{has ? <Icon name="check" size={34} stroke={3} /> : <Icon name="lock" size={30} />}</span>
                <span className="slot-name">
                  手がかり{marks[i]}
                  <b className={has ? '' : 'blurred'}>{p?.clueName || p?.title}</b>
                </span>
                {has ? <span className="slot-word">{p?.memoWord}</span> : <span className="slot-note">{r.lockedNote}</span>}
              </div>
            );
          })}
        </div>
        <div className="motto-box record-motto">
          <span className="label">{r.mottoLabel}</span>
          <Motto clues={clues} />
        </div>
        <StaffMission done={staffDone} onDone={onStaffDone} />
        <div className="dossier-foot record-foot">
          {complete ? (
            <button className="btn btn-big btn-glow" onClick={() => (sfx.reveal(), onComplete())}>
              {r.completeButton}
              <Icon name="arrow" />
            </button>
          ) : (
            <>
              <button className="btn btn-big" onClick={() => (sfx.tap(), onNext())}>
                {r.button}
                <Icon name="arrow" />
              </button>
              {C.config.demoFastForward && (
                <button className="link-btn" onClick={() => (sfx.tap(), onFastForward())}>
                  {r.fastForward}
                </button>
              )}
            </>
          )}
        </div>
      </article>
    </div>
  );
}
