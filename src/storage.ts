// localStorage の読み書き（キーは tama-demo: から始める）。失敗しても体験は止めない。
const P = 'tama-demo:';

function get<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(P + key);
    return v == null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}
function set(key: string, value: unknown) {
  try {
    localStorage.setItem(P + key, JSON.stringify(value));
  } catch {
    /* 保存できなくても続行 */
  }
}
function del(key: string) {
  try {
    localStorage.removeItem(P + key);
  } catch {
    /* noop */
  }
}

export type EventType = 'start' | 'qr_scan' | 'puzzle_solved' | 'hint_used' | 'answer_revealed' | 'complete' | 'survey' | 'hub_view' | 'hub_choice' | 'newsletter_tap' | 'staff_mission';
export interface LogEvent {
  type: EventType;
  spot: string | null;
  timestamp: number;
  value: number | string | null;
  session: string;
}

let memLog: LogEvent[] | null = null;
export function readLog(): LogEvent[] {
  if (memLog) return memLog;
  memLog = get<LogEvent[]>('log', []);
  return memLog;
}
let session = newSessionId();
function newSessionId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
export function beginSession() {
  session = newSessionId();
}
export function logEvent(type: EventType, spot: string | null = null, value: LogEvent['value'] = null) {
  const log = readLog();
  log.push({ type, spot, timestamp: Date.now(), value, session });
  set('log', log);
}
export function resetLog() {
  memLog = [];
  del('log');
  del('progress');
}

export interface Settings {
  venue: boolean;
  sound: boolean;
}
export function readSettings(defaults: Settings): Settings {
  return { ...defaults, ...get<Partial<Settings>>('settings', {}) };
}
export function writeSettings(s: Settings) {
  set('settings', s);
}

export function readProgress(): string[] {
  return get<string[]>('progress', []);
}
export function writeProgress(clues: string[]) {
  set('progress', clues);
}

export function toCSV(log: LogEvent[]): string {
  const rows = [['type', 'spot', 'timestamp', 'datetime', 'value', 'session']];
  for (const e of log) rows.push([e.type, e.spot ?? '', String(e.timestamp), new Date(e.timestamp).toISOString(), e.value == null ? '' : String(e.value), e.session]);
  return rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(',')).join('\n');
}
