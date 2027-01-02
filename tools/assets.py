# The program's scripts, font and icon as C arrays: assets.py <out.h> <out.ico> (after Tecmo Super Bowl PC's assets.py)
import os, struct, sys, zlib
from nocomment import strip   # the notes in the scripts are for the people who read the source
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); files = [f'app/{n}.js' for n in 'prelude logic/eng logic/dom logic/tool draw state sun quick guide cover home pages'.split()]
def arr(name, b): return f'static const unsigned char {name}[] = {{' + ','.join(map(str, b)) + ',0};\n'
def icon():   # our own: a deep blue tile with a white crystal, 64 x 64
    n = 64; rows = b''
    for y in range(n):
        rows += b'\0'
        for x in range(n):
            dx, dy = max(10 - x, x - 53, 0), max(10 - y, y - 53, 0); a = max(0, min(1, 10.5 - (dx * dx + dy * dy) ** .5)); t = y / 63; c = (int(38 + 10 * t), int(74 - 30 * t), int(168 - 58 * t)); X = x - 31.5
            w = (y - 9) * .8 if y < 24 else 12 if y < 40 else (55 - y) * .8
            if 9 <= y <= 55 and abs(X) <= w:
                c = (250, 252, 255) if X < -w * .3 else (176, 214, 255) if X < w * .35 else (110, 160, 232)
                if y < 24 and X > 0 and X < w * .35: c = (214, 234, 255)
            rows += bytes(c) + bytes([int(a * 255)])
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 6, 0, 0, 0)) + ch(b'IDAT', zlib.compress(rows, 9)) + ch(b'IEND', b'')
rd = lambda f: open(os.path.join(D, f), 'rb').read()
png = icon(); out = open(sys.argv[1], 'w')
for i, f in enumerate(files): out.write(arr(f'kJs{i}', strip(rd(f).decode('utf8')).encode('utf8')))
out.write('static const struct { const unsigned char *d; unsigned long n; const char *name; } kScripts[] = {' + ''.join(f'{{ kJs{i}, sizeof kJs{i} - 1, "{f}" }}, ' for i, f in enumerate(files)) + '};\n')
out.write(arr('kFont', rd('third_party/inter/Inter-Regular.otf')) + arr('kFontBold', rd('third_party/inter/Inter-SemiBold.otf')) + arr('kCinzel', rd('third_party/fonts/Cinzel.ttf')) + arr('kPixelify', rd('third_party/fonts/PixelifySans.ttf')) + arr('kPress', rd('third_party/fonts/PressStart2P.ttf')) + arr('kIcon', png))
open(sys.argv[2], 'wb').write(struct.pack('<HHHBBBBHHII', 0, 1, 1, 64, 64, 0, 0, 1, 32, len(png), 22) + png)
