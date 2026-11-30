// content/*.json と assets/ をまとめて読み込む。文章・数字はすべてここ経由で参照する。
import config from '../content/config.json';
import story from '../content/story.json';
import facts from '../content/facts.json';
import goal from '../content/goal.json';
import floors from '../content/floors.json';
import sampleMetrics from '../content/sample_metrics.json';
import hub from '../content/hub.json';

export interface Puzzle {
  id: string;
  floor: string;
  spotName: string;
  title: string;
  question: string;
  image: string;
  answerType: 'text' | 'choice';
  answers: string[];
  choices: string[];
  hints: string[];
  solution: string;
  clueId: string;
  clueName?: string;
  nextScreen?: string;
  locked?: boolean;
  phenomenon?: string;
  search?: string;
  memoWord?: string;
  factIndex?: number;
  discoveryHeading?: string;
  fragment?: { type: 'log' | 'recording' | 'memo'; label: string; lines: string[] };
  tibSpot?: { name: string; real: string; story: string };
  ar?: { url: string; label: string };
}

const puzzleModules = import.meta.glob('../content/puzzles/*.json', { eager: true, import: 'default' }) as Record<string, Puzzle>;
export const puzzles: Record<string, Puzzle> = {};
for (const p of Object.values(puzzleModules)) puzzles[p.id] = p;

// 画像：SVGはインライン（Webフォントを効かせるため）、それ以外はURLで扱う
const svgRaw = import.meta.glob('../assets/**/*.svg', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
const imgUrl = import.meta.glob('../assets/**/*.{png,jpg,jpeg,webp,gif}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export function resolveAsset(path: string): { svg?: string; url?: string } | null {
  if (!path) return null;
  const key = '../' + path.replace(/^\.?\//, '');
  if (svgRaw[key]) return { svg: svgRaw[key] };
  if (imgUrl[key]) return { url: imgUrl[key] };
  return null;
}

export type Fact = { label: string; pre: string; value: string; countTo?: number; post: string; detail: string; source: string };

export const C = {
  config,
  story,
  facts: facts.facts as Fact[],
  goal,
  hub,
  floors: floors.floors,
  sample: sampleMetrics
};
export const FLOOR_IDS = ['1F', '2F', '3F'];
