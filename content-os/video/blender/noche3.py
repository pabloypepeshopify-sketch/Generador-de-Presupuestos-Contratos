"""«7 noches para salvar este bar», parte 3: han venido 44. Tomas en Cycles por capas; la s03 (el bar lleno) se hace entera, con la cámara en movimiento.
  python noche3.py <toma> prueba t[,t…] | fijas | munecos | capas | entera"""
import os, sys
os.environ.setdefault('HISTORIA', 'siete_noches3'); os.environ.setdefault('CARPETA', os.environ.get('NOCHE3', '/tmp/claude-0/s/395794575478/scratchpad/noche3/'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from noche2 import *; from uva12 import sudor; import gente3 as G3, comun as C
ZM = .682; NG = (.03, .02, .015); CA = (.2, .09, .03); RU = (.6, .38, .13)
def P_(tono, pelo, cpelo, ropa, **k): return dict(tono=tono, pelo=pelo, cpelo=cpelo, ropa=ropa, **{**dict(pantalon=(.05, .06, .1), zapato=(.7, .67, .62)), **k})
GENTE.update(
 mari=P_('media', 'melena', NG, (.42, .06, .4), pend=(.95, .75, .3), nariz=.8, cej=.9, labios=(.6, .08, .1)), erik=P_('media', 'corto', NG, (.02, .02, .025), camisa=((.9, .9, .92), .17), nariz=1.05, barba=NG),
 benj=P_('clara', 'rizos', CA, (.1, .42, .2), nariz=1.0, cej=1.1), ferr=P_('clara', 'corto', CA, (.85, .35, .04), punto=True, nariz=.95, iris=(.1, .25, .12)),
 fq=P_('media', 'rizos', NG, (.88, .88, .9), delantal=(.03, .03, .035), nariz=1.0), bran=P_('oscura', 'corto', NG, (.8, .74, .62), delantal=(.2, .09, .04), nariz=1.05, barba=NG),
 mese=P_('media', 'corto', (.02, .015, .02), (.88, .88, .9), delantal=(.6, .02, .1), nariz=.9, cej=.9), andr=P_('media', 'calvo', NG, (.05, .3, .62), punto=True, nariz=1.1, cej=1.2),
 chap=P_('clara', 'corto', RU, (.32, .14, .6), gafas=(.02, .02, .025), nariz=.95), brun=P_('media', 'corto', CA, (.06, .24, .5), barba=CA, nariz=1.15), caye=P_('clara', 'melena', RU, (.9, .55, .08), nariz=.8, cej=.85),
 murc=P_('clara', 'corto', (.015, .012, .02), (.05, .02, .09), punto=True, nariz=.9, iris=(.3, .06, .4)), math=P_('clara', 'rizos', RU, (.75, .1, .08), punto=True, nariz=.9, iris=(.1, .22, .4)),
 q1=P_('media', 'corto', NG, (.1, .3, .6), nariz=1.05), q2=P_('oscura', 'rizos', NG, (.8, .5, .05), nariz=1.0), q3=P_('clara', 'melena', (.4, .1, .03), (.1, .45, .4), nariz=.8, cej=.85, pend=(.9, .7, .3)), q4=P_('clara', 'coletas', CA, (.8, .15, .3), nariz=.75, cej=.85),
 q5=P_('media', 'mono', NG, (.6, .2, .5), nariz=.85, cej=.9, pend=(.9, .9, .92)), q6=P_('clara', 'calvo', CA, (.3, .1, .08), bigote=CA, barriga=.04, nariz=1.2), q7=P_('media', 'corto', CA, (.2, .5, .25), gafas=(.03, .03, .035), nariz=1.0), q8=P_('clara', 'corto', CA, (.5, .5, .55), barba=CA, nariz=1.1))
ROPAS = [(.75, .08, .07), (.06, .28, .62), (.9, .6, .06), (.08, .42, .25), (.5, .1, .5), (.88, .86, .82), (.95, .4, .1), (.04, .4, .5), (.85, .25, .4), (.16, .16, .42), (.45, .6, .12), (.55, .3, .12)]
PELOS = [NG, CA, RU, (.42, .1, .03), (.08, .04, .02), (.3, .16, .07)]

# ---------------------------------------------------------------- mucha gente: copias con otra ropa, pelo y piel
class Clon:
    """Copia ligera de un muñeco: comparte las mallas (y por tanto los brazos y las piernas) y repite sus movimientos."""
    def __init__(s, m, n, ropa, pelo, tono, loc, a):
        M = m.n; nv = {}
        for v, f in ((M + '_ropa', lambda: tela(n + '_ropa', ropa, m.punto)), (M + '_manga', lambda: tela(n + '_ropa', ropa, m.punto)), (M + '_pu', lambda: tela(n + '_pu', tuple(min(1, c * 1.2) for c in ropa))), (M + '_col', lambda: tela(n + '_pu', tuple(min(1, c * 1.2) for c in ropa))), ('piel_' + M, lambda: piel('piel_' + n, PIELES[tono])), (M + '_pelo', lambda: mat(n + '_pelo', pelo, .55, var=.14, sheen=.2)), (M + '_ceja', lambda: mat(n + '_pelo', pelo, .55, var=.14, sheen=.2)), (M + '_bar', lambda: mat(n + '_pelo', pelo, .55, var=.14, sheen=.2)), (M + '_big', lambda: mat(n + '_pelo', pelo, .55, var=.14, sheen=.2))): nv[v] = f
        mp = {}; L = hijos(m.root); s.par = []
        for o in L:
            c = o.copy(); bpy.context.collection.objects.link(c); mp[o] = c
            if o.type != 'EMPTY' and o.name.startswith(('boca', 'labio', 'quieta')): c.data = o.data.copy(); c.name = 'quieta'
            elif o.type != 'EMPTY' and len(o.material_slots) and o.material_slots[0].material and o.material_slots[0].material.name in nv: c.material_slots[0].link = 'OBJECT'; c.material_slots[0].material = nv[o.material_slots[0].material.name]()
        for o, c in mp.items():
            if o is not m.root: c.parent = mp[o.parent]; s.par.append((o, c))
        s.root = mp[m.root]; s.cara = mp[m.cara]; s.root.location = loc; s.root.rotation_euler = (0, 0, a); s.objs = [c for o, c in s.par if c.type != 'EMPTY']
    def sigue(s):
        for o, c in s.par: c.matrix_basis = o.matrix_basis.copy(); c.hide_render = o.hide_render
def base(n, loc=(0, 0, 0), a=0): m = crea(n, loc, a); m.punto = GENTE[n].get('punto', False); return m
def boca_fija(m):
    for o in m.boca: o.name = 'quieta'
    m._boca = lambda *k: None
def gesto(m, i, t, sent=1, bucle=0):
    """Ocho maneras de estar contento en una silla."""
    f = (math.tau * t if bucle else t * 6.5) + i * 1.7; s_ = math.sin(f); b = abs(math.sin(f * .5)); g = i % 8; d = dict(sent=sent, sube=.05 * b, squash=.04 * (1 - b), incl=(-.04, .05 * s_, 0), cab=(-.12, .06 * s_, .12 * math.sin(i * 2.1 if bucle else f * .3)), ceja=.8, parp=.05 if bucle else parpadeo(t, .08, 2.4, i * .6), pinf=.3, boca=(.6, .088, 1.1))
    A = {0: dict(ma=(.36, -.2, 1.12 + .07 * s_), mb=(-.36, -.2, 1.12 - .07 * s_), gira=(-1.1, 0), girb=(-1.1, 0)), 1: dict(ma=(.09 + .05 * (s_ + 1), -.4, .92), mb=(-.09 - .05 * (s_ + 1), -.4, .92), gira=(-.4, 1.2), girb=(-.4, 1.2)), 2: dict(mb=(-.36 + .08 * s_, -.22, 1.2), girb=(-1.2, 0), ma=(.2, -.34, .72)),
         3: dict(ma=(.34 + .08 * s_, -.22, 1.22), gira=(-1.2, 0), mb=(-.2, -.34, .72)), 4: dict(ma=(.3, -.24, 1.16 + .08 * b), tipoa='puno', gira=(-.6, 0), mb=(-.3, -.24, 1.16 + .08 * b), tipob='puno', girb=(-.6, 0)), 5: dict(ma=(.14, -.3, .98), mb=(-.14, -.3, .98), gira=(-.9, .6), girb=(-.9, .6)), 6: dict(ma=(.33, -.24, 1.24 + .05 * s_), tipoa='indice', gira=(-1, 0), mb=(-.18, -.34, .72)), 7: dict(mb=(-.33, -.24, 1.24 + .05 * s_), tipob='indice', girb=(-1, 0), ma=(.18, -.34, .72))}[g]
    d.update(A); m.pose(**d)
def fondo(L, t=1.0, sent=0, **k):   # gente quieta y desenfocada al fondo: (base, x, y, giro)
    R_ = []
    for i, (n, x, y, a) in enumerate(L): m = base(n, (x, y, 0), a); gesto(m, i * 3 + 1, t + i * .4, sent); k and m.pose(**k); R_.append(m); boca_fija(m)
    return R_
FON = [('q1', -1.35, 1.0, .2), ('q3', -.75, 1.25, .1), ('q2', .8, 1.2, -.1), ('q7', 1.4, .95, -.25), ('q5', .1, 1.35, 0), ('q8', -1.9, .75, .3), ('q4', 1.95, .7, -.3)]
def lleno(f=(0, -.3, 1.1), esc=1.0, lamp=12, L=FON, fuera=lambda x, y: y < .6 or y > .8, modo='alegre'):
    r = sala(modo, f, esc, None, fuera, lamp); fondo(L); foco('calida', (f[0] + 2.2, f[1] + 1.2, 2.3), f, 70 * esc ** 2, (1, .5, .2)); return r

# ---------------------------------------------------------------- atrezo
def vaso(col, rod=None, esc=1.15):
    P = vacio('vaso'); P.scale = (esc,) * 3; v = mat('vidrio', (.95, .98, 1), .03, trans=.9, coat=.8, var=0, ior=1.2); torno([(0, 0), (.034, 0), (.038, .004), (.046, .15), (.0435, .15), (.036, .01), (0, .01)], v, padre=P, seg=32, n='vaso'); torno([(0, .006), (.0392, .006), (.0452, .126), (0, .126)], mat('liq%.2f' % col[0], col, .06, coat=1, var=.03, emi=.25 if col[0] > .3 else 0), padre=P, seg=28, n='liq')
    tubos('pajita', [([(.012, 0, .03), (-.012, .01, .19), (-.045, .01, .205)], .0055, [1] * 3)], mat('paj%.2f' % col[0], (.9, .08, .1) if not rod else (.95, .95, .95), .35, coat=.4), P)
    if rod: o = pon(esfera((0, 0, 0), (.032, .008, .032), 24), mat('rodaja', rod, .35, coat=.5), P); o.location = (.045, 0, .15)
    else: [setattr(pon(caja((0, 0, 0), (.026,) * 3, mat('hielo', (.75, .85, .95), .05, coat=1, var=0), .005, 'hielo'), None, P), 'location', q) for q in ((.012, -.012, .125), (-.016, .008, .122))]
    return P
def latte():
    P = vacio('latte'); P.scale = (1.35,) * 3; torno([(0, .006), (.05, .006), (.085, .016), (.09, .02), (.085, .02), (.05, .011), (0, .011)], mat('loza', (.9, .87, .82), .12, coat=.8, var=.02), padre=P, seg=44, n='plato_l'); torno([(.0405, .134), (.0465, .134), (.0467, .146), (.0445, .146)], mat('vidrio', (.95, .98, 1), .03, trans=.9, coat=.8, var=0, ior=1.2), padre=P, seg=32, n='vaso')
    for a, b, c, n in ((.022, .058, (.88, .8, .68), 'leche'), (.058, .1, (.42, .2, .08), 'cafe_l'), (.1, .138, (.95, .9, .82), 'espuma')): ra = lambda z: .0405 + .0062 * (z - .02) / .115; torno([(0, a), (ra(a), a), (ra(b), b), (0, b + (.012 if n == 'espuma' else 0))], mat(n, c, .35, var=.03, emi=.06), padre=P, seg=30, n=n)
    pon(fundir([esfera((x * .008, .004, .15), (.0105, .011, .004), 12) for x in (1, -1)] + [esfera((0, -.006, .15), (.008, .01, .004), 12)], .003, 2, 'corazon'), mat('cafe_l', (.42, .2, .08), .35), P); return P
def galleta(esc=1.0):
    P = vacio('galleta'); P.scale = (esc,) * 3; rg = random.Random(2); pon(fundir([esfera((0, 0, 0), (.062, .062, .017), 24)] + [esfera((math.cos(a) * .045, math.sin(a) * .045, .002), (.022, .022, .015), 12) for a in range(6)], .005, 2, 'galleta'), mat('galleta', (.62, .33, .11), .75, bump=.8, esc=40, var=.2), P)
    for i in range(9): a, r_ = rg.uniform(0, 6.28), rg.uniform(.008, .05); o = pon(esfera((0, 0, 0), .0085, 10), mat('choco', (.05, .02, .01), .3, coat=.5), P); o.location = (math.cos(a) * r_, math.sin(a) * r_, .016)
    return P
def plato_de(tipo, esc=1.0):
    P = vacio('plato_' + tipo); P.scale = (esc,) * 3; torno([(0, .008), (.12, .008), (.18, .03), (.187, .035), (.18, .036), (.12, .018), (0, .018)], mat('loza', (.9, .87, .82), .12, coat=.8, var=.02), padre=P, seg=52, n='plato')
    if tipo == 'galletas':
        for i, (x, y, z) in enumerate(((-.07, -.03, .03), (.07, -.02, .03), (0, .07, .03), (0, -.07, .045), (-.03, .03, .06), (.04, .02, .066))): g = galleta(1.05); g.parent = P; g.location = (x, y, z); g.rotation_euler = (.15 * math.sin(i * 2), .15 * math.cos(i * 3), i)
    else:
        pon(fundir([esfera((-.05, .03, .045), (.08, .085, .06), 20), esfera((-.03, 0, .06), (.05, .06, .05), 16)], .007, 3, 'arroz'), mat('arroz', (.93, .9, .82), .7, bump=1.2, esc=110, var=.04), P); pon(fundir([esfera((.06, -.03, .03), (.09, .1, .025), 20), esfera((.0, -.07, .035), (.07, .05, .024), 16)], .007, 3, 'curry'), mat('curry', (.85, .42, .03), .18, coat=.8, bump=.4, esc=50, var=.2, emi=.12), P)
        rg = random.Random(4); [setattr(pon(fundir([esfera((0, 0, 0), .02, 12), esfera((.012, .004, .004), .017, 12)], .005, 2, 'trozo'), mat('trozo', (.75, .3, .05), .4, coat=.5), P), 'location', (.06 + rg.uniform(-.05, .05), -.03 + rg.uniform(-.06, .05), .055)) for _ in range(6)]; [setattr(pon(esfera((0, 0, 0), (.012, .007, .004), 8), mat('perejil', (.08, .4, .06), .5), P), 'location', (rg.uniform(-.09, .11), rg.uniform(-.08, .07), .1 if False else .085)) for _ in range(7)]
    return P
def coctelera():
    P = vacio('coctelera'); ac = mat('acero', (.8, .8, .8), .18, metal=1); torno([(0, 0), (.045, 0), (.05, .01), (.062, .15), (.06, .165), (.05, .2), (.034, .225), (.034, .26), (.028, .272), (0, .275)], ac, padre=P, seg=40, n='coctelera'); torno([(.0635, .148), (.0655, .15), (.0655, .16), (.0625, .162)], mat('laton', (.75, .5, .2), .25, metal=1), padre=P, seg=40, n='aro_c'); return P
def saxofon(padre):
    oro = mat('sax', (.95, .62, .16), .16, metal=1, var=.03); ng = mat('boquilla', (.015, .015, .018), .25, coat=.6); G = vacio('sax', (0, 0, 0), padre)
    A = [(0, -.34, 1.03), (.0, -.41, 1.055), (.01, -.455, 1.01), (.025, -.455, .88), (.06, -.45, .66), (.09, -.455, .56), (.15, -.48, .51), (.215, -.5, .56), (.245, -.52, .68), (.275, -.55, .8)]; tubos('sax', [(A, .03, [.4, .45, .55, .75, 1.05, 1.25, 1.45, 1.65, 2.0, 2.5])], oro, G, 8); tubos('boquilla', [([(0, -.285, 1.018), (0, -.35, 1.034)], .016, [.8, 1.1])], ng, G, 4)
    b = torno([(.07, 0), (.085, .02), (.115, .075), (.122, .08), (.108, .07), (.066, .0)], oro, padre=G, seg=44, n='campana'); b.location = (.275, -.55, .79); b.rotation_euler = (.22, .28, 0); h = torno([(0, .012), (.074, .012)], ng, padre=G, seg=36, n='hueco'); h.location = b.location; h.rotation_euler = b.rotation_euler
    for i in range(7): u = i / 6; o = pon(esfera((0, 0, 0), (.017, .01, .017), 14), mat('nacar', (.92, .9, .86), .15, coat=1), G); o.location = (.026 + .036 * u, -.485 - .002 * i, .87 - .19 * u)
    tubos('varilla', [([(.06, -.462, .88), (.098, -.462, .68)], .005, [1, 1])], oro, G); return G
def piano(loc, a):
    P = vacio('piano', loc); P.rotation_euler = (0, 0, a); m = madera('piano', (.09, .03, .02), (.04, .012, .008), .16, 0, coat=.9); bl, ng = mat('tecla_b', (.93, .91, .86), .2, coat=.6, var=.01), mat('tecla_n', (.012, .012, .014), .2, coat=.6, var=0); q = lambda c, d, b=.012: caja(c, d, m, b, 'piano', padre=P)
    q((0, .2, .6), (1.26, .3, 1.2)); q((0, .18, 1.22), (1.32, .36, .04)); q((0, -.05, .6), (1.26, .34, .06)); q((-.62, -.05, .7), (.05, .34, .16)); q((.62, -.05, .7), (.05, .34, .16)); q((0, .045, .98), (1.0, .02, .3)); [q((x, -.17, .3), (.07, .07, .58)) for x in (-.56, .56)]; T_ = []
    for i in range(22): x = -.575 + i * .0548; T_.append(caja((x, -.115, .655), (.051, .2, .03), bl, .004, 'tecla', padre=P)); (i % 7 in (0, 1, 3, 4, 5)) and caja((x + .0274, -.085, .682), (.028, .125, .03), ng, .004, 'tecla_n', padre=P)
    caja((0, .025, 1.0), (.36, .008, .24), mat('partitura', (.93, .9, .83), .8), 0, 'partitura', (-.12, 0, 0), P); return P, T_
def nota3(col):
    G = vacio('nota'); m = mat('nota%.1f%.1f' % col[:2], col, .2, coat=.8, emi=.8, var=0); [setattr(pon(esfera((0, 0, 0), (.032, .02, .024), 16), m, G), 'location', (x, 0, 0)) for x in (0, .1)]; tubos('palo', [([(x + .028, 0, 0), (x + .028, 0, .13)], .007, [1, 1]) for x in (0, .1)] + [([(.028, 0, .13), (.128, 0, .14)], .015, [1, 1])], m, G); return G
class Serpiente:
    """Sombrero de serpiente enroscada; la cabeza se estira hasta donde haga falta."""
    def __init__(s, m):
        ve = mat('serp', (.12, .55, .12), .3, coat=.7, bump=.6, esc=90, var=.3); am = mat('serp_a', (.95, .75, .1), .35, coat=.6); s.m = m; [setattr(o, 'hide_render', False) for o in m.todos()]
        L = [[(math.cos(q) * r, .02 + math.sin(q) * r, z + .02 * q / 6.28 + .012 * math.sin(q * 2)) for q in [i * math.tau / 10 for i in range(11)]] for r, z in ((.265, .19), (.215, .255), (.145, .315))]; tubos('anillo_s', [(p, .052, [1] * 11) for p in L], ve, m.cara, 6)
        man = [];  rg = random.Random(3)
        for r, z in ((.265, .19), (.215, .255), (.145, .315)):
            for i in range(9): q = i * math.tau / 9 + r * 9; o = pon(esfera((0, 0, 0), (.026, .026, .017), 12), am, m.cara); o.location = (math.cos(q) * (r + .036), .02 + math.sin(q) * (r + .036), z + .034 + .02 * q / 6.28); o.rotation_euler = (0, .8, q)
        s.cu = tubos('serp', [([(0, 0, i * .1) for i in range(8)], .044, [1.05, 1.05, 1, 1, .95, .92, .9, .85])], ve, None, 6); H_ = s.cab = vacio('serp_cab'); s.up = vacio('serp_up', (0, .03, 0), H_); s.lo = vacio('serp_lo', (0, .03, 0), H_)
        pon(fundir([esfera((0, -.02, .012), (.062, .07, .036), 20), esfera((0, -.085, .008), (.05, .05, .026), 18)], .006, 4, 'serp_c'), ve, s.up); pon(fundir([esfera((0, -.02, -.012), (.056, .07, .024), 20), esfera((0, -.08, -.012), (.044, .048, .018), 18)], .006, 4, 'serp_c'), am, s.lo)
        for x in (1, -1): e = pon(esfera((0, 0, 0), .025, 20), mat('ojo_s', (.95, .93, .85), .1, coat=1, var=0), s.up); e.location = (x * .037, -.035, .045); p = pon(esfera((0, 0, 0), (.011, .01, .017), 12), mat('pup_s', (.01, .01, .01), .1, coat=1, var=0), s.up); p.location = (x * .042, -.056, .05)
        s.le = tubos('lengua', [([(0, -.08, 0), (0, -.15, .0), (.018, -.18, .008)], .005, [1, 1, .5]), ([(0, -.15, 0), (-.018, -.18, .008)], .005, [1, .5])], mat('lengua_s', (.85, .05, .1), .3), H_)
    def todos(s): return [s.cu] + [o for o in hijos(s.cab) if o.type != 'EMPTY']
    def va(s, t, p, d=(0, -1, -.2), abre=0, arco=.3, lat=0, onda=1.0):
        """p = dónde está la boca; d = hacia dónde mira; arco = cuánto sube antes de bajar."""
        bpy.context.view_layer.update(); a = s.m.cara.matrix_world @ Vector((0, .02, .33)); p = Vector(p); d = Vector(d).normalized(); fin = p - d * .11; L = (fin - a).length; b1, b2 = a + Vector((lat * .4, 0, arco)), fin - d * (.12 + .25 * L) + Vector((lat, 0, arco * .5)); bz = s.cu.data.splines[0].bezier_points; n = len(bz)
        for i, q in enumerate(bz): u = i / (n - 1); v = (1 - u) ** 3 * a + 3 * u * (1 - u) ** 2 * b1 + 3 * u * u * (1 - u) * b2 + u ** 3 * fin; q.co = v + Vector((math.sin(t * 7 + i * 1.3), 0, math.cos(t * 6 + i))) * .02 * onda * math.sin(math.pi * u)
        s.cab.location = fin; s.cab.rotation_euler = d.to_track_quat('-Y', 'Z').to_euler(); s.up.rotation_euler = (-.6 * abre, 0, 0); s.lo.rotation_euler = (.55 * abre, 0, 0); s.le.hide_render = (t * 1.7) % 1 > .45 or abre > .3
def andres(loc, a=0): m = base('andr', loc, a); return m, Serpiente(m)
def fuego_puro(m, c):   # solo luz propia: con la del bar encima salía rosa
    b = m.node_tree.nodes['Principled BSDF']; [m.node_tree.links.remove(l) for l in list(b.inputs['Base Color'].links)]; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Specular IOR Level'].default_value = 0; [m.node_tree.links.remove(l) for l in list(b.inputs['Emission Color'].links)]; b.inputs['Emission Color'].default_value = (*c, 1)
def llamas(n=34):
    ms = [mat('fue%d' % i, c, .5, emi=e, var=0) for i, (c, e) in enumerate((((1, .42, .02), 1.5), ((1, .16, .003), 1.2), ((.8, .03, .0), .9)))]; [fuego_puro(m, c) for m, c in zip(ms, ((1, .42, .02), (1, .16, .003), (.8, .03, 0)))]; rg = random.Random(6); L = [(rg.uniform(-.13, .13), rg.uniform(-.1, .1), rg.random(), rg.uniform(.7, 1.3), pon(esfera((0, 0, 0), (.06, .06, .115), 14), ms[i % 3])) for i in range(n)]; l = bpy.data.lights.new('fue', 'POINT'); l.energy = 0; l.color = (1, .45, .12); l.shadow_soft_size = .25; lo = nuevo('fue', l)
    def pone(t, o, f, dx=.0):
        for x, y, u0, k, q in L: u = (t * 2.6 + u0) % 1; w = f * (1 - u) ** .7 * min(1, u * 6 + .3) * 1.5; q.location = (o[0] + x * (1 + u) + dx * u * f + .05 * math.sin(t * 17 + u0 * 9), o[1] + y, o[2] + .95 * u * k * f); q.scale = (max(.01, w),) * 3
        l.energy = 30 * f * (.8 + .2 * math.sin(t * 40)); lo.location = (o[0] + .1, o[1] - .25, o[2] + .4)
    return [q for *_, q in L], pone
def cocina(x, y):
    ac = mat('acero', (.8, .8, .8), .18, metal=1); ng = mat('hierro', (.02, .02, .022), .42); caja((x, y, .43), (.8, .5, .86), ac, .015, 'cocina'); caja((x, y - .26, .5), (.6, .02, .36), mat('horno', (.02, .02, .025), .08, coat=1), .01, 'cocina'); tubos('tirador', [([(x - .28, y - .3, .73), (x + .28, y - .3, .73)], .013, [1, 1])], ac); [pon(esfera((x - .27 + .18 * i, y - .262, .81), (.024, .02, .024), 14), mat('mando', (.75, .04, .04), .3, coat=.5)) for i in range(4)]; ac = mat('campana_v', (.03, .13, .09), .45); caja((x, y + .25, 2.05), (.85, .5, .28), ac, .03, 'campana_c'); caja((x, y + .3, 2.6), (.4, .3, 1.1), ac, .02, 'campana_c')
    torno([(0, 0), (.15, 0), (.19, .05), (.185, .05), (.147, .008), (0, .008)], ng, (x, y, .872), n='sarten'); tubos('mango', [([(x + .18, y - .04, .91), (x + .4, y - .12, .95)], .016, [1, 1.2])], ng)
def orejas(m):   # orejitas de murciélago
    te = mat('orejas', (.03, .015, .045), .55); [setattr(pon(fundir(capsula((0, 0, 0), (x * .06, 0, .2), .075, .012, 7), .009, 3, 'oreja'), te, m.cara), 'location', (x * .15, .0, .26)) for x in (1, -1)]; [setattr(pon(fundir(capsula((0, 0, 0), (x * .045, -.012, .14), .045, .008, 6), .007, 3, 'oreja_i'), mat('orejas_i', (.55, .12, .4), .5), m.cara), 'location', (x * .155, -.028, .265)) for x in (1, -1)]
def servida3(r, tar=(0, -1.12, 0), y=-.75): r['near'] += hijos(mesa(0, y, r=.62)) + (hijos(tarjeta(*tar[:2], .68, tar[2], tex=T + 'tarjeta.png')) if tar else [])

# ================================================================ TOMAS
def s01(t0, t1):   # «¡no va a venir nadie!» (y detrás, de puntillas…)
    r = sala('alegre', (0, -.1, 1.15), .8, None, lambda x, y: not .6 < y < .8 or abs(x) < 1.0, 11); J = crea('julian', (0, -.05, 0)); L, pone = llanto(J, 9, 1.0); X = [base(n, (0, 0, 0)) for n in ('q3', 'q8', 'q2', 'q5', 'q7', 'q4')]; S_ = [silla(0, 0, 0) for _ in range(2)]
    def an(t):
        v = t - t0; s_ = math.sin(v * 22); J.pose(sent=0, sube=-.02 + .02 * abs(math.sin(v * 9)), incl=(.02, .02 * s_, 0), cab=(-.14 + .05 * math.sin(v * 9), .05 * s_, .04), triste=1, ceja=.7, parp=.62, pinf=.5, boca=labios('a', t, -.95, .092, 1.45) if dice('a', t) else (.45, .085, -.95), ma=(.23, -.3, .98 + .02 * s_), mb=(-.23, -.3, .98 - .02 * s_), tipoa='puno', tipob='puno', gira=(-.4, .3), girb=(-.4, .3)); pone(t)
        for i, m in enumerate(X):
            x = -2.15 + .68 * i + 1.15 * v; f = t * 11 + i * 1.3; lad = .75; m.root.location = (x, .98 + .3 * (i % 2), .1 + .05 * abs(math.sin(f * .5))); m.root.rotation_euler = (0, 0, lad); m.pose(sube=.03, incl=(.1, 0, 0), cab=(-.03, .05 * math.sin(f), -.45), ceja=.9, parp=.02, mirada=(-.25, 0), boca=(.0, .045, .9) if i % 2 else (.18, .035, 0), ma=(.15, -.36, .95), mb=(-.04, -.33, 1.0) if i % 2 == 0 else (-.15, -.36, .95), tipob='indice' if i % 2 == 0 else 'relax', girb=(-1.35, 0) if i % 2 == 0 else (-.7, 0), gira=(-.7, 0), paso=f * .5)
        for i, c in enumerate(S_): m = X[1 + 3 * i]; p = m.root.location; c.location = (p.x + .05, p.y - .12, .62); c.rotation_euler = (.3, 0, .75)
    return dict(r=r, act=J.todos() + L + sum([m.todos() for m in X], []) + sum([hijos(c) for c in S_], []), an=an, andan=1, cam=((0, -2.95, 1.62), (0, 0, 1.2), 50, (0, -.3, 1.2), 5))
def s02(t0, t1):   # «¡¿pero…?!» se le ilumina la cara
    r = sala('triste', (0, -.2, 1.15), .8, None, lambda x, y: y > .5 or y < -.5, 9); J = crea('julian', (0, 0, 0)); L, pone = llanto(J, 7, .8); F = foco('gloria', (.7, -2.2, 1.7), (0, 0, 1.2), 0, (1, .78, .45), 1.2); F2 = foco('gloria2', (-1.4, .9, 1.9), (0, 0, 1.2), 0, (1, .6, .25), .7)
    def an(t): v = t - t0; q = K(v, (.22, 0), (.6, 1)); F.data.energy = 190 * q; F2.data.energy = 160 * q; h = rebote(v, .26, .05, 16, 7); J.pose(sube=.04 * q + h, incl=(-.06 * q, 0, 0), cab=(-.02 - .1 * q, .05 * math.sin(v * 7) * q, K(v, (0, .95), (.28, .0))), triste=1 - .75 * q, ceja=.3 + .5 * q, parp=.35 - .5 * q, pinf=.4, mirada=(K(v, (0, .3), (.2, 0)), .05 * q), boca=labios('a', t, .5, .085, 1.2) if dice('a', t) and v < .7 else (K(v, (.2, .15), (.6, .75)), .09, K(v, (.2, -.6), (.65, 1.35))), ma=K(v, (0, (.2, -.3, .9)), (.3, (.2, -.3, .9)), (.65, (.13, -.33, .93))), mb=K(v, (0, (-.2, -.3, .9)), (.3, (-.2, -.3, .9)), (.65, (-.13, -.33, .93))), gira=(-.9, .7), girb=(-.9, .7)); pone(t, 1 - q)
    return dict(r=r, act=J.todos() + L, an=an, cam=((0, -2.3, 1.3), (0, 0, 1.17), 58, (0, -.28, 1.25), 1.8))
BUCLE, NB, ANCHO3 = 8 / 15, 8, 2.62   # la gente bota en un bucle de 8 dibujos; el montaje recorre la panorámica
def s03(t0, t1):   # el bar lleno, desde arriba y de izquierda a derecha
    XS = sorted(s_ * (.34 + .645 * i) for i in range(5) for s_ in (-1, 1)); r = sala('alegre', (0, -1.8, 1.4), 2.9, None, lambda x, y: False, 26); foco('techo', (0, -4.5, 5.2), (0, -1.8, 1), 420, (1, .85, .66), 3)
    for o in bpy.data.objects:
        if o.name.split('.')[0] in ('lampara', 'bombilla', 'cable') and o.type != 'EMPTY' and (o.name.startswith('cable') or o.location.y < 1): o.hide_render = True
    tipos = {}; TODO = []; rg = random.Random(9)
    for i, (n, (k, c)) in enumerate(G3.reparto()):
        x, y = XS[c], .7 - .62 * k; a = rg.uniform(-.12, .12); b = G3.PROPIOS.get(n) or G3.BASES[n]
        if b not in tipos: m = tipos[b] = base(b, (x, y, 0), a); m.i = len(tipos); gesto(m, m.i, 0); boca_fija(m); b == 'murc' and orejas(m); TODO.append((n, m))
        else: TODO.append((n, Clon(tipos[b], 'c%02d' % i, ROPAS[i * 5 % 12], PELOS[i % 6], ('clara', 'media', 'oscura', 'media', 'clara')[i % 5], (x, y, 0), a)))
    print('tipos', len(tipos), 'gente', len(TODO), flush=True)
    def an(t):
        [gesto(m, m.i, (t - t0) / BUCLE, 1, 1) for m in tipos.values()]; [m.sigue() for _, m in TODO if isinstance(m, Clon)]
    return dict(r=r, act=sum([m.todos() if isinstance(m, Muneco) else m.objs for _, m in TODO], []), an=an, cabeza=[m for _, m in TODO], cam=((0, -10.6, 6.9), (0, -2.12, .7), 72, (0, -2.6, 1), 11))
def s04(t0, t1):   # el saxofón y el piano a la vez
    r = lleno((.05, -.3, 1.05), 1.0, L=[q for q in FON if q[0] in ('q3', 'q2', 'q8')]); PI, TE = piano((-.66, .36, 0), .85); r['near'] += hijos(PI); M = base('mari', (0, 0, 0), .05); saxofon(M.cuerpo).location = (0, .0, -.42); F = base('ferr', (.74, -.1, 0), -.7); r['near'] += hijos(silla(.76, -.07, -.7)); NO = [nota3(c) for c in ((1, .75, .1), (.95, .2, .35), (.2, .65, .95), (1, .75, .1), (.95, .2, .35))]; me = next(o for o in F.todos() if 'mechones' in o.name)
    def an(t):
        v = t - t0; f = v * 12.5; s_ = math.sin(f); M.pose(sube=.02 * abs(s_), incl=(-.1 + .07 * math.sin(f * .5), .07 * math.sin(f * .5), 0), cab=(.06, .05 * s_, 0), ceja=.7 + .5 * abs(s_), parp=.05, pinf=.35, boca=(0, .035, -.1), ma=(.09, -.51, .84 + .015 * s_), gira=(-.3, .8), mb=(-.42 + .07 * math.sin(f * .75), -.1 + .04 * math.sin(f * .75), .77 + .05 * abs(math.sin(f))), tipob='relax', girb=(.35, 0))
        w = K(v, (.12, 0), (.3, 1)) * (1 + .12 * math.sin(v * 38)); me.scale = (1 + .06 * w, 1 + .3 * w, 1 + .16 * w); me.location = (0, .075 * w, .03 * w); me.rotation_euler = (-.28 * w, 0, 0)
        F.pose(sent=1, incl=(-.2 * w, 0, 0), cab=(-.18 * w, .04 * math.sin(v * 35) * w, .15), ceja=1.1, parp=.55 * w, triste=.2, pinf=.5 * w, boca=(.75, .1, 1.1), ma=(.24, -.34, .7), mb=(-.24, -.34, .7), tipoa='puno', tipob='puno')
        for i, n in enumerate(NO): u = (v * 1.15 + i * .2) % 1; n.location = (.3 + .1 * u + .13 * math.sin(i * 2.4), -.6, .98 + 1.0 * u + .05 * math.sin(u * 9 + i)); n.rotation_euler = (0, .35 * math.sin(v * 8 + i), 0); n.scale = (max(.01, min(1, u * 6, (1 - u) * 6)) * 1.15,) * 3
        for i, k in enumerate(TE): k.rotation_euler = (.06 * max(0, math.sin(f + i * 1.9)) * (3 < i < 14), 0, 0)
    return dict(r=r, act=M.todos() + F.todos() + sum([hijos(n) for n in NO], []), an=an, cabeza=[M, F], cam=((.24, -4.2, 1.62), (.24, 0, 1.04), 50, (.05, -.35, 1.05), 3.4))
def bar_(X, mio=(), lamp=14, esc=.85): return lleno((X, 1.35, 1.35), esc, lamp, [(n, X + x, 2.62, a) for n, x, a in mio], lambda x, y: y > .2 or abs(x - X) < 1.6)
def s05(t0, t1):   # barman: tres cocteleras a la vez
    X = -1.2; r = bar_(X); r['near'] += [o for o in bpy.data.objects if o.name.split('.')[0] in ('frente', 'tapa')]; E = base('erik', (X, 2.3, .34)); pajarita(E, (.5, .02, .04)); D = [coctelera() for _ in range(3)]; c = [copa(), vaso((.95, .3, .05), (.95, .6, .1))]; c[0].location = (X - .42, 1.66, .99); c[1].location = (X - .6, 1.6, .99); r['near'] += hijos(c[0]) + hijos(c[1]) + hijos(tarjeta(X + .5, 1.6, .99, -.2, tex=T + 'tarjeta.png'))
    def an(t):
        v = t - t0; per = .62; HA = {}
        for i, d in enumerate(D):
            u = (v / per + i / 3) % 1; k = int(v / per + i / 3) % 2; x0 = .3 if k == 0 else -.3; tr = min(1, u / .78); e = 1 if u < .78 else 0; x = x0 + (-2 * x0) * tr; z = 1.62 + (.72 * 4 * tr * (1 - tr) if e else -.05 * math.sin((u - .78) / .22 * math.pi)); d.location = (X + x, 1.86, z - .13); d.rotation_euler = (0, (6.28 * tr * (1 if k == 0 else -1)) if e else 0, 0)
        s_ = math.sin(v / per * math.pi * 3); E.pose(incl=(.02, .05 * s_, 0), cab=(-.16, .05 * s_, .06 * s_), ceja=.9, parp=.0, mirada=(.15 * s_, .3), boca=(.5, .1, 1.3), ma=(.29, -.42, .94 + .07 * s_), mb=(-.29, -.42, .94 - .07 * s_), gira=(-.1, 0), girb=(-.1, 0))
    return dict(r=r, act=E.todos() + sum([hijos(d) for d in D], []), an=an, cabeza=[E], cam=((X, -.95, 1.62), (X, 1.9, 1.56), 52, (X, 2.0, 1.5), 3))
def s06(t0, t1):   # «¡un latte para Chap!»
    X = -.95; r = bar_(X); r['near'] += [o for o in bpy.data.objects if o.name.split('.')[0] in ('frente', 'tapa')]; [setattr(o, 'hide_render', True) for o in bpy.data.objects if o.name.split('.')[0] in ('grifo',)]; B = base('bran', (X - .56, 2.3, .34), .12); H_ = base('chap', (X + .84, 1.02, 0), -.62); LA = latte(); r['near'] += hijos(tarjeta(X + .18, 1.82, .99, -.05, tex=T + 'tarjeta.png'))
    def an(t):
        v = t - t0; q = K(v, (.12, 0), (.3, .12), (.95, 1)); x = X - .38 + .72 * q; LA.location = (x, 1.54, .992 + rebote(v, .95, .02, 20, 9)); LA.rotation_euler = (0, .1 * math.sin(v * 20) * (0 < q < 1) - .12 * (q > .05) * (1 - q), 0); la = K(v, (.0, 0), (.3, 1), (.6, 0)); B.pose(incl=(.12 + .12 * la, -.12 * la, 0), cab=(0, 0, -.3), ceja=.8, parp=.05, mirada=(-.0, -.1), boca=(.55, .095, 1.2), ma=tuple(de(B, (X - .5 + .4 * min(q, .35) / .35, 1.62, 1.1))) if v < .55 else (.3, -.3, .95), gira=(0, 0), mb=(-.33, -.24, 1.15 + .04 * math.sin(v * 12)) if v > .7 else (-.2, -.35, .8), girb=(-1, 0) if v > .7 else (0, 0))
        g = K(v, (.75, 0), (.98, 1)); j = rebote(v, .98, .05, 16, 6); H_.pose(sube=j, incl=(-.05, 0, 0), cab=(-.08, 0, K(v, (0, -.75), (.95, -.6), (1.3, .1))), mirada=(K(v, (0, -.3), (1.0, -.2), (1.3, 0)), -.1), ceja=.7 + .6 * g, parp=.0, boca=(.25 + .5 * g, .095, 1.2), mb=tuple(Vector((-.32, -.3, 1.0)).lerp(de(H_, (X + .47, 1.42, 1.12)), g)), girb=(-.3, 0), ma=K(v, (.9, (.24, -.3, .85)), (1.2, (.34, -.22, 1.2))), tipoa='puno', gira=(-.8, 0))
    return dict(r=r, act=B.todos() + H_.todos() + hijos(LA), an=an, nitido=1, cabeza=[B, H_], punto=lambda: tuple(LA.location), cam=((X + .1, -2.75, 1.6), (X + .12, 1.6, 1.26), 48, (X, 1.6, 1.3), 5))
def s07(t0, t1):   # el mesero reparte al vuelo
    r = lleno((0, -.3, 1.1)); servida3(r, (.0, -1.13, 0)); W_ = base('mese', (0, .66, .3)); B = base('brun', (-.56, .0, 0), .14); H_ = base('caye', (.56, .0, 0), -.14); BA, _ = bandeja(False); c1, c2 = vaso((.05, .014, .008)), vaso((.98, .5, .03), (.98, .75, .1)); r['near'] += hijos(silla(-.56, .05, .14)) + hijos(silla(.56, .05, -.14))
    def vuela(v, a, b, p, q, h=.32): u = min(1, max(0, (v - a) / (b - a))); return Vector(p).lerp(Vector(q), u) + Vector((0, 0, 4 * h * u * (1 - u))), u
    def an(t):
        v = t - t0; s_ = math.sin(v * 9); BA.location = (.34 + .05 * s_, .5, 1.72 + .03 * abs(s_)); BA.rotation_euler = (.1, .08 * s_, v * 3); g1, g2 = K(v, (.05, 0), (.2, 1), (.45, 0)), K(v, (.8, 0), (.95, 1), (1.2, 0)); W_.pose(sube=.1 + .03 * abs(s_), incl=(.05, .1 * (g1 - g2), 0), cab=(.02, .06 * s_, .35 * (g1 - g2) * -1), ceja=.9, parp=.05, boca=(.55, .1, 1.3), ma=tuple(de(W_, BA.location + Vector((0, .02, -.07)))), gira=(-1.5, 0), mb=(-.3 - .1 * g1, -.38, .9 + .2 * g1), girb=(-.6, 0))
        o1, o2 = tuple(BA.location + Vector((-.07, 0, .03))), tuple(BA.location + Vector((.08, 0, .03))); f1, u1 = vuela(v, .12, .5, o1, (-.36, -.5, .84)); f2, u2 = vuela(v, .87, 1.25, o2, (.36, -.5, .84)); k1, k2 = K(v, (.55, 0), (1.0, 1)), K(v, (1.3, 0), (1.7, 1)); c1.location = f1 + Vector((0, 0, .12 * k1)); c2.location = f2 + Vector((0, 0, .12 * k2)); c1.rotation_euler = (0, 6.28 * u1 * -1, 0); c2.rotation_euler = (0, 6.28 * u2, 0)
        for m, u, k, c, x in ((B, u1, k1, c1, -1), (H_, u2, k2, c2, 1)):
            j = rebote(v, .5 if x < 0 else 1.25, .05, 16, 7); p = de(m, c.location + Vector((-x * -.05, .03, .06))) if u >= 1 else Vector((-x * .2, -.42, .95)); d = dict(sent=1, sube=j, incl=(0, 0, 0), cab=(-.12 + .1 * k, .05 * math.sin(v * 8) * k, -x * .1), mirada=(-x * .15 * (1 - k), .3 * (1 - k)), ceja=1.0, parp=.0, boca=(.6, .095, 1.2)); a_ = (.3, -.24, 1.0 + .16 * k); d.update(dict(ma=tuple(p), mb=(-a_[0], a_[1], a_[2]), gira=(-.6, .6), girb=(-1, 0)) if x < 0 else dict(mb=tuple(p), ma=a_, girb=(-.6, .6), gira=(-1, 0))); m.pose(**d)
    return dict(r=r, act=W_.todos() + B.todos() + H_.todos() + hijos(BA) + hijos(c1) + hijos(c2), an=an, cabeza=[W_, B, H_], cam=((0, -4.0, 1.7), (0, 0, 1.2), 50, (0, -.3, 1.15), 3.6))
def tizna(m):   # manchitas de hollín en mofletes, nariz y frente
    k = mat('tizne', (.16, .15, .15), .9, bump=.4, esc=40, var=.25); L = []
    for x, y, z, a, b in ((.15, -.262, -.06, .042, .02), (-.16, -.255, -.085, .036, .022), (-.05, -.292, .17, .045, .017), (.12, -.272, .15, .026, .014), (.012, -.352, -.02, .02, .014), (-.21, -.21, .0, .022, .02)): o = pon(esfera((0, 0, 0), (a, .006, b), 18), k, m.cara); o.location = (x, y, z); o.rotation_euler = (-z * 1.6, .35 * math.sin(x * 40), math.atan2(x, .3)); L.append(o)
    return L
def s08(t0, t1):   # la cocina: llamarada y curry
    r = lleno((0, -.3, 1.1), 1.0, 10, [('q3', .15, 1.5, 0), ('q7', 1.5, 1.2, -.3)]); [setattr(o, 'hide_render', True) for x, y, L in r['sillas100'] if x < -.2 for o in L]; cocina(-.78, .52); B = base('benj', (-.22, .02, 0), .12); W_ = base('fq', (.52, -.12, 0), -.12); FL, pone = llamas(); PC = plato_de('curry', 1.0); TI = tizna(B); me = next(o for o in B.todos() if 'mechones' in o.name); r['near'] += hijos(silla(-.22, .07, .12)); humo = [pon(esfera((0, 0, 0), .055, 14), mat('humo3', (.5, .48, .46), 1, trans=.35, var=.1)) for _ in range(5)]
    def an(t):
        v = t - t0; f = K(v, (.1, .12), (.24, 1), (.5, 1), (.72, .1)); pone(t, (-.72, .45, .93), f, .75); q = v > .42; [setattr(o, 'scale', (1, 1, 1) if q else (.001,) * 3) for o in TI]; z = 1 if q else 0; me.scale = (1 + .12 * z, 1 + .12 * z, 1 + .3 * z)
        e = K(v, (.12, 0), (.26, 1)); B.pose(sent=1, sube=rebote(v, .16, .07, 18, 7), incl=(-.05, .16 * e * (1 - z), 0), cab=(-.05, -.1 * e * (1 - z), K(v, (0, .5), (.2, .55), (.5, .0))), ceja=1.4 * e, triste=.3, parp=(-.15 if not q else (1 if .62 < v < .7 or .84 < v < .92 else -.08)), boca=(.75 if not q else 0, .08 if not q else .05, -.4 if not q else -.1), ma=(.24, -.3, 1.02 if not q else .74), mb=(-.24, -.34, 1.05 if not q else .74), gira=(-1.1 if not q else 0, 0), girb=(-1.1 if not q else 0, 0))
        for i, h in enumerate(humo): u = (v * .9 + i / 5) % 1; p = B.cara.matrix_world.translation; h.location = (p.x + .06 * math.sin(i * 2 + u * 5), p.y, p.z + .3 + .35 * u); h.scale = ((.6 + 1.4 * u) * (1 - u) + .01 if q else .01,) * 3
        x = K(v, (.05, 1.5), (.62, .52)); s_ = math.sin(v * 12); andando = v < .62; W_.root.location = (x, -.12, .03 * abs(s_) if andando else 0); W_.pose(incl=(.03, 0, 0), cab=(-.04, .05 * math.sin(v * 7), .1), ceja=.9, parp=parpadeo(t, .05), boca=(.55, .1, 1.3), ma=(.16, -.5, .9), mb=(-.16, -.5, .9), gira=(.1, .2), girb=(.1, .2), paso=v * 12 if andando else 0); p = (en_(W_, 0) + en_(W_, 1)) / 2; PC.location = p + Vector((0, -.09, .03)); PC.rotation_euler = (.35, 0, 0)
    return dict(r=r, act=B.todos() + W_.todos() + FL + hijos(PC) + humo, an=an, sinhuella=1, cabeza=[B, W_], punto=lambda: tuple(PC.location + Vector((0, 0, .1))), cam=((.08, -4.0, 1.62), (.08, 0, 1.08), 50, (.1, -.3, 1.1), 3.8))
def en_(m, i, d=(0, -.05, 0)): return mano(m, i) @ Vector(d)
def s09(t0, t1):   # la serpiente se come la galleta de Mathi
    r = lleno((0, -.3, 1.1)); servida3(r, (.36, -1.0, .12)); PG = plato_de('galletas', .95); PG.location = (.02, -.72, ZM); r['near'] += hijos(PG); M = base('math', (-.45, .0, 0), .1); U = base('murc', (.47, .0, 0), -.1); orejas(U); A, Z = andres((.02, .72, 0)); g, g2 = galleta(1.25), galleta(1.1)
    r['near'] += hijos(silla(-.45, .05, .1)) + hijos(silla(.47, .05, -.1))
    def an(t):
        v = t - t0; m1 = .58; p0 = (-.24, -.52, 1.0); com = v > m1; sus = K(v, (m1, 0), (m1 + .12, 1)); M.pose(sent=1, sube=rebote(v, m1, .06, 17, 7), incl=(-.02 - .08 * sus, 0, 0), cab=(.0, .06 * math.sin(v * 17) * sus, K(v, (0, -.1), (.5, -.2), (.9, -.35))), ceja=.6 + .8 * sus, cejag=.45 * sus * (v > .95), parp=.1 - .2 * sus, mirada=(K(v, (0, -.1), (.8, -.1), (.95, .25)), K(v, (0, -.1), (.8, .0), (.95, .25))), boca=labios('n', t, -.35, .09, 1.35) if dice('n', t) else ((.45, .085, 1.1) if not com else (.35, .06, -.6)), ma=(.2, -.52, 1.0) if v < .95 else (.32, -.42, 1.12), tipoa='puno' if v < m1 else 'relax', gira=(-.4, .5), mb=(-.24, -.34, .74) if v < .9 else (-.34, -.3, 1.08), girb=(0, 0) if v < .9 else (-1.1, 0))
        k = de(M, (0, 0, 0)); h = en_(M, 0, (0, -.1, .01)); g.location = h if not com else (0, 0, -5); g.rotation_euler = (1.35, .2, 0); U.pose(sent=1, incl=(0, 0, 0), cab=(.0, .03 * math.sin(v * 9), K(v, (0, .0), (m1, .3))), ceja=.6 + .5 * sus, parp=.05, mirada=(-.25 * sus, .1), boca=masca_(v) if not com else (.55, .09, 1.0), ma=(.2, -.34, .74), mb=(-.13, -.45, .96), girb=(-.4, .5)); g2.location = en_(U, 1, (0, -.09, .01)); g2.rotation_euler = (1.35, -.2, 0)
        A.pose(sube=.06, incl=(0, .02 * math.sin(v * 5), 0), cab=(-.05, .04 * math.sin(v * 6), 0), ceja=.7, parp=parpadeo(t, .15), boca=(.45, .095, 1.2) if v < .9 else (.3, .1, 1.4), ma=(.24, -.3, .8), mb=(-.24, -.3, .8)); hp = Vector((-.24, -.62, 1.02)) if v < 0 else h + Vector((0, -.02, .03)); alto = Vector((.12, .3, 1.98)); q = K(v, (.1, 0), (m1, 1), (m1 + .06, 1), (m1 + .45, 0)); p = alto.lerp(hp, q); d = Vector((-.2, -1, -.15)).lerp(Vector((-.35, -.65, -.75)), q); ab = K(v, (.3, 0), (m1 - .06, 1), (m1 + .01, .15), (m1 + .3, .15)); Z.va(t, p, d, ab if not com else .25 * abs(math.sin(v * 16)), .25 + .1 * q, .1, 1.0)
        if com and v < m1 + .5: g.location = p; g.rotation_euler = (1.2, 0, 0)
    return dict(r=r, act=M.todos() + U.todos() + A.todos() + Z.todos() + hijos(g) + hijos(g2), an=an, cabeza=[M, U, A], cam=((0, -3.75, 1.72), (0, 0, 1.18), 48, (0, -.35, 1.15), 3.8))
def masca_(v): return (.02, .055 + .012 * math.sin(v * 16), .6)
def s10(t0, t1):   # portazo: vuelve el del traje
    r = sala('triste', (1.95, 2.3, 1.2), .95, None, lambda x, y: x > .8, 6); H_ = crea('traje'); corbata(H_); P = r['puerta']; calle_luz(170, (.55, .7, 1), (1.95, 4.5, 2.6)); foco('contra', (2.3, 5.2, 1.7), (1.95, 3, 1.1), 160, (.5, .66, 1), .9)
    def an(t):
        v = t - t0; P.rotation_euler = (0, 0, -K(v, (0, .15), (.16, 1.75)) - rebote(v, .16, .2, 14, 6)); y = K(v, (.1, 3.7), (.9, 2.3)); mv = .05 < v < .9; vo = dice('h', t)
        andar(H_, t, 1.95, y, 0, 9, paso=t * 9 if mv else 0, cejag=K(v, (.9, .7), (1.1, .1)), ceja=K(v, (.9, -.2), (1.15, .7)), parp=K(v, (.9, .3), (1.1, .12)), pinf=.35, triste=0, cab=(.04, K(v, (.95, 0), (1.2, .08)), K(v, (.75, 0), (1.0, -.5), (1.3, .4), (1.7, .4), (1.95, 0))), mirada=(K(v, (.7, 0), (.95, -.3), (1.25, .3), (1.7, .3), (1.9, 0)), 0), boca=labios('h', t, .15, .074, 1.0) if vo else (0, .07, -.4), ma=(.27, -.08 + .1 * math.sin(t * 9) * mv, .5), mb=(-.27, -.08 - .1 * math.sin(t * 9) * mv, .5))
        if not mv: H_.root.location.z = 0; H_.root.rotation_euler = (0, 0, 0)
    return dict(r=r, act=H_.todos() + hijos(P), an=an, andan=1, cam=((1.98, -.5, .95), (1.95, 2.6, 1.05), 54, (1.95, 2.35, 1.2), 2.4))
MUDO = dict(boca=(0, .05, -.3), ma=(.18, -.3, .72), mb=(-.18, -.3, .72), ceja=.8, triste=.5, parp=.0, cab=(0, 0, 0))
def s11(t0, t1):   # la carcajada
    r = sala('triste', (0, -.3, 1.2), .95, None, pasillo(1.1), 6); fondo(FON[:5], 1, 0, **MUDO); H_ = crea('traje', (0, 0, 0)); corbata(H_)
    def an(t): v = t - t0; f = v * 25; j = abs(math.sin(f * .5)); q = K(v, (0, 0), (.15, 1)); H_.pose(sube=.03 * j, incl=(-.16 * q, .02 * math.sin(f), 0), cab=(-.26 * q + .06 * j, .06 * math.sin(f * .5), 0), ceja=.6, cejag=.35, parp=.75, pinf=.7, boca=(.55 + .45 * j, .1, .9), ma=(.12, -.33, .7), tipoa='relax', gira=(-.2, .9), mb=(-.3, -.24, .95 + .04 * j), tipob='indice', girb=(.4, 0))
    return dict(r=r, act=H_.todos(), an=an, cam=((.05, -2.35, 1.0), (0, 0, 1.15), 60, (0, -.28, 1.2), 2.4))
def s12(t0, t1):   # «te quedan cinco días, Julián»
    r = sala('triste', (0, -.3, 1.15), 1.1, None, pasillo(1.2), 7); fondo([('q3', -.95, 1.15, .2), ('q8', .1, 1.35, 0), ('q5', 1.0, 1.1, -.2), ('q2', -.45, 1.55, .1)], 1, 0, **MUDO); H_ = crea('traje', (-.36, .02, 0), .6); corbata(H_); J = crea('julian', (.44, .05, 0), -.42)
    def an(t):
        v = t - t0; vo = dice('h', t); q = K(v, (0, 0), (.4, 1)); k = abs(math.sin(v * 5)); severo(H_, t, incl=(.14 * q, 0, 0), cab=(.04, .05, .12), mirada=(.12, -.05), cejag=.55, ceja=.1, parp=.3, boca=labios('h', t, .55, .085, 1.0) if vo else (.15, .09, 1.0), ma=(.17, -.42, .96 + .03 * k), tipoa='indice', gira=(0, 0), mb=(-.26, -.1, .52))
        triste(J, t, sent=0, sube=-.03, incl=(-.1 * q, 0, 0), cab=(K(v, (0, -.05), (1.2, .06), (2, .16)), 0, -.05), mirada=(-.2, K(v, (0, .1), (1.4, -.2))), ceja=1.0, pinf=.5, parp=parpadeo(t, .06), boca=(0, .05, -.8), ma=(.09, -.28, .72), mb=(-.09, -.28, .72))
    return dict(r=r, act=H_.todos() + J.todos(), an=an, cam=((0, -3.35, 1.22), (0, 0, 1.03), 50, (0, -.3, 1.15), 2.6))
def s13(t0, t1):   # «y te faltan cincuenta y seis»… y una serpiente se fija en su corbata
    r = sala('triste', (0, -.3, 1.2), 1.0, None, pasillo(1.1), 7); fondo([('q3', -1.0, 1.15, .2), ('q8', -.2, 1.4, 0)], 1, 0, **MUDO); H_ = crea('traje', (-.12, 0, 0)); corbata(H_); A, Z = andres((.62, .55, 0), -.3)
    def an(t):
        v = t - t0; vo = dice('h', t); severo(H_, t, incl=(K(v, (0, 0), (1.9, .07)), 0, 0), cab=(K(v, (0, -.02), (1.6, .05)), .06, .04), mirada=(0, -.04), cejag=.6, ceja=.05, parp=.32, pinf=.5, boca=labios('h', t, .5, .085, 1.05) if vo else (.12, .095, 1.1)); A.pose(sube=.0, cab=(.0, .05, -.35), ceja=1.0, parp=.0, mirada=(-.3, -.1), boca=(0, .04, .4), ma=(.27, -.08, .5), mb=(-.27, -.08, .5))
        q = K(v, (.15, 0), (1.05, .55), (1.55, .6), (2.0, 1)); p = Vector((.52, .1, 1.72)).lerp(Vector((.12, -.36, .82)), q) + Vector((.02 * math.sin(v * 6), 0, .02 * math.sin(v * 5))); d = Vector((-.5, -.8, -.1)).lerp(Vector((-1, -.15, -.25)), q); Z.va(t, p, d, K(v, (1.6, 0), (1.95, 1)), .2, .22, 1.2)
    return dict(r=r, act=H_.todos() + A.todos() + Z.todos(), an=an, cam=((.08, -2.6, 1.14), (.08, 0, 1.13), 56, (0, -.28, 1.2), 2.8))
def s14(t0, t1):   # ¡zas! se queda sin corbata y el bar se parte de risa
    r = lleno((0, -.3, 1.1), 1.05, 12, []); X = [base(n, (x, y, 0), a) for n, x, y, a in (('q3', -1.0, .95, .2), ('q2', -.35, 1.2, .1), ('q8', .28, 1.25, -.05), ('math', 1.12, .95, -.2))]; H_ = crea('traje', (-.24, 0, 0)); A, Z = andres((.56, .3, 0), -.25); RJ = tela('corbata', (.42, .02, .03), r=.5); CO = tubos('corbata_s', [([(0, 0, -.06 * i) for i in range(6)], .032, [.5, .7, .85, 1.0, 1.15, .5])], RJ, None, 4)
    def an(t):
        v = t - t0; j = rebote(v, .02, .09, 15, 6); H_.pose(sube=max(0, j), incl=(-.06, .03 * math.sin(v * 20), 0), cab=(K(v, (0, -.1), (.3, .1), (.55, .22), (.95, -.05)), 0, K(v, (.55, 0), (.85, -.45))), ceja=1.4, triste=.6, cejag=0, parp=-.15, mirada=(K(v, (.5, 0), (.8, -.3)), K(v, (.2, 0), (.35, -.35), (.6, -.35), (.8, 0))), boca=(.6, .06, -.5), ma=(.1, -.32, .82) if v > .25 else (.32, -.3, 1.0), mb=(-.1, -.32, .8) if v > .25 else (-.32, -.3, 1.0), gira=(-.5, .9), girb=(-.5, .9))
        b = abs(math.sin(v * 11)); A.pose(sube=.04 * b, incl=(-.08, 0, 0), cab=(-.15, .05 * math.sin(v * 9), -.1), ceja=.8, parp=.7, pinf=.6, boca=(.55 + .35 * b, .1, 1.3), ma=(.09, -.29, .72), mb=(-.09, -.29, .72), gira=(-.3, .9), girb=(-.3, .9)); q = K(v, (0, 0), (.22, 1)); p = Vector((-.02, -.32, .95)).lerp(Vector((.34, -.22, 1.78)), q); d = Vector((-1, -.3, 0)).lerp(Vector((-.45, -1, -.05)), q); Z.va(t, p, d, .22, .2, .1, 1.5); bz = CO.data.splines[0].bezier_points; w = math.exp(-v * 2.2)
        for i, k in enumerate(bz): k.co = p + Vector((-.085 * i * w * 1.3 + .03 * math.sin(v * 14 + i) * i * .4, -.01 * i, -.068 * i * (1 - .7 * w)))
        for i, m in enumerate(X): b = abs(math.sin(v * 11 + i * .9)); m.pose(sube=.05 * b, incl=(-.12 + .1 * b, .05 * math.sin(v * 6 + i), 0), cab=(-.12, .06 * math.sin(v * 9 + i), 0), ceja=.7, parp=.7, pinf=.6, boca=(.5 + .45 * b, .1, 1.3), **(dict(ma=(.1, -.3, .72), mb=(-.1, -.3, .72)) if i % 2 else dict(mb=(-.3, -.42, 1.0), tipob='indice', ma=(.1, -.3, .72))))
    return dict(r=r, act=H_.todos() + A.todos() + Z.todos() + [CO] + sum([m.todos() for m in X], []), an=an, cam=((.12, -3.3, 1.36), (.12, 0, 1.16), 50, (0, -.2, 1.2), 3.4))
def s15(t0, t1):   # la silla que falta es la tuya
    Y = -2.6; r = sala('alegre', (0, Y - .2, 1.2), 1.0, None, lambda x, y: y < Y + .45 or abs(x) < .5 and y < Y + .9, 9); fondo([('q3', -1.3, Y + 1.35, .2), ('q2', -.62, Y + 1.15, .1), ('q8', .1, Y + 1.5, 0), ('q5', .85, Y + 1.2, -.1), ('q7', 1.5, Y + 1.4, -.2)], 1.0, 1); C_ = silla(.3, Y - .1, -.12); r['near'] = hijos(C_) + hijos(letrero('res_tu', (.31, Y - .2, .625), .36, .252, (-.2, 0, -.12))); J = crea('julian', (-.27, Y, 0), .1)
    def an(t):
        v = t - t0; q = K(v, (1.0, 0), (1.3, 1)); h = abs(math.sin(v * 9)) * q; J.pose(incl=(-.03 + .04 * q, .02 * math.sin(v * 2), 0), squash=rebote(v, 1.1, .03, 14, 6), cab=(.02 - .05 * abs(math.sin(v * 4)), .06 * math.sin(v * 2.2), K(v, (.95, -.05), (1.2, .3), (1.6, .3), (1.85, -.05))), mirada=(K(v, (.9, 0), (1.15, .3), (1.6, .3), (1.8, 0)), K(v, (.9, 0), (1.15, -.3), (1.6, -.3), (1.8, 0))), ceja=.95, triste=K(v, (0, .75), (1.0, .7), (1.6, .2)), parp=parpadeo(t, .05, 2.4, .9), pinf=.35, boca=labios('a', t, .75, .085, 1.1) if dice('a', t) else (.12, .09, 1.1), ma=de(J, Vector((.215, Y + .1, .9 + .03 * h))), tipoa='relax', mb=K(v, (0, (-.1, -.3, .82)), (.9, (-.1, -.3, .82)), (1.25, (-.2, -.36, .8))), tipob='relax', girb=(-.7, .5))
    return dict(r=r, act=J.todos(), an=an, nitido=1, cabeza=[J], cam=((0, Y - 2.9, 1.42), (0, Y, .93), 50, (0, Y - .1, 1.1), 3.2))
TOMAS = dict(s01=(0, 1.45, s01), s02=(1.45, 2.6, s02), s03=(2.6, 7.95, s03), s04=(7.95, 9.7, s04), s05=(9.7, 11.05, s05), s06=(11.05, 12.75, s06), s07=(12.75, 14.85, s07), s08=(14.85, 16.5, s08), s09=(16.5, 18.55, s09), s10=(18.55, 20.85, s10), s11=(20.85, 22.1, s11), s12=(22.1, 24.25, s12), s13=(24.25, 26.4, s13), s14=(26.4, 27.85, s14), s15=(27.85, 31.0, s15))
def entera(n, modo):
    """Render de cuadros completos con la cámara en movimiento y dónde cae cada cabeza (para los rótulos)."""
    import json, time
    from bpy_extras.object_utils import world_to_camera_view as w2c
    t0, t1, f = TOMAS[n]; e = f(t0, t1); sc = bpy.context.scene; pos, mira, focal, foco_, fs = e['cam']; cx = camara(pos, mira, focal, foco_, fs); cx.data.shift_y = .125   # aire arriba para el rótulo
    c = sc.cycles; im = sc.render.image_settings; im.file_format = 'JPEG'; im.quality = 95; c.max_bounces = 3; c.diffuse_bounces = 2; c.use_light_tree = False
    for m in bpy.data.materials:
        if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes: m.node_tree.nodes['Principled BSDF'].subsurface_method = 'BURLEY'
    W, H = int(1242 * ANCHO3) // 2 * 2, 2208; sc.render.resolution_x = W; sc.render.resolution_y = H; k_, n_ = [int(x) for x in os.environ.get('TROZO', '0/1').split('/')]; d = S + os.environ.get('CAP', 'cap') + f'/{n}/'; os.makedirs(d, exist_ok=True); sc.render.resolution_percentage = 25 if modo == 'prueba' else int(os.environ.get('RES', 74)); c.samples = 10; c.adaptive_threshold = .05; c.denoising_quality = 'FAST'; sc.render.use_persistent_data = True; Q = []
    for i in range(NB):
        e['an'](t0 + i / 15); bpy.context.view_layer.update(); Q.append([[p.x * W, (1 - p.y) * H] for p in (w2c(sc, cx, m.cara.matrix_world @ Vector((0, 0, .33))) for m in e['cabeza'])])
    if modo == 'prueba': e['an'](t0); sc.render.filepath = S + 'pr/s03_pan.jpg'; bpy.ops.render.render(write_still=True); json.dump(Q, open(S + 'pr/s03.json', 'w')); return
    k_ == 0 and json.dump(dict(t0=t0, t1=t1, W=W, H=H, nombres=[q[0] for q in G3.reparto()], bucle=Q), open(d + 'pos.json', 'w')); q0 = time.time()
    for i in range(k_, NB, n_):
        if os.path.exists(d + f'm{i:03d}.jpg'): continue
        e['an'](t0 + i / 15); sc.render.filepath = d + f'm{i:03d}.jpg'; bpy.ops.render.render(write_still=True); print(n, 'muñecos', i, round(time.time() - q0, 1), 's', flush=True)
if __name__ == '__main__': entera(sys.argv[1], sys.argv[2]) if sys.argv[1] == 's03' else principal(TOMAS)
