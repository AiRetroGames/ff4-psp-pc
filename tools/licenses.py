"""LICENSES.txt: every part inside the program with its license. python tools/licenses.py"""
import os, re
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = 'ref/ppsspp/'; X = P + 'ext/'; T = 'third_party/'
rd = lambda f: open(os.path.join(D, f), encoding='utf8', errors='replace').read().strip()
def head(f, to='*/'): s = rd(f); return s[:s.index(to) + len(to)]
L = [('PPSSPP 2.0.2 (the PSP inside), GPL 2 or later, with small changes (tools/core.patch in the source). libkirk and aemu_postoffice in it are GPL 3; xBRZ is GPL 3 too, so the program as a whole is under GPL 3', None),
 ('GNU General Public License, version 2 (PPSSPP)', P + 'LICENSE.TXT'), ('GNU General Public License, version 3 (this program as a whole)', 'LICENSE'), ('FFmpeg (video and sound decoders), LGPL 2.1 or later', X + 'ffmpeg/COPYING.LGPLv2.1')]
for n, f in [('SPIRV-Cross, Apache 2.0', 'SPIRV-Cross/LICENSE'), ('glslang, BSD and others', 'glslang/LICENSE.txt'), ('armips, MIT', 'armips/LICENSE.txt'), ('gason, MIT', 'gason/LICENSE'), ('rcheevos, MIT', 'rcheevos/LICENSE'), ('libchdr, BSD', 'libchdr/LICENSE.txt'), ('Zstandard, BSD', 'zstd/LICENSE'), ('zlib', 'zlib/LICENSE'), ('Snappy, BSD', 'snappy/COPYING'), ('CityHash, MIT', 'cityhash/COPYING'), ('libdeflate, MIT', 'libdeflate/COPYING'), ('udis86, BSD', 'udis86/LICENSE'), ('naett, MIT', 'naett-lib/LICENSE')]: L.append((n, X + f))
L += [('Simple DirectMedia Layer 2 (window, sound, controllers), zlib license', '../sdl/SDL2-2.32.10/LICENSE.txt'), ('Dear ImGui (the menus), MIT', T + 'imgui/LICENSE.txt'), ('QuickJS-ng (runs the pages), MIT', T + 'quickjs/LICENSE'), ('miniz, MIT', T + 'miniz/LICENSE'), ('Inter (the letters), SIL Open Font License 1.1', T + 'inter/LICENSE.txt'), ('Cinzel, SIL Open Font License 1.1', T + 'fonts/Cinzel-OFL.txt'), ('Pixelify Sans, SIL Open Font License 1.1', T + 'fonts/PixelifySans-OFL.txt'), ('Press Start 2P, SIL Open Font License 1.1', T + 'fonts/PressStart2P-OFL.txt')]
o = '''FINAL FANTASY IV COMPLETE COLLECTION PC: the parts it is built with, and their licenses

This program is free software: you may share it and change it under the GNU General Public License, version 3 (below).
There is no warranty. Its full source, with the script that builds the PSP part: https://github.com/AiRetroGames/ff4-psp-pc
Whoever gets the program from you has the same rights, so pass this file and the link to the source on with it.
The pages and the code that builds changed games come from RetroNick's FF4 PSP Creator.
The HD picture is our own code after the edge rule of Hyllian's xBR. stb_image and stb_truetype by Sean Barrett are public domain.
Also inside PPSSPP: libpng, libzip (BSD), Lua (MIT), GLEW (BSD/MIT), pugixml (MIT), Vulkan Memory Allocator (MIT), xxHash (BSD),
SFMT (BSD), Basis Universal (Apache 2.0), cpu_features (Apache 2.0), at3_standalone (LGPL 2.1, from FFmpeg), the 7-Zip reader (public domain).
Nothing of the game and nothing of the PSP's own system software is in this program.
Final Fantasy IV belongs to Square Enix, PSP to Sony. Neither has anything to do with this fan project.
'''
def notes(f):   # the comments of a source file that hold its license
    s = rd(f); return '\n\n'.join(c for c in re.findall(r'/\*.*?\*/', s, re.S) if 'opyright' in c and len(c) > 300) or '\n'.join(l for l in s.split('\n')[:30] if l.startswith('//'))
C = [('libpng', 'libpng17/png.h'), ('libzip, BSD', 'libzip/zip.h'), ('Lua, MIT', 'lua/lua.h'), ('GLEW', 'glew/glew.c'), ('pugixml, MIT', 'pugixml/pugixml.hpp'), ('Vulkan Memory Allocator, MIT', 'vma/vk_mem_alloc.h'), ('xxHash, BSD', 'xxhash.h'), ('SFMT, BSD', 'sfmt19937/SFMT.h'), ('Basis Universal, Apache 2.0', 'basis_universal/basisu_transcoder.h')]
L += [(n, ('C', X + f)) for n, f in C]
for n, f in L:
    if isinstance(f, tuple): t = notes(f[1]); assert len(t) > 100, n; o += '\n' + '=' * 110 + '\n' + n + '\n' + '=' * 110 + '\n' + t + '\n'; continue
    if f is None: o += '\n' + '=' * 110 + '\n' + n + '\n' + '=' * 110 + '\n'; continue
    p = os.path.join(D, f)
    if not os.path.exists(p): raise SystemExit('missing: ' + f)
    o += '\n' + '=' * 110 + '\n' + n + '\n' + '=' * 110 + '\n' + rd(f) + '\n'
os.makedirs(os.path.join(D, 'package'), exist_ok=True); open(os.path.join(D, 'package/LICENSES.txt'), 'w', encoding='utf8', newline='\r\n').write(o); print(len(o))
