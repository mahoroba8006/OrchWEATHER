// 二十四節気の絵（24 枚、SEKKI と同順）。2026-11 に白墨・水彩風の画像（ユーザー作成）へ差し替え。
// 元の PNG は art/sekki-v2/、配信用の WebP（余白をそろえた 256px・840px）は scripts/build-sekki-art.py で public/sekki/v2/ に作る。
// それ以前の絵（コードで描いた SVG）は git の履歴（bdce076 まで）にある。

const NAMES = [
  'risshun', 'usui', 'keichitsu', 'shunbun', 'seimei', 'kokuu', 'rikka', 'shoman', 'boshu', 'geshi',
  'shosho', 'taisho', 'risshu', 'shosho', 'hakuro', 'shubun', 'kanro', 'soko', 'ritto', 'shosetsu',
  'taisetsu', 'toji', 'shokan', 'daikan',
] as const;

export const SEKKI_ART_COUNT = NAMES.length;

/** 配信用の画像の場所（i は 0=立春 … 23=大寒） */
export function sekkiArtSrc(index: number, px: 256 | 840): string {
  const i = ((index % 24) + 24) % 24;
  return `/sekki/v2/sekki-${String(i).padStart(2, '0')}-${NAMES[i]}-${px}.webp`;
}

/** icon: 小さく見せる（カード・LP） / backdrop: 大きく背景に敷く（空もようの上部）。どちらも同じ絵で、濃さは置く側の CSS で決める */
export type SekkiArtVariant = 'icon' | 'backdrop';

export function SekkiArt({ index, size = 56, className, variant = 'icon' }: { index: number; size?: number; className?: string; variant?: SekkiArtVariant }) {
  return (
    <img
      src={sekkiArtSrc(index, 256)}
      srcSet={`${sekkiArtSrc(index, 256)} 256w, ${sekkiArtSrc(index, 840)} 840w`}
      sizes={`${size}px`}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      // 空もようの上部（最初の画面・大きい）だけすぐ読む。LP の24枚などは見えるところまで来てから
      loading={variant === 'backdrop' && size >= 120 ? 'eager' : 'lazy'}
      className={className}
    />
  );
}
