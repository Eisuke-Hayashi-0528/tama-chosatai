import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { C, FLOOR_IDS, puzzles } from './content';
import { Stage } from './Stage';
import type { WorldMode } from './scene/World';
import { beginSession, logEvent, readProgress, readSettings, resetLog, Settings, writeProgress, writeSettings } from './storage';
import { setSoundEnabled, sfx } from './sound';
import { Icon } from './Icon';
import { Attract } from './screens/Attract';
import { Prologue } from './screens/Prologue';
import { FloorMap } from './screens/FloorMap';
import { PuzzleScreen } from './screens/Puzzle';
import { Discovery } from './screens/Discovery';
import { RecordScreen } from './screens/Record';
import { Goal } from './screens/Goal';
import { Finale } from './screens/Finale';
import { Survey } from './screens/Survey';
import { Bridge } from './screens/Bridge';
import { Admin } from './screens/Admin';

export type Screen = 'attract' | 'prologue' | 'floormap' | 'puzzle' | 'discovery' | 'record' | 'finale' | 'goal' | 'bridge' | 'survey' | 'admin';

const params = new URLSearchParams(location.search);
// Artifact（claude.ai）ではクエリが使えないため、#admin / #spot-1F / #venue / #venue-off / #reset も受け付ける
{
  const h = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (h === 'admin') params.set('admin', '1');
  else if (h === 'reset') params.set('reset', '1');
  else if (h === 'record') params.set('screen', 'record');
  else if (h === 'venue') params.set('venue', 'hachioji');
  else if (h === 'venue-off') params.set('venue', 'off');
  else if (/^spot-/i.test(h)) params.set('spot', h.slice(5));
}

export interface HotState {
  screen?: Screen;
  puzzleId?: string;
  clues?: string[];
}

function initialSettings(): Settings {
  const s = readSettings({ venue: C.config.venueModeDefault, sound: C.config.soundDefault });
  if (params.get('venue') === 'hachioji') s.venue = true;
  if (params.get('venue') === 'off') s.venue = false;
  return s;
}

export function App({ initial }: { initial?: HotState }) {
  const [screen, setScreen] = useState<Screen>(initial?.screen ?? 'attract');
  const [puzzleId, setPuzzleId] = useState(initial?.puzzleId ?? '1F');
  const [clues, setClues] = useState<string[]>(() => initial?.clues ?? readProgress());
  const [settings, setSettings] = useState<Settings>(initialSettings);
  const [toast, setToast] = useState<string | null>(null);
  const [solvedStage, setSolvedStage] = useState(false);
  const [finaleOpen, setFinaleOpen] = useState(false);
  const [staffDone, setStaffDone] = useState(false);
  const [idleLeft, setIdleLeft] = useState<number | null>(null);
  const [fadeKey, setFadeKey] = useState(0);
  const lastActive = useRef(Date.now());
  const toastTimer = useRef<number>();

  useEffect(() => {
    setSoundEnabled(settings.sound);
    writeSettings(settings);
  }, [settings]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const go = useCallback((s: Screen) => {
    setScreen(s);
    if (s !== 'finale') setFinaleOpen(false);
    setFadeKey((k) => k + 1);
    lastActive.current = Date.now();
  }, []);

  const startSession = useCallback(() => {
    beginSession();
    setClues([]);
    setStaffDone(false);
    writeProgress([]);
    logEvent('start');
  }, []);

  const openSpot = useCallback(
    (spot: string, via: 'qr' | 'tap') => {
      const p = puzzles[spot];
      logEvent('qr_scan', spot, via);
      if (!p || p.locked) {
        showToast(C.story.common.lockedToast);
        if (via === 'qr') go('floormap');
        return;
      }
      setPuzzleId(spot);
      setSolvedStage(false);
      go('puzzle');
    },
    [go, showToast]
  );

  const goAttract = useCallback(() => {
    setClues([]);
    writeProgress([]);
    setIdleLeft(null);
    setSolvedStage(false);
    go('attract');
  }, [go]);

  // URLパラメータ
  useEffect(() => {
    if (params.get('reset') === '1') {
      resetLog();
      setClues([]);
      showToast('記録を初期化しました');
    }
    const spot = params.get('spot');
    if (params.get('admin') === '1') go('admin');
    else if (params.get('screen') === 'record') go('record');
    else if (spot && FLOOR_IDS.includes(spot.toUpperCase())) {
      startSession();
      openSpot(spot.toUpperCase(), 'qr');
    }
    // パラメータはURLから消しておく（再読込で二重計測しない）
    if (location.search || location.hash) {
      try {
        history.replaceState(null, '', location.pathname);
      } catch {
        /* noop */
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 修正を公開し直したとき、今いる画面を保ったまま差し替える（claude.ai Artifact のホットリロード）
  const hotRef = useRef<HotState>({});
  hotRef.current = { screen, puzzleId, clues };
  useEffect(() => {
    try {
      (window as any).claude?.hot?.snapshot?.(() => hotRef.current);
    } catch {
      /* noop */
    }
  }, []);

  // 放置タイマー
  useEffect(() => {
    const mark = () => {
      lastActive.current = Date.now();
    };
    window.addEventListener('pointerdown', mark, { passive: true });
    window.addEventListener('keydown', mark);
    const iv = window.setInterval(() => {
      if (screen === 'attract' || screen === 'admin') return;
      const idleMs = Date.now() - lastActive.current;
      const limit = C.config.idleSeconds * 1000;
      const confirmMs = C.config.idleConfirmSeconds * 1000;
      if (idleMs >= limit + confirmMs) goAttract();
      else if (idleMs >= limit) setIdleLeft(Math.ceil((limit + confirmMs - idleMs) / 1000));
      else setIdleLeft(null);
    }, 250);
    return () => {
      window.removeEventListener('pointerdown', mark);
      window.removeEventListener('keydown', mark);
      window.clearInterval(iv);
    };
  }, [screen, goAttract]);

  const addClue = useCallback((id: string) => {
    setClues((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      writeProgress(next);
      const all = FLOOR_IDS.map((f) => puzzles[f]?.clueId).filter(Boolean);
      if (all.every((c) => next.includes(c!))) logEvent('complete', null, next.length);
      return next;
    });
  }, []);

  const worldMode: WorldMode = screen === 'puzzle' ? (solvedStage ? 'solved' : 'puzzle') : screen === 'finale' ? (finaleOpen ? 'finale' : 'record') : screen === 'bridge' ? 'finale' : screen;
  const solvedFloors = FLOOR_IDS.filter((f) => puzzles[f] && clues.includes(puzzles[f].clueId));
  const lockedFloors = FLOOR_IDS.filter((f) => !puzzles[f] || puzzles[f].locked);
  const labels = useMemo(() => {
    if (screen === 'attract') return ['tib', 'tama'];
    if (screen === 'discovery') return ['tib', 'tama'];
    if (screen === 'finale') return ['tama'];
    if (screen === 'goal') return ['hachioji'];
    if (screen === 'bridge') return ['tama'];
    return [];
  }, [screen]);

  const puzzle = puzzles[puzzleId];

  return (
    <div className={`app screen-${screen}`} onPointerDown={() => sfx.unlock()}>
      <Stage
        mode={worldMode}
        highlight={screen === 'puzzle' ? puzzleId : null}
        locked={lockedFloors}
        solved={solvedFloors}
        labels={labels}
        labelText={{ tib: 'TIB（丸の内）', tama: '多摩', hachioji: C.goal.place }}
        onFloorTap={(id) => {
          sfx.tap();
          openSpot(id, 'tap');
        }}
      />
      <div className="vignette" />

      {screen !== 'attract' && screen !== 'admin' && (
        <header className="hud">
          <div className="hud-logo">
            <span className="hud-mark">
              <Icon name="search" size={18} stroke={2.4} />
            </span>
            {C.story.title}
          </div>
          <div className="hud-actions">
            <button className="hud-btn" aria-label="音のオン・オフ" onClick={() => setSettings((s) => ({ ...s, sound: !s.sound }))}>
              <Icon name={settings.sound ? 'soundOn' : 'soundOff'} />
            </button>
            <button className="hud-btn hud-btn-text" onClick={goAttract}>
              <Icon name="home" size={18} />
              {C.story.common.restart}
            </button>
          </div>
        </header>
      )}

      <main className="layer" key={fadeKey}>
        {screen === 'attract' && (
          <Attract
            onStart={() => {
              sfx.tap();
              startSession();
              go('prologue');
            }}
            onAdmin={() => go('admin')}
            sound={settings.sound}
            onToggleSound={() => setSettings((s) => ({ ...s, sound: !s.sound }))}
          />
        )}
        {screen === 'prologue' && <Prologue onNext={() => go('floormap')} />}
        {screen === 'floormap' && <FloorMap solved={solvedFloors} onOpen={(id) => openSpot(id, 'tap')} />}
        {screen === 'puzzle' && puzzle && (
          <PuzzleScreen
            puzzle={puzzle}
            onSolvedStage={() => setSolvedStage(true)}
            onDone={() => {
              addClue(puzzle.clueId);
              go('discovery');
            }}
          />
        )}
        {screen === 'discovery' && puzzle && <Discovery puzzle={puzzle} clues={clues} onNext={() => go('record')} />}
        {screen === 'record' && (
          <RecordScreen
            clues={clues}
            staffDone={staffDone}
            onStaffDone={() => setStaffDone(true)}
            onNext={() => go('floormap')}
            onComplete={() => go('finale')}
            onFastForward={() => {
              FLOOR_IDS.forEach((f) => puzzles[f] && addClue(puzzles[f].clueId));
              go('finale');
            }}
          />
        )}
        {screen === 'finale' && <Finale onOpened={() => setFinaleOpen(true)} onNext={() => go('goal')} />}
        {screen === 'goal' && <Goal venue={settings.venue} onNext={() => go('bridge')} />}
        {screen === 'bridge' && <Bridge onNext={() => go('survey')} />}
        {screen === 'survey' && <Survey onDone={goAttract} />}
        {screen === 'admin' && <Admin settings={settings} setSettings={setSettings} onExit={goAttract} onToast={showToast} />}
      </main>

      {toast && <div className="toast">{toast}</div>}

      {idleLeft != null && (
        <div className="modal-back">
          <div className="modal">
            <p className="modal-title">{C.story.common.idleConfirm}</p>
            <p className="modal-count">{idleLeft}</p>
            <div className="modal-actions">
              <button
                className="btn btn-ghost"
                onClick={() => {
                  lastActive.current = Date.now();
                  setIdleLeft(null);
                }}
              >
                {C.story.common.idleStay}
              </button>
              <button className="btn" onClick={goAttract}>
                {C.story.common.idleBack}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
