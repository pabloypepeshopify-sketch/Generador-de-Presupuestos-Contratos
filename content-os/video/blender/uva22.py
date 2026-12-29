"""«No te comas la última uva», parte 2: LE CAMBIA EL PLATO. Reparto y atrezo de uva12.py.
  python uva22.py <toma> prueba t[,t…] | fijas | munecos | capas"""
import os, sys
os.environ['HISTORIA'] = 'ultima_uva2'; os.environ['CARPETA'] = os.environ.get('UVA22', '/tmp/claude-0/s/395794575478/scratchpad/uva22/')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uva12 import *
ZM = .682
# ---------------------------------------------------------------- atrezo
def plato(loc, n=11, gorda=True, esc=.92):
    """Plato con n uvas sin comer; la gorda solo la lleva el plato de Nora."""
    P = plato_uvas(loc, esc); u = [o for o in P.children if o.type == 'MESH' and o.data.materials and o.data.materials[0].name.split('.')[0] == 'uva']; G = next(o for o in P.children if o.name.startswith('grande'))
    for i, o in enumerate(u):
        if i >= n: bpy.data.objects.remove(o)
    if not gorda: [bpy.data.objects.remove(o) for o in reversed(hijos(G))]; G = None
    return P, G
def uvag(esc=.92):
    """La uva gorda suelta (la que pasa de mano en mano)."""
    P, G = plato((0, 0, 0), 0); G.parent = None; G.location = (0, 0, 0); G.scale = (esc,) * 3; [bpy.data.objects.remove(o) for o in reversed(hijos(P))]; return G
def uvita(): return pon(esfera((0, 0, 0), (.026, .026, .03), 20), mat('uva', (.36, .52, .09), .2, coat=.7, sss=.35, var=.12))
def servida(r, tar=(.36, -1.02, .1), platos=(), copas=((-.24, -.36), (.24, -.36))):
    N = hijos(mesa(0, -.75, r=.62))
    for x, y in copas: c = copa(); c.location = (x, y, ZM); N += hijos(c)
    for x, y, n in platos: N += hijos(plato((x, y, ZM), n, False)[0])
    if tar: N += hijos(tarjeta(tar[0], tar[1], .68, tar[2], tex=T + 'tarjeta.png'))
    r['near'] += N
def brillo(G): return lambda: [G.matrix_world @ Vector((-.018, -.03, .03))]
def en(m, i, d=(0, -.05, 0)): return mano(m, i) @ Vector(d)
def masca(v, f=15): return (.02, .055 + .012 * math.sin(v * f), .5)
SOM = lambda *P: (lambda: [((p.location.x, p.location.y, ZM + .001), .15, (p.location.z - ZM) * 3) for p in P])

# ================================================================ TOMAS
def helado(r, cerca=False):
    """El bar tal y como se quedó al final de la parte 1."""
    G_, L, mueve = sala(r); mueve(0, .55); r['near'] += L + congela(G_); [r['near'].extend(hijos(gotas(n, c, s))) for n, c, s in ((22, (-.55, .75, 1.55), 1), (18, (.95, .7, 1.5), 4))]; return G_
def s01(t0, t1):   # «no me puedo comer la última uva…» y da el cambiazo
    r = fiesta((0, 0, 1.2), 1.4, x=(-2, 2), y=(-3, 2.2)); servida(r, platos=((.42, -.6, 11),)); helado(r); N = nora((0, -.02, 0)); A, G = plato((0, -.62, ZM)); B_, _ = plato((-.42, -.72, ZM), 11, False)
    def an(t):
        v = t - t0; q = K(v, (1.0, 0), (1.95, 1)); a = math.sin(math.pi * q); A.location = (-.43 * q, -.64 - .07 * q, ZM + .3 * a); A.rotation_euler = (0, -.22 * a, 0); B_.location = (-.42 + .42 * q, -.72 + .08 * q, ZM); s_ = math.sin(v * 9); no = math.sin(v * 13) * (1 - q)
        pa = Vector(A.location) + Vector((.135, .02, .03)); pb = Vector(B_.location) + Vector((-.02, .13, .05)); ma = K(v, (0, (.24, -.5, .98)), (.12, (.1, -.6, .87)), (.62, (.1, -.6, .87)), (.95, tuple(de(N, (.135, -.62, .72))))) if v < .95 else tuple(de(N, pa)); mb = K(v, (.5, (-.3, -.3, 1.05)), (.95, tuple(de(N, (-.44, -.59, .74))))) if v < .95 else tuple(de(N, pb))
        N.pose(sube=rebote(v, 0, .05, 16, 8), incl=(.1 + .08 * q, .03 * s_, 0), cab=(-.02 + .06 * q, .05 * no, .13 * no - .12 * a), ceja=1.0, triste=.5 * (1 - q), cejag=.35 * q, parp=.0 + .1 * q, mirada=(-.2 * a, -.25 * a), boca=labios('n', max(t, .1), .1, .085, 1.25), ma=ma, tipoa='indice' if v < .8 else 'relax', gira=(.5, 0) if v < .8 else (0, 0), mb=mb); N.dia(t, 1)
    return dict(r=r, act=N.todos() + hijos(A) + hijos(B_), an=an, tm=t0 + 0.1, sueltos=[A, B_], sombras=SOM(A, B_), puntos=brillo(G), cam=((0, -3.5, 1.62), (.0, -.1, 1.02), 52, (0, -.3, 1.05), 3))
def s02(t0, t1):   # «¡pues que se la coma mi novio!»
    r = fiesta((0, -.2, 1.15)); H_ = hugo((-.5, .1, 0), .18, 8); H_.suda(3); H_.pose(cab=(-.05, .05, .15), ceja=1.2, triste=.4, parp=-.05, mirada=(.1, 0), boca=(.5, .1, 1.0), ma=(.33, -.12, .62), mb=(-.36, -.16, 1.28), girb=(-1.1, 0)); X = [invitado('g2', 1, (.95, 1.2, 0)), invitado('g3', 2, (.1, 1.45, 0))]; [x.pose(sube=.08, ceja=.8, boca=(.6, .09, .8), ma=(.34, -.16, 1.3), mb=(-.34, -.16, 1.3), gira=(-1.1, 0), girb=(-1.1, 0)) for x in X]; r['near'] += congela([H_] + X); N = nora((.27, -.1, 0))
    def an(t): v = t - t0; s_ = math.sin(v * 11); q = K(v, (.0, 0), (.2, 1)); N.pose(sube=.012 * abs(s_), incl=(.05, -.1 * q, 0), cab=(.03, -.08 + .05 * s_, K(v, (0, .1), (.25, -.3), (.8, -.3), (1.0, .1))), ceja=K(v, (0, .3), (.3, .9)), cejag=.55, parp=.22, pinf=.3, mirada=(K(v, (0, 0), (.25, -.4), (.8, -.4), (1.0, 0)), 0), boca=labios('n', t, .9, .09, 1.2) if dice('n', t) else (.3, .095, 1.25), ma=(.12, -.4, .93), gira=(-.6, 1.0), mb=K(v, (0, (-.2, -.3, .9)), (.25, (-.36, -.3, 1.0 + .02 * s_))), tipob='indice', girb=(.3, 0)); N.dia(t, 1.2)
    return dict(r=r, act=N.todos(), an=an, cam=((-.05, -2.75, 1.32), (-.06, 0, 1.12), 58, (.2, -.38, 1.2), 3))
def s03(t0, t1):   # ¡DONG! Todo arranca
    r = fiesta((0, 0, 1.2), 1.4, x=(-2, 2), y=(-3, 2.2)); servida(r, platos=((.42, -.6, 11), (0, -.62, 11))); A, G = plato((-.43, -.71, ZM)); r['near'] += hijos(A); G_, L, mueve = sala(r); L = L + sum([m.todos() for m in G_], []); N = nora((0, .16, 0))
    def an(t): v = t - t0; mueve(t, v + .3); j = rebote(v, 0, .13, 13, 5); N.pose(sube=max(0, j), incl=(-.03, 0, 0), cab=(0, .1 * math.sin(v * 16), 0), ceja=1.3, triste=.2, parp=-.06, mirada=(K(v, (.3, 0), (.5, -.4)), 0), boca=(.55, .1, 1.1), ma=(.22, -.36, 1.0), mb=(-.22, -.36, 1.0), gira=(-1.1, .6), girb=(-1.1, .6)); N.dia(t, 2)
    return dict(r=r, act=N.todos() + L, an=an, andan=True, cam=CAM18)
def comer(m, u, t, v, t0, plato_=(.12, -.55, .8), i=0):
    """Una uva del plato a la boca: devuelve la posición de la mano; la uva desaparece al llegar."""
    p = K(v, (t0, plato_), (t0 + .2, plato_), (t0 + .5, (.05, -.44, 1.03)), (t0 + .75, plato_)); return p
def s04(t0, t1):   # «¡mmm! ¿Y… mi plato?»
    r = fiesta((0, -.5, 1.05)); r['near'] += hijos(mesa(0, -.75, r=.62)); A, G = plato((.0, -.68, ZM), 10, True, 1.1); r['near'] += hijos(A); H_ = hugo((0, .0, 0), 0, 12); u = uvita(); X = [invitado('g3', 2, (.85, 1.1, 0)), invitado('g5', 4, (-.9, 1.2, 0))]
    def an(t):
        v = t - t0; ve = ease((v - 1.05) / .12); H_.suda(t * 1.3, .05 + .95 * ve); [baila(x, t, i, boca=(.05, .06, .6)) for i, x in enumerate(X)]; p = K(v, (0, (.2, -.42, .95)), (.22, (.05, -.46, 1.03)), (.42, (.26, -.34, .8)), (1.2, (.26, -.34, .8)), (1.4, (.34, -.3, .95)))
        H_.pose(sent=1, sube=rebote(v, 1.06, .05, 20, 7), incl=(K(v, (0, .05), (.6, .12), (1.05, .12), (1.2, -.05)), 0, 0), cab=(K(v, (0, -.1), (.35, -.05), (.75, .22), (1.0, .22), (1.18, -.08)), .04 * math.sin(v * 12) * (1 - ve), K(v, (1.5, 0), (1.75, .35))), ceja=K(v, (0, .7), (1.0, .4), (1.1, 1.5)), triste=.7 * ve, parp=K(v, (0, .2), (.3, 1), (.6, 1), (.75, .1), (1.05, .1), (1.12, -.2)), mirada=(K(v, (1.6, 0), (1.8, .35)), K(v, (.6, 0), (.8, -.35), (1.2, -.35), (1.45, 0))), boca=(.55, .05, .3) if v < .22 else masca(v) if v < 1.05 else labios('h', t, -.45, .08, 1.1) if dice('h', t) else (.25, .06, -.5), ma=p, mb=(-.28, -.36, .78 + .16 * ve), girb=(-1.1 * ve, 0))
        o = en(H_, 0, (0, -.045, .0)); u.location = o; u.scale = ((1 if v < .2 else .01),) * 3
    return dict(r=r, act=H_.todos() + [u] + sum([x.todos() for x in X], []), an=an, tm=t0 + 1.9, puntos=lambda: [G.matrix_world @ Vector((-.018, -.03, .03))], cam=((.0, -2.5, 1.34), (.0, -.35, 1.0), 58, (.0, -.5, 1.0), 4))
def s05(t0, t1):   # «¡come, Hugo, come!»
    r = fiesta((0, -.5, 1.05)); r['near'] += hijos(mesa(0, -.75, r=.62)); r['near'] += hijos(plato((.06, -.66, ZM), 8, False, 1.1)[0]) + hijos(tarjeta(-.33, -.78, .68, .25, tex=T + 'tarjeta.png')); N = nora((0, .02, 0)); P = pura((.8, .85, 0), -.25)
    def an(t): v = t - t0; s_ = math.sin(v * 15); g = abs(math.sin(v * 7.5)); N.pose(sube=.02 * g, incl=(.12, .06 * math.sin(v * 7), 0), cab=(-.05 + .1 * g, .07 * s_, -.25 + .06 * s_), ceja=1.3, triste=.35, parp=-.05, mirada=(-.25, 0), boca=labios('n', t, 1.0, .098, 1.25) if dice('n', t) else (.5, .1, 1.3), ma=(.3, -.34, .98 + .1 * g), mb=(-.32, -.44, 1.0 + .1 * g), gira=(-.9, .3), girb=(-.9, .3)); N.dia(t, 2); P.pose(sent=0, cab=(.05, .05 * math.sin(v * 5), .2), parp=.2, mirada=(-.3, 0), boca=masca(v, 11), ma=(.2, -.3, .8), mb=(-.2, -.3, .8))
    return dict(r=r, act=N.todos() + P.todos(), an=an, cam=((.03, -2.5, 1.34), (.03, -.3, 1.02), 58, (0, -.35, 1.1), 3))
def duelo(m, i, t, v, k, dice_, x, lado, empuja):
    s_ = math.sin(v * 16 + i); m.pose(incl=(.16, .07 * lado * empuja, 0), cab=(-.02, .06 * s_, lado * .38), ceja=.9, cejag=.6, parp=-.02, mirada=(lado * .2, 0), boca=labios(dice_, t, -.1, .09, 1.35) if dice(dice_, t) else (.2, .08, -.6), **k)
def s06(t0, t1):   # «¡que esa es la tuya!» «¡que no la quiero!»
    r = fiesta((0, -.3, 1.1)); servida(r, (.0, -1.17, .0), copas=()); H_ = hugo((-.42, .0, 0), .0, 12); N = nora((.42, .0, 0)); A, G = plato((-.22, -.58, ZM), 7); X = [invitado('g2', 1, (0, 1.25, 0))]
    def an(t):
        v = t - t0; x = K(v, (.12, -.24), (.42, .24), (1.2, .24), (1.5, -.24), (1.86, -.24), (2.06, .06)); A.location = (x, -.58, ZM); A.rotation_euler = (0, 0, x * 5); hh = v < .6 or v > 1.78; nn = .95 < v < 1.7; H_.suda(t * 1.6, 1.1); baila(X[0], t, 1)
        ph = de(H_, (x - .15, -.52, .73)); pn = de(N, (x + .15, -.52, .73)); a_ = 1 if hh else 0; q = K(v, (.45, 1), (.7, 0), (1.62, 0), (1.8, 1)); qn = K(v, (.8, 0), (1.15, 1), (1.6, 1), (1.85, 0))
        duelo(H_, 0, t, v, dict(ma=tuple(Vector((.3, -.3, 1.02)).lerp(ph, q)), mb=(-.3, -.3, 1.0 + .08 * math.sin(v * 14)), tipob='indice', girb=(-.6, 0)), 'h', x, 1, q); duelo(N, 1, t, v, dict(mb=tuple(Vector((-.3, -.32, 1.05)).lerp(pn, qn)), ma=(.3, -.3, 1.04 + .08 * math.sin(v * 13)), gira=(-1.1, 0)), 'n', x, -1, qn); N.dia(t, 1.6)
    return dict(r=r, act=H_.todos() + N.todos() + hijos(A) + X[0].todos(), an=an, tm=t0 + 0.76, sueltos=[A], sombras=SOM(A), puntos=brillo(G), cam=((0, -3.3, 1.72), (0, -.05, .98), 56, (0, -.35, 1.1), 3.5))
def s07(t0, t1):   # desde arriba: el plato va y viene… y se escapa
    r = fiesta((0, -.6, 1.0), 1.1); servida(r, (-.3, -1.1, .3), copas=((-.12, -.24), (.12, -.26))); H_ = hugo((-.43, .1, 0), .2); N = nora((.43, .1, 0), -.2); A, G = plato((0, -.62, ZM), 7)
    def an(t):
        v = t - t0; x = K(v, (0, .06), (.12, .26), (.42, .26), (.62, -.24), (.94, -.24), (1.14, .26), (1.42, .26), (1.6, -.02), (1.72, -.02)); f = max(0, v - 1.72); xx = x + 3.4 * f; A.location = (xx, -.62 - .1 * f, ZM); A.rotation_euler = (0, 0, x * 7 + 16 * f)
        qh = K(v, (.12, 1), (.3, 0), (.62, 0), (.8, 1), (1.14, 1), (1.3, 0), (1.5, 0), (1.62, 1), (1.72, 1), (1.85, 0)); qn = K(v, (.2, 0), (.38, 1), (.62, 1), (.75, 0), (1.14, 0), (1.35, 1), (1.72, 1), (1.85, 0)); s_ = math.sin(v * 17)
        ph = de(H_, (x - .15, -.58, .74)); pn = de(N, (x + .15, -.58, .74)); H_.pose(incl=(.2, .08 * qh, 0), cab=(-.35, .08 * s_, .3), ceja=1, cejag=.6, parp=-.05, mirada=(.2, .1), boca=labios('h', t, -.2, .09, 1.35), ma=tuple(Vector((.3, -.3, .98)).lerp(ph, qh)), mb=(-.3, -.35, 1.0), tipob='puno'); N.pose(incl=(.2, -.08 * qn, 0), cab=(-.35, .08 * s_, -.3), ceja=1, cejag=.6, parp=-.05, mirada=(-.2, .1), boca=labios('n', t, -.2, .09, 1.35), mb=tuple(Vector((-.3, -.3, .98)).lerp(pn, qn)), ma=(.3, -.35, 1.0), tipoa='puno'); N.dia(t, 2)
    return dict(r=r, act=H_.todos() + N.todos() + hijos(A), an=an, sinhuella=True, nitido=True, sueltos=[A], sombras=SOM(A), puntos=brillo(G), tapan=(), cam=((0, -1.85, 3.08), (0, -.4, .8), 44, (0, -.6, .8), 5))
def s08(t0, t1):   # «y ponte recta… que te veo»: esta vez el cocinero no tiene el móvil
    r = fiesta((0, -.7, 1.0), .8); foco('fondo', (.2, .6, 2.3), (.45, 2.3, 1.4), 60, (1, .8, .6)); m, L = telefono(4); r['near'] += L + [o for o in bpy.data.objects if o.name.split('.')[0] in ('frente', 'tapa')]; W = paco((.42, 2.35, .34)); u = uvita(); u.scale = (1.4,) * 3
    def an(t):
        v = t - t0; f = v % 1.1; W.pose(cab=(-.06 if f < .3 else .04, .07 * math.sin(v * 6), -.12), ceja=.7, parp=parpadeo(t, .15, 1.7), mirada=(-.1, .15), boca=(.5, .05, .2) if .12 < f < .3 else masca(v, 17), ma=K(f, (0, (.2, -.42, .85)), (.26, (.06, -.46, 1.02)), (.5, (.24, -.4, .8)), (1.1, (.2, -.42, .85))), mb=(-.2, -.4, .84)); u.location = en(W, 0, (0, -.05, .01)); u.scale = ((1.4 if f < .27 or f > .8 else .01),) * 3
    return dict(r=r, act=W.todos() + [u], an=an, pantalla=m, cam=((0, -1.62, 1.0), (0, -.85, 1.035), 60, (0, -.85, 1.0), 9))
def s09(t0, t1):   # se pone recta. ¿Quién es? (detrás, la abuela guarda un móvil)
    r = fiesta((0, -.2, 1.15)); N = nora((-.12, 0, 0)); P = pura((.52, .72, 0), -.2); E = espia((-.9, 1.2, 0), .3); m = movil(T + 'msg4_0.png', 'mov_p'); l = bpy.data.lights.new('pant', 'POINT'); l.energy = 1.6; l.color = (.6, .8, 1); l.shadow_soft_size = .1; lo = nuevo('pant', l)
    def an(t):
        v = t - t0; q = K(v, (.08, 0), (.2, 1)); N.pose(sube=.05 * q + rebote(v, .16, .05, 22, 8), squash=-.05 * q, incl=(.16 * (1 - q) - .07 * q, 0, 0), cab=(.18 * (1 - q) - .06 * q, 0, K(v, (.45, 0), (.62, -.5), (.95, -.5), (1.12, .45), (1.5, .3))), ceja=1.4 * q, triste=.5, parp=-.12 * q, mirada=(K(v, (.4, 0), (.55, -.35), (.95, -.35), (1.1, .3)), 0), boca=labios('n', t, -.35, .075, 1.2) if dice('n', t) else (.0, .05, -.5), ma=K(v, (.08, (.24, -.32, .95)), (.2, (.29, -.02, .55))), mb=K(v, (.08, (-.24, -.32, .95)), (.2, (-.29, -.02, .55)))); N.dia(t, 1.6)
        b = K(v, (.42, 0), (.95, 1)); P.pose(cab=(.24 * (1 - b) - .04 * b, .05 * b * math.sin(v * 9), .1), ceja=.3 + .6 * b, parp=.3 * (1 - b) + .1 * b, mirada=(-.1 * b, -.3 * (1 - b) + .2 * b), boca=(0, .05, .5) if b < .6 else (.28, .03, 0), ma=K(v, (.42, (.08, -.4, .84)), (.95, (.24, -.12, .55))), mb=K(v, (.42, (-.1, -.4, .82)), (.95, (-.26, -.12, .55)))); h = en(P, 0); m.location = h + Vector((-.05, -.06, .05)); m.rotation_euler = (1.0, 0, math.pi + .2); lo.location = h + Vector((-.05, .1, .12)); l.energy = 1.6 * (1 - b); espera(E, t)
    return dict(r=r, act=N.todos() + P.todos() + hijos(m) + E.todos(), an=an, cam=((.08, -2.75, 1.32), (.1, 0, 1.12), 58, (0, .0, 1.2), 4.5))
def s10(t0, t1):   # el plato llega a la abuela: «¡uy! ¡pero qué hermosa!»
    r = fiesta((0, -.3, 1.05)); servida(r, (-.36, -.86, .25), copas=((.3, -.42),)); P = pura((0, .02, 0)); gafas_abajo(P); A, G = plato((-1, -.66, ZM), 5, True, 1.05); U = uvag(1.0); X = [invitado('g5', 4, (.85, 1.1, 0)), invitado('g3', 2, (-.85, 1.2, 0))]
    def an(t):
        v = t - t0; x = K(v, (0, -.62), (.36, .06), (.44, .03)); A.location = (x, -.66, ZM); A.rotation_euler = (0, 0, (x - .03) * 9); g = v > 1.42; G.scale = ((.01 if g else 1),) * 3; q = K(v, (.95, 0), (1.35, 1)); cog = tuple(de(P, (.08, -.6, .8)))
        P.pose(sent=0, sube=.012 * math.sin(v * 9), incl=(K(v, (.3, .04), (.6, .16), (1.5, .16), (1.95, .02)), 0, 0), cab=(K(v, (.2, 0), (.5, .2), (1.4, .2), (1.95, .02)), .06 * math.sin(v * 5), K(v, (0, -.3), (.36, .0))), ceja=K(v, (.3, .2), (.5, 1.2)), parp=parpadeo(t, K(v, (.3, .2), (.45, -.05), (1.8, .1)), 1.9, .4), mirada=(K(v, (0, -.3), (.36, .03)), K(v, (.4, -.3), (1.42, -.3), (1.9, -.05))), boca=labios('y', t, .8, .08, 1.15) if dice('y', t) else (.12, .085, 1.0), ma=K(v, (.95, (.24, -.34, .92)), (1.35, cog), (1.46, cog), (2.0, (.2, -.42, 1.06))), mb=K(v, (.4, (-.22, -.34, .8)), (.6, (-.22, -.36, .98)), (1.0, (-.24, -.36, .94))), girb=(-.9, .4)); o = en(P, 0, (0, -.06, 0)); U.location = o + Vector((-.02, -.015, .02)); U.scale = ((1.0 if g else .01),) * 3; [baila(y, t, i) for i, y in enumerate(X)]
    return dict(r=r, act=P.todos() + hijos(A) + hijos(U) + sum([x.todos() for x in X], []), an=an, sinhuella=True, sueltos=[A], sombras=SOM(A), puntos=lambda: [(U if G.scale.x < .5 else G).matrix_world @ Vector((-.018, -.03, .03))], cam=((0, -2.45, 1.26), (0, -.1, 1.02), 58, (0, -.4, 1.05), 3.2))
def s11(t0, t1):   # cámara lenta: abre la boca (y nos mira)
    r = fiesta((0, -.2, 1.15)); P = pura((0, 0, 0)); gafas_abajo(P); U = uvag(1.0)
    def an(t): v = t - t0; a = K(v, (.45, 0), (1.25, 1)); P.pose(incl=(-.02, 0, 0), cab=(-.04 - .08 * a, .05, .04), ceja=.6 + .7 * a, parp=K(v, (0, .1), (.55, .1), (.85, .45)), mirada=(K(v, (.4, 0), (.7, .1)), K(v, (.4, .0), (.8, -.3))), boca=(max(.12, a * 1.05), .09 - .012 * a, 1.0 - .8 * a), ma=K(v, (0, (.22, -.44, 1.06)), (1.3, (.12, -.5, 1.05))), mb=(-.24, -.36, .9), girb=(-.9, .4)); U.location = en(P, 0, (0, -.06, 0)) + Vector((-.045, -.015, .02))
    return dict(r=r, act=P.todos() + hijos(U), an=an, puntos=brillo(U), cam=((0, -1.95, 1.18), (0, 0, 1.1), 64, (0, -.35, 1.1), 3))
def grito(crea_, voz, cam, atras=()):
    def f(t0, t1):
        r = fiesta((0, -.2, 1.15)); m = crea_(); go = next((o for o in m.cara.children if o.name.startswith('gorro_ch')), None); z0 = go.location.z if go else 0; X = [invitado(n, k, l) for n, k, l in atras]
        def an(t):
            v = t - t0; q = ease(v / .5); m.root.location = (0, -.42 * q, .03 * math.sin(v * 5)); w = .05 * math.sin(v * 21); m.pose(sube=.05 * q, incl=(.2 * q, w * .5, 0), cab=(-.2 * q, w, .04 * math.sin(v * 9)), ceja=1.5, triste=.75, parp=-.18, mirada=(0, 0), boca=(max(.75, labios(voz, t, -.35, .1, 1.5)[0]) if v < 1.15 else .8, .088, -.35), ma=(.36, -.42, 1.06 + w), mb=(-.36, -.42, 1.08 - w), gira=(-1.25, 0), girb=(-1.25, 0)); hasattr(m, 'suda') and m.suda(t * .8, 1.2)
            if go: go.location.z = z0 + .34 * math.sin(min(1, v / 1.1) * math.pi) ** .8; go.rotation_euler = (-.06 - .5 * q, .07 + .4 * q, 0)
            [espera(x, t, i, boca=(.3, .06, -.2), cab=(0, 0, -.3)) for i, x in enumerate(X)]
        return dict(r=r, act=m.todos() + sum([x.todos() for x in X], []), an=an, cam=cam)
    return f
s12 = grito(lambda: hugo((0, 0, 0), 0, 14), 'h', ((0, -2.6, 1.22), (0, -.2, 1.16), 58, (0, -.6, 1.2), 2.6), (('g2', 1, (.85, 1.1, 0)),))
s13 = grito(lambda: paco((0, 0, 0)), 'p', ((0, -2.6, 1.1), (0, -.2, 1.24), 54, (0, -.6, 1.2), 2.6), (('g4', 3, (-.9, 1.1, 0)),))
def s14(t0, t1):   # del susto se le escurre la uva
    r = fiesta((0, -.2, 1.15)); P = pura((0, 0, 0)); gafas_abajo(P); U = uvag(1.0)
    def an(t): v = t - t0; j = rebote(v, .06, .09, 16, 7); q = K(v, (.05, 0), (.14, 1)); P.pose(sube=max(0, j), incl=(-.08 * q, 0, 0), cab=(-.04 - .12 * q, 0, .0), ceja=1.5, triste=.4, parp=-.18, mirada=(0, K(v, (.14, 0), (.3, .35))), boca=(.95 - .45 * q, .07, -.2), ma=(.14, -.5, 1.05 + .03 * q), tipoa='puno' if v > .1 else 'relax', mb=(-.3, -.36, 1.0 + .1 * q), girb=(-1.1, 0)); u = max(0, v - .1); o = en(P, 0, (0, -.05, 0)) + Vector((-.045, -.015, .02)); U.location = o + Vector((-.12 * u, 0, 4.6 * u - 4.5 * u * u)) if u else o; U.rotation_euler = (u * 14, u * 9, 0)
    return dict(r=r, act=P.todos() + hijos(U), an=an, puntos=brillo(U), cam=((0, -2.35, 1.3), (0, 0, 1.2), 60, (0, -.35, 1.1), 3))
def s15(t0, t1):   # la uva rebota en la tarjeta de la mesa
    r = fiesta((0, -.7, .9), .9); servida(r, (.0, -.95, .0), ((-.34, -.72, 4), (.36, -.7, 3)), ((-.2, -.42), (.2, -.4))); U = uvag(1.0); X = [hugo((-.45, .25, 0), .3, 8), pura((.45, .3, 0), -.3)]; bpy.context.view_layer.update(); alto = max((o.matrix_world @ Vector(b)).z for o in r['near'] if o.data and any(m and 'tarjeta' in m.name or m and m.node_tree and any(getattr(n, 'image', None) and 'tarjeta' in n.image.filepath for n in m.node_tree.nodes) for m in o.data.materials) for b in o.bound_box); print('alto tarjeta', alto)
    def an(t):
        v = t - t0; h = alto + .056; g = 5.2
        if v < .5: d = .5 - v; U.location = (.02 * d, -.95, h + g * d * d)
        else: d = v - .5; U.location = (.06 * d, -.95 + .05 * d, h + 3.3 * d - g * d * d * .5)
        U.rotation_euler = (v * 11, v * 7, 0); z = ease(v / .5) if v < .5 else 1 - ease((v - .5) / .35)
        for i, m in enumerate(X): m.pose(incl=(.1, 0, 0), cab=(.25 * z - .15, 0, (.35, -.35)[i]), ceja=1.4, triste=.5, parp=-.15, mirada=((.25, -.25)[i], .35 - .7 * z), boca=(.5, .06, -.4), ma=(.3, -.32, 1.05), mb=(-.3, -.32, 1.05), gira=(-1.1, 0), girb=(-1.1, 0))
        X[0].suda(t)
    return dict(r=r, act=hijos(U) + X[0].todos() + X[1].todos(), an=an, puntos=brillo(U), cam=((0, -2.6, 1.02), (0, -.5, 1.0), 54, (0, -.9, .95), 3.4))
def s16(t0, t1):   # le cae a Nora: «¿y tú… por qué has gritado?»
    r = fiesta((0, -.2, 1.15)); N = nora((.12, -.05, 0)); U = uvag(1.0); H_ = hugo((-.62, .5, 0), .35, 10)
    def an(t):
        v = t - t0; b = .24; g = K(v, (.75, 0), (1.05, 1)); s_ = math.sin(v * 8); hy = -.03 * rebote(v, b, 1.2, 18, 7); N.pose(incl=(.04, .02 * s_, 0), cab=(K(v, (0, -.25), (b, .2), (.6, .2), (1.0, 0)), .04 * s_ + .08 * g, -.42 * g), ceja=K(v, (0, 1.2), (.75, 1.0), (1.05, .5)), cejag=.5 * g, triste=.5 * (1 - g), parp=K(v, (.7, -.08), (1.0, .28)), mirada=(-.3 * g, K(v, (0, .3), (b, -.35), (.7, -.35), (.95, 0))), boca=labios('n', t, -.1, .08, 1.15) if dice('n', t) else ((.35, .06, -.2) if v < .6 else (0, .05, -.3)), ma=(.09, -.44, .88 + hy), mb=(-.09, -.44, .88 + hy), gira=(-.15, .9), girb=(-.15, .9)); N.dia(t, 1)
        c = (en(N, 0, (0, -.05, 0)) + en(N, 1, (0, -.05, 0))) / 2 + Vector((0, -.01, .065)); d = max(0, b - v); U.location = c + Vector((0, 0, 6 * d * d + 1.6 * d)); U.rotation_euler = (d * 14, d * 9, 0); H_.suda(t * 1.4, 1.1); H_.pose(incl=(0, .01 * math.sin(v * 33), 0), cab=(0, .05, .35), ceja=1.2, triste=.7, parp=-.08, mirada=(K(v, (.9, .3), (1.1, .15)), K(v, (.7, -.1), (1.0, 0))), boca=(.25, .08, -.3) if v < 1 else (.35, .1, 1.0), ma=(.2, -.36, .98), mb=(-.2, -.36, .98), gira=(-.8, .8), girb=(-.8, .8))
    return dict(r=r, act=N.todos() + hijos(U) + H_.todos(), an=an, puntos=brillo(U), cam=((-.05, -2.7, 1.32), (-.03, 0, 1.12), 58, (.05, -.35, 1.15), 3.4))
def s17(t0, t1):   # «por… nada»
    r = fiesta((0, -.2, 1.15)); H_ = hugo((0, 0, 0), 0, 18); X = [invitado('g2', 1, (-.85, 1.2, 0))]
    def an(t): v = t - t0; s_ = math.sin(v * 34); H_.suda(t * 1.9, 1.35); H_.pose(incl=(-.03, .012 * s_, 0), cab=(-.03, .1 + .012 * s_, K(v, (0, .3), (.3, .1), (.9, -.1), (1.3, .05))), ceja=1.3, triste=.7, parp=K(v, (.0, -.08), (1.5, -.08), (1.55, .6), (1.63, -.08)), pinf=.3, mirada=(K(v, (0, .35), (.3, .3), (.5, -.3), (.8, -.3), (1.0, 0)), 0), boca=labios('h', t, .6, .095, 1.1) if dice('h', t) else (.4 + .03 * s_, .105, 1.25), ma=(.22, -.24, 1.28 + .012 * s_), gira=(-.8, .5), mb=(-.1, -.38, .9), girb=(-.6, 1.0)); espera(X[0], t, 0, cab=(0, 0, .3), boca=(0, .05, -.2))
    return dict(r=r, act=H_.todos() + X[0].todos(), an=an, cam=((.0, -2.15, 1.3), (.0, 0, 1.18), 60, (0, -.28, 1.25), 2))
def s18(t0, t1):   # silencio: todo el bar la mira
    r = fiesta((0, 0, 1.2), 1.4, x=(-2, 2), y=(-3, 2.2)); servida(r, platos=((.42, -.6, 1), (0, -.62, 1), (-.42, -.72, 1))); G_, L, mueve = sala(r); G_ = [m for m in G_]; N = nora((0, .1, 0)); U = uvag(1.0)
    def an(t):
        v = t - t0; mueve(t, .3)
        for i, m in enumerate(G_):
            p = m.root.location; ang = math.atan2(-(p.x - 0), 1.0 + abs(p.y) * .3); k = ease((v - .1 - .03 * (i % 5)) / .25); lado = -1 if p.x > 0 else 1; m.pose(sube=.0, incl=(.1 * k, lado * .1 * k, 0), cab=(.06 * k, lado * .06 * k, lado * .5 * k), ceja=1.2, triste=.3, parp=parpadeo(t, -.05, 3.1, i * .37), mirada=(lado * .3 * k, -.1), boca=(.28, .045, -.2) if i % 3 else (0, .05, -.2), ma=(.16, -.32, .9), mb=(-.16, -.32, .9), gira=(-.6, .8), girb=(-.6, .8))
        G_[0].suda(t * 1.2); q = K(v, (.3, 0), (1.3, 1)); N.pose(incl=(.02, 0, 0), cab=(-.05 * q, 0, K(v, (.4, 0), (.7, -.3), (1.1, .3), (1.5, 0))), ceja=1.3, triste=.8, parp=-.08, mirada=(K(v, (.4, 0), (.7, -.3), (1.1, .3), (1.5, 0)), 0), boca=(0, .045, -.5), ma=K(v, (.3, (.1, -.42, .95)), (1.3, (.12, -.44, 1.02))), mb=(-.24, -.3, .85), gira=(-.3, .3)); N.dia(t, .4); U.location = en(N, 0, (0, -.055, 0)) + Vector((-.03, -.01, .03))
    return dict(r=r, act=N.todos() + hijos(U) + sum([m.todos() for m in G_], []), an=an, andan=True, puntos=brillo(U), cam=((0, -4.5, 1.55), (.0, 0, 1.08), 48, (0, -.1, 1.15), 3.4))
def s19(t0, t1):   # «¿me la como… o no me la como? ¡Escribid A o B!»
    r = fiesta((0, -.2, 1.15)); H_ = hugo((-.54, .45, 0), .35, 10); P = pura((.53, .4, 0), -.35); N = nora((-.02, -.05, 0)); U = uvag(1.0)
    def an(t):
        v = t - t0; s_ = math.sin(v * 7); c = K(v, (.3, 0), (.75, 1), (1.35, 1), (1.75, 0), (3.0, 0), (3.3, -.4)); no = math.sin(v * 15) * (1 if 1.7 < v < 2.75 else 0); e = v > 3.4; N.pose(incl=(.03 + .06 * (v > 3.4) * ease((v - 3.4) / .2), .02 * s_, 0), cab=(-.03 - .05 * max(0, c), .05 * s_, .12 * no), ceja=1.2, triste=.9 if not e else .5, parp=parpadeo(t, -.05, 1.9, .5), pinf=.12, mirada=(0, 0) if v > .3 else (.1, -.3), boca=labios('n', t, -.2, .088, 1.25) if dice('n', t) else (0, .05, -.6), ma=tuple(Vector((.2, -.42, 1.0)).lerp(Vector((.12, -.49, 1.03)), max(0, c)) + Vector((.05 * max(0, -c), 0, 0))), gira=(-.3, .3), mb=K(v, (3.3, (-.25, -.3, .88)), (3.55, (-.3, -.42, 1.0)), (3.8, (-.28, -.44, .93)), (4.05, (-.3, -.42, 1.0)), (4.4, (-.26, -.34, .92))), tipob='indice', girb=(.5, 0)); N.dia(t, .8); U.location = en(N, 0, (0, -.055, 0)) + Vector((-.04, -.012, .03))
        H_.suda(t * 1.4, 1.1); H_.pose(incl=(.05, .012 * math.sin(v * 31), 0), cab=(.0, .06, .3), ceja=1.2, triste=.9, parp=parpadeo(t, -.08, 2.4), mirada=(.3, -.05), boca=(.3, .09, -.4), ma=(.07, -.38, .98), mb=(-.07, -.38, .98), gira=(-.5, 1.2), girb=(-.5, 1.2)); P.pose(incl=(.06, 0, 0), cab=(.02, -.06, -.3), ceja=.7, parp=K(v, (4.7, .15), (4.8, 1), (4.95, .15)), mirada=(K(v, (4.2, -.3), (4.4, .15)), 0), boca=(.15, .085, 1.2), ma=(.14, -.34, .9), mb=(-.14, -.34, .9), gira=(-.6, .8), girb=(-.6, .8))
    return dict(r=r, act=N.todos() + hijos(U) + H_.todos() + P.todos(), an=an, puntos=brillo(U), cam=((0, -3.15, 1.38), (.0, 0, 1.06), 58, (0, -.4, 1.15), 3.2))
TOMAS = dict(s01=(0, 2.25, s01), s02=(2.25, 3.95, s02), s03=(3.95, 4.95, s03), s04=(4.95, 7.55, s04), s05=(7.55, 9.0, s05), s06=(9.0, 11.0, s06), s07=(11.0, 13.1, s07), s08=(13.1, 15.7, s08), s09=(15.7, 17.35, s09), s10=(17.35, 19.95, s10), s11=(19.95, 21.25, s11), s12=(21.25, 22.45, s12), s13=(22.45, 23.65, s13), s14=(23.65, 24.3, s14), s15=(24.3, 25.35, s15), s16=(25.35, 28.7, s16), s17=(28.7, 30.5, s17), s18=(30.5, 32.4, s18), s19=(32.4, 38.6, s19))
if __name__ == '__main__': principal(TOMAS)
