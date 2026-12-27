from PIL import Image, ImageDraw, ImageFont
import numpy as np, os
T = os.environ.get('SALVA', '/tmp/claude-0/s/395794575478/scratchpad/bar/') + 'tex/'; I = '/usr/share/fonts/opentype/inter/Inter-Black.otf'; F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../fuentes/Fraunces-ExtraBold.ttf')
c = Image.open(T + 'tarjeta.png').convert('RGBA'); b = Image.new('RGBA', c.size, (29, 25, 22, 255)); b.alpha_composite(c); b.convert('RGB').save(T + 'tarjeta.png')
def cartel(n, w, h, fondo, lin, borde=None):
    r = np.random.default_rng(3); im = Image.new('RGB', (w, h), fondo); a = np.asarray(im).astype(float) + r.normal(0, 5, (h, w, 1)); im = Image.fromarray(a.clip(0, 255).astype('uint8')); d = ImageDraw.Draw(im)
    if borde: d.rounded_rectangle((24, 24, w - 24, h - 24), 30, outline=borde, width=10)
    for t, y, s, col, f in lin: d.text((w / 2, y), t, font=ImageFont.truetype(f, s), fill=col, anchor='mm')
    im.save(T + n + '.png')
cartel('cierra', 900, 1100, (226, 208, 170), [('SE', 190, 170, (40, 30, 25), I), ('CIERRA', 385, 190, (178, 24, 24), I), ('EN 7', 665, 260, (40, 30, 25), I), ('NOCHES', 900, 165, (40, 30, 25), I)], (178, 24, 24))
cartel('nombre', 1000, 640, (250, 240, 215), [('RESERVADO PARA', 150, 82, (110, 80, 50), I), ('¿TU', 310, 150, (190, 30, 30), I), ('NOMBRE?', 480, 165, (190, 30, 30), I)], (190, 30, 30))
cartel('barcarmen', 1400, 360, (20, 52, 42), [('Bar Carmen', 170, 210, (240, 205, 130), F)], (200, 150, 70))
