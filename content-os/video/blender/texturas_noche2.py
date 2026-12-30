"""Texturas de «7 noches» parte 2: el cartel que ya marca 6 noches, las mesas reservadas y el cartelito de la puerta."""
from PIL import Image, ImageDraw, ImageFont
import os, numpy as np
S = os.environ.get('NOCHE2', '/tmp/claude-0/s/395794575478/scratchpad/noche2/'); T = S + 'tex/'; f = lambda n, s: ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{n}.otf', s)
def papel(w, h, col=(224, 207, 170), borde=None, r=40, g=12, m=26):
    a = np.clip(np.float32(col) + np.random.default_rng(3).normal(0, 3.5, (h, w, 1)), 0, 255).astype(np.uint8); i = Image.fromarray(a); d = ImageDraw.Draw(i); borde and d.rounded_rectangle((m, m, w - m, h - m), r, outline=borde, width=g); return i, d
def linea(d, txt, x, y, ancho, col, n='Black', tope=999): t = min(tope, int(100 * ancho / f(n, 100).getlength(txt))); d.text((x, y), txt, font=f(n, t), fill=col, anchor='mm')
RO, NE = (178, 24, 24), (40, 30, 26)
i, d = papel(900, 1100, borde=RO); linea(d, 'SE', 450, 190, 205, NE); linea(d, 'CIERRA', 450, 386, 710, RO); linea(d, 'EN 6', 450, 666, 560, NE); linea(d, 'NOCHES', 450, 900, 705, NE); i.save(T + 'cierra6.png')
for n, a, c in (('res_a', '@AprilGomez-r1d', (196, 38, 92)), ('res_d', '@Diego-d7q2o', (26, 92, 170))): i, d = papel(1200, 560, (244, 236, 218), c, 46, 16, 24); linea(d, 'RESERVADO', 600, 165, 560, NE, 'Bold'); linea(d, a, 600, 350, 1040, c); i.save(T + n + '.png')
i, d = papel(1000, 700, (244, 236, 218), RO, 46, 18, 26); linea(d, 'RESERVADO', 500, 185, 700, NE, 'Bold'); linea(d, '¿TÚ?', 500, 430, 640, RO); i.save(T + 'res_tu.png')
for n, a, c in (('abierto', 'ABIERTO', (22, 104, 62)), ('cerrado', 'CERRADO', (184, 22, 26))): i, d = papel(1200, 620, c, (245, 238, 222), 50, 18, 34); linea(d, a, 600, 318, 980, (250, 244, 230)); i.save(T + n + '.png')
