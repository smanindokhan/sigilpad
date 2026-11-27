"""Sigilpad app icon: a pixel-art spellbook with a gem seal.

Run `python icon-src/make_icons.py` from the project root. It redraws the art from the code below and writes
the master SVG here plus every icon file Tauri uses into src-tauri/icons. Needs Pillow.

The 32x32 art is scaled with nearest-neighbour only, so pixels stay crisp. 16 px uses its own hand-drawn
16x16 cut, because shrinking the 32 px art by half turns the gem and page lines to mush.
"""
import io
import os
import struct

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ICONS = os.path.join(HERE, '..', 'src-tauri', 'icons')

PAL = {
    'K': ((0x1a, 0x0f, 0x2e), 255), 'D': ((0x3b, 0x1f, 0x6b), 255), 'P': ((0x6b, 0x3f, 0xb5), 255),
    'L': ((0x9b, 0x6f, 0xe0), 255), 'H': ((0xc9, 0xa8, 0xff), 255), 'W': ((0xf4, 0xec, 0xff), 255),
    'G': ((0xff, 0xd1, 0x66), 255), 'S': ((0x1a, 0x0f, 0x2e), 115),  # S: soft ground shadow
}


class Grid:
    def __init__(self, n):
        self.n = n
        self.c = [['.'] * n for _ in range(n)]

    def px(self, x, y, c):
        if 0 <= x < self.n and 0 <= y < self.n:
            self.c[y][x] = c

    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.px(x, y, c)

    def frame(self, x0, y0, x1, y1, c):
        for x in range(x0, x1 + 1):
            self.px(x, y0, c); self.px(x, y1, c)
        for y in range(y0, y1 + 1):
            self.px(x0, y, c); self.px(x1, y, c)

    def ring(self, cx, cy, lo, hi, c):
        for y in range(self.n):
            for x in range(self.n):
                if lo <= (x - cx) ** 2 + (y - cy) ** 2 <= hi:
                    self.px(x, y, c)

    def spark(self, x, y, big=True):
        self.px(x, y, 'W')
        for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            self.px(x + dx, y + dy, 'H')
            if big:
                self.px(x + 2 * dx, y + 2 * dy, 'L')

    def image(self, scale=1):
        im = Image.new('RGBA', (self.n, self.n), (0, 0, 0, 0))
        for y, row in enumerate(self.c):
            for x, c in enumerate(row):
                if c != '.':
                    rgb, a = PAL[c]
                    im.putpixel((x, y), rgb + (a,))
        return im.resize((self.n * scale, self.n * scale), Image.NEAREST) if scale != 1 else im

    def svg(self, title, unit):
        rects = []
        for y, row in enumerate(self.c):
            x = 0
            while x < self.n:
                c = row[x]
                if c == '.':
                    x += 1; continue
                x2 = x
                while x2 + 1 < self.n and row[x2 + 1] == c:
                    x2 += 1
                rgb, a = PAL[c]
                op = f' fill-opacity="{a / 255:.2f}"' if a < 255 else ''
                rects.append(f'<rect x="{x * unit}" y="{y * unit}" width="{(x2 - x + 1) * unit}" height="{unit}" fill="#{rgb[0]:02x}{rgb[1]:02x}{rgb[2]:02x}"{op}/>')
                x = x2 + 1
        size = self.n * unit
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" shape-rendering="crispEdges">'
                f'<title>{title}</title>\n' + '\n'.join(rects) + '\n</svg>\n')


def art32():
    g = Grid(32)
    g.rect(8, 29, 24, 29, 'S')
    g.rect(9, 3, 26, 25, 'K')             # back cover outline
    g.rect(10, 4, 25, 24, 'D')            # back cover
    g.rect(9, 5, 25, 25, 'K'); g.rect(10, 6, 24, 24, 'W')   # page block
    for y in (8, 10, 12, 14, 16, 18, 20, 22):
        g.rect(22, y, 24, y, 'H')         # page edges
    g.rect(10, 5, 24, 5, 'H')
    g.rect(5, 6, 22, 28, 'K')             # front cover outline
    g.rect(6, 7, 21, 27, 'P')             # front cover
    g.rect(6, 7, 9, 27, 'D')              # spine
    g.rect(6, 11, 9, 11, 'G'); g.rect(6, 23, 9, 23, 'G')
    g.rect(10, 7, 21, 7, 'L'); g.rect(10, 8, 10, 26, 'L')
    g.rect(11, 27, 21, 27, 'D'); g.rect(21, 8, 21, 27, 'D')
    for x, y in [(12, 9), (19, 9), (12, 25), (19, 25)]:
        g.px(x, y, 'G')
    g.ring(15, 17, 14, 22, 'G')           # gold bezel
    g.rect(14, 16, 16, 18, 'H'); g.px(15, 17, 'W'); g.px(14, 16, 'W')   # gem
    g.spark(25, 2)
    g.spark(4, 5, False); g.spark(29, 12, False)
    for x, y, c in [(20, 1, 'L'), (28, 5, 'H'), (2, 12, 'L'), (30, 18, 'H'), (3, 22, 'L'), (13, 2, 'H')]:
        g.px(x, y, c)
    return g


def art16():
    """The 16 px cut: fewer details, a thicker gem, one spark."""
    g = Grid(16)
    g.rect(4, 2, 13, 14, 'K')             # page block outline
    g.rect(5, 3, 12, 13, 'W')
    g.rect(1, 4, 10, 15, 'K')             # front cover outline
    g.rect(2, 5, 9, 14, 'P')              # cover
    g.rect(2, 5, 3, 14, 'D')              # spine
    g.rect(2, 7, 3, 7, 'G'); g.rect(2, 12, 3, 12, 'G')
    g.rect(4, 5, 9, 5, 'L'); g.rect(9, 6, 9, 14, 'D')
    g.frame(5, 8, 8, 11, 'G')             # gem bezel
    g.rect(6, 9, 7, 10, 'H'); g.px(6, 9, 'W')
    g.px(13, 0, 'W'); g.px(12, 0, 'H'); g.px(14, 0, 'H'); g.px(13, 1, 'H')
    g.px(1, 2, 'H'); g.px(15, 5, 'L')
    return g


def png_bytes(im):
    buf = io.BytesIO()
    im.save(buf, 'PNG', optimize=True)
    return buf.getvalue()


def write_ico(path, images):
    """A Windows .ico holding one PNG per size; each image is used exactly as given (no resampling)."""
    data = [png_bytes(im) for im in images]
    out = struct.pack('<HHH', 0, 1, len(images))
    offset = 6 + 16 * len(images)
    for im, d in zip(images, data):
        w = im.width if im.width < 256 else 0
        out += struct.pack('<BBBBHHII', w, w, 0, 0, 1, 32, len(d), offset)
        offset += len(d)
    open(path, 'wb').write(out + b''.join(data))


def write_icns(path, by_type):
    """A macOS .icns made of PNG chunks, e.g. {'ic07': 128px image, ...}."""
    body = b''
    for t, im in by_type.items():
        d = png_bytes(im)
        body += t.encode() + struct.pack('>I', len(d) + 8) + d
    open(path, 'wb').write(b'icns' + struct.pack('>I', len(body) + 8) + body)


def main():
    a32, a16 = art32(), art16()
    open(os.path.join(HERE, 'sigilpad-icon.svg'), 'w', encoding='utf-8').write(a32.svg('Sigilpad icon', 8))
    open(os.path.join(HERE, 'sigilpad-icon-16.svg'), 'w', encoding='utf-8').write(a16.svg('Sigilpad icon, 16 px cut', 16))

    big = a32.image(32)                    # 1024 px, exact pixel blocks
    def at(size):
        # whole multiples of 32 stay exact; other sizes (Store tiles) sample the 1024 px master
        return a32.image(size // 32) if size % 32 == 0 else big.resize((size, size), Image.NEAREST)

    out = lambda name: os.path.join(ICONS, name)
    at(32).save(out('32x32.png'))
    at(128).save(out('128x128.png'))
    at(256).save(out('128x128@2x.png'))
    at(512).save(out('icon.png'))
    at(64).save(os.path.join(HERE, 'sigilpad-64.png'))   # the README header image
    for s in (30, 44, 71, 89, 107, 142, 150, 284, 310):
        at(s).save(out(f'Square{s}x{s}Logo.png'))
    at(50).save(out('StoreLogo.png'))
    write_ico(out('icon.ico'), [a16.image(1), at(32), at(64), at(128), at(256)])
    write_icns(out('icon.icns'), {'ic07': at(128), 'ic08': at(256), 'ic09': at(512), 'ic10': big})
    print('icons written to', os.path.normpath(ICONS))


if __name__ == '__main__':
    main()
