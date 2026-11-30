// ノベルゲーム風の会話シーン（立ち絵＋名前＋セリフ枠＋差し込みカード）
import { useEffect, useState } from 'react';
import { C, resolveAsset } from './content';
import { Chief, Face } from './Chief';
import { sfx } from './sound';
import { Icon } from './Icon';

export interface NovelLine {
  text: string;
  face?: string;
  cut?: string;
}

function CutArt({ id }: { id: string }) {
  // 差し込みカードの小さな挿絵（線画）
  const s = { fill: 'none', stroke: '#1E3F46', strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (id === 'window')
    return (
      <svg viewBox="0 0 160 110">
        <rect x="0" y="0" width="160" height="110" fill="#DFF0E5" />
        <path d="M0 78 C30 50 52 56 74 70 C96 52 126 44 160 66 V110 H0Z" fill="#3DB166" />
        <path d="M0 92 C40 76 90 82 160 88 V110 H0Z" fill="#31A85B" />
        <circle cx="122" cy="26" r="10" fill="#F2D45C" />
        <rect x="6" y="6" width="148" height="98" rx="4" {...s} strokeWidth={6} stroke="#fff" />
        <path d="M80 6 V104 M6 55 H154" {...s} stroke="#fff" strokeWidth={5} />
      </svg>
    );
  if (id === 'log')
    return (
      <svg viewBox="0 0 160 110">
        <rect width="160" height="110" fill="#F0F8F3" />
        <rect x="20" y="70" width="120" height="14" rx="3" fill="#1E3F46" opacity=".2" />
        <g transform="rotate(-8 80 60)">
          <rect x="14" y="44" width="124" height="28" rx="14" {...s} fill="#B48A68" />
          <ellipse cx="136" cy="58" rx="9" ry="14" {...s} fill="#E8CFA8" />
        </g>
        <g transform="rotate(6 80 40)">
          <rect x="24" y="22" width="110" height="24" rx="12" {...s} fill="#9C7656" />
          <ellipse cx="132" cy="34" rx="8" ry="12" {...s} fill="#E8CFA8" />
        </g>
      </svg>
    );
  if (id === 'memo')
    return (
      <svg viewBox="0 0 160 110">
        <rect width="160" height="110" fill="#F0F8F3" />
        <rect x="40" y="70" width="80" height="26" rx="6" {...s} fill="#F6C3A8" />
        {[
          [30, 20, -14, '#fff'],
          [74, 12, 8, '#F2D45C'],
          [104, 34, -6, '#fff'],
          [56, 40, 12, '#F6C3A8']
        ].map(([x, y, r, c], i) => (
          <g key={i} transform={`rotate(${r} ${Number(x) + 14} ${Number(y) + 10})`}>
            <rect x={x as number} y={y as number} width="30" height="22" {...s} fill={c as string} strokeWidth={2.4} />
            <path d={`M${Number(x) + 5} ${Number(y) + 8} h18 M${Number(x) + 5} ${Number(y) + 14} h12`} {...s} strokeWidth={1.6} />
          </g>
        ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 160 110">
      <rect width="160" height="110" fill="#1E3F46" />
      <circle cx="80" cy="55" r="34" fill="#3DB166" opacity=".25" />
      <ellipse cx="80" cy="55" rx="34" ry="12" fill="none" stroke="#F2D45C" strokeWidth="3" />
      <ellipse cx="80" cy="55" rx="12" ry="30" fill="none" stroke="#F2D45C" strokeWidth="3" transform="rotate(30 80 55)" />
      <polygon points="80,38 96,55 80,72 64,55" fill="#fff" />
      <rect x="56" y="86" width="48" height="10" rx="4" fill="#2C5660" />
    </svg>
  );
}

export function Novel({
  lines,
  speaker,
  finishLabel,
  onDone,
  caseLabel,
  caseTitle,
  cuts,
  dark
}: {
  lines: NovelLine[];
  speaker: string;
  finishLabel: string;
  onDone: () => void;
  caseLabel?: string;
  caseTitle?: string;
  cuts?: Record<string, string>;
  dark?: boolean;
}) {
  const [intro, setIntro] = useState(!!caseTitle);
  const [idx, setIdx] = useState(0);
  const [n, setN] = useState(0);
  const line = lines[idx];
  const full = line.text;
  const typing = n < full.length;
  const last = idx === lines.length - 1;
  const chief: any = C.story.characters?.chief || {};
  const faceKey = ((line as any)?.face as string) || 'normal';
  // 表情ごとの画像（images.normal など）→ 1枚の画像（image）→ コードで描いたイラスト の順に使う
  const img = resolveAsset((chief.images && (chief.images[faceKey] || chief.images.normal)) || chief.image || '');

  useEffect(() => {
    if (!intro) return;
    const t = window.setTimeout(() => setIntro(false), 2300);
    return () => window.clearTimeout(t);
  }, [intro]);

  useEffect(() => setN(0), [idx]);
  useEffect(() => {
    if (intro || !typing) return;
    const ch = full[n];
    const delay = ch === '。' || ch === '、' ? 150 : ch === '…' ? 110 : 36;
    const t = window.setTimeout(() => {
      setN((v) => v + 1);
      if (n % 3 === 0) sfx.type();
    }, delay);
    return () => window.clearTimeout(t);
  }, [n, typing, full, intro]);

  const advance = () => {
    if (intro) return setIntro(false);
    if (typing) return setN(full.length);
    if (!last) {
      sfx.tap();
      setIdx((i) => i + 1);
    }
  };

  // ここまでに出てきた差し込みカード（最新を大きく）
  const shownCuts = lines
    .slice(0, idx + 1)
    .map((l) => l.cut)
    .filter((c, i, a): c is string => !!c && a.indexOf(c) === i);
  const currentCut = line.cut;

  return (
    <div className={`novel ${dark ? 'novel-dark' : ''}`} onClick={advance}>
      <div className="novel-shade" />

      {intro && (
        <div className="case-card">
          <div className="bars" />
          <span className="case-label">{caseLabel}</span>
          <span className="case-title">{caseTitle}</span>
        </div>
      )}

      <div className={`novel-chara ${intro ? 'hidden' : ''}`}>
        {img?.url ? <img src={img.url} alt={speaker} /> : img?.svg ? <div className="chara-svg" dangerouslySetInnerHTML={{ __html: img.svg }} /> : <Chief face={(line.face as Face) || 'normal'} talking={!intro && typing} />}
      </div>

      {cuts && shownCuts.length > 0 && (
        <div className="cuts">
          {shownCuts.map((c, i) => (
            <figure key={c} className={`cut ${c === currentCut ? 'now' : ''}`} style={{ ['--i' as any]: i }}>
              <CutArt id={c} />
              <figcaption>{cuts[c]}</figcaption>
            </figure>
          ))}
        </div>
      )}

      {!intro && (
        <div className="novel-box" key="box">
          <span className="novel-name">{speaker}</span>
          <button
            className="novel-skip"
            onClick={(e) => {
              e.stopPropagation();
              sfx.tap();
              setIdx(lines.length - 1);
              setN(lines[lines.length - 1].text.length);
            }}
          >
            {C.story.prologue.skip}
          </button>
          <p className="novel-text">
            {full.slice(0, n)}
            {typing && <span className="caret" />}
          </p>
          {!typing && !last && <span className="novel-next">▼</span>}
          {!typing && last && (
            <button
              className="btn btn-big pop-in novel-finish"
              onClick={(e) => {
                e.stopPropagation();
                sfx.tap();
                onDone();
              }}
            >
              {finishLabel}
              <Icon name="arrow" />
            </button>
          )}
          <span className="novel-progress">
            {idx + 1} / {lines.length}
          </span>
        </div>
      )}
    </div>
  );
}
