// 効果音はWebAudioで合成（ファイル不要・オフライン可）。短く控えめに。
let ctx: AudioContext | null = null;
let enabled = true;
export function setSoundEnabled(v: boolean) {
  enabled = v;
}
function ac(): AudioContext | null {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}
function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.12) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}
export const sfx = {
  unlock() {
    ac();
  },
  tap() {
    if (enabled) tone(880, 0, 0.08, 'triangle', 0.06);
  },
  type() {
    if (enabled) tone(1320, 0, 0.03, 'square', 0.015);
  },
  wrong() {
    if (!enabled) return;
    tone(220, 0, 0.14, 'triangle', 0.1);
    tone(185, 0.1, 0.18, 'triangle', 0.1);
  },
  correct() {
    if (!enabled) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.07, 0.35, 'triangle', 0.1));
  },
  flip() {
    if (enabled) tone(600, 0, 0.12, 'sine', 0.05);
  },
  reveal() {
    if (!enabled) return;
    [392, 523.25, 659.25].forEach((f, i) => tone(f, i * 0.12, 0.5, 'sine', 0.08));
  }
};
