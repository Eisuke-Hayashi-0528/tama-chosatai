// 3Dワールドを画面全体の背景として描画し、地図ラベルを重ねる
import { useEffect, useRef } from 'react';
import { World, WorldMode } from './scene/World';

export interface StageProps {
  mode: WorldMode;
  highlight: string | null;
  locked: string[];
  solved: string[];
  labels: string[];
  labelText: Record<string, string>;
  onFloorTap?: (id: string) => void;
}

export function Stage({ mode, highlight, locked, solved, labels, labelText, onFloorTap }: StageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  const labelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const tapRef = useRef(onFloorTap);
  tapRef.current = onFloorTap;
  const visibleRef = useRef(labels);
  visibleRef.current = labels;

  useEffect(() => {
    const canvas = canvasRef.current!;
    let world: World;
    try {
      world = new World(canvas);
    } catch (e) {
      console.warn('WebGL unavailable', e);
      return;
    }
    worldRef.current = world;
    const fit = () => world.resize(window.innerWidth, window.innerHeight);
    fit();
    window.addEventListener('resize', fit);
    world.onFloorTap = (id) => tapRef.current?.(id);
    world.onFrame = (pts) => {
      for (const [k, p] of Object.entries(pts)) {
        const el = labelRefs.current[k];
        if (!el) continue;
        const show = p.on && visibleRef.current.includes(k);
        el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
        el.classList.toggle('on', show);
      }
    };
    world.start();
    return () => {
      window.removeEventListener('resize', fit);
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  useEffect(() => {
    worldRef.current?.setMode(mode);
  }, [mode]);
  useEffect(() => {
    worldRef.current?.setFloorState(highlight, locked, solved);
  }, [highlight, locked.join(','), solved.join(',')]);

  return (
    <div className="stage">
      <canvas ref={canvasRef} className="stage-canvas" />
      <div className="stage-labels" aria-hidden="true">
        {Object.entries(labelText).map(([k, text]) => (
          <div key={k} ref={(el) => (labelRefs.current[k] = el)} className={`map-label map-label-${k}`}>
            <span>{text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
