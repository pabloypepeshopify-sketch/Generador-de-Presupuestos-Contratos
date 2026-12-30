"""Texturas de «Nos hemos dejado al abuelo»: carta de Nochevieja, cuenta kilométrica, cartel FELIZ 2027 y matrícula."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, os
T = os.environ.get('ABUELO', '/tmp/claude-0/s/395794575478/scratchpad/abu/') + 'tex/'; I = '/usr/share/fonts/opentype/inter/Inter-%s.otf'; F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../fuentes/Fraunces-ExtraBold.ttf'); f = lambda n, s: ImageFont.truetype(I % n, s)
def carta(k, sel, env=0):
    W, H = 930, 1971; y, x = np.mgrid[:H, :W]; r = np.exp(-(((x - 200) / 600) ** 2 + (y / 620) ** 2))[..., None]; im = Image.fromarray((np.array([12, 10, 18]) + r * np.array([95, 22, 40])).clip(0, 255).astype('uint8')); d = ImageDraw.Draw(im)
    d.text((60, 120), 'Nochevieja', font=ImageFont.truetype(F, 92), fill='white'); d.text((62, 235), 'la carta', font=ImageFont.truetype(F, 46), fill=(255, 200, 110)); d.rounded_rectangle((650, 142, 880, 236), 47, fill=(214, 40, 60)); d.text((765, 189), 'Mesa 7', font=f('Bold', 46), fill='white', anchor='mm')
    for i, (n, s, c) in enumerate((('Gambas', 'a la plancha', (240, 120, 70)), ('Jamón', 'cortado a mano', (170, 40, 45)), ('Cava', 'bien frío', (235, 200, 110)), ('Turrón', 'del blando', (190, 140, 85)))):
        Y = 370 + i * 275; on = i < sel; d.rounded_rectangle((45, Y, 885, Y + 245), 36, fill=(44, 26, 36) if on else (27, 24, 33), outline=(255, 170, 60) if on else (60, 54, 70), width=5 if on else 3); d.rounded_rectangle((75, Y + 32, 255, Y + 212), 30, fill=c); d.ellipse((108, Y + 62, 168, Y + 122), fill=tuple(min(255, v + 45) for v in c)); d.text((295, Y + 58), n, font=f('Bold', 62), fill='white'); d.text((295, Y + 140), s, font=f('Medium', 42), fill=(190, 182, 200))
        cx, cy = 800, Y + 122; d.ellipse((cx - 54, cy - 54, cx + 54, cy + 54), fill=(255, 140, 30) if on else (66, 60, 76))
        if on: d.line([(cx - 24, cy + 2), (cx - 6, cy + 22), (cx + 28, cy - 20)], fill='white', width=14, joint='curve')
        else: d.line([(cx - 24, cy), (cx + 24, cy)], fill='white', width=11); d.line([(cx, cy - 24), (cx, cy + 24)], fill='white', width=11)
    if sel: d.rounded_rectangle((55, 1690, 875, 1870), 90, fill=(24, 165, 78) if env else (225, 45, 55)); d.text((465, 1780), '¡Marchando!' if env else 'Pedir', font=f('Black', 74), fill='white', anchor='mm')
    im.save(T + f'{k}.png')
for k, s, e in (('carta0', 0, 0), ('carta1', 1, 0), ('carta2', 3, 0), ('carta4', 1, 1)): carta(k, s, e)
def cuenta():
    W, H = 640, 2800; r = np.random.default_rng(2); im = Image.fromarray((np.array([248, 244, 232]) + r.normal(0, 3, (H, W, 1))).clip(0, 255).astype('uint8')); d = ImageDraw.Draw(im); d.text((W / 2, 130), 'LA CUENTA', font=f('Black', 100), fill=(25, 22, 20), anchor='mm'); d.line((40, 215, W - 40, 215), fill=(25, 22, 20), width=7); L = ['14 GAMBAS', '14 JAMÓN', '14 CAVAS', '14 MÁS GAMBAS', '14 TURRÓN', '9 KARAOKES', '1 CONGA', '14 GAMBAS', '(OTRA VEZ)']
    y = 300
    while y < 2230: d.text((50, y), L[(y - 300) // 118 % len(L)], font=f('ExtraBold', 62), fill=(40, 36, 34)); y += 118
    d.rectangle((30, 2260, W - 30, 2740), fill=(215, 30, 45)); d.text((W / 2, 2385), 'PAGA', font=f('Black', 148), fill='white', anchor='mm'); d.text((W / 2, 2590), 'MI HIJA', font=f('Black', 148), fill='white', anchor='mm'); im.save(T + 'cuenta.png')
cuenta()
def cartel(n, w, h, fondo, lin, borde=None):
    im = Image.new('RGB', (w, h), fondo); d = ImageDraw.Draw(im)
    if borde: d.rounded_rectangle((18, 18, w - 18, h - 18), 34, outline=borde, width=10)
    for t, y, s, col, ff in lin: d.text((w / 2, y), t, font=ImageFont.truetype(ff, s), fill=col, anchor='mm')
    im.save(T + n + '.png')
cartel('feliz', 1500, 420, (28, 16, 40), [('Feliz 2027', 195, 250, (255, 214, 110), F)], (255, 190, 80)); cartel('matricula', 520, 130, (245, 245, 245), [('ABU 2027', 66, 100, (25, 25, 30), I % 'Black')], (25, 25, 30)); cartel('barneon', 1000, 330, (12, 8, 22), [('BAR', 165, 270, (255, 70, 110), I % 'Black')], (90, 220, 255))
