"""Texturas de «Resaca en 5 países»: vistas de las ventanas, papel picado, el cuadro del pub y las pantallas del móvil."""
import os, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
T = os.environ.get('FIN', '/tmp/claude-0/s/395794575478/scratchpad/res/') + 'tex/'; F = lambda n, t: ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{n}.otf', t); rg = random.Random(3)
def cielo(W, H, a, b): i = Image.new('RGB', (W, H)); d = ImageDraw.Draw(i); [d.line((0, y, W, y), fill=tuple(int(p + (q - p) * y / H) for p, q in zip(a, b))) for y in range(H)]; return i, d
def sierra(d, W, H, y, amp, col, s): pts = [(x, y + amp * (math.sin(x * .006 + s) + .5 * math.sin(x * .017 + s * 2) + .2 * math.sin(x * .05 + s))) for x in range(0, W + 10, 10)]; d.polygon([(0, H)] + pts + [(W, H)], fill=col)
i, d = cielo(900, 800, (120, 190, 240), (250, 240, 200)); [sierra(d, 900, 800, 300 + 90 * k, 70, c, k * 2.1) for k, c in enumerate(((120, 165, 170), (80, 150, 100), (45, 125, 60), (25, 95, 40)))]; i.filter(ImageFilter.GaussianBlur(3)).save(T + 'v_co.png')
i, d = cielo(900, 800, (40, 150, 230), (255, 225, 160)); d.ellipse((560, 80, 760, 280), fill=(255, 244, 190)); d.rectangle((0, 520, 900, 800), fill=(235, 140, 70)); [d.rectangle((x, 380, x + 130, 560), fill=c) for x, c in ((40, (240, 200, 70)), (180, (230, 90, 120)), (330, (70, 180, 190)), (620, (245, 150, 60)), (760, (120, 180, 90)))]; i.filter(ImageFilter.GaussianBlur(4)).save(T + 'v_mx.png')
i, d = cielo(900, 800, (120, 130, 145), (190, 196, 205)); [d.rectangle((x, y, x + 150, 800), fill=c) for x, y, c in ((0, 420, (105, 70, 60)), (160, 360, (120, 78, 64)), (330, 440, (98, 66, 58)), (520, 380, (124, 84, 70)), (700, 430, (104, 70, 62)))]; i = i.filter(ImageFilter.GaussianBlur(6)); d = ImageDraw.Draw(i)
for _ in range(240): x, y = rg.uniform(0, 900), rg.uniform(0, 800); l = rg.uniform(14, 46); d.line((x, y, x - l * .2, y + l), fill=(225, 232, 240), width=2)
i.save(T + 'v_uk.png')
for k, c in enumerate(((230, 30, 110), (20, 150, 190), (250, 170, 20), (110, 50, 160), (40, 170, 90))):   # papel picado con agujeros
    W, H = 640, 480; i = Image.new('RGBA', (W, H), (*c, 255)); d = ImageDraw.Draw(i); z = (0, 0, 0, 0); cx, cy = W / 2, 215
    for a in range(12): q = a * math.tau / 12; x, y = cx + 120 * math.cos(q), cy + 120 * math.sin(q); d.ellipse((x - 24, y - 24, x + 24, y + 24), fill=z)
    for a in range(8): q = a * math.tau / 8 + .2; d.polygon([(cx + 78 * math.cos(q), cy + 78 * math.sin(q)), (cx + 26 * math.cos(q + .5), cy + 26 * math.sin(q + .5)), (cx + 26 * math.cos(q - .5), cy + 26 * math.sin(q - .5))], fill=z)
    for x in (80, W - 80):
        for y in (80, 200, 320): d.polygon([(x, y - 42), (x + 30, y), (x, y + 42), (x - 30, y)], fill=z)
    for x in range(0, W, 80): d.polygon([(x, H), (x + 40, H - 66), (x + 80, H)], fill=z); d.ellipse((x + 28, H - 120, x + 52, H - 96), fill=z)
    i.save(T + f'picado{k}.png')
i = Image.new('RGB', (600, 740), (72, 48, 34)); d = ImageDraw.Draw(i); d.ellipse((90, 480, 510, 900), fill=(30, 60, 44)); d.ellipse((160, 160, 440, 520), fill=(222, 196, 160)); d.ellipse((110, 180, 210, 420), fill=(120, 78, 48)); d.ellipse((390, 180, 490, 420), fill=(120, 78, 48)); d.ellipse((220, 360, 380, 500), fill=(244, 228, 204)); d.ellipse((268, 372, 332, 420), fill=(22, 18, 18)); [d.ellipse((x - 20, 290, x + 20, 330), fill=(22, 18, 18)) for x in (240, 360)]; d.polygon([(240, 540), (300, 570), (360, 540), (360, 610), (300, 580), (240, 610)], fill=(190, 30, 40)); i.filter(ImageFilter.GaussianBlur(3)).save(T + 'perro.png')
def pant(n, ok):
    W, H = 620, 1314; i = Image.new('RGB', (W, H), (250, 244, 232)); d = ImageDraw.Draw(i); d.rectangle((0, 0, W, 190), fill=(196, 22, 40)); d.text((W / 2, 112), 'DESAYUNOS', font=F('Black', 78), fill='white', anchor='mm')
    for a in (-150, -50, 50, 150):   # churros
        d.rounded_rectangle((W / 2 + a - 38, 270 + abs(a) // 4, W / 2 + a + 38, 560), 38, fill=(196, 120, 46)); [d.line((W / 2 + a + o, 300 + abs(a) // 4, W / 2 + a + o, 535), fill=(158, 88, 28), width=7) for o in (-16, 0, 16)]
    d.rounded_rectangle((170, 480, 450, 660), 40, fill=(255, 255, 255), outline=(210, 196, 176), width=8); d.ellipse((190, 462, 430, 526), fill=(70, 34, 18)); d.text((W / 2, 760), 'CHURROS', font=F('Black', 108), fill=(28, 24, 30), anchor='mm'); d.text((W / 2, 855), 'con chocolate', font=F('Bold', 56), fill=(110, 90, 80), anchor='mm')
    d.rounded_rectangle((50, 980, W - 50, 1190), 50, fill=(24, 150, 82) if ok else (196, 22, 40)); d.text((W / 2, 1083), '¡PEDIDO!' if ok else 'PEDIR', font=F('Black', 92), fill='white', anchor='mm'); i.save(T + n + '.png')
pant('churros0', 0); pant('churros1', 1)
i, d = cielo(620, 1314, (20, 20, 60), (240, 150, 90)); d.text((310, 330), '08:03', font=F('Black', 190), fill='white', anchor='mm'); d.text((310, 480), '1 de enero', font=F('Bold', 58), fill=(240, 230, 240), anchor='mm'); i.save(T + 'bloqueo.png')
