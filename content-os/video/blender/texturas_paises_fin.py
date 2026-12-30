"""Texturas de «Fin de año en cada país»: reloj a punto de dar las doce, cartel del año viejo, banderas y la pantalla de las uvas."""
import os, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
T = os.environ.get('FIN', '/tmp/claude-0/s/395794575478/scratchpad/fin/') + 'tex/'; F = lambda n, t: ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{n}.otf', t)
def reloj(n, menos):   # menos = minutos que faltan para las doce
    i = Image.new('RGB', (1200, 1200), (244, 238, 222)); d = ImageDraw.Draw(i)
    for k in range(60):
        a = math.radians(k * 6 - 90); r0 = 500 if k % 5 else 470; d.line([(600 + r0 * math.cos(a), 600 + r0 * math.sin(a)), (600 + 540 * math.cos(a), 600 + 540 * math.sin(a))], fill=(25, 22, 28), width=8 if k % 5 else 22)
    for k in range(1, 13): a = math.radians(k * 30 - 90); d.text((600 + 385 * math.cos(a), 600 + 385 * math.sin(a)), str(k), font=F('Black', 130), fill=(190, 24, 36) if k == 12 else (25, 22, 28), anchor='mm')
    for ang, l, w in ((-menos * .5, 260, 40), (-menos * 6, 400, 26)): a = math.radians(ang - 90); d.line([(600 - 60 * math.cos(a), 600 - 60 * math.sin(a)), (600 + l * math.cos(a), 600 + l * math.sin(a))], fill=(18, 16, 22), width=w)
    d.ellipse((560, 560, 640, 640), fill=(190, 24, 36)); i.save(T + n + '.png')
def cartel(n, w, h, fondo, L, borde=None, carton=False):
    i = Image.new('RGB', (w, h), fondo); d = ImageDraw.Draw(i)
    if borde: d.rounded_rectangle((14, 14, w - 14, h - 14), 24, outline=borde, width=12)
    for tx, y, tam, c in L: d.text((w / 2, y), tx, font=F('Black', tam), fill=c, anchor='mm')
    i.save(T + n + '.png')
reloj('reloj', 0); cartel('viejo', 900, 560, (196, 150, 92), [('AÑO VIEJO', 165, 150, (40, 20, 12)), ('2026', 375, 250, (170, 20, 24))])
def pant(n, tocado):
    W, H = 620, 1314; i = Image.new('RGB', (W, H), (250, 246, 238)); d = ImageDraw.Draw(i); d.rectangle((0, 0, W, 190), fill=(196, 22, 40)); d.text((W / 2, 112), 'NOCHEVIEJA', font=F('Black', 74), fill='white', anchor='mm')
    for k in range(12): x, y = 160 + 100 * (k % 4), 330 + 112 * (k // 4); d.ellipse((x - 48, y - 48, x + 48, y + 48), fill=(136, 176, 44)); d.ellipse((x - 26, y - 32, x - 4, y - 10), fill=(214, 236, 140))
    d.text((W / 2, 720), '12 UVAS', font=F('Black', 120), fill=(28, 24, 30), anchor='mm'); d.text((W / 2, 820), 'de la suerte', font=F('Bold', 54), fill=(110, 104, 112), anchor='mm')
    d.rounded_rectangle((50, 960, W - 50, 1170), 50, fill=(24, 150, 82) if tocado else (196, 22, 40)); d.text((W / 2, 1063), '¡PEDIDO!' if tocado else 'PEDIR', font=F('Black', 92), fill='white', anchor='mm'); i.save(T + n + '.png')
pant('uvas0', 0); pant('uvas1', 1)
def ban(n, w, h, f): i = Image.new('RGB', (w, h)); f(ImageDraw.Draw(i), w, h); i.save(T + n + '.png')
ban('dk', 740, 560, lambda d, w, h: (d.rectangle((0, 0, w, h), fill=(200, 16, 46)), d.rectangle((240, 0, 320, h), fill='white'), d.rectangle((0, 240, w, 320), fill='white')))
def bloqueo():   # el móvil a un minuto de las doce
    W, H = 620, 1314; i = Image.new('RGB', (W, H), (16, 14, 34)); d = ImageDraw.Draw(i)
    for k in range(H): d.line((0, k, W, k), fill=(int(18 + 40 * k / H), int(14 + 12 * k / H), int(40 + 60 * k / H)))
    d.text((W / 2, 330), '23:59', font=F('Black', 200), fill='white', anchor='mm'); d.text((W / 2, 480), '31 de diciembre', font=F('Bold', 58), fill=(220, 214, 240), anchor='mm'); i.save(T + 'bloqueo.png')
bloqueo()
