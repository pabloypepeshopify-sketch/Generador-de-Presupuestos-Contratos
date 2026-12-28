"""«No te comas la última uva», parte 1. Tomas en Cycles por capas; el reparto y el atrezo valen para las partes 2 y 3.
  python uva12.py <toma> prueba t[,t…] | fijas | munecos | capas"""
import os, sys
os.environ.setdefault('HISTORIA', 'ultima_uva1'); os.environ.setdefault('CARPETA', os.environ.get('UVA12', '/tmp/claude-0/s/395794575478/scratchpad/uva12/'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comun as C; from abuelo import *; C.FPS_M = 15
GENTE.update(
 nora=dict(tono='clara', pelo='melena', cpelo=(.36, .075, .018), ropa=(.75, .42, .1), pantalon=(.75, .42, .1), pend=(.95, .75, .3), nariz=.78, iris=(.07, .25, .12), cej=.9, labios=(.62, .05, .06), zapato=(.5, .03, .04)),
 hugo=dict(tono='media', pelo='corto', cpelo=(.05, .024, .01), ropa=(.03, .055, .19), camisa=((.9, .9, .92), .17), pantalon=(.03, .055, .19), nariz=1.12, iris=(.1, .055, .02), cej=1.15, esc=1.03),
 pura=dict(tono='vieja', viejo=1, pelo='mono', cpelo=(.84, .82, .86), ropa=(.3, .075, .42), punto=True, pantalon=(.12, .05, .16), barriga=.03, gafas=(.55, .03, .06), pend=(.9, .88, .84), cejas=(.66, .64, .65), nariz=.95, cej=.75, esc=.9),
 paco=dict(tono='media', pelo='calvo', cpelo=(.05, .035, .025), ropa=(.86, .86, .88), pantalon=(.1, .1, .12), delantal=(.8, .8, .82), barriga=.055, bigote=(.05, .028, .015), nariz=1.25, cejas=(.05, .03, .02), cej=1.3),
 espia=dict(tono='media', pelo='corto', cpelo=(.01, .01, .012), ropa=(.012, .012, .016), camisa=((.85, .85, .88), .13), pantalon=(.012, .012, .016), nariz=1.0, cej=1.1))

# ---------------------------------------------------------------- reparto
def nora(loc=(0, 0, 0), a=0):
    mat('nora_ropa', (.8, .45, .12), .26, metal=.75, bump=1.0, esc=75, var=.2); mat('nora_manga', (.8, .45, .12), .26, metal=.75, bump=1.0, esc=75, var=.2); m = crea('nora', loc, a); md = mat('medias', (.018, .012, .02), .42, coat=.25, var=0); [(p.data.materials.clear(), p.data.materials.append(md)) for p in m.pi]; m.dia = diadema(m); return m
def diadema(m):
    """Diadema de fiesta con dos estrellas sobre muelles."""
    oro = mat('oro_d', (.95, .65, .2), .18, metal=1, var=0); tubos('dia', [([(math.sin(q) * .304, -.03, .045 + math.cos(q) * .305) for q in [-1.35 + 2.7 * i / 12 for i in range(13)]], .013, [1] * 13)], mat('dia_n', (.6, .02, .05), .3, coat=.6), m.cara); R_ = []
    for x in (1, -1):
        G = vacio('muelle', (x * .12, -.03, .325), m.cara); tubos('muelle', [([(math.cos(i * .9) * .016, math.sin(i * .9) * .016, .012 * i) for i in range(13)], .0045, [1] * 13)], oro, G); P = [(math.sin(k * math.pi / 5) * (.074 if k % 2 == 0 else .032), math.cos(k * math.pi / 5) * (.074 if k % 2 == 0 else .032)) for k in range(10)]; vs = [(a, y, .205 + b) for y in (-.012, .012) for a, b in P] + [(0, -.024, .205), (0, .024, .205)]; fs = [(20, (k + 1) % 10, k) for k in range(10)] + [(21, 10 + k, 10 + (k + 1) % 10) for k in range(10)] + [(k, (k + 1) % 10, 10 + (k + 1) % 10, 10 + k) for k in range(10)]
        me = bpy.data.meshes.new('estrella'); me.from_pydata(vs, [], fs); pon(nuevo('estrella', me), oro, G, False); R_.append((x, G))
    def mueve(t, f=1.0): [setattr(g, 'rotation_euler', (.16 * f * math.sin(t * 13 + x), x * .3 + .2 * f * math.sin(t * 11 + x * 1.3), 0)) for x, g in R_]
    mueve(0, .4); return mueve
def hugo(loc=(0, 0, 0), a=0, suda=0):
    m = crea('hugo', loc, a); pajarita(m, (.45, .01, .04)); m.suda = sudor(m, suda) if suda else (lambda t, f=1: None); return m
def sudor(m, n=9):
    """Goterones que resbalan por las sienes y los mofletes, y otros que salen disparados."""
    ml = mat('sudor', (.45, .75, 1), .04, coat=1, var=0, emi=.28); rg = random.Random(5); L = [((1 if i % 2 else -1) * rg.uniform(.185, .235), rg.random(), rg.uniform(.25, .45), pon(esfera((0, 0, 0), (.0135, .01, .02), 14), ml, m.cara)) for i in range(n)]; J = [((1 if i % 2 else -1), i / 8, rg.uniform(.7, 1.25), pon(esfera((0, 0, 0), (.016, .016, .021), 14), ml, m.cara)) for i in range(8)]
    def pone(t, f=1.0):
        for x, u0, ve, o in L:
            u = (u0 + t * ve) % 1; z = .16 - .36 * u ** 1.4; xx = x * (1 - .35 * max(0, u - .55)); p = m.sup(xx, z)
            if p: o.location = p[0] + p[1] * .004; e = min(1, u * 8) * min(1, (1 - u) * 8) * f * (.85 + .7 * u); o.scale = (max(.01, e),) * 3
        for x, u0, k, o in J: u = (u0 + t * 1.25) % 1; o.location = (x * (.27 + .26 * u * k), -.12 - .05 * u, .17 + .42 * u * k - .62 * u * u); e = min(1, u * 9) * (1 - .5 * u) * f * (1 if u < .92 else .01); o.scale = (max(.01, e),) * 3
    pone(0); return pone
def pura(loc=(0, 0, 0), a=0, gorr=True):
    m = crea('pura', loc, a); pe = mat('perla', (.92, .9, .85), .15, coat=1, var=0)
    for i in range(15):
        q = -1.9 + 3.8 * i / 14; p = m._st(.115 * math.sin(q), .455 - .05 * math.cos(q), .008)
        if p: o = pon(esfera((0, 0, 0), .0145, 14), pe, m.cuerpo); o.location = p
    if gorr: g = gorro(m, *SACA[3], giro=.3); g.location = (-.07, -.01, .262); g.rotation_euler = (.12, -.32, 0); g.scale = (.72,) * 3
    return m
def gafas_abajo(m, k=1.0): [setattr(o, 'location', (0, -.016 * k, -.052 * k)) for o in m.todos() if o.name.startswith(m.n + '_gafas')]
def paco(loc=(0, 0, 0), a=0):
    m = crea('paco', loc, a); bl = mat('gorro_ch', (.9, .9, .92), .8, bump=.25, esc=20, var=.02); G = vacio('gorro_ch', (0, .02, .2), m.cara); G.rotation_euler = (-.06, .07, 0); torno([(.262, 0), (.272, .01), (.268, .15), (.25, .17), (0, .17)], bl, padre=G, seg=44, n='gorro_ch'); pon(fundir([esfera((.13 * math.cos(q), .12 * math.sin(q), .25 + .012 * math.sin(q * 3)), .15, 18) for q in [i * math.tau / 7 for i in range(7)]] + [esfera((0, 0, .29), .17, 18)], .016, 3, 'gorro_ch'), bl, G); return m
def espia(loc, a=0): m = crea('espia', loc, a); m.sol = gafas_sol(m); return m
def espera(m, t, i=0, **k):   # estar de pie sin hacer nada en especial, pero vivo
    d = dict(incl=(0, .025 * math.sin(t * 1.7 + i), 0), cab=(0, .03 * math.sin(t * 2.1 + i), .08 * math.sin(t * .9 + i)), parp=parpadeo(t, .12, 2.6, i * .7), boca=(0, .07, .3)); d.update(k); m.pose(**d)
# ---------------------------------------------------------------- atrezo
def plato_uvas(loc=(0, 0, .682), esc=1.0, uvas=True):
    P = vacio('plato_u', loc); P.scale = (esc,) * 3; lo = mat('loza', (.9, .87, .82), .12, coat=.8, var=.02); torno([(0, .006), (.1, .006), (.15, .02), (.156, .024), (.15, .025), (.1, .013), (0, .013)], lo, padre=P, seg=56, n='plato_u'); tubos('filo', [([(math.cos(q) * .1525, math.sin(q) * .1525, .0255) for q in [i * math.tau / 20 for i in range(21)]], .0022, [1] * 21)], mat('oro', (.9, .62, .2), .2, metal=1), P)
    if not uvas: return P
    v = mat('uva', (.36, .52, .09), .2, coat=.7, sss=.35, var=.12); ra = mat('rabo', (.2, .11, .03), .8); g = mat('uva_g', (.5, .74, .1), .06, coat=1, sss=.4, var=.04, emi=.12)
    for i in range(11): q = i * math.tau / 11; o = pon(esfera((0, 0, 0), (.0265, .0265, .031), 20), v, P); o.location = (math.cos(q) * .096, math.sin(q) * .096, .04); o.rotation_euler = (i * 1.1, i * .7, 0)
    G = vacio('grande', (0, 0, .058), P); pon(esfera((0, 0, 0), (.052, .052, .056), 40), g, G); tubos('rabo', [([(0, 0, .052), (.006, 0, .068), (.018, 0, .078)], .0045, [1.3, .9, 1.1])], ra, G); return P
def cajita(esc=1.0):
    P = vacio('cajita'); P.scale = (esc,) * 3; te = tela('terciopelo', (.07, .012, .16)); caja((0, 0, .021), (.085, .085, .04), te, .012, 'cajita', padre=P); caja((0, 0, .062), (.085, .085, .036), te, .015, 'cajita', padre=P); caja((0, 0, .0425), (.0875, .0875, .005), mat('oro', (.9, .62, .2), .2, metal=1), .002, 'cajita', padre=P); caja((0, -.0445, .0425), (.016, .008, .014), mat('oro', (.9, .62, .2), .2, metal=1), .003, 'cajita', padre=P); return P
def hoja(L=.3, w=.075, cae=.5, m=None):
    """Hoja con nervio, pliegue y caída: nace en el origen y crece hacia +Y."""
    n, k = 12, 4; vs = []
    for i in range(n + 1):
        u = i / n; an = w * math.sin(math.pi * min(1, u ** .75)) ** .8 * (1 - .25 * u); a = cae * u * 1.3; y = L * u * math.cos(a * .6); z = -L * u * u * math.sin(cae) * .8
        for j in range(-k, k + 1): q = j / k; vs.append((q * an, y, z + abs(q) * an * .42 + .006 * math.sin(u * 22 + j) * abs(q)))
    f = [(i * 9 + j, i * 9 + j + 1, i * 9 + j + 10, i * 9 + j + 9) for i in range(n) for j in range(8)]; me = bpy.data.meshes.new('hoja'); me.from_pydata(vs, [], f); o = pon(nuevo('hoja', me), m or mat('hoja', (.03, .2, .055), .3, coat=.5, bump=.3, esc=30, var=.16, sss=.1)); s_ = o.modifiers.new('g', 'SOLIDIFY'); s_.thickness = .003; return o
def planta(loc, n=26, r=.24, z0=.55, z1=1.5, semilla=3, hueco=None):
    """Maceta con tallos y hojas grandes; hueco=(x, z, radio) deja sitio a una cara que asoma."""
    P = vacio('planta', loc); rg = random.Random(semilla); torno([(0, 0), (.17, 0), (.22, .4), (.235, .42), (.235, .46), (.21, .46), (.2, .42), (0, .42)], mat('maceta', (.55, .16, .06), .45, bump=.3, coat=.3), padre=P, seg=44); T_ = []
    for i in range(n):
        a = rg.uniform(0, math.tau); z = z0 + (z1 - z0) * i / n; q = Vector((math.cos(a) * r * rg.uniform(.3, .9), math.sin(a) * r * .6, z)); d = Vector((math.cos(a), math.sin(a) * .7, 0))
        if hueco and abs(q.x + d.x * .15 - hueco[0]) < hueco[2] and abs(z - hueco[1]) < hueco[2] * 1.15: s_ = 1 if q.x > hueco[0] else -1; q.x = hueco[0] + s_ * (hueco[2] + .03); d = Vector((s_, rg.uniform(-.5, .1), 0)); a = math.atan2(d.y, d.x)
        o = hoja(rg.uniform(.26, .4), rg.uniform(.075, .11), rg.uniform(.3, .9)); o.parent = P; o.location = q; o.rotation_euler = (rg.uniform(.15, .75), rg.uniform(-.3, .3), a - math.pi / 2); T_.append(([(rg.uniform(-.05, .05), 0, .42), (q.x * (1.05 if hueco else .5), q.y * .5, (z + .42) / (2.4 if hueco else 2)), tuple(q)], .009, [1.4, 1, .7])); o['a0'] = tuple(o.rotation_euler)
    tubos('tallos', T_, mat('tallo', (.1, .22, .05), .5), P); return P
def mece(P, t, f=1.0):
    for i, o in enumerate(x for x in P.children if x.name.startswith('hoja')): a = o['a0']; o.rotation_euler = (a[0] + .1 * f * math.sin(t * 15 + i), a[1] + .08 * f * math.sin(t * 13 + i * 2), a[2])
def de(m, p): bpy.context.view_layer.update(); return m.root.matrix_world.inverted() @ Vector(p)   # punto del mundo → coordenadas del muñeco
def mano(m, i): bpy.context.view_layer.update(); return next(o for o in m.manos[i].values() if not o.hide_render).matrix_world
def congela(ms):   # personajes quietos: su boca pasa a ser una pieza más de la capa fija
    for m in ms:
        for o in m.boca: o.name = 'quieta'
    return sum([m.todos() for m in ms], [])
def gotas(n=16, c=(0, 0, 0), semilla=1):
    rg = random.Random(semilla); G = vacio('gotas', c); o = [pon(esfera((rg.gauss(0, .07), rg.gauss(0, .05), rg.uniform(0, .26)), rg.uniform(.006, .017), 12), mat('gota_c', (1, .72, .22), .05, coat=1, emi=.5, var=0), G) for _ in range(n)]; return G

# ================================================================ TOMAS
def mesa_nochevieja(r, tar=(.3, -.98, .3), platos=((0, -.62), (-.4, -.72), (.4, -.6))):
    """Mesa grande con platos de uvas, copas y la tarjeta."""
    N = hijos(mesa(0, -.75, r=.62)); U = [plato_uvas((x, y, .682), .92) for x, y in platos]; [N.extend(hijos(u)) for u in U]
    for x, y in ((-.2, -.5), (.2, -.42)): c = copa(); c.location = (x, y, .682); N += hijos(c)
    if tar: N += hijos(tarjeta(tar[0], tar[1], .68, tar[2], tex=T + 'tarjeta.png'))
    r['near'] += N; return U
def s01(t0, t1):   # el grito
    r = fiesta(x=(-2, 2), y=(-3, 1.2)); mesa_nochevieja(r); N = nora((0, .1, 0)); H_ = hugo((-.7, .3, 0), .3); P = pura((.68, .2, 0), -.3); E = espia((-1.15, 1.15, 0), .5); X = [invitado('g2', 1, (.35, 1.05, 0)), invitado('g3', 2, (1.15, 1.1, 0))]; m = movil(T + 'msg1_6.png', 'mov1')
    def an(t):
        v = t - t0; j = K(v, (0, .1), (.14, .22), (.4, 0), (1.6, 0)); s_ = math.sin(v * 31) * math.exp(-v * 1.2); N.pose(sube=j, squash=rebote(v, .4, .1, 16, 8), incl=(-.08, .03 * s_, 0), cab=(-.1, .05 * s_, .03 * math.sin(v * 9)), ceja=1.35, parp=-.12, mirada=(K(v, (.2, .15), (.7, 0)), 0), boca=(max(.55, labios('n', max(t, .1), -.05, .095, 1.4)[0]) if v < 1.42 else .3, .095, -.15), ma=(.3 + .01 * s_, -.42, 1.13), gira=(-.9, 0), mb=(-.3, -.3, 1.06 + .03 * s_), girb=(-1.2, 0), triste=.35); N.dia(t, 1.8); h = mano(N, 0) @ Vector((0, -.05, 0)); m.location = h + Vector((.02, -.05, .07)); m.rotation_euler = (1.42, .05 * s_, .06)
        jh = K(v, (.04, 0), (.2, .13), (.42, 0)); H_.pose(sube=jh, incl=(-.14, -.05, 0), cab=(-.05, 0, K(v, (.1, 0), (.4, .25))), ceja=1.3, parp=-.08, mirada=(.2, 0), boca=(K(v, (0, .2), (.2, .8), (.9, .35)), .075, -.4), ma=(.3, -.25, 1.12), mb=(-.34, -.2, 1.15), gira=(-1.2, 0), girb=(-1.2, 0)); P.pose(sent=1, cab=(.05, 0, K(v, (.35, 0), (.7, -.3))), ceja=K(v, (.3, .1), (.7, .4)), parp=.22, mirada=(K(v, (.3, 0), (.6, -.25)), 0), boca=(.12 + .1 * abs(math.sin(v * 9)), .05, .1), ma=(.2, -.34, .78), mb=(-.18, -.32, .78)); espera(E, t); [baila(q, t, i) for i, q in enumerate(X)]
    return dict(r=r, act=N.todos() + H_.todos() + P.todos() + hijos(m) + E.todos() + sum([q.todos() for q in X], []), an=an, cam=((.02, -4.0, 1.4), (.0, 0, 1.1), 55, (0, -.1, 1.2), 2.4))
def telefono(k, pos=(-.04, -.85, 1.0), giro=(1.42, 0, .05)):
    m = movil(T + 'msg%d_0.png' % k, 'movm'); m.location = pos; m.rotation_euler = giro; D = crea('nora', (3, 9, 0)); [setattr(o, 'hide_render', True) for o in D.todos()]; H = nuevo('mano_sosten', D.manos[0]['relax'].data.copy()); pon(H, D.sk); H.scale = (1.1, 1.1, 1.1); p = Vector(pos); H.location = p + Vector((-.09, .06, -.07)); H.rotation_euler = MANO_I; B2 = tubos('br2', [([tuple(p + Vector(q)) for q in ((-.11, .06, -.075), (-.26, .02, -.16), (-.5, -.1, -.3))], .06, [.85, 1, 1.05])], mat('nora_manga', (.8, .45, .12), .26, metal=.75, bump=1.0, esc=75, var=.2), None, 5)
    return m, hijos(m) + [H, B2]
def teclea(m, mo, t, v, tapa=1.6):
    """El cocinero escribe a escondidas y, cuando toca, guarda el móvil y silba."""
    q = K(v, (tapa, 0), (tapa + .22, 1)); m.pose(incl=(.06 * (1 - q), 0, 0), cab=(.3 * (1 - q) - .08 * q, .08 * math.sin(v * 5) * q, -.35 * q), ceja=.2 + .9 * q, parp=.2 * (1 - q), mirada=(-.35 * q, -.3 * (1 - q) + .2 * q), boca=(.35 * q, .035, 0) if q > .5 else (0, .06, .5), ma=K(v, (tapa, (.12, -.36, .84)), (tapa + .22, (.2, .02, .6))), mb=K(v, (tapa, (-.1, -.36, .82)), (tapa + .22, (-.28, -.1, .6))), tipoa='indice'); h = mano(m, 1) @ Vector((0, -.05, 0)); mo.location = h + Vector((.06, -.05, .05)); mo.rotation_euler = (.9, 0, 0)
def cu_movil(k, extra=None, tapa=1.6, coc=(.42, 2.35, .34), **kk):
    def f(t0, t1):
        r = fiesta((0, -.7, 1.0), .8); foco('fondo', (.2, .6, 2.3), (.45, 2.3, 1.4), 60, (1, .8, .6)); m, L = telefono(k, **kk); r['near'] += L + [o for o in bpy.data.objects if o.name.split('.')[0] in ('frente', 'tapa')]; W = paco(coc, .0); mo = movil(T + 'msg%d_0.png' % k, 'mov_paco'); mo.scale = (1.3,) * 3; ex = extra() if extra else None
        def an(t):
            teclea(W, mo, t, t - t0, tapa)
            if ex: ex[1](t, t - t0)
        return dict(r=r, act=W.todos() + hijos(mo) + (ex[0] if ex else []), an=an, pantalla=m, cam=((0, -1.62, 1.0), (0, -.85, 1.035), 60, (0, -.85, 1.0), 9))
    return f
s02 = cu_movil(1)
def asoma():
    H_ = hugo((.8, .6, .2), -.1, 10)
    def an(t, v): x = K(v, (1.35, 1.15), (1.95, .37)); H_.root.location = (x, .6, .2); H_.suda(t); H_.pose(incl=(.05, -.18, 0), cab=(.05, K(v, (1.4, -.3), (2.2, -.1)), .05), ceja=.7, triste=.3, parp=-.02, mirada=(K(v, (2.2, -.25), (2.45, 0)), K(v, (2.2, -.3), (2.45, 0))), boca=(.5, .1, 1.1), ma=(.24, -.1, .5), mb=(-.24, -.1, .5))
    return H_.todos(), an
s05 = cu_movil(2, asoma, 9, (.1, 2.35, -3))
def s03(t0, t1):   # yo solo he tocado aquí
    r = fiesta((0, -.5, 1.1)); mesa_nochevieja(r, None, ((-.36, -.66),)); r['near'] += hijos(tarjeta(.17, -.93, .68, .06, tex=T + 'tarjeta.png')); N = nora((-.15, .02, 0)); m = movil(T + 'msg1_6.png', 'mov1'); X = [invitado('g3', 2, (.95, 1.0, 0)), invitado('g2', 1, (-1.0, 1.1, 0))]
    def an(t):
        v = t - t0; q = K(v, (0, 0), (.55, .25), (.92, 1), (1.15, .82), (1.35, 1), (1.7, .55), (2.2, .4)); s_ = math.sin(v * 13); p = (.38 - .06 * q, -.32 - .3 * q, 1.12 - .09 * q); N.pose(incl=(.02 + .16 * q, .04 * s_, 0), cab=(.02 + .1 * q, .06 * s_, -.1 + .12 * math.sin(v * 5)), ceja=1.0, triste=.5, parp=parpadeo(t, -.02, 1.7), mirada=(.12 * q, -.2 * q), boca=labios('n', t, -.05, .085, 1.25), ma=p, gira=(-.35, 0), mb=(-.38, -.2, 1.08 + .03 * s_), girb=(-1.2, 0)); N.dia(t, 1); h = mano(N, 0) @ Vector((0, -.06, 0)); m.location = h + Vector((-.02, -.06, .02 - .02 * q)); m.rotation_euler = (1.3, 0, .1); [baila(x, t, i) for i, x in enumerate(X)]
    return dict(r=r, act=N.todos() + hijos(m) + sum([x.todos() for x in X], []), an=an, punto=lambda: (.17, -.93, .86), cam=((.06, -3.0, 1.32), (.05, 0, 1.05), 57, (0, -.35, 1.1), 2.2))
def s04(t0, t1):   # será publicidad, hija
    r = fiesta((0, -.2, 1.05)); mesa_nochevieja(r, (-.34, -.8, .25), ((.1, -.62),)); mo = movil(T + 'carta0.png', 'mov_y'); mo.location = (.36, -.62, .69); mo.rotation_euler = (math.pi, 0, .3); r['near'] += hijos(mo); P = pura((0, .02, 0)); gafas_abajo(P); E = espia((-.72, 1.15, 0), .3); X = [invitado('g5', 4, (.8, 1.1, 0))]
    def an(t): v = t - t0; P.pose(sent=1, incl=(.05, .02 * math.sin(v * 5), 0), cab=(K(v, (0, .02), (.4, .15), (1.9, .12)), .04 * math.sin(v * 4), K(v, (0, -.3), (.35, .03))), ceja=K(v, (0, .1), (.4, 1.0), (1.4, .9)), parp=parpadeo(t, .26, 1.8, .2), mirada=(0, .14), boca=labios('y', t, .1, .068, 1.1), ma=K(v, (.2, (.22, -.34, .78)), (.6, (.38, -.24, 1.02)), (1.1, (.36, -.24, .98)), (1.7, (.22, -.34, .78))), gira=(-.6, 1.0) if v < 1.5 else (0, 0), mb=(-.2, -.34, .78)); espera(E, t); [baila(x, t, i) for i, x in enumerate(X)]
    return dict(r=r, act=P.todos() + E.todos() + sum([x.todos() for x in X], []), an=an, cam=((0, -2.55, 1.22), (0, 0, 1.07), 60, (0, -.3, 1.1), 1.8))
def s06(t0, t1):   # ¿todo bien, cariño?
    r = fiesta((0, -.2, 1.15)); H_ = hugo((0, 0, 0), 0, 16); X = [invitado('g2', 1, (-.85, 1.2, 0)), invitado('g4', 3, (.9, 1.15, 0))]
    def an(t): v = t - t0; s_ = math.sin(v * 34); k = K(v, (1.3, 0), (1.45, 1)); H_.suda(t * 1.6, 1.15); H_.pose(incl=(.08, .012 * s_, 0), cab=(.0, .14 + .012 * s_, .06), ceja=.9, triste=.55, parp=K(v, (0, -.05), (1.25, -.05), (1.3, .55), (1.38, -.05), (1.45, .5), (1.55, -.05)), pinf=.35, mirada=(.02 * s_, 0), boca=labios('h', t, 1.0, .1, 1.1) if dice('h', t) else (.42 + .03 * s_, .105, 1.15), ma=(.1, -.36, .86), mb=(-.08, -.36, .84), gira=(-.6, 1.2), girb=(-.6, 1.2)); [baila(x, t, i) for i, x in enumerate(X)]
    return dict(r=r, act=H_.todos() + sum([x.todos() for x in X], []), an=an, cam=((.03, -2.15, 1.3), (.03, 0, 1.2), 62, (0, -.28, 1.25), 1.7))
def s07(t0, t1):   # sonrisa falsa y móvil a la espalda
    r = fiesta((0, -.2, 1.15)); N = nora(); m = movil(T + 'msg2_7.png', 'mov2'); E = espia((.85, 1.2, 0), -.4)
    def an(t): v = t - t0; q = K(v, (.05, 0), (.3, 1)); s_ = math.sin(v * 22); N.pose(incl=(-.04, .03 * math.sin(v * 9), 0), cab=(K(v, (0, 0), (.35, .1), (.5, -.03), (.65, .1), (.8, -.03)), .05, .05), ceja=1.2, triste=.4, parp=-.08, mirada=(-.2, 0), boca=(.45, .1, 1.0 + .05 * s_), ma=K(v, (.05, (.22, -.42, 1.05)), (.2, (.42, -.12, .8)), (.35, (.2, .22, .66))), gira=(-.9 + .9 * q, 0), mb=(-.3, -.24, 1.12 + .02 * s_), girb=(-1.2, 0)); N.dia(t, 1.4); h = mano(N, 0) @ Vector((0, -.05, 0)); m.location = h + Vector((0, -.05 + .1 * q, .05)); m.rotation_euler = (1.4, 0, q * 1.5); espera(E, t)
    return dict(r=r, act=N.todos() + hijos(m) + E.todos(), an=an, cam=((0, -2.65, 1.3), (0, 0, 1.13), 60, (0, -.25, 1.2), 1.8))
def al_telefono(H_, m, t, v, **k):
    s_ = math.sin(v * 9); d = dict(incl=(.06, .03 * s_, 0), cab=(.05, .1, K(v, (0, -.35), (.5, .3), (.9, .1), (1.6, -.2), (2.3, .15))), ceja=.6, triste=.35, parp=parpadeo(t, .05, 1.4), mirada=(K(v, (0, -.3), (.6, .3), (1.5, -.25), (2.2, .1)), 0), boca=labios('h', t, .0, .075, 1.1), ma=(.33, -.1, 1.17), tipoa='puno', gira=(-1.0, .3), mb=(-.2, -.38, 1.0), girb=(-1.0, -.4)); d.update(k); H_.pose(**d); h = mano(H_, 0) @ Vector((0, -.05, 0)); m.location = h + Vector((-.015, -.02, .04)); m.rotation_euler = (1.2, 0, 1.75)
def s08(t0, t1):   # Nora espía detrás de la planta
    r = fiesta((0, -.3, 1.15), 1.1, x=(-2, 2), y=(-3, 2)); H_ = hugo((-.27, -.3, 0), .1, 8); m = movil(T + 'carta0.png', 'mov_h'); N = nora((.5, .62, 0), -.35); Q = planta((.5, .32, 0), 30, .32, .5, 1.45, 4, (-.03, 1.17, .25)); L = [baila(x, 1.0 + i, i) or x for i, x in enumerate([invitado('g3', 2, (-1.15, 1.5, 0))])]
    def an(t): v = t - t0; H_.suda(t); al_telefono(H_, m, t, v); z = K(v, (.25, -.62), (.75, .02), (1.4, 0)); mece(Q, t, K(v, (.2, .2), (.5, 1.6), (1.0, .2))); N.pose(sube=z, incl=(.06, 0, 0), cab=(.02, K(v, (.8, 0), (1.3, .16)), 0), ceja=.9, parp=-.06, mirada=(-.3, .02), boca=(K(v, (1.2, 0), (1.5, .5)), .055, -.2), ma=(.27, -.3, 1.12 + z), mb=(-.25, -.3, 1.08 + z), tipoa='puno', tipob='puno'); N.dia(t, 1.2)
    return dict(r=r, act=H_.todos() + hijos(m) + N.todos() + hijos(Q), an=an, tapan=('suelo',), cam=((.1, -4.15, 1.32), (.1, 0, 1.05), 56, (-.1, -.2, 1.15), 4))
def s09(t0, t1):   # ¡y se acabó! ¡Delante de su abuela!
    r = fiesta((0, -.2, 1.15)); H_ = hugo((0, 0, 0), .05, 12); m = movil(T + 'carta0.png', 'mov_h')
    def an(t): v = t - t0; H_.suda(t); g = K(v, (0, 0), (.25, 1), (.75, 1), (1.0, .4)); al_telefono(H_, m, t, v, cab=(.0, .1, K(v, (0, .1), (.8, .05), (1.0, -.3), (1.5, .2), (2.2, 0))), ceja=K(v, (0, .2), (.9, 1.0)), cejag=.5 * g, triste=.2, parp=-.03, mirada=(K(v, (.8, 0), (1.0, -.3), (1.5, .3), (2.0, 0)), 0), boca=labios('h', t, .5, .088, 1.25), mb=K(v, (0, (-.2, -.38, 1.12)), (.2, (-.2, -.4, .98)), (.8, (-.2, -.4, .98)), (1.05, (-.33, -.3, 1.1)), (2.2, (-.33, -.3, 1.12))), tipob='puno' if v < .9 else 'indice', girb=(-.9, 0) if v < .9 else (-1.2, 0))
    return dict(r=r, act=H_.todos() + hijos(m), an=an, cam=((0, -2.25, 1.32), (.02, 0, 1.18), 60, (0, -.28, 1.25), 1.7))
def s10(t0, t1):   # Nora, entre las hojas
    r = fiesta((0, -.3, 1.15)); N = nora((0, .1, 0)); Q = planta((0, -.22, -.05), 40, .34, .6, 1.55, 9, (0, 1.22, .27))
    def an(t): v = t - t0; mece(Q, t, 1.2); N.pose(sube=-.02 + .01 * math.sin(v * 30), cab=(-.03, .02 * math.sin(v * 28), 0), ceja=1.4, triste=.6, parp=-.14, mirada=(K(v, (.2, -.25), (.45, 0)), 0), boca=(K(v, (0, .3), (.25, .9)), .075, -.4), ma=(.27, -.34, 1.02), mb=(-.27, -.34, 1.0), tipoa='puno', tipob='puno'); N.dia(t, 2)
    return dict(r=r, act=N.todos() + hijos(Q), an=an, cam=((0, -2.1, 1.25), (0, 0, 1.2), 58, (0, -.2, 1.22), 2.6))
s11 = cu_movil(3, None, 1.75)
def s12(t0, t1):   # ay, madre
    r = fiesta((0, -.2, 1.15)); N = nora(); W = paco((.62, 1.0, 0), -.2); P = pura((-.7, .75, 0), .3)
    def an(t): v = t - t0; s_ = math.sin(v * 26); N.pose(incl=(-.03, 0, 0), cab=(K(v, (0, .12), (.25, -.02)), .015 * s_, 0), triste=1, ceja=1.1, parp=-.1, pinf=.2, mirada=(0, K(v, (0, -.3), (.25, 0))), boca=labios('n', t, -.5, .075, 1.1), ma=(.31, -.2, .98), mb=(-.31, -.2, .98), gira=(-.9, .5), girb=(-.9, .5)); N.dia(t, .8); espera(W, t, 1, cab=(-.05, 0, .5), mirada=(.3, .2), boca=(.3, .035, 0), ma=(.2, .15, .62), mb=(-.2, .15, .62)); espera(P, t, 2, cab=(.05, 0, .1), boca=(.1 + .1 * abs(math.sin(v * 8)), .05, .1), ma=(.2, -.3, .85), mb=(-.2, -.3, .85))
    return dict(r=r, act=N.todos() + W.todos() + P.todos(), an=an, cam=((0, -2.2, 1.3), (0, 0, 1.18), 60, (0, -.28, 1.22), 1.9))
def s13(t0, t1):   # se le cae algo del bolsillo
    r = fiesta((0, -.3, .5), .9); r['near'] += hijos(mesa(.75, .55)); H_ = hugo((0, 0, 0), .0); B = cajita(1.35); Y = pura((-.95, .95, 0), .4)
    def an(t):
        v = t - t0; x = K(v, (0, -.36), (.3, -.02)); an_ = v < .28; andar(H_, t, x, 0, .6 * (1 - ease((v - .2) / .12)), 16, paso=t * 16 if an_ else 0, ma=(.28, -.1, .5), mb=(-.28, -.1, .5)); espera(Y, t)
        if not an_: H_.root.location.z = 0; H_.root.rotation_euler = (0, 0, 0)   # parado: los pies, en el suelo
        u = v - .16; z = .62 - 4.6 * u * u if u < .36 else .3 * max(0, 1 - ((u - .5) / .14) ** 2) * .32 if u < .64 else .3 * max(0, 1 - ((u - .72) / .08) ** 2) * .1 if u < .8 else 0; bx = K(v, (.16, -.25), (.52, .1), (.95, .2)); B.location = (bx, -.2 - .16 * ease(u / .8), max(0, z)); B.rotation_euler = ((u * 9, u * 7, u * 4) if 0 < u < .36 else (0, 0, .5 + K(v, (.5, 0), (.95, .5)))); B.scale = ((1.35 if u > 0 else .01),) * 3
        q = K(v, (.8, 0), (.98, 1), (1.03, 1), (1.15, 1)); f = H_.za[0]
        if q > 0: X0 = Vector(f.location); X1 = Vector((.2, -.27, .098)); p = X0.lerp(X1, q) + Vector((0, 0, .1 * math.sin(q * math.pi))); f.location = p; f.rotation_euler = (0, 0, 0); bz = H_.pi[0].data.splines[0].bezier_points; bz[2].co = p + Vector((0, 0, .07)); bz[1].co = (bz[0].co + bz[2].co) / 2 + Vector((.02, -.09, 0))
    return dict(r=r, act=H_.todos() + hijos(B) + Y.todos(), an=an, nitido=True, tm=t0 + 1.12, sueltos=[B, H_.root], sombras=lambda: [((B.location.x, B.location.y, 0), .085, B.location.z)] + [((w.x, w.y - .05, 0), .085, max(0, w.z) * 2) for w in (z.matrix_world.translation for z in H_.za)], cam=((.05, -2.2, .3), (.05, 0, .2), 62, (.08, -.3, .1), 2.6))
def s14(t0, t1):   # ¿qué es eso?
    r = fiesta((0, -.2, 1.15)); N = nora((-.05, 0, 0)); E = espia((.8, 1.15, 0), -.3)
    def an(t): v = t - t0; N.pose(incl=(.12, -.05, 0), cab=(.16, .1, .1), ceja=.6, cejag=.35, parp=K(v, (0, .05), (.4, .3)), mirada=(.1, -.35), boca=labios('n', t, -.2, .075, 1.15), ma=K(v, (0, (.25, -.25, .9)), (.18, (.3, -.5, .86))), tipoa='indice', gira=(.5, 0), mb=(-.32, -.02, .72)); N.dia(t, 1); espera(E, t)
    return dict(r=r, act=N.todos() + E.todos(), an=an, cam=((.05, -2.7, 1.2), (.02, 0, 1.08), 60, (0, -.3, 1.15), 1.9))
def s15(t0, t1):   # ¡nada! ¡una croqueta!
    r = fiesta((0, -.2, 1.15)); H_ = hugo((0, 0, 0), 0, 14); X = [invitado('g5', 1, (-.85, 1.1, 0)), invitado('g3', 5, (.85, 1.2, 0))]
    def an(t): v = t - t0; s_ = math.sin(v * 17); q = K(v, (.45, 0), (.7, 1)); H_.suda(t * 1.5, 1.1); H_.pose(sube=rebote(v, .08, .06, 14, 5), incl=(-.02, .05 * s_ * (1 - q), 0), cab=(-.04, .09 * s_ * (1 - q) + .1 * q, .12 * math.sin(v * 11) * (1 - q)), ceja=1.3, triste=.3 + .3 * q, parp=-.08, mirada=(.1 * s_, 0), boca=labios('h', t, .5, .092, 1.35) if dice('h', t) else (.45, .1, 1.1), ma=K(v, (0, (.4, -.3, 1.05)), (.45, (.4, -.3, 1.05)), (.7, (.13, -.42, 1.0))), mb=K(v, (0, (-.4, -.3, 1.05)), (.45, (-.4, -.3, 1.05)), (.7, (-.13, -.42, 1.0))), gira=(-1.1, .9 * q), girb=(-1.1, .9 * q)); [baila(x, t, i) for i, x in enumerate(X)]
    return dict(r=r, act=H_.todos() + sum([x.todos() for x in X], []), an=an, cam=((0, -2.6, 1.28), (0, 0, 1.13), 60, (0, -.28, 1.2), 1.8))
def s16(t0, t1):   # la grande, para el final
    r = fiesta((0, -.5, 1.05)); r['near'] += hijos(mesa(0, -.75, r=.62)); r['near'] += hijos(tarjeta(-.36, -.62, .68, .25, tex=T + 'tarjeta.png')); H_ = hugo((0, .0, 0), 0, 12); U = plato_uvas(esc=1.15)
    def an(t):
        v = t - t0; y = K(v, (.25, -.6), (1.35, -.98), (1.45, -.98)); U.location = (.05, y, .682); H_.suda(t * 1.3); w = mundo(H_, (.05, max(-.72, y + .335), .735)); H_.pose(sent=1, incl=(K(v, (.2, .1), (1.3, .34)), 0, 0), cab=(K(v, (.2, -.02), (1.3, -.26)), K(v, (1.3, 0), (1.9, .12)), 0), ceja=K(v, (0, .5), (1.5, 1.0)), triste=.35, parp=parpadeo(t, .0, 1.6), mirada=(K(v, (.0, .1), (1.3, .1), (1.5, 0)), K(v, (0, -.3), (1.25, -.3), (1.45, .05))), boca=labios('h', t, .6, .088, 1.1) if dice('h', t) else (.3, .1, 1.1), ma=w, tipoa='indice', gira=(.15, 0), mb=(-.26, -.36, .77))
    return dict(r=r, act=H_.todos() + hijos(U), an=an, tm=t0 + .25, sueltos=[U], sombras=lambda: [((U.location.x, U.location.y, .683), .2, 0)], puntos=lambda: [U.matrix_world @ Vector((-.018, -.03, .1))], cam=((.03, -2.55, 1.32), (.03, -.35, .98), 58, (.03, -.6, .95), 3.6))
def s17(t0, t1):   # cara a cara con la uva
    r = fiesta((0, -.3, .95)); r['near'] += hijos(mesa(0, -.75, r=.62)); U = plato_uvas((0, -.72, .682), 1.2); r['near'] += hijos(U); N = nora((0, .1, 0))
    def an(t): v = t - t0; N.pose(sube=-.27, incl=(.1, 0, 0), cab=(-.1, K(v, (0, -.08), (.8, .1)), 0), ceja=.8, triste=.5, parp=-.08, mirada=(0, K(v, (0, -.2), (.55, -.2), (.7, .0))), boca=(0, K(v, (0, .06), (.4, .035), (.6, .06)), -.4), ma=(.3, -.32, .74), mb=(-.3, -.32, .74)); N.dia(t, .7)
    return dict(r=r, act=N.todos(), an=an, puntos=lambda: [U.matrix_world @ Vector((-.018, -.03, .1))], cam=((0, -2.3, .98), (0, 0, .93), 60, (0, -.35, .95), 5))
GENTIO = [('g2', -.98, 1.0), ('g1', .52, 1.15), ('g3', -.38, 1.25), ('g4', 1.12, .95), ('g5', -1.5, 1.5), ('camar', 1.55, 1.5), ('yaya', .1, 1.75), ('g4', -.85, 1.85), ('g2', .82, 1.95)]
def sala(r):
    H_ = hugo((-.78, .12, 0), .15, 8); P = pura((.76, .1, 0), -.12); W = paco((1.02, 1.62, 0)); E = espia((-1.35, .85, 0), .25); X = [invitado(n, i + 1, (x, y, 0)) for i, (n, x, y) in enumerate(GENTIO) if n != 'camar']; cs = [copa() for _ in range(5)]
    def an(t, v):
        f = v * 2.6 * math.pi; H_.suda(t); b = abs(math.sin(f)); q = ease(v / .22); H_.pose(sube=.05 * b, incl=(-.03, 0, 0), cab=(-.05, .05 * math.sin(f), .25), ceja=1.2, triste=.4, parp=-.05, mirada=(.2, 0), boca=labios('t', t, .4, .09, 1.25) if dice('t', t) else (.4, .1, 1.0), ma=(.36, -.16, .8 + .5 * q), mb=(-.36, -.16, .8 + .48 * q), gira=(-1.1, 0), girb=(-1.1, 0)); P.pose(sube=.03 * b, cab=(-.05, .05 * math.sin(f), -.15), ceja=.8, parp=.12, mirada=(-.1, 0), boca=labios('t', t, .5, .08, 1.2) if dice('t', t) else (.3, .08, .9), ma=(.34, -.16, .8 + .42 * q), mb=(-.32, -.18, .8 + .4 * q), gira=(-1.1, 0), girb=(-1.1, 0))
        for i, m in enumerate(X + [W, E]): b = abs(math.sin(f + i * .5)); k = ease((v - .02 * i) / .2); m.pose(sube=.1 * b * k, incl=(0, .06 * math.sin(f + i), 0), cab=(-.08, .08 * math.sin(f + i * 1.3), .1 * math.sin(i * 2.1)), ceja=.8, parp=parpadeo(t, .08, 2.1, i * .4), boca=labios('t', t, .6, .088, 1.3) if dice('t', t) else (.4, .09, .95), ma=(.34, -.16, .78 + .5 * k + .06 * b), mb=(-.34, -.16, .78 + .46 * k - .05 * b), tipoa='puno' if i < 5 else 'relax', gira=(-1.1, 0), girb=(-1.1, 0))
        for c, m in zip(cs, X): c.location = mano(m, 0) @ Vector((0, -.07, .0)) + Vector((0, 0, -.1)); c.rotation_euler = (0, .25 * math.sin(f + 1), 0)
    return [H_, P, W, E] + X, sum([hijos(c) for c in cs], []), an
CAM18 = ((0, -4.9, 1.62), (.0, 0, 1.08), 46, (0, -.1, 1.15), 3.4)
def s18(t0, t1):   # ¡que empiezan!
    r = fiesta((0, 0, 1.2), 1.4, x=(-2, 2), y=(-3, 2.2)); mesa_nochevieja(r); G_, L, mueve = sala(r); L = L + sum([m.todos() for m in G_], []); N = nora((0, .16, 0))
    def an(t): v = t - t0; mueve(t, v); s_ = math.sin(v * 24); N.pose(sent=0, sube=rebote(v, .05, .05, 14, 5), incl=(-.03, 0, 0), cab=(0, 0, K(v, (.3, 0), (.6, -.5), (1.1, .5), (1.6, 0))), ceja=1.3, triste=.6, parp=-.1, mirada=(K(v, (.3, 0), (.6, -.3), (1.1, .3), (1.6, 0)), 0), boca=(.3, .06, -.5), ma=(.12, -.34, .95), mb=(-.12, -.34, .95), gira=(-1.1, .8), girb=(-1.1, .8)); N.dia(t, 1.5)
    return dict(r=r, act=N.todos() + L, an=an, andan=True, cam=CAM18)
def s19(t0, t1):   # todo se congela menos ella
    r = fiesta((0, 0, 1.2), 1.4, x=(-2, 2), y=(-3, 2.2)); mesa_nochevieja(r, (.36, -1.02, .1)); G_, L, mueve = sala(r); mueve(31.62, .55); r['near'] += L + congela(G_); G = gotas(22, (-.55, .75, 1.55)); G2 = gotas(18, (.95, .7, 1.5), 4); r['near'] += hijos(G) + hijos(G2); N = nora((0, -.02, 0)); m = movil(T + 'msg1_6.png', 'mov1')
    def an(t): v = t - t0; g = K(v, (.3, 0), (.6, -.55), (1.75, -.55), (2.1, .15), (2.9, .1)); s_ = math.sin(v * 9); N.pose(incl=(.02, 0, 0), cab=(K(v, (1.9, 0), (2.2, .2)), .04 * s_, g), ceja=.9, triste=.7, parp=parpadeo(t, -.05, 1.5), mirada=(K(v, (.3, 0), (.6, -.3), (1.75, -.3), (2.1, 0)), K(v, (1.9, 0), (2.2, -.3))), boca=labios('n', t, -.2, .08, 1.15), ma=(.28, -.36, 1.05), gira=(-.7, 0), mb=K(v, (.5, (-.25, -.3, .9)), (.8, (-.38, -.3, 1.08)), (1.8, (-.38, -.3, 1.05)), (2.15, (-.16, -.45, .92))), tipob='indice', girb=(0, -.5) if v < 1.9 else (.6, 0)); N.dia(t, .8); h = mano(N, 0) @ Vector((0, -.05, 0)); m.location = h + Vector((.0, -.05, .06)); m.rotation_euler = (1.35, 0, .1)
    return dict(r=r, act=N.todos() + hijos(m), an=an, cam=((0, -4.3, 1.5), (.0, 0, 1.08), 50, (0, -.15, 1.15), 3.4))
def s20(t0, t1, ella=False):   # ¿qué hago? (p20 = solo la abuela, que está helada… pero mira)
    r = fiesta((0, -.2, 1.15)); H_ = hugo((-.6, .62, 0), .2, 8); P = pura((.5, .55, .12), -.1); X = [invitado('g2', 1, (-.15, 1.3, 0))]; f = .55; H_.suda(3); H_.pose(cab=(-.05, .05, .15), ceja=1.2, triste=.4, parp=-.05, mirada=(.1, 0), boca=(.5, .1, 1.0), ma=(.36, -.16, 1.3), mb=(-.36, -.16, 1.28), gira=(-1.1, 0), girb=(-1.1, 0)); X[0].pose(sube=.08, ceja=.8, boca=(.6, .09, .8), ma=(.34, -.16, 1.3), mb=(-.34, -.16, 1.3), gira=(-1.1, 0), girb=(-1.1, 0)); r['near'] += congela([H_, X[0]]); N = nora((-.05, -.05, 0))
    def an(t): v = t - t0; s_ = math.sin(v * 7); q = K(v, (.3, 0), (.5, 1)); N.pose(incl=(.05 * q, .02 * s_, 0), cab=(-.02 + .04 * q, .05 * s_, .04 * math.sin(v * 5)), ceja=1.1, triste=.9, parp=parpadeo(t, -.05, 1.5, .5), pinf=.15, mirada=(0, 0), boca=labios('n', t, -.35, .085, 1.2), ma=K(v, (.2, (.2, -.3, .85)), (.5, (.36, -.3, 1.02))), mb=K(v, (.2, (-.2, -.3, .85)), (.5, (-.36, -.3, 1.02))), gira=(-1.0, .9), girb=(-1.0, .9)); N.dia(t, .8)
    def ojea(t): v = t - t0; e = K(v, (1.6, 0), (1.75, 1), (2.35, 1), (2.5, 0)); P.pose(sube=.03, cab=(-.05, .05, -.15), ceja=.8, parp=K(v, (2.55, .12), (2.62, 1), (2.7, .12)), mirada=(-.1 - .28 * e, 0), boca=(.3, .08, .9), ma=(.34, -.16, 1.22), mb=(-.32, -.18, 1.2), gira=(-1.1, 0), girb=(-1.1, 0))
    an(t0); ojea(t0)
    if not ella: r['near'] += congela([P])
    return dict(r=r, act=P.todos() if ella else N.todos(), an=(lambda t: (ojea(t), [setattr(o, 'hide_render', True) for o in N.todos()])) if ella else an, cam=((0, -2.95, 1.38), (.02, 0, 1.08), 58, (0, -.28, 1.2), 3.6))
TOMAS = dict(s01=(0, 1.6, s01), s02=(1.6, 4.08, s02), s03=(4.08, 6.35, s03), s04=(6.35, 8.35, s04), s05=(8.35, 11.35, s05), s06=(11.35, 12.95, s06), s07=(12.95, 14.05, s07), s08=(14.05, 16.35, s08), s09=(16.35, 18.6, s09), s10=(18.6, 19.45, s10), s11=(19.45, 22.5, s11), s12=(22.5, 23.95, s12), s13=(23.95, 25.1, s13), s14=(25.1, 26.1, s14), s15=(26.1, 27.85, s15), s16=(27.85, 30.55, s16), s17=(30.55, 31.4, s17), s18=(31.4, 33.5, s18), s19=(33.5, 36.85, s19), s20=(36.85, 40.0, s20), p20=(36.85, 40.0, lambda a, b: s20(a, b, True)))
if __name__ == '__main__': principal(TOMAS)
