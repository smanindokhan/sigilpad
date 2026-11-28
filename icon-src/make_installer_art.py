"""Installer artwork: the side banner (welcome and finish pages) and the header strip of the NSIS installer
and uninstaller. Run `python icon-src/make_installer_art.py` from the project root. Needs Pillow.

Writes src-tauri/icons/installer-sidebar.bmp (164x314) and installer-header.bmp (150x57), which
tauri.conf.json points at. The book is scaled with nearest-neighbour so the pixels stay crisp.
"""
import os
import random

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'src-tauri', 'icons')
BOOK = Image.open(os.path.join(HERE, 'sigilpad-64.png')).convert('RGBA')

K, D, P, L, H, G, W = (0x1a, 0x0f, 0x2e), (0x3b, 0x1f, 0x6b), (0x6b, 0x3f, 0xb5), (0x9b, 0x6f, 0xe0), (0xc9, 0xa8, 0xff), (0xff, 0xd1, 0x66), (0xf4, 0xec, 0xff)


def font(size):
    for name in ('georgiab.ttf', 'georgia.ttf', 'arialbd.ttf'):
        try:
            return ImageFont.truetype(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts', name), size)
        except OSError:
            pass
    return ImageFont.load_default()


def gradient(w, h, top, bottom):
    img = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / (h - 1)
        d.line([(0, y), (w, y)], fill=tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img


def sparkles(img, n, seed, area):
    rnd = random.Random(seed)
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = area
    for _ in range(n):
        x, y = rnd.randint(x0, x1), rnd.randint(y0, y1)
        c = rnd.choice([H, L, G, W])
        d.point((x, y), fill=c)
        if rnd.random() < 0.25:  # a little plus-shaped star
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                d.point((x + dx, y + dy), fill=P)


def paste_book(img, size, xy):
    b = BOOK.resize((size, size), Image.NEAREST)
    img.paste(b, xy, b)


def sidebar():
    # No text on purpose: the installer is not DPI-aware, so Windows stretches the bitmap on scaled displays
    # and baked-in text goes soft. Pixel art survives that much better.
    w, h = 164, 314
    img = gradient(w, h, D, K)
    sparkles(img, 70, 7, (6, 6, w - 12, h - 8))
    d = ImageDraw.Draw(img)
    # gold spine down the right edge
    d.line([(w - 3, 0), (w - 3, h)], fill=G)
    d.line([(w - 6, 0), (w - 6, h)], fill=P)
    paste_book(img, 128, ((w - 128) // 2 - 3, 88))
    d.line([(46, 250), (w - 52, 250)], fill=P)
    d.rectangle([(w // 2 - 6, 247), (w // 2 - 2, 253)], fill=G)
    return img


def header():
    w, h = 150, 57
    img = gradient(w, h, D, K)
    sparkles(img, 22, 3, (4, 4, w - 60, h - 5))
    paste_book(img, 48, (w - 56, 5))
    return img


if __name__ == '__main__':
    sidebar().save(os.path.join(OUT, 'installer-sidebar.bmp'))
    header().save(os.path.join(OUT, 'installer-header.bmp'))
    print('wrote installer-sidebar.bmp and installer-header.bmp')
