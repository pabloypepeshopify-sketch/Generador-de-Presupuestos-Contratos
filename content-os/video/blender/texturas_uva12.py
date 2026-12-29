"""Texturas de «No te comas la última uva»: los mensajes en el móvil, palabra a palabra, sobre la carta."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os
S = os.environ.get('UVA12', '/tmp/claude-0/s/395794575478/scratchpad/uva12/'); T = S + 'tex/'; f = lambda n, s: ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{n}.otf', s)
MEN = {1: ['NO TE', 'COMAS LA', 'ÚLTIMA', 'UVA'], 2: ['NO SE LO', 'DIGAS', 'A TU', 'NOVIO'], 3: ['LLEVA TRES', 'MESES', 'PREPARÁNDOLO'], 4: ['Y PONTE', 'RECTA', 'QUE TE', 'VEO']}
CLA = {'ÚLTIMA', 'UVA', 'NOVIO', 'PREPARÁNDOLO', 'RECTA', 'VEO'}
def mensaje(i, k):
    """Mensaje i con las k primeras palabras escritas; cada línea crece hasta llenar el globo."""
    W, H = 930, 1971; im = Image.open(T + 'carta0.png').convert('RGB').resize((W, H)).filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * .42)); d = ImageDraw.Draw(im); L = MEN[i]; F = []
    for l in L: F.append(f('Black', min(272, int(100 * 764 / f('Black', 100).getlength(l)))))
    alto = sum(int(q.size * 1.06) for q in F); y0 = 1040 - alto // 2; d.rounded_rectangle((38, y0 - 210, W - 38, y0 + alto + 70), 70, fill=(250, 247, 240)); d.ellipse((90, y0 - 168, 200, y0 - 58), fill=(225, 29, 46)); d.text((145, y0 - 112), '?', font=f('Black', 88), fill='white', anchor='mm'); d.text((228, y0 - 140), 'Número oculto', font=f('Bold', 58), fill=(30, 28, 32), anchor='lm'); d.text((228, y0 - 78), 'ahora', font=f('Medium', 44), fill=(130, 126, 134), anchor='lm'); n = 0; y = y0
    for l, q in zip(L, F):
        x = 82
        for p in l.split():
            if n < k: d.text((x, y), p, font=q, fill=(225, 29, 46) if p in CLA else (20, 18, 22))
            x += q.getlength(p + ' '); n += 1
        y += int(q.size * 1.06)
    im.save(T + f'msg{i}_{k}.png')
if __name__ == '__main__':
    for i, L in MEN.items():
        for k in range(sum(len(l.split()) for l in L) + 1): mensaje(i, k)
