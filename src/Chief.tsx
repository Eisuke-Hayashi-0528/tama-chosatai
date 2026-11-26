// TIB調査本部長（2Dイラスト・SVG）
// 表情差分：normal / serious / smile / sad。まばたき・口パク・呼吸つき。オフラインで動くようコードで描画。
import { useEffect, useState } from 'react';

export type Face = 'normal' | 'serious' | 'smile' | 'sad';

const C = {
  line: '#24363B',
  skin: '#FBE2CF',
  skin2: '#F0C4A6',
  skin3: '#DDA184',
  blush: '#F3A994',
  hair: '#2F3A3E',
  hair2: '#4C5A5F',
  hairHi: '#9FAEB2',
  grey: '#B9C4C6',
  jacket: '#1E3F46',
  jacket2: '#2B5862',
  jacket3: '#14292E',
  shirt: '#FFFFFF',
  shirt2: '#D9E6E0',
  green: '#3DB166',
  green2: '#2B8F50',
  iris: '#3A2C25',
  iris2: '#7A5A45'
};

function Eye({ cx, flip, face, closed }: { cx: number; flip: boolean; face: Face; closed: boolean }) {
  const s = flip ? -1 : 1;
  const t = `translate(${cx} 300) scale(${s * 1.2} 1.2)`;
  if (closed) {
    return (
      <g transform={t}>
        <path d="M-24 0 C-12 6 10 6 22 -1" fill="none" stroke={C.line} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M-20 -14 C-8 -21 8 -21 18 -14" fill="none" stroke={C.line} strokeWidth="1.6" strokeLinecap="round" opacity=".55" />
      </g>
    );
  }
  const squint = face === 'smile' ? 4 : face === 'serious' ? 2 : 0;
  const shape = `M-24 0 C-14 -13 10 -15 22 -3 C${12} ${8 - squint} ${-12} ${9 - squint} -24 0 Z`;
  const clipId = `eyeclip-${flip ? 'r' : 'l'}`;
  return (
    <g transform={t}>
      <defs>
        <clipPath id={clipId}>
          <path d={shape} />
        </clipPath>
      </defs>
      <path d={shape} fill="#fff" />
      <g clipPath={`url(#${clipId})`}>
        <path d="M-24 -6 C-12 -14 10 -15 22 -6 L22 -2 L-24 -2Z" fill="#E7EEF0" />
        <circle cx={1 * s} cy="-1" r="10.5" fill={C.iris2} />
        <circle cx={1 * s} cy="-1" r="8" fill={C.iris} />
        <circle cx={1 * s} cy="-1" r="4.2" fill="#140E0B" />
        <circle cx={4 * s} cy="-5" r="2.8" fill="#fff" />
        <circle cx={-3 * s} cy="3" r="1.2" fill="#fff" opacity=".8" />
      </g>
      <path d="M-26 0 C-16 -15 10 -17 24 -3" fill="none" stroke={C.line} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M22 -3 L27 -6" stroke={C.line} strokeWidth="2.4" strokeLinecap="round" />
      <path d={`M-20 4 C-8 ${10 - squint} 8 ${10 - squint} 18 2`} fill="none" stroke={C.skin3} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M-19 -15 C-7 -22 9 -22 19 -14" fill="none" stroke={C.line} strokeWidth="1.5" strokeLinecap="round" opacity=".55" />
      {/* 目尻の小じわ */}
      <path d="M29 -2 l8 -3 M29 3 l8 2" stroke={C.skin3} strokeWidth="1.3" strokeLinecap="round" opacity={face === 'smile' ? 0.9 : 0.5} />
    </g>
  );
}

function Brow({ cx, flip, face }: { cx: number; flip: boolean; face: Face }) {
  const s = flip ? -1 : 1;
  // 眉の内側（鼻側）を上下させて表情をつくる
  const inner = face === 'serious' ? 6 : face === 'sad' ? -7 : face === 'smile' ? -2 : 0;
  const outer = face === 'sad' ? 4 : face === 'serious' ? -2 : 0;
  return (
    <g transform={`translate(${cx} 262) scale(${s} 1)`}>
      <path d={`M-28 ${4 + outer} C-18 ${-6 + outer} 4 ${-9 + inner / 2} 24 ${-2 + inner} L23 ${6 + inner} C6 ${0 + inner / 2} -14 ${2 + outer} -27 ${10 + outer} Z`} fill={C.hair} />
      <path d={`M-20 ${2 + outer} C-8 ${-4 + outer} 6 ${-5 + inner / 2} 18 ${0 + inner}`} stroke={C.hair2} strokeWidth="1.5" fill="none" opacity=".8" />
    </g>
  );
}

function Mouth({ face, open }: { face: Face; open: boolean }) {
  if (open) {
    return (
      <g>
        <path d="M282 389 C292 385 308 385 318 389 C314 403 286 403 282 389 Z" fill="#7E3F36" stroke={C.line} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M287 396 C294 400 306 400 313 396" fill="none" stroke="#C96F62" strokeWidth="2.5" />
        <path d="M285 389.5 C293 391.5 307 391.5 315 389.5 L314 392 C306 394 294 394 286 392 Z" fill="#fff" />
      </g>
    );
  }
  const d =
    face === 'smile'
      ? 'M277 387 C289 399 311 399 323 387'
      : face === 'sad'
        ? 'M281 396 C292 390 308 390 319 396'
        : face === 'serious'
          ? 'M281 393 C292 391 308 391 319 393'
          : 'M280 391 C291 395 309 395 320 391';
  return (
    <g>
      <path d={d} fill="none" stroke={C.line} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M290 404 C296 407 304 407 310 404" fill="none" stroke={C.skin3} strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
    </g>
  );
}

export function Chief({ face = 'normal', talking = false, className }: { face?: Face; talking?: boolean; className?: string }) {
  const [blink, setBlink] = useState(false);
  const [mouth, setMouth] = useState(false);

  // まばたき（3〜5秒ごと）
  useEffect(() => {
    let t: number;
    const loop = () => {
      t = window.setTimeout(
        () => {
          setBlink(true);
          window.setTimeout(() => setBlink(false), 130);
          loop();
        },
        2800 + Math.random() * 2400
      );
    };
    loop();
    return () => window.clearTimeout(t);
  }, []);

  // 口パク
  useEffect(() => {
    if (!talking) {
      setMouth(false);
      return;
    }
    const iv = window.setInterval(() => setMouth((m) => !m), 140);
    return () => window.clearInterval(iv);
  }, [talking]);

  return (
    <svg className={className} viewBox="0 0 600 900" role="img" aria-label="TIB調査本部長">
      <defs>
        <linearGradient id="jk" x1="0" x2="1">
          <stop offset="0" stopColor={C.jacket3} />
          <stop offset=".45" stopColor={C.jacket} />
          <stop offset=".8" stopColor={C.jacket2} />
          <stop offset="1" stopColor={C.jacket} />
        </linearGradient>
        <linearGradient id="hairg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.hair2} />
          <stop offset="1" stopColor={C.hair} />
        </linearGradient>
        <radialGradient id="cheek" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor={C.blush} stopOpacity=".55" />
          <stop offset="1" stopColor={C.blush} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lens" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" />
          <stop offset=".5" stopColor="#DFF0E5" stopOpacity=".08" />
          <stop offset="1" stopColor="#fff" stopOpacity=".2" />
        </linearGradient>
      </defs>

      <g className="chief-body">
        {/* 上着 */}
        <path d="M58 900 L70 650 C78 590 140 552 228 532 L300 566 L372 532 C460 552 522 590 530 650 L542 900 Z" fill="url(#jk)" stroke={C.line} strokeWidth="4" strokeLinejoin="round" />
        {/* 肩のリムライト */}
        <path d="M380 538 C452 556 506 588 518 640" fill="none" stroke="#5E8F97" strokeWidth="5" strokeLinecap="round" opacity=".7" />
        <path d="M120 600 C150 570 190 552 226 542" fill="none" stroke="#3E6B74" strokeWidth="3" strokeLinecap="round" opacity=".6" />
        {/* 袖のしわ */}
        <path d="M110 760 C130 720 140 690 150 650 M480 770 C470 730 462 700 456 660" fill="none" stroke={C.jacket3} strokeWidth="3" opacity=".7" strokeLinecap="round" />

        {/* 首 */}
        <path d="M264 420 L262 506 C282 526 318 526 338 506 L336 420 Z" fill={C.skin} stroke={C.line} strokeWidth="3.5" />
        <path d="M263 470 C286 492 314 492 337 470 L337 500 C316 516 284 516 263 500 Z" fill={C.skin2} />

        {/* シャツ */}
        <path d="M228 532 L262 500 C282 520 318 520 338 500 L372 532 L340 640 L300 590 L260 640 Z" fill={C.shirt} stroke={C.line} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M262 500 L240 560 L294 588 L300 556 Z" fill={C.shirt} stroke={C.line} strokeWidth="3" strokeLinejoin="round" />
        <path d="M338 500 L360 560 L306 588 L300 556 Z" fill={C.shirt} stroke={C.line} strokeWidth="3" strokeLinejoin="round" />
        <path d="M300 590 L300 900" stroke={C.shirt2} strokeWidth="2" />
        <path d="M252 560 L294 584 M348 560 L306 584" stroke={C.shirt2} strokeWidth="5" opacity=".9" />
        <circle cx="300" cy="612" r="4" fill={C.shirt2} stroke={C.line} strokeWidth="1.5" />

        {/* 襟（ラペル） */}
        <path d="M228 532 C236 610 262 700 296 790 L300 760 L258 640 L240 580 Z" fill={C.jacket2} stroke={C.line} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M372 532 C364 610 338 700 304 790 L300 760 L342 640 L360 580 Z" fill={C.jacket} stroke={C.line} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M240 580 L222 610 L258 640" fill="none" stroke={C.line} strokeWidth="3" strokeLinejoin="round" />
        <path d="M360 580 L378 610 L342 640" fill="none" stroke={C.line} strokeWidth="3" strokeLinejoin="round" />
        {/* 襟のピン（Empactグリーン） */}
        <circle cx="250" cy="626" r="7" fill={C.green} stroke={C.line} strokeWidth="2" />
        <circle cx="248" cy="624" r="2" fill="#fff" opacity=".8" />
        {/* 胸ポケットのチーフ */}
        <path d="M392 690 L452 684 L452 692 L392 698 Z" fill={C.jacket3} />
        <path d="M402 690 L414 668 L426 688 L438 672 L446 686 Z" fill={C.green} stroke={C.line} strokeWidth="2" strokeLinejoin="round" />

        {/* ストラップと調査本部の身分証 */}
        <path d="M266 512 C270 580 282 660 292 724" fill="none" stroke={C.green} strokeWidth="10" strokeLinecap="round" />
        <path d="M334 512 C330 580 318 660 308 724" fill="none" stroke={C.green2} strokeWidth="10" strokeLinecap="round" />
        <g transform="rotate(-4 300 790)">
          <rect x="246" y="716" width="108" height="142" rx="10" fill="#fff" stroke={C.line} strokeWidth="3.5" />
          <rect x="246" y="716" width="108" height="32" rx="10" fill={C.green} />
          <rect x="246" y="736" width="108" height="12" fill={C.green} />
          <text x="300" y="738" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fff" fontFamily="'Noto Sans JP',sans-serif" letterSpacing="2">
            TIB
          </text>
          <rect x="258" y="758" width="36" height="44" rx="4" fill="#DFF0E5" stroke={C.line} strokeWidth="1.5" />
          <circle cx="276" cy="774" r="8" fill={C.hair2} />
          <path d="M262 802 C264 788 288 788 290 802 Z" fill={C.jacket} />
          <rect x="300" y="762" width="44" height="6" rx="3" fill={C.jacket} />
          <rect x="300" y="774" width="36" height="5" rx="2.5" fill="#B9C7C4" />
          <rect x="300" y="785" width="40" height="5" rx="2.5" fill="#B9C7C4" />
          <text x="300" y="836" textAnchor="middle" fontSize="13" fontWeight="900" fill={C.jacket} fontFamily="'Noto Sans JP',sans-serif">
            調査本部長
          </text>
        </g>

        <g transform="translate(0 22) translate(300 300) scale(1.2) translate(-300 -300)">
        {/* 耳 */}
        <path d="M216 282 C196 270 186 302 194 324 C200 342 214 348 222 338 Z" fill={C.skin} stroke={C.line} strokeWidth="3.5" />
        <path d="M208 298 C202 306 204 318 212 326" fill="none" stroke={C.skin3} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M384 282 C404 270 414 302 406 324 C400 342 386 348 378 338 Z" fill={C.skin} stroke={C.line} strokeWidth="3.5" />
        <path d="M392 298 C398 306 396 318 388 326" fill="none" stroke={C.skin3} strokeWidth="2.5" strokeLinecap="round" />

        {/* 顔 */}
        <path d="M212 248 C210 330 230 386 262 413 C280 429 292 436 300 436 C308 436 320 429 338 413 C370 386 390 330 388 248 C386 188 350 158 300 158 C250 158 214 188 212 248 Z" fill={C.skin} stroke={C.line} strokeWidth="4" />
        {/* 影（光は左上から） */}
        <path d="M388 248 C390 330 370 386 338 413 C328 421 318 428 310 432 C344 398 364 342 368 268 C370 236 362 214 350 200 C376 212 388 230 388 248 Z" fill={C.skin2} opacity=".85" />
        <path d="M230 214 C260 232 340 232 372 212 L376 236 C340 252 262 252 226 238 Z" fill={C.skin2} opacity=".6" />
        <path d="M268 420 C286 432 314 432 332 420 C322 430 310 436 300 436 C290 436 278 430 268 420 Z" fill={C.skin2} />
        {/* ほお */}
        <ellipse cx="246" cy="350" rx="26" ry="14" fill="url(#cheek)" />
        <ellipse cx="354" cy="350" rx="26" ry="14" fill="url(#cheek)" />
        {/* ほうれい線・あごの無精ひげ */}
        <path d="M270 360 C262 374 262 388 268 398" fill="none" stroke={C.skin3} strokeWidth="2" strokeLinecap="round" opacity=".7" />
        <path d="M330 360 C338 374 338 388 332 398" fill="none" stroke={C.skin3} strokeWidth="2" strokeLinecap="round" opacity=".7" />
        <path d="M262 400 C276 424 324 424 338 400 C334 420 318 432 300 432 C282 432 266 420 262 400 Z" fill="#7F8E90" opacity=".14" />

        {/* 鼻 */}
        <path d="M304 300 C304 322 300 338 294 350" fill="none" stroke={C.skin3} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M290 352 C296 358 306 358 314 352" fill="none" stroke={C.line} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M306 306 C312 326 316 340 314 350 C310 344 306 330 306 306 Z" fill={C.skin2} opacity=".8" />
        <ellipse cx="298" cy="330" rx="3" ry="9" fill="#fff" opacity=".45" />

        <Mouth face={face} open={mouth} />

        <Eye cx={258} flip={false} face={face} closed={blink} />
        <Eye cx={342} flip={true} face={face} closed={blink} />
        <Brow cx={258} flip={false} face={face} />
        <Brow cx={342} flip={true} face={face} />
        {face === 'serious' && <path d="M296 262 C298 270 298 276 296 282 M304 262 C302 270 302 276 304 282" stroke={C.skin3} strokeWidth="1.6" strokeLinecap="round" opacity=".8" />}

        {/* 眼鏡 */}
        <path d="M228 326 C246 332 272 332 290 326 M310 326 C328 332 354 332 372 326" fill="none" stroke={C.skin3} strokeWidth="3" strokeLinecap="round" opacity=".35" />
        <g>
          <rect x="224" y="278" width="68" height="44" rx="13" fill="url(#lens)" stroke={C.jacket} strokeWidth="3.6" />
          <rect x="308" y="278" width="68" height="44" rx="13" fill="url(#lens)" stroke={C.jacket} strokeWidth="3.6" />
          <path d="M292 294 C296 289 304 289 308 294" fill="none" stroke={C.jacket} strokeWidth="3.2" />
          <path d="M224 292 L210 288 M376 292 L390 288" stroke={C.jacket} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M232 312 L252 284 M240 316 L256 294" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".55" />
          <path d="M316 312 L336 284" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".45" />
        </g>

        {/* 髪：後ろへ流したロマンスグレー（房と艶を重ねる） */}
        <path d="M202 292 C186 250 188 196 210 160 C228 128 262 108 300 104 C346 100 388 120 404 158 C420 196 414 252 400 292 C396 262 390 238 380 220 C362 204 336 196 306 196 C276 194 246 200 226 214 C214 234 206 262 202 292 Z" fill="url(#hairg)" stroke={C.line} strokeWidth="4" strokeLinejoin="round" />
        {/* 後ろへ流れる房 */}
        <path d="M226 214 C232 170 262 136 312 126 C292 146 280 170 274 198 Z" fill={C.hair2} stroke={C.line} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M274 198 C282 160 314 132 362 128 C336 148 322 172 318 196 Z" fill={C.hair2} stroke={C.line} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M318 196 C330 166 360 144 396 150 C374 166 364 186 362 206 Z" fill={C.hair} stroke={C.line} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M362 206 C374 186 396 178 408 190 C400 204 392 222 386 236 Z" fill={C.hair2} stroke={C.line} strokeWidth="2.2" strokeLinejoin="round" />
        {/* 艶（天使の輪） */}
        <path d="M236 168 C262 138 300 126 340 128 C366 130 386 140 398 156" fill="none" stroke={C.hairHi} strokeWidth="7" strokeLinecap="round" opacity=".55" />
        <path d="M244 166 C268 144 300 134 334 134" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".6" />
        {/* 白髪交じりの筋 */}
        <path d="M250 186 C266 162 290 146 318 140 M300 186 C312 164 334 150 360 146 M372 172 C386 190 396 214 400 246 M216 230 C220 204 232 184 248 170" fill="none" stroke={C.hairHi} strokeWidth="2.4" strokeLinecap="round" opacity=".8" />
        {/* こめかみのグレーともみあげ */}
        <path d="M204 290 C200 262 204 236 218 216 L228 228 C218 248 214 270 212 292 Z" fill={C.grey} stroke={C.line} strokeWidth="2" strokeLinejoin="round" />
        <path d="M398 290 C402 262 398 236 384 218 L374 230 C384 250 388 272 390 294 Z" fill={C.grey} stroke={C.line} strokeWidth="2" strokeLinejoin="round" />
        <path d="M208 262 l6 -2 M206 274 l7 -2 M394 262 l-6 -2 M396 274 l-7 -2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
        {/* 額に落ちる前髪のひと房 */}
        <path d="M330 198 C318 206 310 220 308 240 C314 228 322 218 334 212 C330 222 330 232 332 242 C338 226 346 214 356 206 Z" fill={C.hair} stroke={C.line} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M312 232 C316 222 324 214 332 210" fill="none" stroke={C.hairHi} strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
        {/* 髪が額に落とす影 */}
        <path d="M228 216 C256 202 290 198 306 198 C330 198 356 204 378 220 C354 214 330 212 304 214 C278 214 252 220 232 228 Z" fill={C.skin3} opacity=".35" />
        </g>
      </g>
    </svg>
  );
}
