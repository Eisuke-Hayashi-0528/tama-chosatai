import { C, puzzles } from '../content';

// 試作機の合言葉「{1F}の{2F}を聞き、{3F}を開く」。手がかりがそろうごとに空欄が埋まる。
export function Motto({ clues, fresh, big }: { clues: string[]; fresh?: string; big?: boolean }) {
  const tpl = C.story.record.mottoTemplate as string[];
  return (
    <p className={`motto ${big ? 'motto-big' : ''}`}>
      {tpl.map((part, i) => {
        const m = part.match(/^\{(\w+)\}$/);
        if (!m) return <span key={i} className="motto-glue">{part}</span>;
        const p = puzzles[m[1]];
        const has = !!p && clues.includes(p.clueId);
        const word = p?.memoWord || '？？';
        return (
          <span key={i} className={`motto-slot ${has ? 'filled' : ''} ${fresh === m[1] ? 'fresh' : ''}`} style={{ animationDelay: `${0.2 + i * 0.25}s` }}>
            {has ? word : '＿＿'}
          </span>
        );
      })}
    </p>
  );
}
