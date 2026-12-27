"""Build actual-size contact sheets and check the rendered cover typography.

Requires Pillow. Run after npm run covers:render. No generation model or network.
"""
from pathlib import Path
import hashlib
import json
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'renders/school-covers'
ASSETS = ROOT / 'public/thumbnail-assets'
FONT = ASSETS / 'AtkinsonHyperlegible-Bold.ttf'
NAMES = ['facade', 'map', 'portrait', 'collage', 'remix', 'yellow-collage', 'photo-prints']
INK = '#112d42'
CREAM = '#fff6dd'
YELLOW = '#ffd34b'


def rgb(value):
    return tuple(int(value[i:i + 2], 16) for i in [1, 3, 5])


def luminance(value):
    linear = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
              for v in [n / 255 for n in rgb(value)]]
    return sum(a * b for a, b in zip(linear, [.2126, .7152, .0722]))


def contrast(a, b):
    lo, hi = sorted([luminance(a), luminance(b)])
    return (hi + .05) / (lo + .05)


# Regions are a design acceptance specification, measured against actual PNG ink.
labels = {
    'facade': [('LBZ', (65, 245, 610, 473), CREAM, INK),
               ('HALLE', (660, 335, 985, 438), INK, YELLOW)],
    'map': [('HALLE', (60, 235, 1015, 475), '#122e43', '#fff4d8'),
            ('LBZ', (90, 570, 405, 740), '#122e43', YELLOW)],
    'portrait': [('LBZ', (60, 240, 620, 510), INK, YELLOW),
                 ('HALLE', (640, 1300, 1015, 1450), INK, CREAM)],
    'collage': [('LBZ', (65, 245, 610, 473), CREAM, INK),
                ('HALLE', (660, 335, 985, 438), INK, YELLOW)],
    'remix': [('LBZ', (60, 240, 620, 510), INK, YELLOW),
              ('HALLE', (660, 350, 985, 460), INK, CREAM)],
    'yellow-collage': [('LBZ', (65, 245, 610, 473), INK, YELLOW),
                       ('HALLE', (660, 335, 985, 438), INK, CREAM)],
    'photo-prints': [('LBZ', (65, 245, 610, 473), INK, YELLOW),
                     ('HALLE', (660, 335, 985, 438), INK, CREAM)],
}
manifest = json.loads((OUT / 'manifest.json').read_text())
assert manifest['freshByteIdenticalReplay']
rows = []
sheet = Image.new('RGB', (325 * len(NAMES) + 20, 1010), '#e9e9e5')
draw = ImageDraw.Draw(sheet)
heading = ImageFont.truetype(str(FONT), 23)
small = ImageFont.truetype(str(FONT), 17)
for i, name in enumerate(NAMES):
    file = OUT / f'{name}-1080x1920.png'
    im = Image.open(file).convert('RGB')
    assert im.size == (1080, 1920)
    record = next(o for o in manifest['outputs'] if name + '-' in o['file'])
    assert hashlib.sha256(file.read_bytes()).hexdigest() == record['sha256']
    x = 35 + i * 325
    draw.text((x, 15), f'{i + 1:02d}  {name.upper()}', font=heading, fill=INK)
    sheet.paste(im.resize((270, 480), Image.Resampling.LANCZOS), (x, 52))
    draw.text((x, 545), '180 px mobile check', font=small, fill=INK)
    tiny = im.resize((180, 320), Image.Resampling.LANCZOS)
    tiny.save(OUT / f'{name}-180x320.png')
    sheet.paste(tiny, (x + 45, 580))
    # Optional crop stress test, not a claim about a platform's current UI crop.
    im.crop((0, 240, 1080, 1680)).resize((180, 240), Image.Resampling.LANCZOS).save(
        OUT / f'{name}-center-crop-check.png')
    for text, box, foreground, background in labels[name]:
        region = im.crop(box)
        ink = Image.new('L', region.size)
        ink.putdata([255 if max(abs(a - b) for a, b in zip(pixel, rgb(foreground))) <= 6 else 0
                     for pixel in region.getdata()])
        measured = ink.getbbox()
        assert measured, (name, text, 'Missing text ink')
        cap_height = measured[3] - measured[1]
        ratio = contrast(foreground, background)
        assert cap_height / 6 >= 12, (name, text, cap_height)
        assert ratio >= 7, (name, text, ratio)
        assert 240 <= box[1] + measured[1] < box[1] + measured[3] <= 1680
        rows.append({'cover': name, 'text': text, 'contrastRatio': ratio,
                     'actualNativeInkHeight': cap_height, 'capHeightAt180px': cap_height / 6})
    assert len(' '.join(t[0] for t in labels[name]).split()) == 2
sheet.save(OUT / 'comparison.png')
ImageOps.grayscale(sheet).save(OUT / 'comparison-grayscale.png')
pair = Image.new('RGB', (1000, 920), '#e9e9e5')
pair_draw = ImageDraw.Draw(pair)
for x, name, title in [(30, 'collage', '04  OBLIQUE COLLAGE'), (520, 'remix', '05  PORTRAIT REMIX')]:
    pair_draw.text((x, 20), title, font=heading, fill=INK)
    pair.paste(Image.open(OUT / f'{name}-1080x1920.png').convert('RGB').resize(
        (450, 800), Image.Resampling.LANCZOS), (x, 65))
pair.save(OUT / 'collage-remix-comparison.png')
hybrids = Image.new('RGB', (1000, 1320), '#e9e9e5')
hybrids_draw = ImageDraw.Draw(hybrids)
mobile_pair = Image.new('RGB', (500, 400), '#e9e9e5')
mobile_draw = ImageDraw.Draw(mobile_pair)
for i, (name, title) in enumerate([('yellow-collage', '06  YELLOW COLLAGE'), ('photo-prints', '07  PHOTO PRINTS')]):
    x = 30 + i * 490
    poster = Image.open(OUT / f'{name}-1080x1920.png').convert('RGB')
    hybrids_draw.text((x, 20), title, font=heading, fill=INK)
    hybrids.paste(poster.resize((450, 800), Image.Resampling.LANCZOS), (x, 65))
    hybrids_draw.text((x + 80, 890), '180 px mobile check', font=small, fill=INK)
    tiny = Image.open(OUT / f'{name}-180x320.png').convert('RGB')
    hybrids.paste(tiny, (x + 135, 940))
    mobile_draw.text((30 + i * 250, 15), f'{i + 6:02d} / 180 px', font=small, fill=INK)
    mobile_pair.paste(tiny, (30 + i * 250, 50))
hybrids.save(OUT / 'hybrids-comparison.png')
mobile_pair.save(OUT / 'hybrids-mobile.png')
Image.open(OUT / 'collage-1080x1920.png').crop((350, 760, 1020, 1085)).save(
    OUT / 'collage-stairs-check.png')
report = {'size': [1080, 1920], 'wordsPerCover': 2, 'font': 'Bundled Atkinson Hyperlegible Bold',
          'actualRenderedTypography': rows, 'freshReplayCount': len(NAMES), 'allFreshReplaysByteIdentical': True,
          'method': 'Check actual PNG dimensions/hash and ink height in the authored label regions. '
                    'Foreground/background contrast is calculated from solid authored panels. '
                    'Visual review is still required for occlusion, composition and recognition.',
          'cropStressTest': 'Centered3:4 preview is an optional design stress test, not platform crop certification.'}
(OUT / 'readability.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({'covers': len(NAMES), 'minimumContrastRatio': min(r['contrastRatio'] for r in rows),
                  'minimumCapHeightAt180px': min(r['capHeightAt180px'] for r in rows),
                  'freshReplays': len(NAMES), 'sheet': str(OUT / 'comparison.png')}))
