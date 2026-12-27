"""«Salva el bar», capítulo 1. Tomas en Cycles por capas.
  python salva1.py <toma> prueba t[,t…]   → imagen completa pequeña para mirar
  python salva1.py <toma> capas           → lejos.png, cerca.png y muñecos animados a FPS_M (con recorte) + pos.json"""
import sys, os, math, json, wave, time
sys.path.insert(0, os.path.dirname(__file__)); import numpy as np, bpy
from mathutils import Vector, Euler
bpy.ops.wm.read_factory_settings(use_empty=True)
import muneco as MU, bar3d as B3
from muneco import *; from bar3d import *
S = os.environ.get('SALVA', '/tmp/claude-0/s/395794575478/scratchpad/bar/'); T = S + 'tex/'; FPS_M = 12
VOZ = json.load(open(os.path.join(os.path.dirname(__file__), '../voces/salva1.json')))
w = wave.open(S + 'voz.wav'); _x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; SR = w.getframerate()
def env(t): i = int(t * SR); y = _x[max(0, i - 900):i + 900]; return float(np.sqrt((y ** 2).mean())) if len(y) else 0
VOC = {'a': (.95, .072), 'á': (1, .074), 'e': (.55, .085), 'é': (.6, .085), 'i': (.3, .088), 'í': (.32, .088), 'o': (.75, .052), 'ó': (.8, .052), 'u': (.4, .04), 'ú': (.42, .04), 'y': (.3, .08)}
def labios(q, t, son=.25, an=.07, k=1.0):
    """Boca según la vocal que suena y el volumen de la voz."""
    for p in VOZ:
        if p['q'] == q and p['t'] - .02 <= t <= p['fin'] + .03:
            v = [c for c in p['p'].lower() if c in VOC] or ['e']; u = min(.999, max(0, (t - p['t']) / max(.05, p['fin'] - p['t']))); a, w_ = VOC[v[int(u * len(v))]]; e = min(1, env(t) / .16)
            return (max(.05, a * (.35 + .75 * e) * k), w_, son)
    return (0, an, son)
def dice(q, t): return any(p['q'] == q and p['t'] - .05 <= t <= p['fin'] + .1 for p in VOZ)
def ease(u): u = min(1, max(0, u)); return u * u * (3 - 2 * u)
def K(t, *ks):
    """Claves (t, valor) con aceleración y frenado suaves; el valor puede ser número o tupla."""
    if t <= ks[0][0]: return ks[0][1]
    for (a, va), (b, vb) in zip(ks, ks[1:]):
        if t <= b:
            u = ease((t - a) / max(1e-4, b - a)); return va + (vb - va) * u if not hasattr(va, '__len__') else tuple(x + (y - x) * u for x, y in zip(va, vb))
    return ks[-1][1]
def rebote(t, t0, amp=.12, f=9, d=6): return amp * math.exp(-d * (t - t0)) * math.sin(f * (t - t0) + 1.2) if t > t0 else 0
def parpadeo(t, base, cada=2.7, fase=.9): u = (t + fase) % cada; return max(base, 1.0) if u < .12 else base
GENTE = dict(
 julian=dict(tono='vieja', viejo=1, pelo='calvo', cpelo=(.85, .83, .8), ropa=(.28, .09, .07), punto=True, camisa=((.75, .78, .82), .13), pantalon=(.09, .08, .075), barriga=.02, bigote=(.88, .86, .83), cejas=(.8, .78, .75), delantal=(.045, .12, .085), iris=(.16, .3, .42), nariz=1.18, cej=1.25, labios=(.5, .2, .16)),
 david=dict(tono='media', pelo='rizos', cpelo=(.03, .017, .01), ropa=(.85, .42, .05), pantalon=(.06, .09, .18), zapato=(.8, .78, .75)),
 abuela=dict(tono='clara', viejo=1, pelo='mono', cpelo=(.72, .7, .72), ropa=(.42, .16, .42), punto=True, camisa=((.85, .8, .75), .1), pantalon=(.1, .08, .12), barriga=.03, gafas=(.5, .06, .08), pend=(.9, .7, .3), cejas=(.6, .58, .58), nariz=.9, cej=.7),
 gaspar=dict(tono='vieja', viejo=1, pelo='boina', cpelo=(.5, .48, .46), ropa=(.12, .16, .22), punto=True, camisa=((.7, .62, .5), .1), pantalon=(.14, .1, .07), cejas=(.4, .38, .36), nariz=1.45, cej=1.5, gorro=(.035, .035, .05), iris=(.09, .05, .02)),
 nina=dict(tono='clara', pelo='coletas', cpelo=(.2, .07, .025), ropa=(.85, .13, .2), camisa=None, pantalon=(.07, .12, .3), esc=.74, iris=(.08, .22, .1), nariz=.72, cej=.8, zapato=(.8, .1, .1)),
 e1=dict(tono='oscura', pelo='corto', cpelo=(.012, .01, .01), ropa=(.05, .35, .4), pantalon=(.2, .16, .1), barba=(.012, .01, .01)),
 e2=dict(tono='clara', pelo='melena', cpelo=(.45, .11, .03), ropa=(.1, .32, .14), pantalon=(.05, .05, .07), pend=(.8, .8, .85), iris=(.08, .25, .12), nariz=.8),
 e3=dict(tono='media', pelo='calvo', cpelo=(.06, .04, .03), ropa=(.55, .06, .06), pantalon=(.05, .07, .13), barriga=.05, bigote=(.05, .03, .02), nariz=1.2),
 e4=dict(tono='clara', pelo='corto', cpelo=(.62, .4, .14), ropa=(.12, .2, .55), pantalon=(.08, .08, .09), gafas=(.02, .02, .02), iris=(.1, .2, .4)),
 n1=dict(tono='clara', pelo='corto', cpelo=(.55, .33, .12), ropa=(.1, .4, .6), esc=.7, nariz=.75), n2=dict(tono='media', pelo='rizos', cpelo=(.05, .025, .012), ropa=(.9, .6, .08), esc=.66, nariz=.75), n3=dict(tono='clara', pelo='coletas', cpelo=(.5, .15, .04), ropa=(.5, .2, .6), esc=.68, nariz=.7), n4=dict(tono='oscura', pelo='corto', cpelo=(.012, .01, .01), ropa=(.8, .3, .1), esc=.72, nariz=.8),
 joven=dict(tono='clara', pelo='corto', cpelo=(.02, .014, .01), ropa=(.75, .73, .7), pantalon=(.05, .05, .06), bigote=(.02, .014, .01), delantal=(.045, .12, .085), iris=(.16, .3, .42), nariz=1.12), carmen=dict(tono='clara', pelo='melena', cpelo=(.05, .022, .012), ropa=(.6, .05, .06), pantalon=(.5, .04, .05), pend=(.9, .7, .3), nariz=.8))
def orienta(f, z):
    f = Vector(f).normalized(); y = -f; z = Vector(z); z = (z - y * z.dot(y)).normalized(); x = y.cross(z); return Matrix((x, y, z)).transposed().to_euler()
from mathutils import Matrix
MANO_D = orienta((-1, 0, .25), (0, 1, 0)); MANO_I = orienta((1, 0, .2), (0, 1, 0)); APUNTA = orienta((-.5, .72, .42), (0, -.4, 1))
def crea(n, loc=(0, 0, 0), a=0): m = Muneco(n, **GENTE[n]); m.root.location = loc; m.root.rotation_euler = (0, 0, a); MUNS.append(m); return m
MUNS = []
def hijos(o): r = [o]; [r.extend(hijos(c)) for c in o.children]; return r
def marco(tex, w_=.3, h_=.36):
    P = vacio('marco'); m = madera('marco', (.42, .22, .07), (.2, .09, .03), .3, 0); [caja(c, d, m, .009, padre=P) for c, d in (((0, 0, h_ / 2), (w_ + .05, .025, .04)), ((0, 0, -h_ / 2), (w_ + .05, .025, .04)), ((w_ / 2, 0, 0), (.04, .025, h_)), ((-w_ / 2, 0, 0), (.04, .025, h_)))]; plano((0, .002, 0), w_, h_, mat('foto', img=T + tex + '.png', r=.2, coat=.6), padre=P); return P
def letrero(tex, c, w_, h_, rot=(0, 0, 0), gr=.012, padre=None):
    P = vacio('letrero', c, padre); P.rotation_euler = rot; caja((0, gr / 2 + .001, 0), (w_, gr, h_), mat('canto_' + tex, (.45, .3, .15), .7), .003, padre=P); plano((0, 0, 0), w_ * .995, h_ * .995, mat('let_' + tex, img=T + tex + '.png', r=.7), padre=P); return P
def bandeja(torre=True):
    P = vacio('bandeja'); ac = mat('acero', (.8, .8, .8), .18, metal=1); torno([(0, 0), (.2, 0), (.215, .018), (.205, .018), (.195, .008), (0, .008)], ac, padre=P, seg=56); cs = []
    if torre:
        for i, (x, y, z) in enumerate(((-.09, .02, 0), (.08, -.03, 0), (0, .09, 0), (-.01, .0, .1), (.02, .02, .2), (-.01, .01, .3))): cs.append(taza(x, y, z + .008, P))
    return P, cs
def croquetas(c, padre=None):
    P = vacio('plato', c, padre); lo = mat('loza', (.9, .87, .82), .12, coat=.8, var=.02); torno([(0, .008), (.09, .008), (.15, .026), (.155, .03), (.148, .03), (.09, .016), (0, .016)], lo, padre=P, seg=56); m = mat('croqueta', (.55, .24, .06), .75, bump=1, esc=110, var=.2)
    for i, (x, y, a, z) in enumerate(((-.05, -.03, .3, 0), (.05, -.03, -.4, 0), (0, .05, 1.4, 0), (-.06, .04, 2.2, 0), (.065, .035, 1, 0), (0, 0, .2, .045))): o = pon(fundir(capsula((-.025, 0, 0), (.025, 0, 0), .027, n=5), .006, 2, 'croq'), m, P); o.location = (x, y, .042 + z); o.rotation_euler = (0, 0, a)
    return P
def telaranas(M):
    """Telarañas del señor que lleva esperando desde 2019."""
    tl = mat('hilo', (.8, .82, .85), .5, emi=.25, var=0); L = []; rg = random.Random(2)
    def tela_(a, b, c, n=5, k=4):
        a, b, c = map(Vector, (a, b, c)); rs = [b.lerp(c, i / (n - 1)) for i in range(n)]
        for p in rs: L.append(([a, a.lerp(p, .5) + Vector((0, 0, -.008)), p], .0016, [1, 1, 1]))
        for j in range(1, k + 1):
            u = j / (k + .3); q = [a.lerp(p, u) for p in rs]; pts = []
            for x, y in zip(q, q[1:]): pts += [x, x.lerp(y, .5).lerp(a, .07)]
            L.append((pts + [q[-1]], .0013, [1] * (len(pts) + 1)))
    tela_((-.28, -.05, 1.22), (-.2, -.03, .93), (-.36, -.03, .8)); tela_((.26, -.08, 1.36), (.31, -.06, 1.05), (.14, -.13, .98)); tela_((.3, .05, 1.1), (.24, .0, .92), (.4, .05, .78)); tela_((-.2, -.2, 1.42), (-.31, -.05, 1.3), (-.29, -.12, 1.13), 4, 3)
    o = tubos('telaranas', L, tl, M.root, 1); ar = pon(esfera((0, 0, 0), (.02, .024, .018), 20), mat('arana', (.02, .015, .015), .4), M.root); pat = tubos('patas_a', [([(0, 0, 0), (x * .03, y, .016), (x * .045, y * 1.8, -.012)], .0025, [1, 1, .5]) for x in (1, -1) for y in (-.018, -.006, .006, .018)], mat('arana', (0, 0, 0)), ar); h = tubos('hilo_a', [([(0, 0, 0), (0, 0, .6)], .0013, [1, 1])], tl, ar); return o, ar

def quita(r, x, y, d=.95):
    for i, (a, b, o) in enumerate(r['mesas']):
        if math.hypot(a - x, b - y) < d:
            for q in hijos(o) + hijos(r['sillas'][2 * i]) + hijos(r['sillas'][2 * i + 1]): q.hide_render = True
def base(modo, x=0, y=-.6, luz=(0, -.3, 1.1), esc=1.0, mesa_=True, despeja=True):
    r = bar(tex=T); quita(r, x, y); despeja and (quita(r, -1.05, -2.1, .3), quita(r, 1.05, -2.1, .3), quita(r, -2.35, -1.7, .3), quita(r, 2.4, -1.6, .3)); luces(modo, luz, esc); r['near'] = hijos(mesa(x, y)) if mesa_ else []
    for i, (a, b, o) in enumerate(r['mesas']):   # las sillas pegadas al protagonista le atravesaban la espalda
        if despeja and abs(abs(a) - .95) < .01 and abs(b - .1) < .01:
            for q in hijos(r['sillas'][2 * i + (1 if a < 0 else 0)]): q.hide_render = True
    for l in r['lamp']: l.data.energy = 16 if modo == 'alegre' else 7
    letrero('barcarmen', (-1.1, 3.2, 2.72), 1.5, .386); return r
def escucha(m, t, **k): d = dict(parp=parpadeo(t, .15, fase=hash(m.n) % 5), boca=(0, .07, .3)); d.update(k); m.pose(**d)

# ================================================================ TOMAS (id: t0, t1, función)
def mesa_julian(r, x=0, y=-.6, cartel=True, tazas=True):
    n = r['near']
    if tazas: n += hijos(taza(x - .13, y - .02, .68)) + hijos(taza(x + .17, y - .16, .68))
    if cartel: n += hijos(letrero('cierra', (x - .27, y - .12, .85), .25, .306, (-.16, 0, .22)))
    r['near'] = n
def triste(J, t, **k):
    d = dict(sent=1, incl=(-.1 + .012 * math.sin(t * 2.2), 0, .01 * math.sin(t * 1.3)), triste=1, ceja=.35, parp=parpadeo(t, .3), pinf=.35, boca=labios('a', t, -.5, .062, .75), ma=(.2, -.36, .735), mb=(-.2, -.36, .735), tipoa='relax', tipob='relax'); d.update(k); J.pose(**d)
def s01(t0, t1):
    r = base('triste'); mesa_julian(r); J = crea('julian', (0, .02, 0))
    def an(t): v = t - t0; triste(J, t, cab=(K(v, (0, .16), (.5, .02), (1.9, 0), (2.5, .02), (3.6, .14)), 0, K(v, (0, -.05), (1.2, .06), (2.6, -.04), (4, .05))), mirada=(K(v, (0, 0), (2.4, 0), (3.1, .28)), K(v, (0, -.1), (.35, 0), (2.7, 0), (3.6, -.3))), ceja=K(v, (0, .3), (.6, .75), (2.6, .5), (3.6, .8)), ma=(.2, -.36, .735 + .03 * abs(math.sin(t * 5)) * (0 <= v < 1)))
    return dict(r=r, act=J.todos(), an=an, cam=((0, -3.7, 1.3), (0, 0, 1.0), 64, (0, -.2, 1.2), 1.4))
def s23(t0, t1):
    return s01(64.5, 68.8)   # tiempos negativos = pose inicial de s01, para enlazar el bucle
def s02(t0, t1):
    r = base('triste', luz=(0, -.4, 1.0)); mesa_julian(r, cartel=False); J = crea('julian', (0, .02, 0)); F = marco('foto')
    def an(t):
        v = t - t0; z = K(v, (0, .74), (.45, .87), (3, .89)); a = .05 * math.sin(t * 1.7); triste(J, t, cab=(.1, 0, K(v, (0, .1), (1.5, -.12), (3, .08))), mirada=(0, K(v, (0, -.3), (1.6, -.3), (1.9, 0), (2.4, -.3))), ma=(.17, -.40, z - .1), mb=(-.17, -.40, z - .1), tipoa='puno', tipob='puno', gira=(-.7, 0), girb=(-.7, 0), boca=labios('a', t, .25, .062, .75), ceja=.6)
        F.location = (0, -.42, z - .02); F.rotation_euler = (-.12, a, K(v, (0, -.25), (.6, 0)))
    return dict(r=r, act=J.todos() + hijos(F), an=an, cam=((.12, -2.6, 1.2), (0, 0, 1.06), 62, (0, -.4, 1.0), 1.8))
def s03(t0, t1):
    r = base('triste', luz=(0, -.4, 1.2), esc=1.5, despeja=False); mesa_julian(r, cartel=False); J = crea('julian', (0, .02, 0))
    def an(t): v = t - t0; triste(J, t, cab=(K(v, (0, 0), (1.7, .05), (2.3, .3)), 0, K(v, (0, -.6), (.9, .6), (1.7, 0))))
    return dict(r=r, act=J.todos(), an=an, cam=((.25, -7.2, 3.5), (0, -.25, .72), 58, (0, -.5, .8), 4))
def s04(t0, t1):
    r = base('triste', luz=(0, -.4, 1.0)); J = crea('julian', (0, .02, 0)); r['near'] += hijos(taza(-.13, -.6, .68)); C = taza(.1, -.5, .68)
    def an(t): v = t - t0; y = K(v, (.2, -.5), (1.1, -.82)); C.location = (.1, y, .682); triste(J, t, cab=(.2, 0, -.08), mirada=(-.05, -.4), ma=(.13, y + .5 - .32 - .02, .735), gira=(-.1, .2)) if False else triste(J, t, cab=(.2, 0, -.08), mirada=(-.05, -.4), ma=(.16, y + .08, .745))
    return dict(r=r, act=J.todos() + hijos(C), an=an, cam=((.3, -2.75, 1.3), (.03, -.3, 1.0), 55, (.05, -.5, .95), 1.8))
def s05(t0, t1):
    r = base('triste', luz=(0, -.2, 1.25), esc=.8); mesa_julian(r); J = crea('julian', (0, .02, 0)); L = pon(esfera((0, 0, 0), (.012, .01, .016), 20), mat('lagrima', (.62, .86, 1), .06, coat=1, var=0))
    def an(t):
        v = t - t0; giro = K(v, (1.55, 0), (1.8, -.6)); triste(J, t, cab=(K(v, (0, .1), (.9, .16), (1.5, .16), (1.75, -.02)), 0, giro), ceja=K(v, (0, .7), (1.5, .7), (1.7, 1.2)), triste=K(v, (0, 1), (1.55, 1), (1.8, .4)), parp=parpadeo(t, K(v, (0, .38), (1.5, .38), (1.75, -.05))), mirada=(K(v, (1.5, 0), (1.7, -.35)), K(v, (0, -.25), (1.5, -.25), (1.7, .1))))
        bpy.context.view_layer.update(); u = K(v, (.35, 0), (1.5, 1)); p = J.supo(.115 + .03 * u, -.03 - .13 * u, .006); L.location = J.cara.matrix_world @ p; k = K(v, (.2, .01), (.5, 1), (1.45, 1), (1.6, .01)); L.scale = (k, k, k * (1 + .5 * u))
    return dict(r=r, act=J.todos() + [L], an=an, cam=((.1, -2.3, 1.3), (0, 0, 1.2), 74, (0, -.25, 1.25), 1.6))
def andar(m, t, x, y, a=0, vel=10, **k): m.root.location = (x, y, .025 * abs(math.sin(t * vel))); m.root.rotation_euler = (0, .05 * math.sin(t * vel), a); d = dict(paso=t * vel, ma=(.27, -.12 + .12 * math.sin(t * vel), .5), mb=(-.27, -.12 - .12 * math.sin(t * vel), .5), parp=parpadeo(t, .1, fase=hash(m.n) % 3), boca=(.3, .075, .6)); d.update(k); m.pose(**d)
def s06(t0, t1):
    r = base('alegre', luz=(1.95, 2.6, 1.2), mesa_=False); D = crea('david'); P = r['puerta']; quita(r, .95, .1, .3); quita(r, 2.45, .4, .3); quita(r, 2.3, 1.95, .3); l = bpy.data.lights.new('calle', 'AREA'); l.energy = 90; l.color = (1, .85, .65); l.size = .8; o = nuevo('calle', l); o.location = (2.6, 1.2, 1.9); o.rotation_euler = (Vector((1.95, 3.6, 1.0)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    def an(t):
        v = t - t0; P.rotation_euler = (0, 0, -K(v, (.0, 0), (.45, 1.75)) - rebote(v, .45, .12)); y = K(v, (.1, 4.3), (.75, 3.35), (1.45, 3.3), (2.4, 2.55)); mov = v < .75 or v > 1.5
        andar(D, t, 1.95 + .06 * K(v, (0, 1), (.8, 0)), y, 0, 10, boca=labios('d', t, .45), paso=t * 10 if mov else 0, ceja=.5, cab=(0, K(v, (.4, 0), (.8, .16), (1.5, -.1)), .12 * math.sin(t * 2)), ma=K(v, (.7, (.27, -.1, .5)), (1.0, (.33, -.22, 1.02)), (2.2, (.33, -.22, 1.02)), (2.6, (.27, -.1, .5))), gira=(-1.2, 0))
    return dict(r=r, act=D.todos() + hijos(P), an=an, cabeza=[D], cam=((2.12, -.2, 1.3), (1.93, 3.0, 1.0), 60, (1.95, 2.9, 1.2), 2.0))
def s07(t0, t1):
    r = base('alegre'); mesa_julian(r); J = crea('julian', (0, .02, 0))
    def an(t):
        v = t - t0; z = K(v, (0, -.06), (.18, .16), (.45, 0)) + .04 * abs(math.sin(v * 9)) * (v > .5); h = math.sin(v * 12) * .1; J.pose(sent=0, sube=z, squash=-.12 * K(v, (0, 0), (.16, 1), (.4, 0)) + rebote(v, .42, .12, 16, 9), incl=(-.12, 0, .05 * math.sin(v * 7)), cab=(0, 0, -.25 + .1 * math.sin(v * 6)), ceja=1.2, parp=K(v, (0, -.1), (.8, .05)), triste=.2, mirada=(-.25, 0), boca=labios('a', t, .7, .08, 1.1), ma=(.42 + h, -.3, .98 + .1 * abs(h) * 5), mb=(-.36, -.25, .9 - h * .6), gira=(-1.1, 0), girb=(-1.1, 0))
    return dict(r=r, act=J.todos(), an=an, cam=((0, -3.3, 1.3), (0, 0, 1.12), 64, (0, -.2, 1.2), 1.6))
def s08(t0, t1):
    r = base('alegre', luz=(.6, -.2, 1.1), esc=1.35, mesa_=False); r['puerta'].rotation_euler = (0, 0, -1.4); quita(r, .9, 0, 1.6); quita(r, 1.05, -2.1, .4); quita(r, 2.3, 1.95, .5); N = [('david', -.25, 0), ('e2', .55, .15), ('abuela', .15, .35), ('e1', .95, .3), ('gaspar', .55, .6), ('e3', 1.25, .7), ('e4', .0, .8)]; G = [(crea(n), x, d) for n, x, d in N]; r['near'] = []
    def an(t):
        v = t - t0
        for i, (m, x, d) in enumerate(G): u = (v - d * .55 + .75) / 1.5; y = 3.0 - 4.0 * u; q = K(u, (0, 1.95), (.35, 1.8), (1, x)); andar(m, t + i * .13, q, y, .2 * (q - x), 13 + i % 3, ma=(.34, -.2, .95 + .1 * math.sin(t * 13 + i)) if i % 2 else (.27, -.12 + .14 * math.sin(t * 13), .5), boca=(.6, .08, .7), ceja=.6)
    return dict(r=r, act=sum([m.todos() for m, _, _ in G], []), an=an, cabeza=[m for m, _, _ in G], cam=((.3, -3.3, 1.45), (.6, 1.2, .85), 40, (.5, -.3, 1.0), 2.4))
def publico(r, sitios):
    """Clientes de fondo, quietos y desenfocados (van en la capa lejana)."""
    for n, x, y, a in sitios: m = crea(n, (x, y, 0), a); m.pose(sent=1, boca=(.5, .08, .6), ceja=.4, ma=(.3, -.3, 1.0), mb=(-.2, -.34, .74))
def s09(t0, t1):
    r = base('alegre'); mesa_julian(r, cartel=False, tazas=False); publico(r, [('e2', -1.35, 1.0, .2), ('e1', 1.25, 1.0, -.2)]); J = crea('julian', (-.12, .02, 0)); F = marco('foto')
    def an(t):
        v = t - t0; h = K(v, (0, .95), (.35, 1.02), (.75, .98)); s_ = .06 * math.sin(v * 10); J.pose(sent=0, sube=.05 * abs(math.sin(v * 7)), incl=(-.08, .06 * math.sin(v * 7), 0), cab=(-.05, 0, .32), ceja=1.1, triste=.55, parp=parpadeo(t, .12), pinf=.6, mirada=(.3, -.05), boca=labios('a', t, .8, .085, 1.15), ma=(.45, -.3, h), mb=(-.34 - s_, -.2, 1.05 + s_), tipoa='puno', gira=(-.6, 0), girb=(-1.2, 0)); F.location = (.33, -.36, h + .19); F.rotation_euler = (-.1, .1 * math.sin(v * 8), -.12)
    return dict(r=r, act=J.todos() + hijos(F), an=an, cam=((0.02, -3.3, 1.32), (.04, 0, 1.12), 58, (0, -.25, 1.2), 1.6))
def cliente(n, px, modo_pub, gesto, cam, luz='alegre', extra=None, py=-.6):
    def f(t0, t1):
        r = base(luz, px, py, (px, py + .3, 1.1)); publico(r, modo_pub); m = crea(n, (px, py + .62, 0)); ob = m.todos(); e = extra(r, m, px, py) if extra else None
        if e: ob += e.get('act', [])
        def an(t): gesto(m, t, t - t0, e)
        return dict(r=r, act=ob, an=an, cabeza=[m], cam=(tuple(Vector(cam[0]) + Vector((px, 0, 0))), tuple(Vector(cam[1]) + Vector((px, 0, 0))), cam[2], (px, py + .4, 1.2), 1.6))
    return f
def g_carta(m, t, v, e): g = abs(math.sin(v * 11)); m.pose(sent=1, incl=(-.14, 0, .05 * math.sin(v * 11)), cab=(-.05, 0, .1), cejag=.7, ceja=.3, parp=.05, boca=labios('d', t, -.1, .08, 1.15), ma=(.3, -.3, .98 + .1 * g), tipoa='puno', mb=(-.2, -.36, .74 + .12 * g), tipob='puno', gira=(-.8, 0))
def g_oiga(m, t, v, e): g = math.sin(v * 13); m.pose(sent=1, incl=(-.1, 0, -.06), cab=(-.06, 0, -.12 + .05 * g), cejag=.5, ceja=.7, parp=.05, boca=labios('g', t, 0, .08, 1.1), mb=(-.26 + .08 * g, -.3, 1.2), tipob='indice', girb=(-1.2, 0), ma=(.2, -.36, .74))
def ex_tela(r, m, px, py): o, ar = telaranas(m); return dict(act=[], ar=ar)
def g_cuenta(m, t, v, e):
    m.pose(sent=1, incl=(-.08, .02 * math.sin(v * 9), 0), cab=(-.02, 0, .08 * math.sin(v * 6)), cejag=.62, ceja=-.25, parp=.24, boca=labios('k', t, -.45, .075, 1.1), ma=(.24, -.33, .95 + .03 * math.sin(v * 18)), tipoa='indice', gira=(-.9, 0), mb=(-.2, -.36, .74), tipob='puno')
    if e: e['ar'].location = (.34, -.3, 1.32 - .22 * ease(min(1, v / 1.5)) + .02 * math.sin(v * 5)); e['ar'].rotation_euler = (0, .15 * math.sin(v * 4), 0)
C_CL = ((.1, -3.2, 1.22), (0, 0, 1.08), 66)
s10 = cliente('david', 0, [('e2', -1.3, 1.1, .1), ('e4', 1.2, 1.3, 0)], g_carta, ((-.25, -3.0, 1.1), (.02, 0, 1.08), 66))
s11 = cliente('abuela', -1.6, [('e1', -2.9, 1.1, .1), ('e3', -.5, 1.2, 0)], g_oiga, ((.3, -3.0, 1.35), (0, 0, 1.08), 66))
s12 = cliente('gaspar', 1.5, [('e4', .3, 1.2, .1)], g_cuenta, ((-.2, -2.9, 1.2), (0, 0, 1.1), 68), extra=ex_tela)
def s13(t0, t1):
    r = base('alegre', luz=(0, -.4, 1.1), mesa_=False); quita(r, 0, -1.2, 1.6); J = crea('julian', (0, -.6, 0)); Q, cs = bandeja()
    def an(t):
        v = t - t0; f = v * 13; andar(J, t, .05 * math.sin(v * 3), -.6, .15 * math.sin(v * 3), 13, incl=(-.2, .07 * math.sin(f), 0), cab=(.05, 0, .25 * math.sin(v * 4)), ceja=1, cejag=0, triste=.5, parp=.02, mirada=(.4 * math.sin(v * 5), .2), boca=labios('a', t, -.1, .08, 1.15), ma=(.39, -.34, .98 + .02 * math.sin(f)), gira=(.1, 0), mb=(-.38, -.12 + .16 * math.sin(f), .85))
        Q.location = J.root.location + Vector((.41, -.42, 1.03 + .02 * math.sin(f))); Q.rotation_euler = (.05 * math.sin(f * .7), .1 * math.sin(f * .5), 0)
        for i, c in enumerate(cs[3:]): c.location.x = (.0, .02, .01)[i] + .02 * (i + 1) * (.35 + math.sin(f * .5 + .6 * i)); c.rotation_euler = (0, .045 * (i + 1) * math.sin(f * .5 + .6 * i), 0)
    return dict(r=r, act=J.todos() + hijos(Q), an=an, ancho=2.0, cam=((0, -4.0, 1.2), (.05, -.6, .98), 62, (0, -.75, 1.1), 1.8))
def s14(t0, t1):
    r = base('alegre', luz=(0, -.5, .5), mesa_=False); quita(r, 0, -1.0, 1.4); J = crea('julian', (0, -.6, 0))
    def an(t):
        v = t - t0; andar(J, t, 0, -.6, -.35, 9, mb=(-.3, -.1, .5)); J.root.rotation_euler = (0, .12 * math.sin(v * 9), -.35)
        b = J.pi[1].data.splines[0].bezier_points; k = .02 * math.sin(v * 60) * (math.sin(v * 9) > 0); b[1].co = (-.13 + k, -.02, .24); b[2].co = (-.15 + k * 2, .16 + .04 * math.sin(v * 9), .07); J.za[1].location = (-.15 + k * 2, .16 + .04 * math.sin(v * 9), 0); J.za[1].rotation_euler = (.0, 0, .5 + k * 6)
    return dict(r=r, act=J.todos(), an=an, cam=((.35, -2.7, .42), (0, -.6, .2), 68, (0, -.7, .3), 1.6))
def s15(t0, t1):
    r = base('triste', luz=(0, -.4, 1.1), esc=1.2); D = crea('david', (-.38, -.05, 0)); G = crea('abuela', (.36, .1, 0)); X = [crea('e2'), crea('e3')]
    def an(t):
        v = t - t0; x = K(v, (.75, -.38), (1.5, -1.4)); mv = v > .75; andar(D, t, x, -.02, -K(v, (.6, 0), (.85, .9)), 11, paso=t * 11 if mv else 0, boca=labios('d', t, -.4), triste=.5, ceja=.2, parp=.25, cab=(.1, 0, .1), ma=(.33, -.25, 1.0 + .06 * math.sin(v * 14)) if not mv else (.27, -.1, .5), gira=(-1.2, 0))
        x2 = K(v, (1.9, .36), (2.8, 1.35)); m2 = v > 1.75; andar(G, t, x2, .1, K(v, (1.6, 0), (1.85, .9)), 11, paso=t * 11 if m2 else 0, boca=labios('g', t, -.4), cejag=.4, parp=.25, cab=(0, 0, K(v, (0, .3), (.9, 0))), mb=(-.22, -.24, .72), ma=(.24, -.2, .72))
        for i, m in enumerate(X): andar(m, t + i, K(v, (0, -.9 + i * .5), (2.4, 1.5 + i * .3)), 1.15 + i * .35, 1.2, 11, boca=(0, .07, -.5), triste=.6, cab=(.2, 0, 0))
    return dict(r=r, act=sum([m.todos() for m in [D, G] + X], []), an=an, cabeza=[D, G] + X, cam=((0, -3.9, 1.3), (0, 0, 1.02), 58, (0, -.1, 1.2), 1.8))
def s16(t0, t1):
    r = base('triste', luz=(0, -.4, 1.15)); mesa_julian(r, tazas=False); J = crea('julian', (0, .02, 0))
    def an(t): v = t - t0; triste(J, t, sent=0, sube=K(v, (.9, 0), (1.9, -.1)), incl=(-.16, 0, 0), cab=(K(v, (0, -.02), (1.1, .05), (1.9, .25)), 0, .06 * math.sin(v * 2)), ceja=.9, mirada=(.1, 0), pinf=.6, ma=K(v, (0, (.24, -.3, .75)), (.45, (.33, -.4, 1.0)), (1.2, (.33, -.4, 1.0)), (1.9, (.24, -.34, .74))), gira=(-.15, 0), boca=labios('a', t, -.6, .06, .8))
    return dict(r=r, act=J.todos(), an=an, cam=((-.08, -3.2, 1.25), (0, 0, 1.08), 66, (0, -.3, 1.2), 1.6))
def con_tarjeta(N, C, x, y, z, a=0, esc=1.0): C.location = (x, y, z); C.rotation_euler = (0, 0, a)
def s17(t0, t1):
    r = base('triste', luz=(0, -.4, 1.05)); r['lamp'][0].data.energy = 14; J = crea('julian', (.27, .05, 0)); N = crea('nina', (-.3, -.02, 0)); C = tarjeta(0, 0, 0, tex=T + 'tarjeta.png')
    def an(t):
        v = t - t0; s_ = K(v, (.02, -.5), (.3, .2), (.5, .14)); triste(J, t, cab=(K(v, (0, .25), (.35, .25), (.6, .1)), 0, K(v, (.2, .05), (.5, -.4), (2.2, -.35))), mirada=(-.3, K(v, (0, -.3), (1.4, -.1), (1.8, -.35))), ceja=K(v, (0, .3), (.5, .9), (2, 1.1)), triste=.8, ma=(.24, -.36, .735), mb=K(v, (1.9, (-.14, -.4, .74)), (2.3, (-.16, -.42, .98))), tipob='indice' if v > 1.9 else 'relax')
        q = K(v, (.35, 0), (1.1, 0), (1.55, 1)); px, py, pz = -.04 - .01 * q, -.42 - .28 * q, K(v, (.0, .35), (.32, .86), (.5, .8), (1.1, .8), (1.3, .86), (1.55, .682)); N.pose(sube=s_, incl=(-.1, 0, 0), cab=(-.12, 0, .22 + .05 * math.sin(v * 5)), ceja=.6, parp=parpadeo(t, .05), mirada=(.3, .1), boca=labios('n', t, .7, .075), ma=((px + .1 + .3) / .74, (py + .06) / .74, (pz + .06) / .74), mb=((px - .1 + .3) / .74, (py + .06) / .74, (pz + .06) / .74), tipoa='puno', tipob='puno', gira=(-.3, 0), girb=(-.3, 0))
        con_tarjeta(N, C, px, py, pz, .12 * math.sin(v * 6) * (1 - q))
    return dict(r=r, act=J.todos() + N.todos() + hijos(C), an=an, cam=((0, -3.4, 1.26), (0, 0, .93), 61, (-.05, -.4, 1.1), 1.8))
def s18(t0, t1):
    r = base('alegre', luz=(0, -.7, .85), esc=.7); C = tarjeta(-.05, -.62, .68, .08, tex=T + 'tarjeta.png'); r['near'] += hijos(C) + hijos(taza(-.33, -.42, .68)); m = movil(T + 'carta0.png'); D = crea('david', (.9, .1, 0)); [setattr(o, 'hide_render', True) for o in D.todos()]; h = D.manos[0]['relax']; 
    H = nuevo('mano_sola', h.data.copy()); pon(H, D.sk); H.scale = (-1, 1, 1); BR = tubos('brazo_solo', [([(0, 0, 0), (.22, .03, -.04), (.62, .12, -.1)], .058, [.86, 1, 1.05])], D.mm, None, 5)
    def an(t):
        v = t - t0; q = K(v, (.1, 0), (.7, 1), (1.15, .82), (1.45, 1)); x = .5 - .42 * q; y = -.83 + .02 * q; z = 1.13 - .23 * q; m.location = (x, y, z); m.rotation_euler = (1.25, .0, .22); H.rotation_euler = MANO_D; H.location = (x + .085, y + .05, z - .05); BR.location = (x + .1, y + .05, z - .05)
    return dict(r=r, act=hijos(m) + [H, BR], an=an, punto=lambda: (-.05, -.66, .92), cam=((.05, -1.95, 1.02), (.02, -.62, .85), 62, (-.03, -.66, .85), 2.2))
def s19(t0, t1):
    r = base('alegre', luz=(0, -.7, .95), esc=.7); C = tarjeta(-.3, -.36, .68, .2, tex=T + 'tarjeta.png'); r['near'] += hijos(C); m = movil(T + 'carta0.png'); m.location = (.02, -.8, .98); m.rotation_euler = (1.18, 0, -.06); r['near'] += hijos(m); D = crea('david', (3, 9, 0)); r['near'] += [pon(o, D.sk) for o in []]
    H = nuevo('mano_sosten', D.manos[0]['relax'].data.copy()); pon(H, D.sk); H.scale = (1.1, 1.1, 1.1); H.location = (-.07, -.745, .93); H.rotation_euler = MANO_I; B2 = tubos('br2', [([(-.09, -.745, .925), (-.26, -.78, .87), (-.6, -.86, .8)], .06, [.85, 1, 1.05])], D.mm, None, 5); r['near'] += [H, B2]
    I = nuevo('mano_toca', D.manos[1]['indice'].data.copy()); pon(I, D.sk); BR = tubos('br3', [([(0, 0, 0), (.13, -.12, -.13), (.4, -.3, -.42)], .055, [.86, 1, 1.05])], D.mm, None, 5); Rm = m.rotation_euler.to_matrix()
    def an(t):
        v = t - t0; bpy.context.view_layer.update(); p = K(v, (.25, (.16, -.16)), (.62, (.055, .065)), (.95, (.055, .065)), (1.15, (.055, .025)), (1.5, (.055, .025)), (1.75, (.0, -.115)), (2.0, (.0, -.115)), (2.4, (.17, -.2))); d = .02 + .03 * (1 - max(math.exp(-((v - .72) / .09) ** 2), math.exp(-((v - 1.25) / .09) ** 2), math.exp(-((v - 1.85) / .09) ** 2)))
        P = m.matrix_world @ Vector((p[0], p[1], d)); I.rotation_euler = APUNTA; off = APUNTA.to_matrix() @ Vector((-.0425, -.166, .002)); I.location = P - off; BR.location = I.location
    return dict(r=r, act=[I, BR], an=an, pantalla=m, cam=((0, -1.72, 1.24), (.02, -.75, .93), 62, (.02, -.8, .98), 2.8))
def s20(t0, t1):
    r = base('alegre'); publico(r, [('e2', -1.3, 1.1, .1), ('e4', 1.2, 1.3, 0)]); C = tarjeta(-.2, -.68, .68, .2, tex=T + 'tarjeta.png'); r['near'] += hijos(C); D = crea('david', (.05, .02, 0)); m = movil(T + 'carta4.png')
    def an(t): v = t - t0; h = K(v, (0, .82), (.35, 1.02), (.55, .98)); D.pose(sent=1, sube=.03 * abs(math.sin(v * 9)), incl=(-.08, .05 * math.sin(v * 9), 0), cab=(-.08, 0, -.1), ceja=1, parp=0, boca=labios('d', t, .8, .085, 1.15), ma=(.2, -.42, h), tipoa='puno', gira=(-.9, 0), mb=(-.3, -.25, 1.05 + .06 * math.sin(v * 12)), tipob='puno', girb=(-1, 0)); m.location = (.25, -.47, h + .1); m.rotation_euler = (1.45, 0, .1 * math.sin(v * 8) - .08)
    return dict(r=r, act=D.todos() + hijos(m), an=an, cabeza=[D], cam=((-.12, -3.1, 1.22), (.02, 0, 1.06), 63, (0, -.3, 1.15), 1.8))
def s21(t0, t1):
    r = base('alegre'); publico(r, [('e1', -1.35, 1.0, .1)]); mesa_julian(r, cartel=False); J = crea('julian', (0, .02, 0))
    def an(t): v = t - t0; J.pose(sent=1, incl=(-.05, 0, 0), squash=rebote(v, .05, .1, 15, 8), cab=(K(v, (0, -.1), (.9, 0), (1.3, .12)), 0, K(v, (0, -.3), (.6, .1), (1.5, 0))), ceja=1.2, parp=K(v, (0, -.1), (1, .05)), mirada=(K(v, (0, -.3), (.7, 0)), K(v, (.8, 0), (1.1, -.3), (1.6, 0))), boca=labios('a', t, .5, .08, 1.1), ma=(.33, -.32, .95 + .06 * math.sin(v * 9)), mb=(-.33, -.32, .95 - .06 * math.sin(v * 9)), gira=(-1.0, .5), girb=(-1.0, .5))
    return dict(r=r, act=J.todos(), an=an, cam=((.12, -3.0, 1.32), (0, 0, 1.12), 68, (0, -.2, 1.25), 1.6))
def s22(t0, t1):
    r = base('alegre', -1.2, -.7, (-1, -.5, 1.0)); publico(r, [('e2', -2.6, 1.0, .1), ('e4', .4, 1.3, 0)]); r['near'] += hijos(tarjeta(-1.42, -.78, .68, .15, tex=T + 'tarjeta.png')); D = crea('david', (-1.45, -.1, 0)); J = crea('julian', (-.6, -.15, 0)); C = croquetas((0, 0, 0))
    def an(t):
        v = t - t0; q = K(v, (.05, 0), (.65, 1), (.85, 1)); x = K(v, (0, -.35), (.6, -.78)); z = 1.05 - .36 * q; y = -.55 - .13 * q; andar(J, t, x, -.1, -.35, 11, paso=t * 11 if v < .6 else 0, incl=(-.12 - .12 * q, 0, 0), ma=(.18, -.45, z - .03), mb=(-.14, -.45, z - .03), gira=(.1, 0), girb=(.1, 0), boca=(0, .08, .8), ceja=.7, parp=.12, cab=(.15, 0, -.1), mirada=(-.2, -.2)); p = J.root.location; C.location = (p.x - .16, y, max(.683, z))
        D.pose(sent=1, incl=(-.08, 0, 0), cab=(.08, 0, .35), ceja=1, parp=0, mirada=(.25, -.2), boca=(K(v, (.3, 0), (.6, .8)), .085, .8), ma=(.3, -.3, .98 + .05 * math.sin(v * 13)), mb=(-.3, -.3, .98 - .05 * math.sin(v * 13)), gira=(-1.1, 0), girb=(-1.1, 0))
    return dict(r=r, act=D.todos() + J.todos() + hijos(C), an=an, cam=((-.98, -3.8, 1.35), (-1.0, 0, 1.0), 57, (-1.15, -.4, 1.1), 1.8))
def s24(t0, t1):
    r = base('alegre', luz=(0, -.4, 1.0), mesa_=False); quita(r, 0, -1.1, 1.4); publico(r, [('e2', -1.3, 1.1, .1), ('e4', 1.35, 1.2, -.1), ('e1', .4, 2.0, 0)]); si = silla(.12, -.42, 0); ta = torno([(0, .4), (.17, .4), (.185, .415), (.18, .44), (0, .447)], tela('asiento', (.42, .06, .05), r=.6), (.0, -1.05, 0)); r['near'] += hijos(tubos('patas_t', [([(sx * .12, sy * .12, .41), (sx * .16, sy * .16, 0)], .02, [1, .8]) for sx in (1, -1) for sy in (1, -1)], NOGAL(2), ta)); r['near'] += hijos(si) + hijos(ta); J = crea('julian', (.12, -.42, 0)); N = crea('nina', (-.42, -.55, 0), .25)
    def an(t):
        v = t - t0; J.pose(sent=1, incl=(.1, 0, 0), cab=(-.05, 0, K(v, (0, 0), (.7, -.35))), ceja=.6, parp=K(v, (0, .1), (.7, .45), (1.4, .75)), pinf=.5, boca=(0, .085, .9), ma=(.28, .02, .62), mb=(-.24, -.05, .66), mirada=(-.2, 0)); u = K(v, (.0, 0), (.4, 1)); k = .02 * math.sin(v * 7)
        for i, x in enumerate((1, -1)):
            if i == 1: b = J.pi[i].data.splines[0].bezier_points; b[1].co = (-.11, -.32, .47 + .08 * u); b[2].co = (-.12 + k, -.6 * u - .3 * (1 - u), .08 + .47 * u); J.za[i].location = (-.12 + k, -.6 * u - .3 * (1 - u), .01 + .47 * u); J.za[i].rotation_euler = (-1.2 * u, 0, 0)
        N.pose(cab=(-.08, 0, .1 + .08 * math.sin(v * 5)), ceja=.6, parp=parpadeo(t, .08), mirada=(.2, .1), boca=labios('n', t, .8, .075), ma=(.5, -.15 , .98 + .05 * abs(math.sin(v * 8))), mb=(-.28, -.1, .55), gira=(.2, 0), sube=.02 * abs(math.sin(v * 8)))
    return dict(r=r, act=J.todos() + N.todos(), an=an, cam=((-.05, -4.0, 1.25), (-.08, -.4, .82), 60, (0, -.55, 1.0), 1.8))
def s25(t0, t1):
    r = base('foco', luz=(0, -.4, .95)); N = crea('nina', (0, -.05, 0)); C = tarjeta(0, 0, 0, tex=T + 'tarjeta.png'); l = bpy.data.lights.new('sp', 'SPOT'); l.energy = 160; l.color = (1, .82, .6); l.spot_size = .75; l.spot_blend = .5; l.shadow_soft_size = .12; o = nuevo('sp', l); o.location = (-.5, -1.9, 2.6); o.rotation_euler = (Vector((0, -.3, .95)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    def an(t):
        v = t - t0; h = K(v, (0, .55), (.35, .82), (1.4, .82), (1.7, .79)); a = .1 * math.sin(v * 5); x = .06 * math.sin(v * 2.2); N.pose(sube=.38 + .02 * abs(math.sin(v * 6)), incl=(-.08, 0, 0), cab=(.02, 0, K(v, (0, 0), (1.5, 0), (1.9, .35), (2.3, .35), (2.7, -.35))), ceja=K(v, (0, .4), (1.6, 1)), parp=parpadeo(t, .02), mirada=(K(v, (1.5, 0), (1.9, .3), (2.3, .3), (2.7, -.3)), 0), boca=labios('n', t, .5, .075), ma=((x + .11) / .74, -.42 / .74, (h + .02) / .74), mb=((x - .11) / .74, -.42 / .74, (h + .02) / .74), tipoa='puno', tipob='puno', gira=(-.4, 0), girb=(-.4, 0)); C.location = (x, -.52, h - .08); C.rotation_euler = (0, a, 0)
    return dict(r=r, act=N.todos() + hijos(C), an=an, cam=((0, -2.9, 1.1), (0, 0, .91), 62, (0, -.35, 1.05), 2.4))
def g_nietos(m, t, v, e):
    g = math.sin(v * 9); m.pose(sent=1, incl=(-.12, 0, .04 * g), cab=(-.05, 0, .08 * math.sin(v * 5)), ceja=.9, cejag=.25, parp=.04, boca=labios('g', t, .2, .08, 1.1), ma=K(v, (0, (.1, -.35, .85)), (.9, (.1, -.35, .85)), (1.3, (.4, -.3, 1.0 + .04 * g))), gira=(-.9, 0), mb=(-.3, -.33, .92 + .06 * abs(g)), tipob='indice' if v < 1 else 'relax', girb=(-.9, 0))
    for i, k in enumerate(e['ks']): u = v - 1.0 - i * .22; s_ = -.75 + .8 * (ease(u / .22) + rebote(u, .2, .15, 14, 7)); k.pose(sube=s_ + .03 * abs(math.sin(v * 10 + i)), boca=(.5 + .4 * math.sin(v * 12 + i * 2), .075, .7), ceja=.8, parp=parpadeo(t, .02, 1.7, i), cab=(0, 0, .15 * math.sin(v * 7 + i)), ma=(.3, -.2, 1.15 + .12 * math.sin(v * 14 + i)), mb=(-.3, -.2, 1.15 - .12 * math.sin(v * 14 + i)), gira=(-1, 0), girb=(-1, 0))
def ex_nietos(r, m, px, py): ks = [crea(n, (px + x, py + y, z)) for n, x, y, z in (('n1', -.46, .75, .2), ('n2', .47, .75, .24), ('n3', -.3, 1.15, .62), ('n4', .3, 1.15, .64))]; return dict(act=sum([k.todos() for k in ks], []), ks=ks)
s26 = cliente('abuela', -.2, [], g_nietos, ((0, -3.7, 1.3), (0, 0, 1.13), 60), extra=ex_nietos)
def ex_19(r, m, px, py): d = ex_tela(r, m, px, py); r['near'] += hijos(taza(px + .2, py - .05, .68)); return d
s27 = cliente('gaspar', 1.5, [], g_cuenta, ((.2, -3.1, 1.3), (0, 0, 1.12), 68), extra=ex_19)
def s28(t0, t1):
    r = base('alegre', luz=(0, -.4, 1.1), esc=1.15); quita(r, .95, .1, .3); quita(r, -.95, .1, .3); J = crea('julian', (0, .05, 0)); G = crea('abuela', (-.5, .22, 0), -.0); K_ = crea('gaspar', (.5, .22, 0), 0); telaranas(K_); C = tarjeta(0, 0, 0, tex=T + 'tarjeta.png')
    def an(t):
        v = t - t0; x = .1 * math.sin(v * 3.2); h = .84 + .02 * math.sin(v * 8); a = K(v, (0, 0), (1.15, 0), (1.4, -1), (1.65, -1), (1.95, 1)); x = K(v, (0, 0), (1.0, 0), (1.35, -.1), (1.65, -.1), (1.95, .1), (2.4, 0)); J.pose(sube=.16, cab=(-.06, 0, a * .3), ceja=1, parp=.06, triste=.2, mirada=(a * .25, .1), boca=labios('a', t, .55, .08, 1.05), ma=(x + .115, -.36, h + .1), mb=(x - .115, -.36, h + .1), tipoa='puno', tipob='puno', gira=(-.2, 0), girb=(-.2, 0)); C.location = (x, -.37, h - .02); C.rotation_euler = (0, -.12 * a, 0)
        sa, sb = .05 * abs(math.sin(v * 9)), .05 * abs(math.cos(v * 9)); G.pose(sube=sa, cab=(-.2, 0, .3), ceja=.9, parp=.03, mirada=(.3, .3), boca=(.5 + .3 * math.sin(v * 11), .08, .5), ma=(.25, -.25, 1.18 + sa), mb=(-.24, -.2, .75), gira=(-1, 0)); K_.pose(sube=sb, cab=(-.15, 0, -.3), cejag=.8, parp=.2, mirada=(-.3, .3), boca=(.4 + .3 * math.cos(v * 11), .075, -.2), mb=(-.25, -.25, 1.18 + sb), ma=(.24, -.2, .75), girb=(-1, 0), tipob='indice')
    return dict(r=r, act=J.todos() + G.todos() + K_.todos() + hijos(C), an=an, cam=((0, -4.3, 1.4), (0, 0, 1.2), 54, (0, -.1, 1.25), 2))
def s29(t0, t1):
    r = base('foco', luz=(0, -.4, .9), mesa_=False); quita(r, 0, -1, 1.5); r['near'] = hijos(silla(0, -.45, 0)); q = silla(0, 0, 0); [setattr(o, 'hide_render', True) for o in hijos(q)]; L = letrero('nombre', (0, -.54, .62), .4, .256, (-.2, 0, 0)); l = bpy.data.lights.new('sp', 'SPOT'); l.energy = 520; l.color = (1, .8, .55); l.spot_size = .42; l.spot_blend = .35; l.shadow_soft_size = .08; o = nuevo('sp', l); o.location = (-.5, -1.3, 3.1); o.rotation_euler = (Vector((0, -.45, .4)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    def an(t): v = t - t0; L.location = (0, -.54, .605 + 1.2 * (1 - ease(v / .35)) + abs(rebote(v, .33, .06, 14, 8))); L.rotation_euler = (-.2, rebote(v, .35, .2, 12, 5), 0)
    return dict(r=r, act=hijos(L), an=an, cam=((.25, -3.6, 1.25), (0, -.4, .62), 62, (0, -.5, .65), 1.8))
def s30(t0, t1):
    r = base('alegre', luz=(0, -.4, 1.1)); r['near'] += hijos(letrero('nombre', (.17, -.8, .775), .28, .179, (-.2, 0, -.1))) + hijos(tarjeta(-.25, -.64, .68, .2, tex=T + 'tarjeta.png')); J = crea('julian', (0, .02, 0))
    def an(t): v = t - t0; J.pose(sent=1, incl=(-.2 + .02 * math.sin(v * 2), 0, 0), cab=(K(v, (0, 0), (1.2, -.02), (1.7, .1), (2.3, 0)), .06 * math.sin(v * 1.7), .05 * math.sin(v * 2.3)), ceja=.8, triste=.65, parp=parpadeo(t, .15), pinf=.5, boca=labios('a', t, .6, .078, .95), mirada=(0, K(v, (0, 0), (1.3, 0), (1.6, -.2), (2.2, 0))), ma=K(v, (0, (.2, -.36, .74)), (.35, (.33, -.26, 1.05)), (1.1, (.33, -.26, 1.05)), (1.5, (.07, -.27, .84)), (2.6, (.07, -.27, .84))), tipoa='indice' if v < 1.2 else 'relax', gira=(-1.1, 0) if v < 1.2 else (0, 0), mb=(-.18, -.34, .74))
    return dict(r=r, act=J.todos(), an=an, cam=((.05, -3.05, 1.22), (0, 0, .94), 54, (0, -.25, 1.2), 1.8))
TOMAS = dict(s01=(0, 4.3, s01), s02=(4.3, 7.4, s02), s03=(7.4, 10.7, s03), s04=(10.7, 12.35, s04), s05=(12.35, 14.4, s05), s06=(14.4, 17.05, s06), s07=(17.05, 19.0, s07), s08=(19.0, 20.25, s08), s09=(20.25, 22.2, s09), s10=(22.2, 23.05, s10), s11=(23.05, 24.2, s11), s12=(24.2, 25.1, s12), s13=(25.1, 27.35, s13), s14=(27.35, 28.9, s14), s15=(28.9, 31.4, s15), s16=(31.4, 33.4, s16), s17=(33.4, 36.45, s17), s18=(36.45, 38.0, s18), s19=(38.0, 40.4, s19), s20=(40.4, 41.95, s20), s21=(41.95, 44.0, s21), s22=(44.0, 45.3, s22), s24=(45.3, 47.25, s24), s25=(47.25, 50.4, s25), s26=(50.4, 53.3, s26), s27=(53.3, 56.45, s27), s28=(56.45, 59.0, s28), s29=(59.0, 60.95, s29), s30=(60.95, 63.45, s30), s23=(63.45, 64.5, s01))
def s00():
    """La foto: Julián y Carmen de jóvenes, el día que abrieron."""
    r = bar(tex=T); [quita(r, x, y, .3) for x, y, _ in r['mesas']]; luces('alegre', (1.75, .8, 1.1)); a = crea('joven', (1.45, 1.0, 0), .08); b = crea('carmen', (2.0, .9, 0), -.12); letrero('barcarmen', (1.75, 1.7, 1.83), 1.0, .257)
    a.pose(boca=(.35, .085, .9), ceja=.5, parp=.05, ma=(.42, .05, .8), mb=(-.24, -.1, .5)); b.pose(boca=(.5, .085, .9), ceja=.6, parp=.05, cab=(0, -.14, .1), ma=(.33, -.2, 1.15), gira=(-1.1, 0), mb=(-.16, -.2, .6))
    camara((1.75, -2.2, 1.35), (1.75, 1.0, 1.2), 66, (1.75, .75, 1.2), 2.5, (750, 900), 48); r = bpy.context.scene.render; r.image_settings.file_format = 'PNG'; r.filepath = T + 'foto_color.png'; bpy.ops.render.render(write_still=True)

def principal():
    n, modo = sys.argv[1], sys.argv[2]
    if n == 's00': return s00()
    t0, t1, f = TOMAS[n]; e = f(t0, t1); r = e['r']; sc = bpy.context.scene; pos, mira, focal, foco, fs = e['cam']; anc = e.get('ancho', 1); cx = camara(pos, mira, focal, foco, fs, (int(1242 * anc) // 2 * 2, 2208)); an = e['an']; boq = lambda o: o.name.startswith(('boca', 'labio')); act = [o for o in e['act'] if not boq(o)]; near = [o for o in r['near'] if not boq(o)]; A = set(act); N_ = set(near)
    from bpy_extras.object_utils import world_to_camera_view as w2c
    W, H = sc.render.resolution_x, sc.render.resolution_y; px = lambda p: (lambda q: [q.x * W, (1 - q.y) * H])(w2c(sc, cx, Vector(p)))
    if modo == 'prueba':
        sc.render.resolution_percentage = 26; sc.cycles.samples = 12; sc.render.image_settings.file_format = 'JPEG'
        for t in sys.argv[3].split(','): an(t0 + float(t)); sc.render.filepath = S + f'pr/{n}_{t}.jpg'; bpy.ops.render.render(write_still=True)
        return
    RES = int(os.environ.get('RES', 80)); d = S + os.environ.get('CAP', 'cap') + f'/{n}/'; os.makedirs(d, exist_ok=True); im = sc.render.image_settings; im.file_format = 'PNG'; im.compression = 15; c = sc.cycles; vis = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE') and not boq(o)]; tm = (t0 + t1) / 2; rapido = RES < 50
    info = dict(t0=t0, t1=t1, W=W, H=H, fps=FPS_M, cuadros=[]); q0 = time.time(); c.max_bounces = 4
    for m in bpy.data.materials:
        if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes: m.node_tree.nodes['Principled BSDF'].subsurface_method = 'BURLEY'
    if modo in ('capas', 'fijas'):  # fondo desenfocado a menos resolución (no se nota); los planos con fondo nítido, enteros
        for o in vis: o.visible_camera = not (o in A or o in N_)
        an(tm); SP = {'s06', 's08', 's13', 's15', 's22'}; oc = [(o, o.hide_render) for o in A] if n in SP else []   # los que andan llevan la sombra aparte (pos.json «pies»)
        for o, _ in oc: o.hide_render = True
        c.samples = 6 if rapido else 12; c.max_bounces = 3; c.use_light_tree = False; sc.render.resolution_percentage = int(RES * (1.25 if n in ('s03', 's29', 's14') else .7)); im.color_mode = 'RGB'; sc.render.filepath = d + 'lejos.png'; bpy.ops.render.render(write_still=True); q1 = time.time()
        for o, h_ in oc: o.hide_render = h_
        if near:
            for o in vis: o.visible_camera = o in N_
            an(tm); c.samples = 4 if rapido else 10; sc.render.resolution_percentage = RES; sc.render.film_transparent = True; im.color_mode = 'RGBA'; sc.render.filepath = d + 'cerca.png'; bpy.ops.render.render(write_still=True)
        print(n, 'fijas', round(q1 - q0, 1), round(time.time() - q1, 1), flush=True)
    if modo == 'fijas': return
    for o in vis:
        o.visible_camera = o in A or o in N_; o.is_holdout = o in N_
        if o.name.startswith(('botella', 'etiqueta', 'tapon')): o.hide_render = True
    for m in bpy.data.materials: m.cycles.emission_sampling = 'NONE'
    c.samples = 2 if rapido else 4; c.use_adaptive_sampling = False; c.use_light_tree = False; c.max_bounces = 3; c.diffuse_bounces = c.glossy_bounces = c.transmission_bounces = 1; c.denoising_quality = 'FAST'
    sc.render.resolution_percentage = RES; sc.render.film_transparent = True; im.color_mode = 'RGBA'; sc.render.use_border = sc.render.use_crop_to_border = True; nf = int(math.ceil((t1 - t0) * FPS_M - 1e-6)); q1 = time.time(); ar = 0; w_, h_ = W * RES // 100, H * RES // 100
    for i in range(nf):
        t = t0 + (i + .5) / FPS_M; an(t); bpy.context.view_layer.update(); xs, ys = [], []
        for o in act:
            if o.hide_render: continue
            for b in o.bound_box: p = px(o.matrix_world @ Vector(b)); xs.append(p[0]); ys.append(p[1])
        x0, x1, y0, y1 = max(0, min(xs) - 26), min(W, max(xs) + 26), max(0, min(ys) - 26), min(H, max(ys) + 26); q = dict(t=round(t, 4), f=None)
        if x1 - x0 > 8 and y1 - y0 > 8:
            X0, X1, Y0, Y1 = int(x0 / W * w_), min(w_, int(x1 / W * w_) + 1), int((1 - y1 / H) * h_), min(h_, int((1 - y0 / H) * h_) + 1); r_ = sc.render; r_.border_min_x, r_.border_max_x, r_.border_min_y, r_.border_max_y = (X0 + .01) / w_, (X1 + .01) / w_, (Y0 + .01) / h_, (Y1 + .01) / h_
            r_.filepath = d + f'm{i:03d}.png'; bpy.ops.render.render(write_still=True); q.update(f=f'm{i:03d}.png', x=X0 / w_, y=(h_ - Y1) / h_, w=w_, h=h_); ar += (X1 - X0) * (Y1 - Y0) / 1e6
        if 'cabeza' in e: q['cab'] = [px(m.cara.matrix_world @ Vector((0, 0, .34))) for m in e['cabeza']]
        if n in ('s06', 's08', 's13', 's15', 's22'): q['pies'] = [px((o.matrix_world.translation.x, o.matrix_world.translation.y, 0)) + [px((o.matrix_world.translation.x + .2, o.matrix_world.translation.y, 0))[0]] for o in [m.root for m in MUNS if any(z in A for z in m.todos())]]
        if 'punto' in e: q['pto'] = px(e['punto']())
        info['cuadros'].append(q)
    if 'pantalla' in e: M = e['pantalla'].matrix_world; info['pantalla'] = [px(M @ Vector((x * .069, y * .1462, .0082))) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    json.dump(info, open(d + 'pos.json', 'w')); print(n, 'muñecos', nf, 'cuadros', round(time.time() - q1, 1), 's', round(ar / max(1, nf), 2), 'Mpx de media', flush=True)
principal()
