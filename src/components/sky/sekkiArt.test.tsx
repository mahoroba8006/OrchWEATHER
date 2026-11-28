import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { SEKKI } from '../../lib/sekki';
import { SEKKI_ART_COUNT, SekkiArt, sekkiArtSrc } from './sekkiArt';

afterEach(cleanup);

describe('SekkiArt', () => {
  it('節気ごとに1枚（24枚）', () => {
    expect(SEKKI_ART_COUNT).toBe(24);
    expect(SEKKI).toHaveLength(SEKKI_ART_COUNT);
  });

  it.each(Array.from({ length: 24 }, (_, i) => [i, SEKKI[i].name] as const))(
    '#%i（%s）の配信用画像が 256px・840px ともある',
    (i) => {
      for (const px of [256, 840] as const) {
        expect(existsSync(resolve(__dirname, '../../../public', `.${sekkiArtSrc(i, px)}`)), sekkiArtSrc(i, px)).toBe(true);
      }
    },
  );

  it('飾りの画像（読み上げない）で、大きさ・class・2つの大きさの画像を渡す', () => {
    const { container } = render(<SekkiArt index={14} size={56} className="x" />);
    const img = container.querySelector('img')!;
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('aria-hidden')).toBe('true');
    expect(img.getAttribute('width')).toBe('56');
    expect(img.getAttribute('height')).toBe('56');
    expect(img.getAttribute('class')).toBe('x');
    expect(img.getAttribute('src')).toBe('/sekki/v2/sekki-14-hakuro-256.webp');
    expect(img.getAttribute('srcset')).toBe('/sekki/v2/sekki-14-hakuro-256.webp 256w, /sekki/v2/sekki-14-hakuro-840.webp 840w');
    expect(img.getAttribute('sizes')).toBe('56px');
    expect(img.getAttribute('loading')).toBe('lazy');
  });

  it('空もようの上部（大きい backdrop）だけすぐ読み、LP の小さい backdrop は後から', () => {
    const { container } = render(<><SekkiArt index={0} variant="backdrop" size={150} /><SekkiArt index={0} variant="backdrop" size={72} /></>);
    const [hero, tile] = container.querySelectorAll('img');
    expect(hero.getAttribute('loading')).toBe('eager');
    expect(tile.getAttribute('loading')).toBe('lazy');
  });

  it('範囲外の番号は折り返す（24=立春・-1=大寒）', () => {
    expect(sekkiArtSrc(24, 256)).toBe(sekkiArtSrc(0, 256));
    expect(sekkiArtSrc(-1, 840)).toBe('/sekki/v2/sekki-23-daikan-840.webp');
  });
});
