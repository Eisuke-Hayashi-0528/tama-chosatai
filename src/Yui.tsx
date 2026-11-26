// 桑原 結（2年前の姿・2Dイラスト・SVG）
// 表情差分：normal / smile / serious / soft。まばたき・口パクは props で切り替える（AR ではテクスチャとして描き出す）。
// 胸元の杉の葉のピンは、プロローグで本部長が見つける「杉の葉」の伏線。

export type YuiFace = 'normal' | 'smile' | 'serious' | 'soft';

const C = {
  line: '#2A2230',
  skin: '#FCE6D6',
  skin2: '#F3CDB5',
  skin3: '#E2A88C',
  blush: '#F4A59A',
  hair: '#3A2A26',
  hair2: '#5A4038',
  hairHi: '#A07E6E',
  cardi: '#5E3B60',
  cardi2: '#7B5582',
  cardi3: '#432944',
  blouse: '#FFFFFF',
  blouse2: '#E6E0EA',
  tote: '#E9DCC4',
  tote2: '#C9B694',
  cedar: '#2F8F4E',
  cedar2: '#1F6B38',
  iris: '#4A2E22',
  iris2: '#8A5A3E'
};

function Eye({ cx, flip, face, closed }: { cx: number; flip: boolean; face: YuiFace; closed: boolean }) {
  const s = flip ? -1 : 1;
  const t = `translate(${cx} 306) scale(${s * 1.4} 1.4)`;
  if (closed) {
    return (
      <g transform={t}>
        <path d="M-22 -1 C-10 7 10 7 21 -2" fill="none" stroke={C.line} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M-20 -1 l-6 -3" stroke={C.line} strokeWidth="2.4" strokeLinecap="round" />
      </g>
    );
  }
  const squint = face === 'smile' ? 5 : face === 'soft' ? 3 : face === 'serious' ? 2 : 0;
  const shape = `M-22 1 C-14 -14 10 -17 21 -4 C12 ${10 - squint} -12 ${11 - squint} -22 1 Z`;
  const clipId = `yui-eye-${flip ? 'r' : 'l'}`;
  return (
    <g transform={t}>
      <defs>
        <clipPath id={clipId}>
          <path d={shape} />
        </clipPath>
      </defs>
      <path d={shape} fill="#fff" />
      <g clipPath={`url(#${clipId})`}>
        <path d="M-22 -7 C-10 -16 10 -17 21 -7 L21 -1 L-22 -1Z" fill="#ECE6EE" />
        <ellipse cx={1 * s} cy="0" rx="10.5" ry="12" fill={C.iris2} />
        <ellipse cx={1 * s} cy="0" rx="8.2" ry="9.6" fill={C.iris} />
        <ellipse cx={1 * s} cy="1" rx="4.2" ry="5" fill="#160C08" />
        <path d={`M${-7 * s} 6 C${-3 * s} 9 ${5 * s} 9 ${8 * s} 5`} stroke="#C08A66" strokeWidth="2" fill="none" opacity=".8" />
        <circle cx={4.5 * s} cy="-5" r="3.2" fill="#fff" />
        <circle cx={-3.5 * s} cy="4" r="1.4" fill="#fff" opacity=".85" />
      </g>
      {/* まつげ（上） */}
      <path d="M-24 1 C-15 -16 10 -19 23 -4" fill="none" stroke={C.line} strokeWidth="4.6" strokeLinecap="round" />
      <path d="M-21 -4 L-29 -9 M-23 1 L-30 -1" stroke={C.line} strokeWidth="2.6" strokeLinecap="round" />
      <path d={`M-18 6 C-8 ${12 - squint} 8 ${12 - squint} 17 4`} fill="none" stroke={C.skin3} strokeWidth="1.6" strokeLinecap="round" />
      {/* 二重 */}
      <path d="M-17 -15 C-6 -22 10 -21 19 -12" fill="none" stroke={C.line} strokeWidth="1.5" strokeLinecap="round" opacity=".5" />
    </g>
  );
}

function Brow({ cx, flip, face }: { cx: number; flip: boolean; face: YuiFace }) {
  const s = flip ? -1 : 1;
  const inner = face === 'serious' ? 5 : face === 'soft' ? -6 : face === 'smile' ? -2 : 0;
  return (
    <g transform={`translate(${cx} 262) scale(${s} 1)`}>
      <path d={`M-26 4 C-16 -4 4 -7 22 ${-1 + inner} L21 ${4 + inner} C4 ${-1 + inner / 2} -14 1 -25 8 Z`} fill={C.hair2} />
    </g>
  );
}

function Mouth({ face, open }: { face: YuiFace; open: boolean }) {
  if (open) {
    return (
      <g>
        <path d="M286 392 C294 388 306 388 314 392 C311 405 289 405 286 392 Z" fill="#8E3F3E" stroke={C.line} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M290 399 C296 402 304 402 310 399" fill="none" stroke="#E07D78" strokeWidth="2.6" />
        <path d="M288 392.5 C295 394 305 394 312 392.5 L311 395 C304 396.5 296 396.5 289 395 Z" fill="#fff" />
      </g>
    );
  }
  const d =
    face === 'smile'
      ? 'M282 388 C292 400 308 400 318 388'
      : face === 'soft'
        ? 'M286 393 C294 397 306 397 314 392'
        : face === 'serious'
          ? 'M287 395 C295 393 305 393 313 395'
          : 'M285 392 C293 396 307 396 315 392';
  return (
    <g>
      {face === 'smile' && <path d="M286 391 C294 398 306 398 314 391 C308 395 292 395 286 391 Z" fill="#fff" />}
      <path d={d} fill="none" stroke={C.line} strokeWidth="3" strokeLinecap="round" />
      <path d="M293 404 C297 406 303 406 307 404" fill="none" stroke={C.skin3} strokeWidth="1.5" strokeLinecap="round" opacity=".6" />
    </g>
  );
}

export function Yui({ face = 'normal', blink = false, mouth = false, className }: { face?: YuiFace; blink?: boolean; mouth?: boolean; className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" role="img" aria-label="桑原 結">
      <defs>
        <linearGradient id="yui-cardi" x1="0" x2="1">
          <stop offset="0" stopColor={C.cardi3} />
          <stop offset=".45" stopColor={C.cardi} />
          <stop offset=".85" stopColor={C.cardi2} />
          <stop offset="1" stopColor={C.cardi} />
        </linearGradient>
        <linearGradient id="yui-hair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.hair2} />
          <stop offset="1" stopColor={C.hair} />
        </linearGradient>
        <radialGradient id="yui-cheek" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor={C.blush} stopOpacity=".6" />
          <stop offset="1" stopColor={C.blush} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 後ろ髪（肩にかかるボブ） */}
      <path d="M188 300 C170 380 176 470 196 540 C226 560 262 556 280 540 L320 540 C338 556 374 560 404 540 C424 470 430 380 412 300 Z" fill="url(#yui-hair)" stroke={C.line} strokeWidth="4" strokeLinejoin="round" />

      {/* カーディガン（桑の実色） */}
      <path d="M64 900 L78 660 C86 604 146 566 226 548 L300 590 L374 548 C454 566 514 604 522 660 L536 900 Z" fill="url(#yui-cardi)" stroke={C.line} strokeWidth="4" strokeLinejoin="round" />
      <path d="M384 556 C450 574 500 604 510 650" fill="none" stroke="#9C7AA2" strokeWidth="5" strokeLinecap="round" opacity=".6" />
      <path d="M112 770 C130 730 140 700 150 660 M486 780 C476 740 468 708 462 668" fill="none" stroke={C.cardi3} strokeWidth="3" opacity=".7" strokeLinecap="round" />

      {/* 首 */}
      <path d="M270 420 L268 512 C284 528 316 528 332 512 L330 420 Z" fill={C.skin} stroke={C.line} strokeWidth="3.5" />
      <path d="M269 468 C288 488 312 488 331 468 L331 504 C314 518 286 518 269 504 Z" fill={C.skin2} />

      {/* ブラウス（丸襟） */}
      <path d="M226 548 L268 508 C284 524 316 524 332 508 L374 548 L344 900 L256 900 Z" fill={C.blouse} stroke={C.line} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M268 508 C262 532 248 552 228 560 C246 580 282 578 298 552 Z" fill={C.blouse} stroke={C.line} strokeWidth="3" strokeLinejoin="round" />
      <path d="M332 508 C338 532 352 552 372 560 C354 580 318 578 302 552 Z" fill={C.blouse} stroke={C.line} strokeWidth="3" strokeLinejoin="round" />
      <path d="M300 556 L300 900" stroke={C.blouse2} strokeWidth="2" />
      <circle cx="300" cy="620" r="4" fill={C.blouse2} stroke={C.line} strokeWidth="1.4" />
      <circle cx="300" cy="680" r="4" fill={C.blouse2} stroke={C.line} strokeWidth="1.4" />

      {/* カーディガンの前立て */}
      <path d="M226 548 C244 620 258 740 262 900 L236 900 C232 760 222 640 206 560 Z" fill={C.cardi2} stroke={C.line} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M374 548 C356 620 342 740 338 900 L364 900 C368 760 378 640 394 560 Z" fill={C.cardi} stroke={C.line} strokeWidth="3.2" strokeLinejoin="round" />
      <circle cx="250" cy="700" r="5" fill={C.tote} stroke={C.line} strokeWidth="1.5" />
      <circle cx="254" cy="790" r="5" fill={C.tote} stroke={C.line} strokeWidth="1.5" />

      {/* トートバッグの肩ひも */}
      <path d="M408 556 C420 640 432 760 440 900 L468 900 C462 760 448 640 432 562 Z" fill={C.tote} stroke={C.line} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M418 600 C426 680 434 780 440 880" stroke={C.tote2} strokeWidth="2" strokeDasharray="6 6" fill="none" />

      {/* 杉の葉のピン */}
      <g transform="translate(214 640) rotate(-20)">
        <path d="M0 0 L0 -44" stroke={C.cedar2} strokeWidth="3" strokeLinecap="round" />
        <path d="M0 -8 l-9 -6 M0 -8 l9 -6 M0 -18 l-9 -6 M0 -18 l9 -6 M0 -28 l-8 -6 M0 -28 l8 -6 M0 -37 l-6 -5 M0 -37 l6 -5" stroke={C.cedar} strokeWidth="3.4" strokeLinecap="round" />
      </g>

      {/* 顔まわり */}
      <g transform="translate(0 18) translate(300 300) scale(1.18) translate(-300 -300)">
        {/* 耳 */}
        <path d="M220 286 C202 276 194 304 200 324 C206 340 218 344 226 336 Z" fill={C.skin} stroke={C.line} strokeWidth="3.4" />
        <path d="M380 286 C398 276 406 304 400 324 C394 340 382 344 374 336 Z" fill={C.skin} stroke={C.line} strokeWidth="3.4" />
        {/* ピアス（小さな真珠） */}
        <circle cx="206" cy="338" r="4.5" fill="#fff" stroke={C.line} strokeWidth="1.5" />

        {/* 顔 */}
        <path d="M218 252 C216 330 236 382 266 408 C282 422 292 428 300 428 C308 428 318 422 334 408 C364 382 384 330 382 252 C380 194 346 164 300 164 C254 164 220 194 218 252 Z" fill={C.skin} stroke={C.line} strokeWidth="4" />
        <path d="M382 252 C384 330 364 382 334 408 C326 416 316 423 310 426 C340 394 358 340 362 272 C364 240 356 218 346 204 C370 216 382 234 382 252 Z" fill={C.skin2} opacity=".8" />
        <path d="M272 414 C288 424 312 424 328 414 C318 424 308 428 300 428 C292 428 282 424 272 414 Z" fill={C.skin2} />
        <ellipse cx="248" cy="352" rx="28" ry="14" fill="url(#yui-cheek)" />
        <ellipse cx="352" cy="352" rx="28" ry="14" fill="url(#yui-cheek)" />
        {face === 'smile' && (
          <path d="M236 350 l6 -6 M246 352 l6 -6 M348 352 l6 -6 M358 350 l6 -6" stroke={C.blush} strokeWidth="2" strokeLinecap="round" opacity=".9" />
        )}

        {/* 鼻 */}
        <path d="M303 316 C304 330 302 340 297 350" fill="none" stroke={C.skin3} strokeWidth="2" strokeLinecap="round" />
        <path d="M294 352 C298 355 304 355 308 352" fill="none" stroke={C.skin3} strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="298" cy="334" rx="2.6" ry="7" fill="#fff" opacity=".5" />

        <Mouth face={face} open={mouth} />

        <Eye cx={258} flip={false} face={face} closed={blink} />
        <Eye cx={342} flip={true} face={face} closed={blink} />
        <Brow cx={258} flip={false} face={face} />
        <Brow cx={342} flip={true} face={face} />

        {/* 前髪とサイドの髪 */}
        <path d="M206 300 C192 236 206 170 250 140 C286 116 334 116 368 136 C404 158 416 214 400 300 C396 272 390 248 380 230 C372 238 362 244 352 246 C358 234 360 222 358 210 C340 232 312 246 280 252 C262 256 246 258 234 256 C224 270 214 284 206 300 Z" fill="url(#yui-hair)" stroke={C.line} strokeWidth="4" strokeLinejoin="round" />
        {/* 流した前髪の房 */}
        <path d="M346 196 C330 228 296 248 252 254 C280 236 300 214 308 190 C320 198 334 200 346 196 Z" fill={C.hair2} stroke={C.line} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M376 222 C388 250 392 280 390 312 C384 290 376 270 366 254 Z" fill={C.hair} stroke={C.line} strokeWidth="2.4" strokeLinejoin="round" />
        {/* 顔の横に落ちるサイドの髪 */}
        <path d="M212 280 C204 330 206 390 222 440 C230 420 234 380 234 340 C234 310 228 290 212 280 Z" fill={C.hair} stroke={C.line} strokeWidth="3" strokeLinejoin="round" />
        <path d="M390 284 C398 334 396 392 380 442 C372 420 368 380 368 340 C368 312 374 292 390 284 Z" fill={C.hair} stroke={C.line} strokeWidth="3" strokeLinejoin="round" />
        {/* 耳にかけた髪 */}
        <path d="M214 270 C206 286 206 300 214 312" fill="none" stroke={C.hair2} strokeWidth="5" strokeLinecap="round" />
        {/* 艶 */}
        <path d="M240 160 C268 140 304 132 340 138 C362 142 380 152 392 168" fill="none" stroke={C.hairHi} strokeWidth="7" strokeLinecap="round" opacity=".55" />
        <path d="M252 158 C276 144 304 140 330 142" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".55" />
        <path d="M232 230 C240 206 256 186 276 174 M360 190 C374 206 384 226 390 252" fill="none" stroke={C.hairHi} strokeWidth="2" strokeLinecap="round" opacity=".7" />
        {/* 前髪の影 */}
        <path d="M236 258 C280 254 330 240 356 212 C348 240 316 258 272 264 C258 266 246 264 236 258 Z" fill={C.skin3} opacity=".3" />
      </g>
    </svg>
  );
}
