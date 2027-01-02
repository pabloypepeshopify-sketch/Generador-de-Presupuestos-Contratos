"""Comida de resaca en 3D: chilaquiles, miso con almejas, caldo de costilla, desayuno inglés y churros con chocolate (y una corona de papel)."""
import bpy, math, random, numpy as np
from mathutils import Vector as V3, Euler, Matrix
from mathutils.bvhtree import BVHTree
from muneco import mat, tela, pon, nuevo, vacio, esfera, tubos, fundir, capsula
from bar3d import caja, torno, plano, madera
_U = {}
def _unid(k):
    if k not in _U:
        if k == 'caja': P = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        else: o = esfera((0, 0, 0), 1, 10 if k == 'bola' else 14); P = np.array([v.co for v in o.data.vertices]); F = [tuple(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o)
        _U[k] = (P, F)
    return _U[k]
def puntos(n, L, m, padre=None, k='bola'):
    """Muchas piezas pequeñas en una sola malla: L = [(posición, medidas, giro)]."""
    P, F = _unid(k); vs, fs = [], []
    for p, r, g in L: R = np.array(Euler(g).to_matrix()); q = (P * np.array(r)) @ R.T + np.array(p); b = len(vs); vs += q.tolist(); fs += [tuple(i + b for i in f) for f in F]
    me = bpy.data.meshes.new(n); me.from_pydata(vs, [], fs); return pon(nuevo(n, me), m, padre, k != 'caja')
def loza(P, r=.2, n='plato_c', col=None): return torno([(0, .008), (r * .64, .008), (r * .95, .03), (r, .036), (r * .97, .039), (r * .64, .018), (0, .018)], mat('loza_' + n, col, .14, coat=.8, var=.02) if col else mat('loza', (.9, .87, .82), .12, coat=.8, var=.02), padre=P, seg=64, n=n)
def vapor_sitio(P, z=.15): P['vapor'] = z; return P
# ---------------------------------------------------------------- México
def totopo(m):   # triángulo de tortilla frita, algo curvado
    N = 7; vs, fs, ix = [], [], {}
    for i in range(N + 1):
        for j in range(N + 1 - i): a, b = i / N, j / N; x = (a + b * .5 - .5) * .15; y = (b * .866 - .29) * .15; ix[i, j] = len(vs); vs.append((x, y, .022 * math.cos(x * 22) * math.cos(y * 20)))
    for i in range(N):
        for j in range(N - i):
            fs.append((ix[i, j], ix[i + 1, j], ix[i, j + 1]))
            if i + j < N - 1: fs.append((ix[i + 1, j], ix[i + 1, j + 1], ix[i, j + 1]))
    me = bpy.data.meshes.new('totopo'); me.from_pydata(vs, [], fs); return me
def chilaquiles(esc=1.25):
    P = vacio('chilaquiles'); P.scale = (esc,) * 3; loza(P, .215, 'plato_mx', (.05, .22, .42)); rg = random.Random(6); sa = mat('salsa_r', (.52, .035, .006), .2, coat=.8, bump=.7, esc=55, var=.2); to = mat('totopo', (.8, .33, .05), .55, bump=.8, esc=90, var=.25); alt = lambda x, y: .03 + .1 * max(0, 1 - (x * x + y * y) / .0289)
    pon(fundir([esfera((0, 0, .035), (.165, .165, .035), 30)] + [esfera((rg.uniform(-.09, .09), rg.uniform(-.09, .09), .06), (.06, .055, .03), 16) for _ in range(7)], .009, 2, 'salsa'), sa, P); me = totopo(to)
    for i in range(40):
        a = i * 2.4; r_ = .158 * math.sqrt((i + .5) / 40); x, y = r_ * math.cos(a), r_ * math.sin(a); o = nuevo('totopo', me); pon(o, to, P); o.location = (x, y, alt(x, y) + .012); o.rotation_euler = (rg.uniform(-.55, .55) - y * 4, rg.uniform(-.55, .55) + x * 4, rg.uniform(0, 6.28)); o.modifiers.new('g', 'SOLIDIFY').thickness = .006
    L = []
    for _ in range(30): a, r_ = rg.uniform(0, 6.28), .155 * math.sqrt(rg.random()); x, y = r_ * math.cos(a), r_ * math.sin(a); L.append(esfera((x, y, alt(x, y) + .026), (rg.uniform(.022, .04), rg.uniform(.02, .034), .011), 14))
    pon(fundir(L, .007, 2, 'salsa2'), sa, P); cr = mat('crema_mx', (.92, .88, .78), .25, coat=.6, var=.02); tubos('crema_mx', [([(x0 + .012 * math.sin(i * 1.9), y, alt(x0, y) + .05) for i, y in enumerate([-.125 + .25 * j / 8 for j in range(9)])], .0078, [.6] + [1] * 7 + [.5]) for x0 in (-.085, -.035, .02, .075)], cr, P, 2)
    puntos('queso', [((r_ * math.cos(a), r_ * math.sin(a), alt(r_ * math.cos(a), r_ * math.sin(a)) + .052), (.008 * k, .006 * k, .006 * k), (a, k, a * 2)) for a, r_, k in [(rg.uniform(0, 6.28), .14 * math.sqrt(rg.random()), rg.uniform(.7, 1.5)) for _ in range(46)]], mat('queso', (.95, .92, .82), .7), P, 'caja'); puntos('cilantro', [((r_ * math.cos(a), r_ * math.sin(a), alt(r_ * math.cos(a), r_ * math.sin(a)) + .056), (.012, .007, .002), (rg.uniform(-.5, .5), rg.uniform(-.5, .5), a)) for a, r_ in [(rg.uniform(0, 6.28), .14 * math.sqrt(rg.random())) for _ in range(26)]], mat('cilantro', (.05, .34, .04), .5), P)
    tubos('cebolla_m', [([(cx + r_ * math.cos(q), cy + r_ * math.sin(q), alt(cx, cy) + .056 + .01 * math.sin(q + cx * 30)) for q in [k * math.tau / 10 for k in range(11)]], .0042, [1] * 11) for cx, cy, r_ in ((.05, -.06, .034), (-.06, .03, .03), (.02, .06, .036), (-.045, -.07, .028))], mat('cebolla_m', (.62, .1, .36), .3, coat=.4), P, 2)
    for i, a in enumerate((-.25, .1, .45)): tubos('aguacate', [([(.135 * math.cos(a - 1.9 + q) * 1.0, .135 * math.sin(a - 1.9 + q), .085 + .01 * i) for q in (-.28, -.1, .1, .28)], .02, [.3, 1, 1, .3])], mat('aguacate', (.52, .62, .14), .4, coat=.3, var=.15), P, 3)
    return vapor_sitio(P, .2)
def tenedor(padre=None):   # punta en el origen; el mango sale hacia +Y
    P = vacio('tenedor', (0, 0, 0), padre); ac = mat('acero', (.8, .8, .8), .18, metal=1); tubos('ten', [([(x, 0, 0), (x, .035, -.006), (x * .9, .06, -.004)], .0032, [.6, 1, 1.1]) for x in (-.0125, -.004, .004, .0125)] + [([(-.012, .06, -.004), (0, .074, 0), (.012, .06, -.004)], .005, [1] * 3), ([(0, .07, 0), (0, .12, .012), (0, .24, .01)], .0062, [1, .7, 1.25])], ac, P, 2); return P
def cuchara(padre=None):
    P = vacio('cuchara', (0, 0, 0), padre); ac = mat('acero', (.8, .8, .8), .18, metal=1); o = pon(esfera((0, 0, 0), (.024, .033, .009), 20), ac, P); tubos('cuch', [([(0, .028, .002), (0, .09, .02), (0, .23, .016)], .0062, [1, .8, 1.3])], ac, P, 2); return P
# ---------------------------------------------------------------- Japón
def valva(s_=1, rx=.06, ry=.048, h=.024):
    vs, fs = [(0, 0, h * s_)], []; K_, N = 8, 30
    for k in range(1, K_ + 1):
        for i in range(N): a = i * math.tau / N; u = k / K_; r_ = 1 + .05 * math.cos(a * 2); z = h * math.sqrt(max(0, 1 - u ** 2.2)) * (1 + .07 * math.sin(u * 34)); vs.append((rx * u * math.cos(a) * r_, ry * u * math.sin(a), z * s_))
    for i in range(N): fs.append((0, 1 + i, 1 + (i + 1) % N))
    for k in range(K_ - 1): fs += [(1 + k * N + i, 1 + (k + 1) * N + i, 1 + (k + 1) * N + (i + 1) % N, 1 + k * N + (i + 1) % N) for i in range(N)]
    me = bpy.data.meshes.new('valva'); me.from_pydata(vs, [], fs); o = nuevo('valva', me); o.modifiers.new('g', 'SOLIDIFY').thickness = .004; return o
def almeja(esc=1.0, abierta=.0, padre=None):
    """Almeja con la bisagra detrás: devuelve (pieza, función que la abre de 0 a 1)."""
    P = vacio('almeja', (0, 0, 0), padre); P.scale = (esc,) * 3; M = mat('concha', (.42, .33, .26), .3, coat=.6, bump=.5, esc=70, var=.3); pon(valva(-1), M, P); H = vacio('bisagra', (0, .046, .001), P); o = pon(valva(1), M, H); o.location = (0, -.046, 0); pon(fundir([esfera((0, .002, .0), (.042, .03, .012), 18), esfera((.01, -.006, .006), (.022, .016, .011), 14)], .004, 2, 'carne_a'), mat('carne_a', (.95, .55, .2), .25, coat=.8, sss=.2), P)
    def abre(k): H.rotation_euler = (-1.25 * k, 0, 0)
    abre(abierta); return P, abre
def miso(esc=1.35, n=4):
    """Cuenco lacado con sopa de miso, tofu, cebolleta y almejas: (pieza, función que abre la almeja protagonista)."""
    P = vacio('miso'); P.scale = (esc,) * 3; torno([(0, 0), (.062, 0), (.068, .012), (.062, .02), (.1, .03), (.15, .065), (.17, .112), (.172, .118), (.167, .118)], mat('laca_n', (.018, .012, .014), .1, coat=1, var=0), padre=P, seg=64, n='cuenco'); torno([(.167, .118), (.164, .112), (.145, .068), (.1, .038), (0, .034)], mat('laca_r', (.55, .02, .012), .12, coat=1, var=0), padre=P, seg=64, n='cuenco_i'); torno([(0, .096), (.1, .0965), (.1575, .095)], mat('miso', (.66, .36, .1), .08, coat=1, var=.22), padre=P, seg=56, n='sopa_j')
    rg = random.Random(3); puntos('tofu', [((x, y, .1), (.018, .018, .015), (.1, .1, a)) for x, y, a in ((-.1, .03, .3), (.1, -.04, .9), (.06, .09, .2), (-.05, -.1, 1.2), (.115, .05, .5))], mat('tofu', (.93, .9, .82), .5, sss=.2), P, 'caja'); tubos('cebolleta', [([(cx + .011 * math.cos(q), cy + .011 * math.sin(q), .101) for q in [k * math.tau / 7 for k in range(8)]], .0036, [1] * 8) for cx, cy in [(.14 * math.sqrt(rg.random()) * math.cos(a), .14 * math.sqrt(rg.random()) * math.sin(a)) for a in [rg.uniform(0, 6.28) for _ in range(18)]]], mat('cebolleta', (.22, .55, .08), .4, coat=.3), P, 1); puntos('alga', [((.03 + .02 * i, .05 * math.sin(i * 2), .1), (.022, .012, .002), (.15, .1, i * 1.1)) for i in range(4)], mat('alga', (.01, .07, .03), .25, coat=.6), P, 'caja')
    for x, y, a, ab in ((-.085, .075, .5, .55), (.02, .115, -.2, .5), (-.11, -.045, 1.1, .45))[:n]: Q, _ = almeja(.82, ab, P); Q.location = (x, y, .108); Q.rotation_euler = (.25, .1, a)
    HE, abre = almeja(1.25, 0, P); HE.location = (.03, -.035, .118); HE.rotation_euler = (-.1, 0, -.12); return vapor_sitio(P, .2), abre, HE
def palillos(padre=None): P = vacio('palillos', (0, 0, 0), padre); tubos('pal', [([(x, -.13, .008), (x * .7, .13, .008)], .0055, [.6, 1.1]) for x in (-.014, .014)], mat('pal', (.5, .02, .015), .2, coat=.8), P, 2); return P
# ---------------------------------------------------------------- Colombia
def caldo(esc=1.3, lleno=True):
    P = vacio('caldo'); P.scale = (esc,) * 3; ba = mat('barro', (.3, .1, .04), .5, bump=.5, esc=40, coat=.3, var=.15); torno([(0, 0), (.08, 0), (.09, .01), (.15, .05), (.178, .105), (.183, .118), (.176, .124), (.168, .116), (.14, .056), (.08, .018), (0, .016)], ba, padre=P, seg=64, n='cazuela'); [pon(fundir(capsula((x * .172, -.035, .098), (x * .215, 0, .1), .014, n=6) + capsula((x * .215, 0, .1), (x * .172, .035, .098), .014, n=6), .006, 2, 'asa_c'), ba, P) for x in (1, -1)]; Q = vacio('contenido', (0, 0, 0), P); rg = random.Random(8)
    torno([(0, .1), (.1, .1005), (.163, .099)], mat('caldo', (.78, .4, .045), .07, coat=1, var=.18), padre=Q, seg=56, n='caldo'); pap = mat('papa', (.9, .66, .2), .5, bump=.3, sss=.15, var=.08); [pon(fundir([esfera((x, y, .103), (.036, .03, .024), 16), esfera((x + .014, y + .01, .106), (.024, .024, .02), 12)], .006, 2, 'papa'), pap, Q) for x, y in ((-.09, -.04), (.075, -.085), (-.04, .09), (.1, .06), (-.02, -.11))]
    for (x, y, a) in ((-.015, -.005, .45), (.03, .075, .2)):   # costillas: un taco de carne y el hueso asomando por los dos lados
        o = pon(fundir([esfera((k * .03, .003 * (-1) ** i, .006 * math.cos(k * 2)), (.034, .036, .024), 16) for i, k in enumerate((-1.1, -.4, .3, 1.0))], .006, 2, 'carne_c'), mat('carne_c', (.2, .065, .025), .5, bump=1.0, esc=55, coat=.3, var=.3), Q); o.location = (x, y, .114); o.rotation_euler = (0, -.1, a); pon(fundir(capsula((-.085, 0, .004), (0, -.004, .012), .0145, n=8) + capsula((0, -.004, .012), (.088, 0, .004), .0145, n=8), .0045, 2, 'hueso'), mat('hueso', (.92, .84, .68), .45, sss=.1, var=.12), o)
    puntos('cil_c', [((.145 * math.sqrt(q) * math.cos(a), .145 * math.sqrt(q) * math.sin(a), .104 + .02 * (q < .15)), (.011, .006, .002), (rg.uniform(-.3, .3), rg.uniform(-.3, .3), a)) for a, q in [(rg.uniform(0, 6.28), rg.random()) for _ in range(38)]], mat('cilantro', (.05, .34, .04), .5), Q); puntos('grasa_c', [((.13 * math.sqrt(q) * math.cos(a), .13 * math.sqrt(q) * math.sin(a), .1008), (.007 + .006 * q, .007 + .006 * q, .0012), (0, 0, 0)) for a, q in [(rg.uniform(0, 6.28), rg.random()) for _ in range(24)]], mat('grasa_c', (.95, .62, .1), .04, coat=1, var=0), Q); return vapor_sitio(P, .2), Q
def arepa(esc=1.0): P = vacio('arepa'); P.scale = (esc,) * 3; loza(P, .13); pon(fundir([esfera((0, 0, .038), (.088, .088, .021), 30)], .006, 2, 'arepa'), mat('arepa', (.9, .72, .36), .75, bump=.7, esc=40, var=.1), P); puntos('tostado', [((.05 * math.cos(a) * k, .05 * math.sin(a) * k, .057), (.014 * k, .009, .0025), (0, 0, a)) for a, k in ((0, 1), (1.1, .9), (2.3, 1.1), (3.4, .8), (4.4, 1.1), (5.5, .9), (.5, .2))], mat('tostado', (.33, .14, .04), .7), P); return P
# ---------------------------------------------------------------- Inglaterra
def huevo(padre=None, sem=1):
    P = vacio('huevo', (0, 0, 0), padre); rg = random.Random(sem); pon(fundir([esfera((0, 0, .004), (.062, .058, .008), 24)] + [esfera((.045 * math.cos(a), .042 * math.sin(a), .004), (rg.uniform(.022, .034), rg.uniform(.02, .03), .007), 14) for a in [i * math.tau / 7 for i in range(7)]], .0045, 3, 'clara'), mat('clara', (.95, .93, .88), .28, coat=.5, sss=.25, var=.02), P); o = pon(esfera((0, 0, 0), (.026, .026, .017), 24), mat('yema', (.98, .48, .02), .1, coat=1, sss=.2, var=.04), P); o.location = (.004, -.002, .012); return P
def beicon(padre=None, L=.17, f=0):
    P = vacio('beicon', (0, 0, 0), padre)
    for (a, b), c, r in (((-.022, -.009), (.55, .09, .05), .35), ((-.009, -.001), (.93, .68, .48), .3), ((-.001, .012), (.48, .06, .035), .35), ((.012, .02), (.95, .72, .52), .3)):
        N = 26; me = bpy.data.meshes.new('beicon'); me.from_pydata([(L * (i / N - .5), y + .004 * math.sin(i * .7 + f), .011 * math.sin(i * .82 + f) + .01) for i in range(N + 1) for y in (a, b)], [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(N)]); o = pon(nuevo('beicon', me), mat('bei%.2f' % c[1], c, r, coat=.7, bump=.4, esc=60, var=.15), P); o.modifiers.new('g', 'SOLIDIFY').thickness = .005
    return P
def salchicha(padre=None, sem=0): P = vacio('salchicha', (0, 0, 0), padre); tubos('salchicha', [([(-.075, 0, .022), (-.062, .004, .022), (0, .014, .022), (.062, .004, .022), (.075, 0, .022)], .0225, [.35, .95, 1.05, .95, .35])], mat('salchicha', (.42, .15, .05), .25, coat=.8, bump=.35, esc=35, var=.3), P, 5); return P
def tostada(padre=None): P = vacio('tostada', (0, 0, 0), padre); caja((0, 0, .012), (.13, .13, .022), mat('corteza', (.4, .17, .05), .7, bump=.5), .018, 'corteza', padre=P); caja((0, 0, .0235), (.112, .112, .004), mat('miga', (.85, .55, .22), .8, bump=1, esc=90, var=.2), .015, 'miga', padre=P); return P
def tomate(padre=None): P = vacio('tomate', (0, 0, 0), padre); pon(esfera((0, 0, .016), (.036, .036, .024), 24), mat('tomate', (.72, .05, .02), .18, coat=.9), P); torno([(0, .0375), (.024, .0365), (.029, .032)], mat('tomate_c', (.9, .22, .08), .3, coat=.7, bump=.9, esc=50, var=.3), padre=P, seg=28, n='corte'); return P
def patata(padre=None): P = vacio('patata', (0, 0, 0), padre); pon(fundir([esfera((x, y, .016), (.03, .028, .018), 12) for x in (-.03, 0, .03) for y in (-.018, .018)], .005, 2, 'patata'), mat('patata', (.72, .36, .07), .7, bump=1.3, esc=80, var=.3), P); return P
ALU = lambda: mat('alubia', (.82, .24, .03), .13, coat=1, var=.18, sss=.1)
def alubias(n, rx, ry, h, sem=1, padre=None, suelta=False):
    """Montón de alubias en salsa (suelta = solo un puñado en el aire)."""
    rg = random.Random(sem); L = []; P = vacio('alubias', (0, 0, 0), padre)
    for _ in range(n):
        a, q = rg.uniform(0, 6.28), math.sqrt(rg.random()); z = h * (1 - q * q) + .012 if not suelta else rg.uniform(-h, h); L.append(((rx * q * math.cos(a), ry * q * math.sin(a), z), (.0165, .0115, .0105), (rg.uniform(-.5, .5), rg.uniform(-.5, .5), rg.uniform(0, 3.14))))
    puntos('alubia', L, ALU(), P, 'pieza')
    if not suelta: pon(fundir([esfera((0, 0, .004), (rx * 1.04, ry * 1.04, h * .95 + .004), 30)], .009, 2, 'salsa_a'), mat('salsa_a', (.62, .13, .012), .12, coat=1, var=.1), P)
    return P
# ---------------------------------------------------------------- España
def churro(pts, r=.021, m=None, padre=None, n='churro'):
    """Churro de sección estrellada a lo largo de una curva suave."""
    m = m or mat('churro', (.56, .235, .045), .6, bump=.5, esc=110, var=.22); Q = [V3(p) for p in pts]; C = []
    for i in range(len(Q) - 1):
        a, b, c, d = Q[max(0, i - 1)], Q[i], Q[i + 1], Q[min(len(Q) - 1, i + 2)]
        for k in range(8): t = k / 8; C.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    C.append(Q[-1]); N = 24; vs, fs = [], []; up = V3((.03, .05, 1)); K_ = len(C)
    for i, p in enumerate(C):
        d = (C[min(K_ - 1, i + 1)] - C[max(0, i - 1)]).normalized(); x = d.cross(up); x = x.normalized() if x.length > .05 else d.cross(V3((1, 0, 0))).normalized(); y = x.cross(d).normalized(); e = .55 if i in (0, K_ - 1) else 1
        for j in range(N): a = j * math.tau / N + i * .012; q = r * e * (1 + .2 * math.cos(a * 6)); vs.append(p + x * math.cos(a) * q + y * math.sin(a) * q)
    for i in range(K_ - 1): fs += [(i * N + j, i * N + (j + 1) % N, (i + 1) * N + (j + 1) % N, (i + 1) * N + j) for j in range(N)]
    fs += [tuple(reversed(range(N))), tuple((K_ - 1) * N + j for j in range(N))]; me = bpy.data.meshes.new(n); me.from_pydata([tuple(v) for v in vs], [], fs); return pon(nuevo(n, me), m, padre)
def lazo(r=.052, L=.17): return [(.016, L * .5, 0), (.02, L * .1, 0), (r, -L * .25, .004), (r * .55, -L * .47, .006), (-r * .55, -L * .47, .006), (-r, -L * .25, .004), (-.012, L * .12, .026), (-.022, L * .48, .03)]
def churros(esc=1.25):
    P = vacio('churros'); P.scale = (esc,) * 3; loza(P, .2); rg = random.Random(2); S_ = []
    for i, (x, y, z, a, b) in enumerate(((-.075, -.02, .042, .3, 0), (.075, -.03, .042, -.35, 0), (0, .075, .042, 1.5, 0), (-.03, -.05, .088, .9, .05), (.045, .03, .09, -.9, -.06), (-.045, .05, .094, 2.4, .05), (.005, -.005, .135, .1, 0))): o = churro(lazo(), .0215, None, P); o.location = (x, y, z); o.rotation_euler = (0, b, a)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); Z = []; cs = [o for o in P.children if o.name.startswith('churro')]
    for _ in range(420):
        a, q = rg.uniform(0, 6.28), .17 * math.sqrt(rg.random()); p = V3((q * math.cos(a), q * math.sin(a), 1)); h = max([(lambda M, r_: (M @ r_[1]).z if r_[0] else -1)(o.matrix_local, o.ray_cast(o.matrix_local.inverted() @ p, (o.matrix_local.inverted().to_3x3() @ V3((0, 0, -1))))) for o in cs])
        if h > 0: Z.append(((p.x, p.y, h + .0015), (.0018,) * 3, (a, q * 20, a)))
    puntos('azucar', Z, mat('azucar', (.95, .95, .95), .2, coat=.6, var=0), P, 'caja'); return P
def choco_t():   # el de la taza: casi sin brillo, para que de lado no parezca café con leche
    m = mat('choco_t', (.022, .008, .0035), .6, var=.15); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .12; return m
def chocolate(esc=1.35):
    P = vacio('chocolate'); P.scale = (esc,) * 3; lo = mat('loza', (.9, .87, .82), .12, coat=.8, var=.02); torno([(0, .006), (.06, .006), (.115, .02), (.12, .025), (.114, .026), (.06, .013), (0, .013)], lo, padre=P, seg=56, n='platillo'); torno([(0, .014), (.045, .014), (.056, .024), (.068, .07), (.073, .125), (.0685, .126), (.062, .07), (.05, .034), (0, .03)], lo, padre=P, seg=56, n='taza_c'); tubos('asa_ch', [([(.066, 0, .108), (.108, 0, .104), (.108, 0, .058), (.06, 0, .05)], .0085, [1] * 4)], lo, P); torno([(0, .112), (.04, .1125), (.0675, .111)], choco_t(), padre=P, seg=44, n='choco_l'); return vapor_sitio(P, .2)
def corona(m, col=(.42, .05, .5), giro=.16):   # corona de papel, ajustada por fuera al contorno del pelo
    N = 72; z1 = lambda a: .085 + .055 * abs(((a / math.tau * 9) % 1) * 2 - 1); SI = Matrix.LocRotScale(V3((0, .015, .135)), Euler((-.12, giro, 0)), None); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); R_ = [.285] * N
    for o in [o for o in m.cara.children_recursive if o.type in ('MESH', 'CURVE') and o.data.materials and o.data.materials[0] == m.mp]:
        e = o.evaluated_get(dg); me = e.to_mesh(); M = SI.inverted() @ m.cara.matrix_world.inverted() @ e.matrix_world; B = BVHTree.FromPolygons([M @ v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
        for i in range(N):
            d = V3((math.cos(i * math.tau / N), math.sin(i * math.tau / N), 0))
            for z in (0, .03, .06, .09, .12): h = B.ray_cast(d * .7 + V3((0, 0, z)), -d, .5)[0]; R_[i] = max(R_[i], math.hypot(h.x, h.y) + .008) if h else R_[i]
        e.to_mesh_clear()
    R_ = [max(R_[(i + k) % N] for k in range(-4, 5)) for i in range(N)]; R_ = [sum(R_[(i + k) % N] for k in range(-4, 5)) / 9 for i in range(N)]; vs, fs = [], []
    for i in range(N): a = i * math.tau / N; r = R_[i]; vs += [(r * math.cos(a), r * math.sin(a), 0), (r * 1.03 * math.cos(a), r * 1.03 * math.sin(a), z1(a))]
    for i in range(N): j = (i + 1) % N; fs.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
    me = bpy.data.meshes.new('corona'); me.from_pydata(vs, [], fs); o = pon(nuevo('corona', me), mat('papel_c', col, .6, var=.06, sss=.1), m.cara, False); o.modifiers.new('g', 'SOLIDIFY').thickness = .004; o.location = (0, .015, .135); o.rotation_euler = (-.12, giro, 0); print('corona', round(min(R_), 3), round(max(R_), 3)); return o
