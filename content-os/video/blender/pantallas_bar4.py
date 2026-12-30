"""Pantallas animadas de «Si yo tuviera un bar»: la carta del móvil, cocina, barra, wifi, trivial, ranking, código, cuenta y caja. Todo dibujado; sin emojis."""
import os, math; import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from functools import lru_cache
S = os.environ.get('BAR4', '/tmp/claude-0/s/395794575478/scratchpad/bar4/'); K = 1.5   # K: puntos por unidad (la pantalla mide 620 × 1314)
NEG, BLA, ROJ, VER, AMA, GRI, AZU, FON, TIN2 = (22, 22, 28), (255, 255, 255), (225, 38, 46), (24, 150, 82), (255, 206, 46), (238, 236, 232), (34, 104, 232), (250, 247, 242), (120, 116, 112)
def bote(u): u = min(1, max(0, u)); return 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2
sale = lambda u: 1 - (1 - min(1, max(0, u))) ** 3; ease = lambda u: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, u)))
@lru_cache(99)
def F(n, t): return ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{n}.otf', int(round(t)))
def np_(i): a = np.asarray(i.convert('RGBA')).astype(np.float32) / 255; a = a[..., [2, 1, 0, 3]].copy(); a[..., :3] *= a[..., 3:]; return a
class L:
    """Lienzo con unidades propias: dibuja en grande y sale nítido."""
    def __init__(s, w, h, c=(0, 0, 0, 0), k=K): s.k = k; s.i = Image.new('RGBA', (int(w * k), int(h * k)), c); s.d = ImageDraw.Draw(s.i); s.w, s.h = w, h
    def caja(s, x, y, w, h, c, r=0, borde=None, g=3): s.d.rounded_rectangle([v * s.k for v in (x, y, x + w, y + h)], r * s.k, fill=c, outline=borde, width=int(g * s.k)); return s
    def txt(s, x, y, t, tam, c=NEG, n='Bold', a='lm'): s.d.text((x * s.k, y * s.k), t, font=F(n, tam * s.k), fill=c, anchor=a); return s
    def linea(s, P, c, g): s.d.line([(x * s.k, y * s.k) for x, y in P], fill=c, width=int(g * s.k), joint='curve'); [s.d.ellipse([(x - g / 2) * s.k, (y - g / 2) * s.k, (x + g / 2) * s.k, (y + g / 2) * s.k], fill=c) for x, y in P]; return s
    def circ(s, x, y, r, c=None, borde=None, g=3): s.d.ellipse([(x - r) * s.k, (y - r) * s.k, (x + r) * s.k, (y + r) * s.k], fill=c, outline=borde, width=int(g * s.k)); return s
    def arco(s, x, y, r, a, b, c, g): s.d.arc([(x - r) * s.k, (y - r) * s.k, (x + r) * s.k, (y + r) * s.k], a, b, fill=c, width=int(g * s.k)); return s
    def img(s, a, x, y, w): i = a.resize((int(w * s.k), int(w * s.k * a.height / a.width)), Image.LANCZOS); s.i.alpha_composite(i, (int(x * s.k), int(y * s.k))) if x >= 0 and y >= 0 else None; return s
    def np(s): return np_(s.i)
def sombra(l, r=18, d=10, m=40, al=130):   # sombra blanda alrededor de una ficha
    A = Image.new('RGBA', (l.i.width + 2 * m, l.i.height + 2 * m), (0, 0, 0, 0)); q = Image.new('L', A.size, 0); q.paste(l.i.split()[3], (m, m + d)); q = q.filter(ImageFilter.GaussianBlur(r)).point(lambda v: v * al // 255); A.putalpha(q); A.alpha_composite(l.i, (m, m)); return np_(A)
# ---------------------------------------------------------------- iconos
def wifi(l, x, y, r, c, g=None):
    g = g or r * .24
    for q in (1, .66, .33): l.arco(x, y + r * .45, r * q + g / 2, 225, 315, c, g)
    return l.circ(x, y + r * .42, g * .62, c)
def campana(l, x, y, r, c): l.d.pieslice([(x - r * .62) * l.k, (y - r * .75) * l.k, (x + r * .62) * l.k, (y + r * .55) * l.k], 180, 360, fill=c); l.d.polygon([(a * l.k, b * l.k) for a, b in ((x - r * .62, y - r * .12), (x + r * .62, y - r * .12), (x + r * .85, y + r * .5), (x - r * .85, y + r * .5))], fill=c); l.circ(x, y + r * .68, r * .2, c); return l.circ(x, y - r * .78, r * .14, c)
def recibo(l, x, y, r, c, f=BLA):
    P = [(x - r * .6, y - r * .85), (x + r * .6, y - r * .85), (x + r * .6, y + r * .85)] + [(x + r * (.6 - .2 * i), y + r * (.85 if i % 2 == 0 else .62)) for i in range(1, 7)]; l.d.polygon([(a * l.k, b * l.k) for a, b in P], fill=c); return [l.caja(x - r * .36, y - r * (.5 - .32 * i), r * (.72 if i < 2 else .4), r * .13, f, 1) for i in range(3)] and l
def estrella(l, x, y, r, c): l.d.polygon([((x + math.sin(a * math.pi / 5) * r * (1 if a % 2 == 0 else .45)) * l.k, (y - math.cos(a * math.pi / 5) * r * (1 if a % 2 == 0 else .45)) * l.k) for a in range(10)], fill=c); return l
def interr(l, x, y, r, c, f=BLA): l.circ(x, y, r * .85, c); return l.txt(x, y, '?', r * 1.25, f, 'Black', 'mm')
def visto(l, x, y, r, c, g=None): return l.linea([(x - r * .55, y + r * .02), (x - r * .12, y + r * .45), (x + r * .6, y - r * .42)], c, g or r * .28)
def aspa(l, x, y, r, c, g=None): g = g or r * .28; l.linea([(x - r * .5, y - r * .5), (x + r * .5, y + r * .5)], c, g); return l.linea([(x + r * .5, y - r * .5), (x - r * .5, y + r * .5)], c, g)
ICO = [('Llamar', campana), ('Cuenta', recibo), ('WiFi', wifi), ('Reseña', estrella), ('Trivial', interr)]
# ---------------------------------------------------------------- comida
@lru_cache(20)
def comida(n):   # recorte del plato, con algo más de contraste y color
    a = Image.open(S + f'com/{n}.png').convert('RGBA'); a = a.crop(a.getbbox()); q = np.asarray(a).astype(np.float32) / 255; c = q[..., :3]; g = c @ np.float32([.3, .59, .11]); c = np.clip(g[..., None] + (c - g[..., None]) * 1.32, 0, 1); c = c + (c * c * (3 - 2 * c) - c) * .55; q = np.dstack([c, q[..., 3]]); return Image.fromarray((np.clip(q, 0, 1) * 255).astype(np.uint8))
@lru_cache(40)
def comida_np(n, w): i = comida(n); return np_(i.resize((w, int(w * i.height / i.width)), Image.LANCZOS))
PLATOS = [('hamburguesa', 'Hamburguesa', '9,50 €', (255, 214, 150), 1), ('tortilla', 'Tortilla', '5,50 €', (255, 236, 170), 0), ('pizza', 'Pizza', '10,50 €', (255, 200, 180), 1), ('bravas', 'Bravas', '4,90 €', (255, 210, 190), 0), ('ensalada', 'Ensalada', '7,90 €', (206, 236, 190), 0), ('flan', 'Flan', '3,90 €', (252, 224, 190), 0)]
@lru_cache(20)
def ficha(i):
    n, t, p, c, gl = PLATOS[i]; l = L(276, 300); l.caja(0, 0, 276, 300, BLA, 26, (232, 228, 222), 2); l.caja(10, 10, 256, 186, c, 20); im = comida(n); w = min(232, 168 * im.width / im.height); l.img(im, 138 - w / 2, 103 - w * im.height / im.width / 2, w); l.txt(20, 224, t, 27, NEG, 'Black'); l.txt(20, 264, p, 26, TIN2, 'Bold'); l.circ(240, 252, 22, ROJ); l.caja(230, 249.5, 20, 5, BLA, 2); l.caja(237.5, 242, 5, 20, BLA, 2); return l.np()
@lru_cache(4)
def marco_carta(glu):
    l = L(620, 1314, FON); l.caja(0, 0, 620, 150, (150, 26, 24)); l.txt(30, 98, 'MI BAR', 52, (255, 240, 214), 'Black'); l.caja(432, 66, 160, 60, (255, 240, 214), 30); l.txt(512, 97, 'Mesa 4', 30, (150, 26, 24), 'Black', 'mm'); x = 24
    l.caja(24, 172, 126, 62, NEG if not glu else BLA, 31, None if not glu else (214, 208, 200)); l.txt(87, 203, 'Todo', 28, BLA if not glu else TIN2, 'Bold', 'mm')
    l.caja(164, 172, 232 if glu else 206, 62, VER if glu else BLA, 31, None if glu else (214, 208, 200)); l.txt(164 + (130 if glu else 103), 203, 'Sin gluten', 30, BLA if glu else NEG, 'Black', 'mm'); glu and visto(l, 192, 203, 13, BLA); x = 410 if glu else 384; l.caja(x, 172, 240, 62, BLA, 31, (214, 208, 200)); l.txt(x + 28, 203, 'Sin lactosa', 28, NEG, 'Bold')
    l.caja(0, 1184, 620, 130, BLA); l.caja(0, 1182, 620, 3, (226, 222, 216))
    for i, (t, f) in enumerate(ICO): c = (170, 40, 36) if i in (0, 4) else (70, 66, 64); f(l, 62 + 124 * i, 1226, 24, c); l.txt(62 + 124 * i, 1278, t, 21, c, 'Bold', 'mm')
    return l.np()[..., :3].copy()
def pon(b, a, cx, cy, e=1.0, al=1.0):   # centro en unidades de pantalla
    if e <= .02 or al <= 0: return
    a = a if abs(e - 1) < 1e-3 else cv2.resize(a, None, fx=e, fy=e, interpolation=cv2.INTER_AREA if e < 1 else cv2.INTER_LINEAR); h, w = a.shape[:2]; x, y = int(round(cx * K - w / 2)), int(round(cy * K - h / 2)); x0, y0, x1, y1 = max(0, x), max(0, y), min(b.shape[1], x + w), min(b.shape[0], y + h)
    if x1 > x0 and y1 > y0: q = a[y0 - y:y1 - y, x0 - x:x1 - x] * al; b[y0:y1, x0:x1] = b[y0:y1, x0:x1] * (1 - q[..., 3:]) + q[..., :3]
SIT = [(159, 408), (461, 408), (159, 724), (461, 724), (159, 1040), (461, 1040)]
def carta(v, tg=None, entra=True):
    """v: segundos desde que aparece; tg: segundos desde que se toca «Sin gluten»."""
    glu = tg is not None and tg >= 0; b = marco_carta(glu).copy(); j = 0
    for i, p in enumerate(PLATOS):
        x, y = SIT[i]; e = bote((v - .04 - .05 * i) / .24) if entra else 1; al = 1
        if glu:
            if p[4]: u = min(1, tg / .3); e *= 1 - ease(u); al = 1 - u
            else: u = ease((tg - .16) / .34); x, y = x + (SIT[j][0] - x) * u, y + (SIT[j][1] - y) * u; j += 1
        y < 1190 and pon(b, ficha(i), x, y, e, al)
    b[int(1182 * K):] = marco_carta(glu)[int(1182 * K):]; return b
def toque(b, x, y, u):   # onda del dedo
    if 0 <= u < 1: o = b.copy(); cv2.circle(o, (int(x * K), int(y * K)), int((18 + 130 * sale(u)) * K), (1, 1, 1), -1, cv2.LINE_AA); b = b * (1 - .55 * (1 - u)) + o * .55 * (1 - u)
    return b
@lru_cache(4)
def pedido(ok):
    l = L(620, 1314, FON); l.caja(0, 0, 620, 150, (150, 26, 24)); l.txt(30, 98, 'Tu pedido', 48, (255, 240, 214), 'Black'); l.caja(432, 66, 160, 60, (255, 240, 214), 30); l.txt(512, 97, 'Mesa 4', 30, (150, 26, 24), 'Black', 'mm')
    for i, (n, t, s_, p, c) in enumerate((('hamburguesa', 'Hamburguesa', 'SIN CEBOLLA', '9,50 €', (255, 214, 150)), ('cana', '2 cañas', '', '5,00 €', (255, 236, 170)))):
        y = 190 + 260 * i; l.caja(24, y, 572, 236, BLA, 28, (232, 228, 222), 2); l.caja(40, y + 18, 200, 200, c, 22); im = comida(n); w = min(180, 180 * im.width / im.height); l.img(im, 140 - w / 2, y + 118 - w * im.height / im.width / 2, w); l.txt(262, y + 66, t, 38, NEG, 'Black'); l.txt(262, y + 190, p, 34, TIN2)
        if s_: l.caja(262, y + 100, 250, 52, ROJ, 26); l.txt(387, y + 126, s_, 28, BLA, 'Black', 'mm')
    l.txt(34, 780, 'Total', 44, NEG, 'Black'); l.txt(586, 780, '14,50 €', 52, NEG, 'Black', 'rm'); l.caja(24, 1090, 572, 150, VER if ok else ROJ, 40); l.txt(338 if ok else 310, 1166, '¡Pedido!' if ok else 'PEDIR', 66, BLA, 'Black', 'mm'); ok and visto(l, 134, 1165, 34, BLA); return l.np()[..., :3].copy()
@lru_cache(4)
def movil_wifi(k):
    if k == 0: l = L(620, 1314, (20, 22, 30)); wifi(l, 310, 480, 170, (92, 96, 112), 38); aspa(l, 430, 610, 90, ROJ, 34); l.txt(310, 860, 'Sin', 110, BLA, 'Black', 'mm'); l.txt(310, 980, 'cobertura', 100, BLA, 'Black', 'mm')
    else: l = L(620, 1314, (12, 110, 74)); wifi(l, 310, 470, 190, BLA, 42); l.txt(310, 860, 'WiFi', 130, BLA, 'Black', 'mm'); l.txt(310, 990, 'conectado', 84, BLA, 'Black', 'mm')
    return l.np()[..., :3].copy()
@lru_cache(8)
def tablet(k):   # 840 × 600
    l = L(840, 600, (246, 244, 240)); t, c = {'cocina': ('COCINA', (196, 74, 14)), 'barra': ('BARRA', (18, 92, 138))}[k.split('_')[0]]; l.caja(0, 0, 840, 120, c); l.txt(36, 62, t, 70, BLA, 'Black')
    if k.endswith('_0'): l.txt(420, 350, 'Esperando pedidos…', 52, (170, 166, 160), 'Bold', 'mm'); return l.np()[..., :3].copy()
    l.caja(560, 22, 256, 76, BLA, 38); l.txt(688, 61, 'MESA 4', 46, c, 'Black', 'mm'); l.caja(28, 148, 784, 424, BLA, 34, c, 8)
    if t == 'COCINA': l.txt(66, 262, '1', 150, c, 'Black'); l.txt(188, 240, 'HAMBUR-', 92, NEG, 'Black'); l.txt(188, 332, 'GUESA', 92, NEG, 'Black'); l.caja(60, 424, 720, 118, ROJ, 26); l.txt(420, 484, 'SIN CEBOLLA', 84, BLA, 'Black', 'mm')
    else: l.txt(70, 360, '2', 280, c, 'Black'); l.txt(286, 360, 'CAÑAS', 126, NEG, 'Black')
    return l.np()[..., :3].copy()
@lru_cache(64)
def caja_(k, cont):   # 840 × 600: cierre de caja
    l = L(840, 600, (246, 244, 240)); c = {0: (44, 48, 60), 1: ROJ, 2: VER}[k]; l.caja(0, 0, 840, 118, c); l.txt(420, 61, 'CIERRE DE CAJA', 66, BLA, 'Black', 'mm'); l.txt(50, 196, 'Debería haber', 46, TIN2); l.txt(790, 196, '1.284 €', 62, NEG, 'Black', 'rm'); l.txt(50, 290, 'Hay', 46, TIN2); l.txt(790, 290, f'{cont // 1000}.{cont % 1000:03d} €' if cont > 999 else f'{cont} €', 62, NEG, 'Black', 'rm')
    if k: l.caja(28, 356, 784, 216, c, 34); l.txt(420, 468, 'FALTA 1 €' if k == 1 else '¡CUADRA!', 138, BLA, 'Black', 'mm')
    else: l.txt(420, 462, 'Contando…', 76, (180, 176, 170), 'Black', 'mm')
    return l.np()[..., :3].copy()
# ---------------------------------------------------------------- fichas sueltas (con sombra)
RES = ('Brasil', 'Italia', 'Uruguay', 'España')
@lru_cache(20)
def pregunta(marc, est):
    """est: 0 sin contestar, 1 elegida, 2 mal, 3 bien."""
    l = L(980, 420); l.caja(0, 0, 980, 420, (28, 16, 62), 40, AMA, 8); l.txt(490, 82, '¿QUIÉN GANÓ EL PRIMER MUNDIAL?', 48, BLA, 'Black', 'mm')
    for i, t in enumerate(RES):
        x, y = 30 + 470 * (i % 2), 146 + 130 * (i // 2); c = (62, 44, 128); f = BLA
        if i == marc: c, f = {0: (c, f), 1: (AMA, NEG), 2: (ROJ, BLA), 3: (VER, BLA)}[est]
        l.caja(x, y, 450, 112, c, 30, (120, 98, 214) if c == (62, 44, 128) else BLA, 4); l.circ(x + 58, y + 56, 34, BLA if c != AMA else NEG); l.txt(x + 58, y + 57, 'ABCD'[i], 42, NEG if c != AMA else AMA, 'Black', 'mm'); l.txt(x + 112, y + 57, t, 54, f, 'Black')
        if i == marc and est > 1: (visto if est == 3 else aspa)(l, x + 398, y + 56, 34, BLA)
    return sombra(l)
@lru_cache(20)
def fila(p, n, pt, g):
    l = L(900, 104); c = AMA if g else (62, 44, 128); f = NEG if g else BLA; l.caja(0, 0, 900, 104, c, 28, BLA if g else (120, 98, 214), 5 if g else 3); l.circ(60, 52, 36, NEG if g else BLA); l.txt(60, 53, str(p), 46, AMA if g else NEG, 'Black', 'mm'); l.txt(122, 53, n, 54, f, 'Black'); l.txt(866, 53, f'{pt}/10', 50, f, 'Black', 'rm'); return l.np()
@lru_cache(4)
def tablero(): l = L(980, 500); l.caja(0, 0, 980, 500, (28, 16, 62), 40, AMA, 8); l.txt(490, 70, 'RANKING DEL DÍA', 68, AMA, 'Black', 'mm'); return sombra(l)
@lru_cache(8)
def clave():   # la clave del wifi, en grande
    l = L(900, 330); l.caja(0, 0, 900, 330, BLA, 44); l.caja(0, 0, 250, 330, (12, 110, 74), 44); l.caja(180, 0, 70, 330, (12, 110, 74)); wifi(l, 125, 160, 78, BLA, 19); l.txt(286, 82, 'Clave del WiFi', 50, TIN2); l.txt(286, 180, 'tortilla24', 104, NEG, 'Black'); l.caja(286, 252, 200, 54, (12, 110, 74), 27); l.txt(386, 279, 'Copiar', 32, BLA, 'Black', 'mm'); return sombra(l)
@lru_cache(4)
def boton(pul):
    l = L(900, 210); l.caja(0, 14 if pul else 0, 900, 190, (150, 20, 24) if not pul else (12, 96, 54), 56); l.caja(0, 14 if pul else 0, 900, 178, ROJ if not pul else VER, 54); campana(l, 104, 90 + 14 * pul, 46, BLA); l.txt(526, 91 + 14 * pul, 'Llamar al camarero' if not pul else '¡Marchando!', 66, BLA, 'Black', 'mm'); return sombra(l)
@lru_cache(64)
def cifra(t, c): l = L(200, 260); l.caja(0, 0, 200, 260, c, 36, BLA, 8); l.txt(100, 134, t, 200, BLA, 'Black', 'mm'); return sombra(l)
@lru_cache(4)
def tique():
    l = L(640, 470); P = [(0, 0), (640, 0), (640, 440)] + [(640 - 32 * i, 470 if i % 2 else 440) for i in range(1, 21)]; l.d.polygon([(x * K, y * K) for x, y in P], fill=(255, 254, 250)); l.txt(320, 66, 'MESA 4', 58, NEG, 'Black', 'mm'); [l.caja(40 + 24 * i, 112, 12, 4, (180, 176, 170)) for i in range(24)]
    for i, (a, b) in enumerate((('2 Hamburguesas', '19,00 €'), ('3 Bravas', '14,70 €'), ('9 Cañas', '22,50 €'))): l.txt(42, 166 + 62 * i, a, 40, NEG, 'SemiBold'); l.txt(598, 166 + 62 * i, b, 40, NEG, 'SemiBold', 'rm')
    l.txt(42, 380, 'TOTAL', 62, NEG, 'Black'); l.txt(598, 380, '56,20 €', 66, ROJ, 'Black', 'rm'); return sombra(l)
PARTES = ('12,40 €', '9,50 €', '13,30 €', '21,00 €')
@lru_cache(8)
def trozo(i): l = L(250, 140, k=K); l.d.polygon([(x * K, y * K) for x, y in [(0, 8), (60, 0), (125, 10), (190, 0), (250, 8), (244, 70), (250, 132), (190, 140), (125, 128), (60, 140), (0, 130), (6, 70)]], fill=(255, 254, 250)); l.txt(125, 38, 'Tu parte', 30, TIN2, 'Bold', 'mm'); l.txt(125, 90, PARTES[i], 54, ROJ, 'Black', 'mm'); return sombra(l, 12, 7, 30)
@lru_cache(4)
def noapp():
    l = L(560, 200); l.caja(0, 0, 560, 200, BLA, 46); l.caja(26, 26, 148, 148, AZU, 34); l.linea([(100, 58), (100, 118)], BLA, 15); l.linea([(74, 94), (100, 120), (126, 94)], BLA, 15); l.linea([(66, 146), (134, 146)], BLA, 13); l.txt(204, 74, 'Descargar', 56, NEG, 'Black'); l.txt(204, 134, 'aplicación', 50, TIN2, 'Bold'); return sombra(l)
@lru_cache(4)
def cruz(): l = L(420, 300); aspa(l, 210, 150, 230, ROJ, 46); return sombra(l, 10, 6, 30)
@lru_cache(2)
def reloj(h): l = L(300, 300); l.circ(150, 150, 146, BLA, NEG, 14); a = h * math.tau / 24; l.linea([(150, 150), (150 + 100 * math.sin(a), 150 - 100 * math.cos(a))], NEG, 14); l.linea([(150, 150), (150 + 62 * math.sin(a / 12), 150 - 62 * math.cos(a / 12))], ROJ, 16); return sombra(l)
@lru_cache(40)
def ojo(r, mx, my, parp=0):   # ojo de dibujos con volumen, para que la comida tenga cara
    n = int(r * 2.6); yy, xx = np.mgrid[:n, :n].astype(np.float32); c = n / 2; d = np.hypot((xx - c) / .92, yy - c) / r; a = np.clip((1 - d) * r / 1.5, 0, 1); so = np.clip(1 - .32 * np.clip((yy - c) / r + .1, 0, 1) - .18 * d ** 4, 0, 1); im = np.dstack([so * .97, so * .97, so]); px, py = c + mx * r * .42, c + my * r * .42; p = np.clip((1 - np.hypot(xx - px, yy - py) / (r * .5)) * r * .4, 0, 1)[..., None]; im = im * (1 - p) + np.float32([.03, .02, .02]) * p; b = np.clip((1 - np.hypot(xx - px + r * .17, yy - py + r * .19) / (r * .16)) * r * .2, 0, 1)[..., None]; im = im * (1 - b) + b; return np.dstack([im * a[..., None], a])
def con_ojos(n, w, mira=(0, 0), sube=.28, sep=.17, r=.1):
    a = comida_np(n, w).copy(); h = a.shape[0]
    for s_ in (-1, 1):
        o = ojo(int(w * r), round(mira[0], 1), round(mira[1], 1)); m = o.shape[0]; x, y = int(w * (.5 + s_ * sep) - m / 2), int(h * sube - m / 2); x, y = max(0, x), max(0, y); q = o[:min(m, h - y), :min(m, w - x)]; a[y:y + q.shape[0], x:x + q.shape[1]] = a[y:y + q.shape[0], x:x + q.shape[1]] * (1 - q[..., 3:]) + q
    return a
def muestra(f):
    H = 660; P = [carta(9), carta(9, .15), carta(9, 2), pedido(0), pedido(1), movil_wifi(0), movil_wifi(1)]; r1 = np.hstack([cv2.resize(p, (int(p.shape[1] * H / p.shape[0]), H), interpolation=cv2.INTER_AREA) for p in P]); Q = [tablet('cocina_1'), tablet('barra_1'), caja_(0, 800), caja_(1, 1283), pregunta(2, 3), tablero(), clave(), boton(0), tique(), trozo(3), noapp(), cifra('4', ROJ), con_ojos('hamburguesa', 420, (.8, 0)), con_ojos('pizza', 420, (-.8, 0), .3)]; R = [r1]
    for i in range(0, len(Q), 5):
        fi = []
        for p in Q[i:i + 5]: p = cv2.resize(p, (int(p.shape[1] * 300 / p.shape[0]), 300), interpolation=cv2.INTER_AREA); p = p if p.shape[2] == 3 else p[..., :3] + (1 - p[..., 3:]) * np.float32([.5, .55, .4]); fi.append(p)
        f_ = np.hstack(fi); f_ = f_[:, :r1.shape[1]]; R.append(np.pad(f_, ((0, 0), (0, r1.shape[1] - f_.shape[1]), (0, 0))))
    cv2.imwrite(f, (np.vstack(R) * 255).clip(0, 255).astype(np.uint8))
if __name__ == '__main__': import sys; muestra(sys.argv[1])
