import { C, puzzles } from '../content';
import { Icon } from '../Icon';
import { sfx } from '../sound';

export function FloorMap({ solved, onOpen }: { solved: string[]; onOpen: (id: string) => void }) {
  const f = C.story.floormap;
  return (
    <div className="side-panel floormap">
      <div className="panel-head">
        <span className="label">
          <Icon name="map" size={16} /> {f.heading}
        </span>
        <h2>{f.sub}</h2>
      </div>
      <div className="floor-list">
        {C.floors.map((fl, i) => {
          const p = puzzles[fl.puzzleId];
          const locked = !p || p.locked;
          const done = solved.includes(fl.puzzleId);
          return (
            <button
              key={fl.floor}
              className={`floor-card ${locked ? 'locked' : done ? 'done' : 'open'}`}
              style={{ animationDelay: `${0.15 + (C.floors.length - i) * 0.08}s` }}
              onClick={() => {
                sfx.tap();
                onOpen(fl.puzzleId);
              }}
            >
              <span className="floor-no">{fl.floor}</span>
              <span className="floor-body">
                <span className="floor-name">
                  {fl.facility}
                  <small>調査ポイント{fl.point}</small>
                </span>
                <span className="floor-note">{fl.note}</span>
              </span>
              <span className="floor-state">
                {locked ? (
                  <>
                    <Icon name="lock" size={18} />
                    {f.locked}
                  </>
                ) : done ? (
                  <>
                    <Icon name="check" size={18} stroke={3} />
                    {f.solved}
                  </>
                ) : (
                  <>
                    <span className="live-dot" />
                    {f.available}
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <p className="qr-hint">
        <Icon name="qr" size={18} /> {f.qrHint}
      </p>
      <p className="panel-foot">{f.footer}</p>
    </div>
  );
}
