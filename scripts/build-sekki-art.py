"""二十四節気の絵（art/sekki-v2/ の元の PNG）から、配信用の WebP を作る。

  python scripts/build-sekki-art.py            # art/sekki-v2/ → public/sekki/v2/
  python scripts/build-sekki-art.py --import DIR  # DIR（ダウンロード先）の元のファイルを番号・ローマ字名でコピーしてから作る

見えている部分（不透明度 > 8/255）で切り抜き、四辺に 6% の余白をとった正方形の中央に置く
（絵ごとの余白の差をなくす: カードの角で欠けない・LP で並べたときに大きさがそろう）。
大きさは 840px（空もようの上部 200〜280px × 高精細）と 256px（カード 56px・LP 72〜120px）。
"""
import shutil
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'art' / 'sekki-v2'
OUT = ROOT / 'public' / 'sekki' / 'v2'
NAMES = ['risshun', 'usui', 'keichitsu', 'shunbun', 'seimei', 'kokuu', 'rikka', 'shoman', 'boshu', 'geshi',
         'shosho', 'taisho', 'risshu', 'shosho', 'hakuro', 'shubun', 'kanro', 'soko', 'ritto', 'shosetsu',
         'taisetsu', 'toji', 'shokan', 'daikan']
# ダウンロードしたときのファイル名（番号順）。--import のときだけ使う
DOWNLOADED = ['白梅の立春-13.png', '雨水の氷柱と水輪-10.png', 'sekki-02-keichitsu.png', '春分の蝶と一輪の花-2.png',
              '清明、白燕の舞-9.png', '穀雨の若芽と春雨-16.png', '立夏の白い楓-19.png', '小満の白い麦穂-18.png',
              '芒種の稲苗束-14.png', '夏至の白い日輪と山水-7.png', '小暑の風鈴-20.png', 'sekki-11-taisho.png',
              '白い桔梗とつぼみ-4.png', '処暑の白いトンボ-1.png', '白露のすすきと露珠-15.png', '秋分の白い彼岸花-6.png',
              '寒露の蓮葉と一粒の露-8.png', '霜をまとった落ち葉-21.png', '立冬の白椿-23.png', '小雪舞う三雪華と遠山-22.png',
              '雪をまとう松枝-3.png', '冬至の白柚子-12.png', '小寒のふくら雀-11.png', '大寒の白い氷瀑-24.png']
MARGIN = 0.06
SIZES = (840, 256)


def src_path(i: int) -> Path:
    return SRC / f'sekki-{i:02d}-{NAMES[i]}.png'


def normalize(im: Image.Image, size: int) -> Image.Image:
    im = im.convert('RGBA')
    box = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    im = im.crop(box)
    inner = round(size * (1 - 2 * MARGIN))
    scale = inner / max(im.size)
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    canvas.paste(im, ((size - im.width) // 2, (size - im.height) // 2), im)
    return canvas


def main() -> None:
    if '--import' in sys.argv:
        d = Path(sys.argv[sys.argv.index('--import') + 1])
        SRC.mkdir(parents=True, exist_ok=True)
        for i, name in enumerate(DOWNLOADED):
            shutil.copy2(d / name, src_path(i))
    OUT.mkdir(parents=True, exist_ok=True)
    for i in range(24):
        im = Image.open(src_path(i))
        for s in SIZES:
            out = OUT / f'sekki-{i:02d}-{NAMES[i]}-{s}.webp'
            normalize(im, s).save(out, 'WEBP', quality=80, method=6)
    total = sum(p.stat().st_size for p in OUT.glob('*.webp'))
    print(f'{len(list(OUT.glob("*.webp")))} files, {total // 1024} KB')


if __name__ == '__main__':
    main()
