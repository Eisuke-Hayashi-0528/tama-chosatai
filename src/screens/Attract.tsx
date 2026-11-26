import { useRef, useState } from 'react';
import { C } from '../content';
import { Icon } from '../Icon';

export function Attract({ onStart, onAdmin, sound, onToggleSound }: { onStart: () => void; onAdmin: () => void; sound: boolean; onToggleSound: () => void }) {
  const s = C.story;
  const timer = useRef<number>();
  const [pressing, setPressing] = useState(false);
  const holdMs = C.config.adminLongPressSeconds * 1000;

  const startHold = (e: React.PointerEvent) => {
    e.stopPropagation();
    setPressing(true);
    timer.current = window.setTimeout(() => {
      setPressing(false);
      onAdmin();
    }, holdMs);
  };
  const endHold = (e: React.PointerEvent) => {
    e.stopPropagation();
    setPressing(false);
    window.clearTimeout(timer.current);
  };

  return (
    <div className="attract" onClick={onStart}>
      <div className="attract-title">
        <div className="attract-kicker">
          <span className="dot" /> TOKYO INNOVATION BASE × TAMA
        </div>
        <h1 className="logo3d" aria-label={s.title}>
          <span className="logo-tama">TAMA</span>
          <span className="logo-jp">調査隊</span>
        </h1>
        <p className="attract-sub">{s.subtitle}</p>
      </div>
      <div className="attract-cta">
        <span className="cta-ring" />
        <Icon name="search" size={26} stroke={2.4} />
        {s.attract.tapToStart}
      </div>
      <div className="attract-badge">{s.attract.badge}</div>
      <button
        className="attract-sound"
        aria-label="音のオン・オフ"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSound();
        }}
      >
        <Icon name={sound ? 'soundOn' : 'soundOff'} />
      </button>
      {/* 右上の隅：3秒長押しで運営画面 */}
      <div
        className={`admin-corner ${pressing ? 'pressing' : ''}`}
        style={{ ['--hold' as any]: `${holdMs}ms` }}
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerLeave={endHold}
        onPointerCancel={endHold}
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  );
}
