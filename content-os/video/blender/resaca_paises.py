"""«Resaca en 5 países»: cinco muñecos con la batería al 1 %, cinco desayunos… y una camarera que no sabe hablar bajito.
  python resaca_paises.py <toma> prueba t[,t…] | fijas | munecos | capas"""
import os, sys
os.environ['CARPETA'] = os.environ['FIN'] = os.environ.get('FIN', '/tmp/claude-0/s/395794575478/scratchpad/res/')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import paises_fin, comun as C; C.VOZ[:] = C.json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voces/resaca_paises.json')))   # la voz de este vídeo, no la del de fin de año
from paises_fin import *; from comida_resaca import *; import comun as C, muneco as MU, random
BLA = (.68, .68, .67)
GENTE.update(
    mexi=dict(tono=(.5, .25, .145), pelo='corto', cpelo=(.012, .009, .008), ropa=(.02, .42, .4), punto=True, pantalon=(.05, .06, .12), bigote=(.014, .01, .008), nariz=1.15, cej=1.45, zapato=(.2, .09, .03), iris=(.07, .035, .015)),
    japo=dict(tono='clara', pelo='corto', cpelo=(.01, .01, .013), ropa=BLA, camisa=(BLA, .0), pantalon=(.03, .035, .06), nariz=.85, cej=1.0, iris=(.05, .03, .02)),
    colo=dict(tono=(.42, .2, .11), pelo='rizos', cpelo=(.022, .012, .008), ropa=(.92, .6, .02), pantalon=(.03, .06, .2), nariz=1.0, cej=1.15, iris=(.1, .05, .02)),
    ingl=dict(tono=(.87, .55, .43), pelo='corto', cpelo=(.62, .17, .02), ropa=(.05, .11, .36), punto=True, pantalon=(.06, .06, .08), barba=(.55, .15, .02), nariz=1.1, cej=1.1, iris=(.1, .3, .45)),
    espa=dict(tono='media', pelo='melena', cpelo=(.045, .017, .009), ropa=(.72, .02, .04), pantalon=(.03, .03, .04), pend=(.95, .7, .2), nariz=.82, cej=1.05, labios=(.6, .03, .05), iris=(.1, .05, .02)),
    cama=dict(tono='clara', pelo='mono', cpelo=(.5, .13, .02), ropa=(.9, .88, .84), delantal=(.02, .02, .025), pantalon=(.03, .03, .04), pend=(.95, .75, .25), nariz=.8, cej=1.0, labios=(.7, .03, .06), iris=(.07, .28, .12)))
# ---------------------------------------------------------------- resaca puesta
def ojeras(m, k=1.0):
    mo = mat('ojera', (.3, .1, .2), .55, sss=.1, var=.05); L = []
    for x in (1, -1):
        for d, r, an_ in ((0, .0085, 1), (.019, .0065, .72)): L.append(([m.supo(x * .101 + .062 * an_ * math.sin(a) * 1.0, -.032 - d + .03 * (1 - math.cos(a)), .0005) for a in (-1.15, -.6, 0, .6, 1.15)], r * k, [.25, 1, 1.1, 1, .25]))
    return tubos(m.n + '_ojeras', L, mo, m.cara, 2)
def corbata(m, col=(.62, .03, .05)):   # la corbata, atada a la cabeza
    G = vacio('corbata', (0, .008, .12), m.cara); G.rotation_euler = (-.16, .05, 0); c, c2 = pl('corb', col, .5, coat=.1), pl('corb2', (.9, .7, .2), .5, coat=.1); o = torno([(.281, -.024), (.296, -.02), (.3, 0), (.296, .02), (.281, .024)], c, padre=G, seg=64, n='corbata'); o.scale = (1, .965, 1)
    N = vacio('cola', (.285, -.05, 0), G); pon(fundir([esfera((0, 0, 0), (.026, .03, .032), 16)], .006, 2, 'nudo'), c, N); N.rotation_euler = (0, 0, -.5); T_ = vacio('tela', (.012, 0, -.01), N)
    for i, (l, w_, a) in enumerate(((.3, .05, .22), (.2, .038, -.12))):
        me = bpy.data.meshes.new('pala'); K_ = 10; vs = [(x * w_ * (.45 + .75 * j / K_) * (1 if j < K_ else .02), .012 * math.sin(j * .9 + i), -l * j / K_) for j in range(K_ + 1) for x in (-.5, .5)]; me.from_pydata(vs, [], [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(K_)]); o = pon(nuevo('pala', me), c if i == 0 else c2, T_); o.modifiers.new('g', 'SOLIDIFY').thickness = .008; o.rotation_euler = (0, -a, .3); o.location = (.0, -.012 * i, 0)
    m.cola = T_; return G
def serpentina(m, cols=((.95, .1, .4), (.1, .7, .95))):   # enredada en los rizos y al cuello
    for k, c in enumerate(cols): tubos('serp%d' % k, [([(.19 * math.cos(a + k * 2) * (1 + .1 * math.sin(a * 3)), -.02 + .17 * math.sin(a + k * 2), .5 + .02 * math.sin(a * 2.3 + k) + .012 * k) for a in [i * .45 for i in range(16)]], .0095, [.5] + [1] * 14 + [.5])], pl('serp%.2f' % c[0], c, .4), m.cuerpo, 2)
def resacoso(n, loc=(0, 0, 0), a=0):
    m = crea(n, loc, a); ojeras(m)
    if GENTE[n]['pelo'] == 'corto': pon(esfera((0, .04, .068), (.266, .247, .258)), m.mp, m.cara)   # que no se vea el cuero cabelludo al agachar la cabeza
    if n == 'mexi': m.sol = gafas_sol(m)
    if n == 'japo': m.corb = corbata(m)
    if n == 'colo': serpentina(m)
    if n == 'ingl': m.cor = corona(m)
    if n == 'espa': m.gor = gorro(m, *SACA[0], giro=.34)
    return m
def mez(a, b, q):   # mezcla dos posturas
    r = {}
    for k in {**a, **b}:
        x, y = a.get(k, b.get(k)), b.get(k, a.get(k)); r[k] = (x if q < .5 else y) if isinstance(x, str) else tuple(u + (w_ - u) * q for u, w_ in zip(x, y)) if hasattr(x, '__len__') else x + (y - x) * q
    return r
def chsss(m, q, p0, **k):
    """Lleva el índice a los labios (q de 0 a 1 desde la postura de mano p0); k = resto de la pose."""
    m.pose(**k); bpy.context.view_layer.update(); R_ = orienta((-.05, -.12, 1), (1, .15, 0)); M = m.cara.matrix_world @ V3((0, -.275, -.142)); d = R_.to_matrix() @ V3((.04, -.118, 0)); w_ = M + V3((0, -.03, 0)) - d; k['ma'] = tuple(V3(p0).lerp(V3(de(m, w_)), q)); m.pose(**{**k, 'tipoa': 'indice'}); o = m.manos[0]['indice']
    if q > .5: o.matrix_basis = Matrix.LocRotScale(o.location.copy(), R_.to_quaternion(), V3((-1, 1, 1)))   # con escala negativa no vale tocar solo el giro
def sube_rojo(m):
    """La cara se le pone roja de abajo arriba, como un termómetro: devuelve la función (altura en metros, fuerza)."""
    M = m.sk; N, L_ = M.node_tree.nodes, M.node_tree.links; b = N['Principled BSDF']; ant = b.inputs['Base Color'].links[0].from_socket; g = N.new('ShaderNodeNewGeometry'); s_ = N.new('ShaderNodeSeparateXYZ'); mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[7].default_value = (.78, .012, .004, 1)
    L_.new(g.outputs['Position'], s_.inputs[0]); L_.new(s_.outputs[2], mr.inputs[0]); L_.new(mr.outputs[0], mx.inputs[0]); L_.new(ant, mx.inputs[6]); L_.new(mx.outputs[2], b.inputs['Base Color'])
    def pone(z, f=.9): mr.inputs[1].default_value = z - .06; mr.inputs[2].default_value = z + .03; mr.inputs[3].default_value = f; mr.inputs[4].default_value = 0
    return pone
def bocanadas(m, n=11, sem=3):
    """Humo de locomotora por las dos orejas."""
    rg = random.Random(sem); hu = mat('humo', (.93, .92, .95), .95, emi=.14, sss=.3, var=.02); M3 = []; L = []
    for q in range(3): r3 = random.Random(q); o = fundir([esfera((r3.uniform(-.55, .55), r3.uniform(-.5, .5), r3.uniform(-.5, .5)), r3.uniform(.45, .75), 14) for _ in range(7)], .09, 3, 'humo'); M3.append(o.data); bpy.context.collection.objects.unlink(o)
    for x in (1, -1):
        for k in range(n): o = nuevo('humo', M3[k % 3]); pon(o, hu); L.append((o, x, k / n, rg.uniform(.8, 1.25), rg.uniform(0, 6)))
    def pone(v, f=1.0):
        bpy.context.view_layer.update(); M = m.cara.matrix_world
        for o, x, a, k, g in L:
            u = (v * 2.3 + a) % 1; viva = f > .02 and v * 2.3 + a >= 1; p = M @ V3((x * .3, .03, .0)) + V3((x * (.04 + .62 * u ** .8), .02, .42 * u * u)); e = (.028 + .125 * u) * k * min(1, u * 9) * min(1, (1 - u) * 5) * f if viva else 0; o.location = p; o.scale = (max(.0005, e),) * 3; o.rotation_euler = (g, g + u * 2, 0)
    return [o for o, *_ in L], pone
# ---------------------------------------------------------------- comedores de cada país
def cuarto(n, pared, zoc=None, suelo=((.4, .2, .1), (.2, .09, .04)), f=(0, -.3, 1.1), esc=1.0, modo='alegre', zh=1.0):
    """Habitación sencilla: suelo, pared del fondo y laterales, zócalo de azulejo y luz de retrato."""
    caja((0, 0, -.05), (8, 9, .1), madera('suelo_' + n, *suelo, .36, 0, .8, .3, .16), 0, 'suelo'); p = mat('pared_' + n, pared, .8, bump=.5, esc=22, var=.05); caja((0, 2.35, 1.7), (7, .1, 3.5), p, 0, 'pared_f'); [caja((x * 2.5, 0, 1.7), (.1, 9, 3.5), p, 0, 'pared_l') for x in (1, -1)]
    if zoc:
        M = azulejo(); bk = [q for q in M.node_tree.nodes if q.type == 'TEX_BRICK'][0]; bk.inputs['Color1'].default_value, bk.inputs['Color2'].default_value, bk.inputs['Mortar'].default_value = [(*c, 1) for c in zoc]; caja((0, 2.28, zh / 2), (5, .04, zh), M, 0, 'zocalo'); [caja((x * 2.43, 0, zh / 2), (9, .04, zh), M, 0, 'zocalo', (0, 0, math.pi / 2)) for x in (1, -1)]; caja((0, 2.25, zh + .02), (5, .07, .05), NOGAL(0), .01, 'liston')
    luces(modo, f, esc); return dict(near=[])
def ventana(x, z, w_, h_, tex, e=1.6, marco_=(.86, .82, .74), y=2.28):
    caja((x, y, z), (w_ + .16, .08, h_ + .16), pl('marco_v%.2f' % marco_[0], marco_, .45), .02, 'marco_v'); plano((x, y - .045, z), w_, h_, mat('vista_' + tex, img=T + tex + '.png', r=.5, emi=e), n='vista'); [caja((x, y - .055, z), d, pl('marco_v%.2f' % marco_[0], marco_, .45), .005, 'cruz') for d in ((.035, .03, h_), (w_, .03, .035))]; caja((x, y - .1, z - h_ / 2 - .1), (w_ + .3, .2, .05), pl('marco_v%.2f' % marco_[0], marco_, .45), .01, 'alfeizar')
def maceta(x, y, z, r=.11, h=26, col=(.55, .2, .08), sem=1, alto=.5):
    torno([(0, 0), (r * .7, 0), (r, r * 1.5), (r * 1.1, r * 1.55), (r * 1.1, r * 1.8), (r * .92, r * 1.8), (0, r * 1.6)], pl('tiesto%.2f' % col[0], col, .6, coat=.1), (x, y, z), 32, 'maceta'); rg = random.Random(sem); L = []
    for i in range(h): a = rg.uniform(0, 6.28); b = V3((x, y, z + r * 1.7)); t_ = b + V3((math.cos(a) * alto * .55 * rg.random(), math.sin(a) * alto * .5 * rg.random(), alto * rg.uniform(.45, 1))); L.append(([b, b.lerp(t_, .55) + V3((0, 0, .06)), t_], .016, [.4, 1.3, .15]))
    tubos('matas', L, mat('mata', (.04, .22, .05), .5, var=.25), None, 2)
def picado(y, z, x0=-2.3, x1=2.3, n=8):   # papel picado de verdad: con sus agujeros
    cae = .2; f = lambda u: V3((x0 + (x1 - x0) * u, y, z - cae * math.sin(math.pi * u))); tubos('cuerda', [([f(i / 12) for i in range(13)], .006, [1] * 13)], mat('cuerda', (.8, .78, .7), .8)); w_ = (x1 - x0) / n * .93
    for i in range(n):
        k = 'picado%d' % (i % 5); nu = k not in MU.MATS; M = mat(k, img=T + k + '.png', r=.8, emi=.25)
        if nu: N = M.node_tree; N.links.new([q for q in N.nodes if q.type == 'TEX_IMAGE'][0].outputs['Alpha'], N.nodes['Principled BSDF'].inputs['Alpha'])
        p = f((i + .5) / n); o = plano(p + V3((0, 0, -w_ * .38)), w_, w_ * .76, M, n='picado'); d = f((i + .6) / n) - f((i + .4) / n); o.rotation_euler = (math.pi / 2 + .05 * (-1) ** i, -math.atan2(d.z, d.x), 0)
def sala_mx():
    r = cuarto('mx', (.85, .2, .22), ((.02, .12, .42), (.9, .62, .1), (.85, .8, .7)), ((.5, .2, .1), (.28, .1, .05))); ventana(-1.15, 1.75, .95, 1.05, 'v_mx', 2.2, (.02, .36, .42)); picado(1.5, 2.75); picado(.4, 2.95, n=7); md = madera('est_mx', (.02, .3, .34), (.01, .18, .2), .5, 0); caja((1.2, 2.18, 1.62), (1.3, .22, .05), md, .01, 'estante_m')
    for x, c, h in ((.75, (.05, .2, .5), 1.0), (1.02, (.85, .5, .05), .8), (1.3, (.6, .05, .04), 1.1), (1.62, (.02, .4, .3), .85)): torno([(0, 0), (.06, 0), (.1, .07 * h), (.105, .13 * h), (.06, .2 * h), (.055, .24 * h), (.075, .26 * h)], pl('jarro%.2f' % c[0], c, .2, coat=.9), (x, 2.16, 1.645), 32, 'jarro')
    maceta(1.95, 1.7, 0, .2, 10, sem=4); ca = mat('cactus', (.05, .26, .07), .5, bump=.6, var=.15); pon(fundir(capsula((1.95, 1.7, .3), (1.95, 1.7, 1.15), .1, n=12) + capsula((1.95, 1.7, .7), (2.18, 1.7, .72), .055) + capsula((2.18, 1.7, .72), (2.18, 1.7, 1.02), .055) + capsula((1.95, 1.7, .55), (1.72, 1.7, .57), .05) + capsula((1.72, 1.7, .57), (1.72, 1.7, .8), .05), .016, 3, 'cactus'), ca); return r
def sala_jp():
    r = cuarto('jp', (.62, .55, .42), None, ((.62, .52, .26), (.5, .4, .18)), modo='alegre', esc=.95); pa, md = mat('shoji', (.98, .9, .74), .8, emi=.75, var=.02), madera('hinoki', (.3, .15, .06), (.16, .07, .025), .5, 2); caja((0, 2.25, 1.35), (4.9, .03, 2.3), pa, 0, 'shoji')
    [caja((x, 2.21, 1.35), (.05 if i % 4 else .11, .05, 2.3), md, .004, 'liston_j') for i, x in enumerate([-2.4 + .3 * k for k in range(17)])]; [caja((0, 2.2, z), (4.9, .05, .04 if 0 < i < 5 else .1), md, .004, 'liston_j') for i, z in enumerate((.2, .62, 1.04, 1.46, 1.88, 2.5))]; caja((0, 2.15, 2.68), (4.9, .2, .14), md, .01, 'dintel')
    [caja((x, 1.95, 2.0), (.42, .02, .8), pl('noren', (.03, .06, .22), .8, coat=0), .004, 'noren') for x in ()]
    for x in (-1.5, 1.5): torno([(0, .24), (.09, .24), (.2, .16), (.235, 0), (.2, -.16), (.09, -.24), (0, -.24)], mat('farol_b', (1, .85, .6), .7, emi=1.6, var=0), (x, 1.2, 2.35), 32, 'farolillo'); torno([(.08, -.25), (.1, -.25), (.1, -.22), (.08, -.22)], NEG_(), (x, 1.2, 2.35), 24, 'farolillo_n')
    maceta(-1.75, 1.75, .45, .15, 30, (.05, .09, .16), 2, .5); caja((-1.75, 1.75, .22), (.5, .4, .44), md, .01, 'mueble'); return r
NEG_ = lambda: pl('negro_t', (.025, .02, .025), .4)
def sala_co():
    r = cuarto('co', (.9, .62, .16), ((.75, .1, .07), (.9, .85, .72), (.6, .5, .4)), ((.42, .16, .08), (.24, .08, .04)), zh=.9); ventana(-.95, 1.72, 1.25, 1.0, 'v_co', 1.9, (.03, .2, .5)); maceta(-1.35, 2.02, 1.18, .08, 16, sem=3, alto=.28); maceta(-.5, 2.02, 1.18, .08, 16, (.2, .3, .6), 5, .26); caja((1.35, 1.95, .45), (1.6, .55, .9), pl('cocina_co', (.03, .2, .5), .4), .02, 'fogon'); caja((1.35, 1.92, .93), (1.7, .62, .06), mat('encimera', (.5, .48, .44), .3, coat=.4), .015, 'encimera')
    al = mat('aluminio', (.75, .75, .76), .28, metal=1)
    for x, k in ((1.0, 1.0), (1.5, .8)): torno([(0, 0), (.15 * k, 0), (.16 * k, .01), (.16 * k, .19 * k), (.17 * k, .2 * k), (.165 * k, .215 * k), (.05, .245 * k), (0, .25 * k)], al, (x, 1.9, .96), 44, 'olla'); pon(esfera((x, 1.9, .96 + .26 * k), .022, 14), NEG_())
    caja((1.2, 2.2, 1.95), (1.3, .05, .05), NOGAL(0), .01, 'colgador')
    for i, (x, r_) in enumerate(((.75, .11), (1.1, .14), (1.5, .1), (1.75, .12))): o = torno([(0, 0), (r_ * .9, 0), (r_, .01), (r_ * 1.02, .05)], al if i % 2 else pl('peltre', (.75, .06, .05), .25, coat=.8), (x, 2.14, 1.72), 36, 'sarten'); o.rotation_euler = (math.pi / 2, 0, 0); tubos('mango', [([(x, 2.13, 1.72 + r_), (x, 2.13, 1.96)], .011, [1, 1])], NEG_())
    return r
def sala_uk():
    r = cuarto('uk', (.62, .56, .42), None, ((.22, .09, .045), (.1, .04, .02)), esc=.95); ve = pl('pub', (.015, .1, .06), .3, coat=.7); caja((0, 2.27, .65), (5, .05, 1.3), ve, 0, 'friso'); [caja((-2.3 + .58 * i, 2.23, .65), (.42, .03, .95), ve, .012, 'friso_p') for i in range(9)]; caja((0, 2.22, 1.32), (5, .1, .06), ve, .012, 'friso_l'); [caja((x * 2.42, 0, .65), (.05, 9, 1.3), ve, 0, 'friso_s') for x in (1, -1)]; ventana(-.95, 2.0, 1.1, 1.0, 'v_uk', 1.5, (.015, .1, .06))
    for x, z, w_, h_ in ((.55, 1.95, .5, .62), (1.25, 2.05, .6, .46), (1.95, 1.9, .42, .55)): caja((x, 2.25, z), (w_ + .07, .05, h_ + .07), mat('oro_v', (.6, .36, .1), .35, metal=.8), .012, 'cuadro'); plano((x, 2.22, z), w_, h_, mat('perro', img=T + 'perro.png', r=.5), n='lienzo')
    for x in (-1.9, .2, 2.0): torno([(.0, .1), (.05, .1), (.13, -.06), (.12, -.06), (.04, .08)], mat('tulipa', (1, .75, .4), .4, emi=2.2, var=0), (x, 1.6, 2.5), 28, 'tulipa')
    return r
def resaca_es(f=(0, -.4, 1.1), esc=1.0, **k): return tasca(f, esc, **k)
def mesa_de(r, y=-.62, rad=.6): r['near'] += hijos(mesa(0, y, r=rad))
def cae(v, t0, z0, z1, d=.17):   # caída con rebote
    if v < t0 - d: return None
    if v < t0: u = (v - t0 + d) / d; return z0 + (z1 - z0) * u * u
    return z1 + abs(osc(v - t0, .05, 22, 9))
# ---------------------------------------------------------------- 1. La barra: cinco resacosos y una bandeja
BZ = .74; FILA = [('mexi', -1.14), ('japo', -.57), ('colo', 0), ('ingl', .57), ('espa', 1.14)]
TUMBADO = dict(
    mexi=dict(y=.36, p=dict(sube=-.1, incl=(.42, 0, 0), cab=(-.4, .1, 0), parp=.8, ceja=-.2, triste=.5, boca=(.12, .06, -.6), ma=(.3, -.4, .78), mb=(-.3, -.4, .78))),
    japo=dict(y=.45, p=dict(sube=.11, incl=(.72, 0, 0), cab=(.45, .05, 0), parp=1, ceja=0, triste=.5, boca=(0, .05, -.3), ma=(.27, -.62, .78), mb=(-.27, -.62, .78))),
    colo=dict(y=.38, x=-.13, p=dict(sube=.05, incl=(.5, 0, 0), cab=(-.25, .98, .2), parp=.95, ceja=0, triste=.6, boca=(.35, .05, -.3), ma=(.3, -.42, .78), mb=(-.32, -.3, .78))),
    ingl=dict(y=.36, p=dict(sube=-.1, incl=(.42, 0, 0), cab=(-.38, -.12, 0), parp=.85, ceja=-.2, triste=.6, boca=(.5, .06, -.4), ma=(.3, -.4, .78), mb=(-.3, -.4, .78))),
    espa=dict(y=.38, x=.17, p=dict(sube=.05, incl=(.5, 0, 0), cab=(-.25, -.98, -.2), parp=.95, ceja=0, triste=.6, boca=(.1, .05, -.4), ma=(.32, -.3, .78), mb=(-.3, -.42, .78))))
def barra_(r):
    md = madera('barra', (.34, .15, .06), (.14, .05, .02), .22, 0, 1, .7); caja((0, -.86, BZ - .035), (5.2, 2.06, .07), md, .02, 'tapa_b'); caja((0, -.9, (BZ - .07) / 2), (5.0, 1.8, BZ - .07), azulejo(), 0, 'frente_b')
def s01(t0, t1):   # ¡CLANG!
    r = tasca((0, -.2, 1.0), 1.25, x=(-9, 9), y=(-9, 1.7)); barra_(r); L = [(n, x, resacoso(n, (x, TUMBADO[n]['y'], 0))) for n, x in FILA]; BA, _ = bandeja(False); BA.scale = (1.25,) * 3; CU, TE, VA = cuchara(), tenedor(), torno([(0, 0), (.036, .002), (.042, .1), (.039, .1), (.033, .008), (0, .008)], mat('acero', (.8, .8, .8), .18, metal=1), seg=32, n='vasito'); CU.scale = TE.scale = (1.3,) * 3; TC = .2; CO, con = papelillos(60, ((-1.7, 1.7), (-.5, 1.3), (.9, 2.6)), 4)
    pa = [o for i in range(60) for o in [plano((random.Random(i).uniform(-1.5, 1.5), random.Random(i + 50).uniform(-1.8, .0), BZ + .002 + i * .0001), .05, .03, mat('conf%d' % (i % 6), CONF[i % 6], .35, emi=.12), (0, 0, i), 'confeti_b')]]
    def an(t):
        v = t - t0; con(v)
        for i, (n, x, m) in enumerate(L):
            tr = TC + .03 + .022 * abs(i - 2); q = K(v, (tr, 0), (tr + .09, 1)); ca = 1.5 + .13 * i; d = K(v, (ca, 0), (ca + .17, 1)) ** 1.5; s_ = math.sin(v * 46 + i); T_ = TUMBADO[n]; su = max(0, osc(v - tr - .03, .17, 13, 6)); gi = (x * -.28) * K(v, (.75, 0), (.95, 1))
            duerme = dict(T_['p']); duerme['sube'] = T_['p']['sube'] + .008 * math.sin(v * 3.1 + i); des = dict(sube=su, incl=(-.05, .012 * s_, 0), cab=(.03 * s_ * math.exp(-max(0, v - tr) * 2), .03 * s_ * math.exp(-max(0, v - tr) * 2), gi), parp=-.15, ceja=1.5, triste=.75, mirada=(gi * .9, -.35 * (v > .8)), boca=(.62, .062, -.5) if v < .95 else (.3, .07, -.7), ma=K(v, (tr + .3, (.37, -.3, 1.0)), (tr + .5, (.335, -.02, 1.24))), mb=K(v, (tr + .3, (-.37, -.3, 1.0)), (tr + .5, (-.335, -.02, 1.24))), gira=(-.8, 0), girb=(-.8, 0))
            golpe = max(0, osc(v - ca - .17, .03, 30, 10)); p = mez(duerme, des, q * (1 - d)); p['sube'] += golpe; m.root.location = (x + T_.get('x', 0) * (1 - q * (1 - d)), T_['y'], 0); m.pose(**p)
            if n == 'mexi': m.sol.location = (0, -.012 * (1 - q) - .02 * q * (1 - d), -.045 * (1 - q * (1 - d)) + .09 * max(0, osc(v - tr, .6, 12, 5))); m.sol.rotation_euler = (0, .14 - .1 * q, 0)
            if n == 'japo': m.cola.rotation_euler = (0, 0, 0) if v < tr else (osc(v - tr, .7, 16, 4), osc(v - tr, .9, 14, 4), 0)
            if n == 'espa': m.gor.location = V3((-.03, .03, .255)) + V3((0, 0, max(0, osc(v - tr, .22, 11, 5))))
        # la bandeja: cae, bota y se queda bailando como una moneda
        if v < TC: u = v / TC; BA.location = (.04, -1.0 + .05 * u, BZ + .36 * (1 - u) * (1 + .6 * u)); BA.rotation_euler = (.75 - .45 * u, .5 - .2 * u, 0)
        else:
            c = v - TC; h = .2 * 4 * (c / .3) * (1 - c / .3) if c < .3 else .07 * 4 * ((c - .3) / .16) * (1 - (c - .3) / .16) if c < .46 else 0; w_ = max(0, .34 * (1 - c / 1.35)); g = 10 * c + 16 * c * c; BA.rotation_euler = (w_ * math.cos(g), w_ * math.sin(g), c * 2); BA.location = (.04, -.95 - .03 * min(1, c * 2), BZ + .003 + h + .25 * math.sin(w_))
        for o, x1, al, gi_, tt in ((CU, -.5, .62, 15, .55), (TE, .58, .7, -13, .6), (VA, .3, .46, 9, .5)):
            if v < TC: o.location = BA.matrix_world @ V3((x1 * .15, .03, .02)) if False else V3((.04 + x1 * .16, -.95, BZ + .36 * (1 - v / TC) * (1 + .6 * v / TC) + .05)); o.rotation_euler = (.5, .3, x1 * 3)
            else: u = min(1, (v - TC) / tt); o.location = (.04 + x1 * (.16 + .84 * u), -.95 - .25 * u, BZ + (.012 if o is not VA else .0) + al * 4 * u * (1 - u)); o.rotation_euler = (gi_ * u * (1 - u) * 1.5, (gi_ * .6 * u * (1 - u)) + (0 if o is not VA else 0), x1 * 3 + gi_ * .5 * u)
            if o is VA: o.rotation_euler = (0, math.pi / 2 * min(1, max(0, v - TC) / tt) if v > TC else .4, .5); o.location.z += .04 * min(1, max(0, v - TC) / tt)
    act = sum([m.todos() for *_, m in L], []) + hijos(BA) + hijos(CU) + hijos(TE) + [VA] + CO; near = [o for o in bpy.data.objects if o.name.startswith(('tapa_b', 'frente_b', 'reposa', 'confeti_b'))]
    return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, tapa_obj=[], puntos=lambda: [(.04, -.95, BZ)], sombras=lambda: [((o.location.x, o.location.y, BZ + .001), .2 if o is BA else .06, max(0, o.location.z - BZ) * 2) for o in (BA, CU, TE, VA)], tapan=('tapa_b', 'frente_b', 'reposa'), cabeza=[m for *_, m in L], cam=((.0, -5.2, 2.5), (0, 0, 1.23), 37, (0, .0, 1.0), 10))
# ---------------------------------------------------------------- 2. México
def s02(t0, t1):   # «México: chilaquiles…»
    r = sala_mx(); mesa_de(r); CH = chilaquiles(1.3); CH.location = (0, -.72, ZM); r['near'] += hijos(CH); M0 = resacoso('mexi', (0, .2, 0)); F_ = tenedor(); tr_ = nuevo('totopo_f', totopo(mat('totopo'))); pon(tr_, mat('totopo'), F_); tr_.location = (0, -.01, .006); tr_.scale = (.8,) * 3; tr_.modifiers.new('g', 'SOLIDIFY').thickness = .006; o = pon(esfera((0, -.012, .018), (.035, .026, .012), 14), mat('salsa_r'), F_); TB = .98
    def an(t):
        v = t - t0; q = K(v, (.3, 0), (.5, .0), (TB, 1)); b = K(v, (TB - .2, 0), (TB - .05, 1), (TB + .05, 1), (TB + .13, 0)); ma = K(v, (TB + .1, 0), (TB + .2, 1)); s_ = math.sin(v * 4); hel = v > TB + .36
        M0.pose(sube=-.02 * (1 - q), incl=(.16 - .06 * q, .03 * s_ * (not hel), 0), cab=(.1 - .12 * q, -.16 * (1 - q), 0), ceja=.0 + .7 * b + 1.3 * hel, triste=.6 * (1 - hel), parp=.55 if not hel else -.15, boca=(.75 * b, .07, .2) if v < TB + .06 else (.03 + .1 * abs(math.sin(v * 17)) * (not hel), .05, .2 if not hel else -.5), ma=K(v, (.25, (.2, -.62, .84)), (.45, (.2, -.66, .9)), (TB, (.14, -.56, 1.02)), (TB + .12, (.15, -.56, 1.02)), (TB + .35, (.3, -.5, .86))), mb=K(v, (.2, (-.3, -.06, 1.24)), (.55, (-.32, -.42, .74))), tipoa='puno', gira=(-.3, .2), girb=(-.6, 0) if v < .4 else (0, 0)); bpy.context.view_layer.update()
        M0.sol.location = (0, -.01, -.035 + .012 * hel); M0.sol.rotation_euler = (0, .1, 0); bo = M0.cara.matrix_world @ V3((0, -.31, -.155)); h = en(M0, 0, (0, -.05, .0)); pl_ = V3((.02, -.8, ZM + .19)); pu = pl_.lerp(bo, q) + V3((0, -.06 * math.sin(math.pi * q), .03 * math.sin(math.pi * q))) if v < TB + .1 else bo.lerp(V3((.26, -.72, .96)), K(v, (TB + .1, 0), (TB + .35, 1))); F_.location = pu; d = (h - pu); F_.rotation_euler = d.to_track_quat('Y', 'Z').to_euler(); vis_([tr_, o], v < TB + .07 and v > .0)
    act = M0.todos() + hijos(F_); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0]), cabeza=[M0], puntos=lambda: [(0, -.72, ZM + .25)], cam=((-.95, -3.3, 1.62), (-.02, 0, 1.05), 50, (0, -.3, 1.15), 5))
def s03(t0, t1):   # «¡que pican más que la cruda!»
    r = sala_mx(); mesa_de(r); CH = chilaquiles(1.3); CH.location = (0, -.72, ZM); r['near'] += hijos(CH); M0 = resacoso('mexi', (0, .1, 0)); rojo = sube_rojo(M0); HU, hum = bocanadas(M0); SU = sudor(M0); TS = .78
    def an(t):
        v = t - t0; q = K(v, (.02, .72), (TS, 1.56)); s_ = math.sin(v * 52); x = v > TS; f = K(v, (TS, 0), (TS + .08, 1)); k = max(0, v - TS); tem = .012 * s_ * min(1, v / .5); rojo(q, .93); SU(t * 1.6, K(v, (.3, 0), (.6, 1.2)))
        M0.root.location = (tem, .1, max(0, osc(k, .07, 16, 5)) if x else 0); ab = abs(math.sin(v * 15)); M0.pose(squash=.05 * (1 - f) * K(v, (.2, 0), (TS, 1)), incl=(.04 - .07 * f, .02 * s_ * f, 0), cab=(.05 - .15 * f, .03 * s_ * f, 0), ceja=.6 + 1.1 * f, triste=.8 * f, cejag=.3 * (1 - f), parp=-.16, mirada=(0, 0) if not x else (.1 * math.sin(v * 31), 0), boca=(.03, .05, -.6 - .3 * math.sin(v * 30)) if not x else (.78 + .22 * ab, .078, -.3), ma=(.28, -.42, .76) if v < TS - .05 else (.3 + .06 * math.sin(v * 33), -.42, 1.0 + .03 * s_), mb=(-.28, -.42, .76) if v < TS - .05 else (-.3 + .06 * math.sin(v * 33), -.42, 1.0 - .03 * s_), gira=(-.6, 1.1) if x else (0, 0), girb=(-.6, 1.1) if x else (0, 0))
        M0.sol.location = (0, -.005 - .25 * k - .1 * f, -.03 + .006 * s_ + (4.6 * k - 2.2 * k * k if x else 0)); M0.sol.rotation_euler = (-9 * k, .06 * math.sin(v * 40) * (not x) + 2.5 * k, 0); hum(k, f)
    act = M0.todos() + HU; return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0]), cabeza=[M0], cam=((.12, -2.75, 1.3), (0, 0, 1.24), 49, (0, -.18, 1.2), 4))
# ---------------------------------------------------------------- 3. Japón
def mesa_jp(r, y=-.66): md = madera('mesa_j', (.3, .13, .05), (.15, .055, .02), .25, 0, 1, .6); r['near'] += [caja((0, y, ZM - .03), (1.9, .78, .06), md, .015, 'mesa_j'), caja((0, y - .1, ZM + .004), (.62, .42, .008), pl('salvamantel', (.5, .03, .025), .6, coat=0), .002, 'salvamantel')]
def s04(t0, t1):   # «Japón: sopa de miso con almejas…» (chsss)
    r = sala_jp(); mesa_jp(r); M0 = resacoso('japo', (0, .22, 0)); B, abre, HE = miso(1.15); PA = palillos(); PA.location = (.33, -.78, ZM + .014); PA.rotation_euler = (0, 0, .1); r['near'] += hijos(PA)
    def an(t):
        v = t - t0; re = K(v, (.05, 0), (.4, 1), (.6, 1), (.95, 0)); q = K(v, (.95, 0), (1.55, 1)); B.location = V3((0, -.76, ZM + .012)).lerp(V3((0, -.47, .93)), q); B.rotation_euler = (0, 0, 0); p = B.location
        M0.pose(incl=(.1 + .24 * re, 0, 0), cab=(.06 + .28 * re - .02 * q, .015 * math.sin(v * 3), 0), parp=K(v, (0, .55), (.3, 1), (.95, .9), (1.2, .5)), ceja=.1 + .3 * q, triste=.5, mirada=(0, -.35), boca=(0, .045, .1 + .35 * q), ma=(.2, p.y + .0 - .22 + .18, p.z + .1), mb=(-.2, p.y - .04, p.z + .1), gira=(-.3, 1.25), girb=(-.3, 1.25)); M0.cola.rotation_euler = (-.3 * re, 0, 0)
    act = M0.todos() + hijos(B); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0]), cabeza=[M0], puntos=lambda: [tuple(B.location + V3((0, 0, .2)))], cam=((.95, -3.3, 1.66), (.02, 0, 1.06), 48, (0, -.3, 1.15), 5))
TCL = 1.16   # cuándo suena el «clac» dentro de la toma
def s05(t0, t1):   # «…y en silencio.» clac: le retumba como un trueno
    r = sala_jp(); mesa_jp(r, -.62); M0 = resacoso('japo', (0, .2, 0)); B, abre, HE = miso(1.5); B.location = (0, -.86, ZM + .012)
    def an(t):
        v = t - t0; w_ = v - TCL; x = w_ > 0; f = K(v, (TCL, 0), (TCL + .07, 1)); s_ = math.sin(v * 58); e = math.exp(-max(0, w_) * 1.8) * x; pre = .07 * abs(math.sin(v * 26)) * (TCL - .34 < v < TCL); abre(pre + (1 + osc(w_, .25, 26, 7)) * f); HE.location.z = .118 + .05 * max(0, osc(w_, 1, 14, 8)); B.location = (.006 * s_ * e, -.86, ZM + .012 + .03 * abs(s_) * e * (w_ < .25))
        if not x: M0.root.location = (0, .2, 0); d = K(v, (.0, 0), (.25, 1)); chsss(M0, d, (.27, -.4, .78), incl=(.12, 0, 0), cab=(.02, -.06 * d, 0), ceja=.5, triste=.3, parp=.45 if v < TCL - .3 else .0, mirada=(0, 0) if v < TCL - .3 else (0, -.5), boca=(0, .035, -.1), mb=(-.27, -.45, .74)); M0.cola.rotation_euler = (0, 0, 0); M0.root.location = (0, .2, 0)
        else: M0.root.location = (.012 * s_ * e, .2 + .1 * f, max(0, osc(w_, .12, 13, 6))); M0.pose(incl=(-.16 * f, .03 * s_ * e, 0), cab=(-.14 * f + .05 * s_ * e, .06 * math.sin(v * 49) * e, 0), ceja=1.7, triste=.9, parp=-.17, mirada=(.12 * math.sin(v * 41), 0), boca=(.95, .07, -.6), ma=(.345, -.02, 1.24), mb=(-.345, -.02, 1.24), gira=(-.8, 0), girb=(-.8, 0)); M0.cola.rotation_euler = (-.6 * e, -2.2 * f + .5 * math.sin(w_ * 22) * e, 0)
    act = M0.todos() + hijos(B); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0]), cabeza=[M0], puntos=lambda: [tuple(HE.matrix_world.translation + V3((0, 0, .03)))], cam=((.0, -2.7, 1.52), (0, -.25, 1.08), 36, (0, -.5, 1.05), 9))
# ---------------------------------------------------------------- 4. Colombia
def s06(t0, t1):   # «Colombia: ¡caldo de costilla!»: la cucharita… y la abuela
    r = sala_co(); mesa_de(r); A_ = arepa(1.1); A_.location = (-.38, -.72, ZM); r['near'] += hijos(A_); M0 = resacoso('colo', (-.1, .2, 0)); Y_ = crea('yaya', (2, .1, 0), -.5); B, Q = caldo(1.3); B.location = (-.02, -.72, ZM); CU = cuchara(); CU.scale = (1.15,) * 3
    def an(t):
        v = t - t0; q = K(v, (.05, 0), (.5, 1)); so = .5 + .5 * math.sin(v * 9); x = K(v, (.5, 1.5), (.92, .6)); an_ = .5 < v < .92; L_ = K(v, (1.2, 0), (1.5, 1)); Y_.root.location = (x, .08, .03 * abs(math.sin(v * 20)) * an_); Y_.root.rotation_euler = (0, 0, -.55)
        cu = V3((-.02, -.68, ZM + .2)).lerp(V3((-.1, -.33, 1.0)), q * .82); M0.pose(incl=(.14, -.02, 0), cab=(.06, .08, .35 * K(v, (.85, 0), (1.05, 1))), ceja=.3 + .8 * (v > .95), triste=.7, parp=.5 if v < .95 else .0, mirada=(.5 * (v > .95), -.35 * (v < .95)), boca=(.16, .028, .0) if v < .95 else (.1, .05, -.4), ma=tuple(de(M0, cu + V3((.1, .03, -.02)))), mb=(-.27, -.4, .74), tipoa='puno'); bpy.context.view_layer.update(); CU.location = cu + V3((0, 0, .004 * math.sin(v * 40))); d = en(M0, 0, (0, -.05, 0)) - cu; CU.rotation_euler = d.to_track_quat('Y', 'Z').to_euler()
        ja = (.255, -.1, .58); s2 = math.sin(v * 15); Y_.pose(incl=(.04 + .14 * L_, 0, 0), cab=(.04, .1 * s2 * (v > .9) * (1 - L_), -.05), ceja=.2, cejag=.9, parp=.15, boca=(.05, .06, -.9), ma=K(L_, (0, (.27, -.1, .6)), (1, (.16, -.5, .86))), mb=K(L_, (0, (-.27, -.1, .6)), (1, tuple(de(Y_, B.location + V3((.25, -.03, .14)))))), paso=v * 20 if an_ else 0)
    act = M0.todos() + Y_.todos() + hijos(B) + hijos(CU); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0, Y_]), cabeza=[M0, Y_], puntos=lambda: [(-.02, -.72, ZM + .25)], cam=((-.5, -3.45, 1.55), (.1, 0, 1.08), 42, (0, -.3, 1.15), 5))
def s07(t0, t1):   # «¡Tómeselo todo, mijo!»: la cazuela entera
    r = sala_co(); mesa_de(r, -.5, .5); M0 = resacoso('colo', (-.46, .1, 0), 1.0); Y_ = crea('yaya', (.44, .02, 0), -1.15); B, Q = caldo(1.2); MF = mofletes(M0); rg = random.Random(2); go = mat('caldo', (.78, .4, .045), .07, coat=1, var=.18); GO = [(pon(esfera((0, 0, 0), rg.uniform(.009, .019), 12), go), rg.uniform(-1, 1), rg.uniform(.3, 1), rg.random()) for _ in range(26)]; TF = 1.34
    def an(t):
        v = t - t0; f = K(v, (0, .35), (.12, 1)); s_ = math.sin(v * 24); sal = K(v, (TF, 0), (TF + .14, 1)); ll = K(v, (.15, 0), (TF, 1)); MF(ll * (1 + .07 * s_) * (1 - .15 * sal)); M0.root.location = (-.46, .1, .02 * abs(s_) * (1 - sal)); M0.root.rotation_euler = (0, 0, 1.0 - .55 * sal)
        M0.pose(incl=(-.12 * f * (1 - sal), 0, 0), cab=(-.32 * f * (1 - sal) + .02 * s_ * (1 - sal), 0, -.35 * sal), ceja=1.5, triste=.5 * (1 - sal), parp=-.15, mirada=(0, .25 * (1 - sal)), boca=(.95, .07, -.1) if v < TF else (.0, .05, .5), ma=(.42, -.25, 1.0 + .09 * s_) if v < TF else (.3, -.2, .7), mb=(-.42, -.25, 1.0 - .09 * s_) if v < TF else (-.3, -.2, .7), gira=(-.6, 0), girb=(-.6, 0)); bpy.context.view_layer.update(); bo = M0.cara.matrix_world @ V3((0, -.27, -.15)); d = (M0.cara.matrix_world.to_3x3() @ V3((0, -1, 0))).normalized(); d = V3((d.x, d.y, 0)).normalized()
        inc = K(v, (0, .6), (.2, 1.1), (TF, 1.38), (TF + .16, .3)); ej = V3((-d.y, d.x, 0)); R_ = Matrix.Rotation(-inc, 3, ej) ; ho = V3((0, 0, .145)) ; ce = bo - R_ @ (-d * .215 + ho) ; ce = ce.lerp(V3((.1, -.32, .98)), sal); B.location = ce; B.rotation_euler = (Matrix.Rotation(-inc, 3, ej)).to_euler() if False else R_.to_euler()
        Q_ = inc < .95 and v < TF; vis_([o for o in hijos(Q) if o.type != 'EMPTY'], Q_); bpy.context.view_layer.update(); pe = V3((d.y, -d.x, 0)); h1, h2 = ce + pe * .22 + d * .03, ce - pe * .22 + d * .03; Y_.pose(incl=(.1, 0, 0), cab=(-.06, .04 * math.sin(v * 11), 0), ceja=.6, cejag=.5 * (1 - sal), parp=.1, boca=labios('y', t, .9, .08, 1.15), ma=tuple(de(Y_, h1)), mb=tuple(de(Y_, h2)), gira=(0, .9), girb=(0, .9))
        for i, (o, a, k, u0) in enumerate(GO): u = (v * 2.6 + u0) % 1; p = bo + pe * a * (.05 + .28 * u * k) + d * (.02 + .16 * u * k) + V3((0, 0, (.5 * u - 1.1 * u * u) * k * .6 - .03)); o.location = p; e = (1 - u * .5) * (.12 < v < TF); o.scale = (max(.001, e),) * 3
    act = M0.todos() + Y_.todos() + hijos(B) + [o for o, *_ in GO]; return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0, Y_]), cabeza=[M0, Y_], cam=((.05, -3.35, 1.42), (.02, 0, 1.12), 42, (0, -.1, 1.15), 5))
# ---------------------------------------------------------------- 5. Inglaterra
PLA = (0, -.68)
def plato_uk(): P = vacio('ingles', (*PLA, ZM)); loza(P, .36, 'plato_g'); return P
def montana(P):
    """Todo lo que cae en el plato: (pieza, sitio, giro, segundo en que cae)."""
    L = []; A = lambda f, x, y, z, g, t_, e=1.25: (lambda o: (setattr(o, 'scale', (e,) * 3), L.append((o, V3((x, y, z)), g, t_))))(f)
    for i, (x, y, g) in enumerate(((-.2, .1, .3), (-.22, -.02, -.2), (.2, .14, .9))): A(tostada(P), x, y, .03 + .035 * i, (.0, .08, g), .3 + .1 * i, 1.5)
    for i, (x, y) in enumerate(((.25, .05), (.2, -.08), (-.14, -.15))): A(tomate(P), x, y, .03, (0, 0, i), .5 + .08 * i, 1.6)
    for i, (x, y, z, g, t_) in enumerate(((-.08, .06, .03, .3, .36), (.08, .07, .03, -.4, .42), (.0, -.07, .03, 1.2, .48), (0, .05, .075, .8, .54), (-.07, .02, .15, 1.4, 1.2), (.07, .03, .15, .2, 1.26), (.0, .02, .24, .9, 1.62))): A(patata(P), x, y, z, (.05 * (-1) ** i, .05, g), t_, 1.5)
    for i, (x, y, z, g) in enumerate(((-.13, .1, .1, 0), (.11, .13, .1, 1), (-.0, -.1, .1, 2), (-.17, -.03, .1, 3), (.17, .0, .1, 4))): A(huevo(P, i), x, y, z, (-.16 if y < 0 else .1, .16 * (1 if x > 0 else -1), g), .8 + .08 * i, 1.75)
    for i, (x, y, z, g) in enumerate(((.1, .02, .2, .5), (.0, .08, .205, -.4), (-.1, -.0, .2, .2), (.04, -.06, .215, 1.0), (.0, .02, .235, -.1), (-.05, .02, .25, .7))): A(beicon(P, .2, i), x, y, z, (.1 * (-1) ** i, 0, g), 1.3 + .06 * i, 1.6)
    for i, (x, y, z, g) in enumerate(((-.09, .05, .275, .5), (.09, .05, .275, -.5), (0, -.03, .29, .1), (.0, .05, .345, 1.3), (-.02, .01, .4, .5))): A(salchicha(P, i), x, y, z, (0, .05 * (-1) ** i, g), 1.68 + .085 * i, 1.7)
    return L
def s08(t0, t1):   # «Inglaterra: huevos, beicon, salchichas…»: le tapan la cara
    r = sala_uk(); mesa_de(r, -.62, .64); M0 = resacoso('ingl', (0, .2, 0)); P = plato_uk(); L = montana(P); M0.mano_t = TE = tenedor()
    def an(t):
        v = t - t0; n = 0; gol = 0
        for o, p, g, tt in L:
            z = cae(v, tt, 1.5, p.z, .2); o.location = p if z is None else (p.x, p.y, z); vis_(hijos(o), z is not None); u = min(1, max(0, (tt - v) / .2)); o.rotation_euler = (g[0] + 2.2 * u, g[1] + 1.4 * u, g[2]); gol = max(gol, math.exp(-(v - tt) * 14) if v >= tt else 0); n += v >= tt
        al = an.al = n / len(L); M0.pose(sube=.02 * gol, incl=(.06 - .08 * al, 0, 0), cab=(.05 - .02 * al, .05 * math.sin(v * 7), 0), ceja=.2 + 1.2 * al, triste=.6, parp=.5 - .62 * min(1, al * 2), mirada=(.2 * math.sin(v * 9), .55 * (gol > .2)), boca=(.05 + .4 * al, .055, -.4), ma=(.36, -.42, .86 + .03 * gol), mb=(-.36, -.42, .8 + .03 * gol), tipoa='puno', tipob='puno'); bpy.context.view_layer.update(); TE.location = en(M0, 0, (.0, -.06, .0)) + V3((0, 0, .13)); TE.rotation_euler = (-math.pi / 2, 0, 0)
    act = M0.todos() + list(dict.fromkeys(hijos(P) + sum([hijos(o) for o, *_ in L], []))) + hijos(TE); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=lambda: sombra_de([M0])() + [((PLA[0], PLA[1], ZM + .001), .3, .15)], cabeza=[M0], puntos=lambda: [(*PLA, ZM + .2)], cam=((.72, -3.2, 1.5), (.02, 0, 1.09), 44, (0, -.45, 1.0), 6))
TPL = .68   # cuándo cae de cara
def s09(t0, t1):   # «¡y alubias!»: alud… y plaf
    r = sala_uk(); mesa_de(r, -.62, .64); M0 = resacoso('ingl', (0, .26, 0)); P = plato_uk(); r['near'] += hijos(P); L = montana(P); vv = {}
    for i, (o, p, g, tt) in enumerate(L): a = i * 2.4; o.location = (.27 * math.cos(a), .24 * math.sin(a) + .01, .035 + .03 * (i % 3)); o.rotation_euler = (0, .1, g[2]); r['near'] += hijos(o)
    MO = alubias(300, .2, .17, .1, 2, P); MO.location = (0, .0, .05); CAE = [(alubias(34, .1, .09, .13, 10 + i, None, True), rg_) for i, rg_ in enumerate([-.04, .05, -.02, .03, 0, -.05, .04])]; rg = random.Random(7); SP = [(pon(esfera((0, 0, 0), 1, 12), ALU()), rg.uniform(0, 6.28), rg.uniform(.45, 1.1), rg.uniform(.8, 1.5)) for _ in range(44)]; BU = pon(esfera((0, 0, 0), 1, 28), mat('burbuja', (.9, .95, 1), .04, trans=.97, coat=1, var=0, ior=1.03), None)
    def an(t):
        v = t - t0; m_ = K(v, (.1, .03), (.55, 1)); MO.scale = (.5 + .5 * m_, .5 + .5 * m_, max(.05, m_ * 1.15))
        for i, (o, x) in enumerate(CAE): u = (v - .0 - .065 * i) / .16; vis_(hijos(o), 0 < u < 1); o.location = (PLA[0] + x, PLA[1], ZM + .12 + 1.25 * (1 - u * u) if 0 < u < 1 else -3); o.rotation_euler = (u * 2, u, i); o.scale = (1, 1, 1.4)
        q = K(v, (TPL - .15, 0), (TPL, 1)) ** 2; c = v - TPL; mu = K(v, (TPL - .42, 0), (TPL - .2, 1)); ro = .5 + .5 * math.sin((v - TPL) * 8 - 1.2); re = .016 * ro * (c > .12)
        M0.pose(**mez(dict(sube=.0, incl=(-.06 * mu, .0, 0), cab=(-.12 * mu, .07 * math.sin(v * 8), 0), ceja=1.2 - 1.2 * mu, triste=.5, parp=-.1 + 1.1 * mu, mirada=(0, .3), boca=(.35, .06, -.4), ma=(.36, -.42, .76), mb=(-.36, -.42, .76)), dict(sube=.1 + re, incl=(1.05, 0, 0), cab=(.08, .08, 0), ceja=0, triste=.3, parp=1, boca=(.1, .05, -.2), ma=(.44, -.5, .74), mb=(-.44, -.5, .74)), q)); M0.root.location.y = .26 - .15 * q; M0.cor.location = (0, .015 - .0, .135 + max(0, osc(c, .12, 18, 7))); M0.cor.rotation_euler = (-.12 - .35 * (c > 0) * min(1, max(0, c) * 8) * 0, .16, 0)
        for o, a, k, h in SP:
            u = c / (.42 * h)
            if c <= 0: o.location = (0, 0, -3); continue
            u = min(1, u); d = .16 + .5 * k * u; o.location = (PLA[0] + math.cos(a) * d, PLA[1] + math.sin(a) * d * .8 - .05 * u, ZM + .1 + (.62 * h * u - .74 * h * u * u if u < 1 else -.09)); o.location.z = max(ZM + .012, o.location.z); o.scale = (.0185, .013, .012); o.rotation_euler = (a * 3 + u * 9, a, u * 7)
        b = K(v, (TPL + .18, 0), (TPL + .78, 1)); e = .005 + .085 * b * (.9 + .1 * ro) if c > .18 else .0005; BU.scale = (e,) * 3; BU.location = (.25 + .2 * b * .3, -.86, ZM + .13 + e * .8)
    act = M0.todos() + hijos(MO) + sum([hijos(o) for o, _ in CAE], []) + [o for o, *_ in SP]; return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0]), cabeza=[M0], puntos=lambda: [(*PLA, ZM + .12), tuple(BU.location), tuple(BU.location + V3((BU.scale.x, 0, 0)))], cam=((.1, -3.15, 1.72), (0, -.2, .98), 44, (0, -.5, .95), 6))
# ---------------------------------------------------------------- 6. España: aquí nadie se ha acostado
CONGA = ['padre', 'g1', 'g2', 'g3', 'g4', 'g5']
def conga(y=1.25, ng=6, dx=.62, x0=-1.6):
    L = [crea(n, (x0 + i * dx, y, 0), 0) for i, n in enumerate(CONGA[:ng])]; [gorro(m, *SACA[i % 6], giro=(-1) ** i * .16) for i, m in enumerate(L) if i % 2 == 0]
    def pone(t, vel=.35, grito=0):
        for i, m in enumerate(L):
            f = t * 13 + i * .9; s_ = math.sin(f); x = x0 + (i * dx + vel * t) % (ng * dx); m.root.location = (x, y + .12 * (i % 2), 0); m.root.rotation_euler = (0, 0, .25 * s_); m.pose(sube=.055 * abs(s_), incl=(0, .09 * s_, 0), cab=(-.08, .12 * s_, 0), ceja=.8, parp=.08, boca=(.55 + .3 * abs(s_), .09, 1.2), ma=(.34, -.1, 1.28 + .09 * s_), mb=(-.34, -.1, 1.28 - .09 * s_), gira=(-.8, 0), girb=(-.8, 0), paso=f)
    return L, pone
def mesa_esp(r, ta=True, y=-.62): r['near'] += hijos(mesa(0, y, r=.6)); return tarjeta(-.36, -.7, ZM - .002, .16, tex=TAR)
def s10(t0, t1):   # «¿Y España? Ni hables…»
    r = tasca(); T_ = mesa_esp(r); r['near'] += hijos(T_); M0 = resacoso('espa', (.06, .24, 0)); L, pone = conga()
    def an(t):
        v = t - t0; pone(t); s_ = math.sin(v * 26); q = K(v, (.55, 0), (.75, 1)); oj = K(v, (.1, .85), (.3, .35), (.55, .35), (.7, .42)); chsss(M0, q, (.25, -.42, .8), sube=-.03, incl=(.16, -.03, 0), cab=(.06, .2 * (1 - q) + .006 * s_, 0), parp=oj, pinf=.25, ceja=.1 + .15 * q, triste=.55, cejag=.35 * q, mirada=(0, 0), boca=(0, .04, -.7), mb=K(q, (0, (-.25, -.2, 1.0)), (1, (-.28, -.42, .76))), girb=(-.9, .5) if q < .5 else (0, 0))
    act = M0.todos() + sum([m.todos() for m in L], []); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0] + L), cabeza=[M0], cam=((-.62, -3.4, 1.52), (.02, 0, 1.11), 46, (0, -.2, 1.15), 4))
def s11(t0, t1):   # «tocas la tarjeta…»
    r = tasca((0, -.7, .9), .75); r['near'] += hijos(mesa(0, -.6, r=.6)); ta = tarjeta(-.06, -.62, ZM - .002, .08, tex=TAR); r['near'] += hijos(ta); D = crea('espa', (3, 9, 0)); MA, MB = movil(T + 'bloqueo.png', 'movil_a'), movil(T + 'churros0.png', 'movil_b'); H = nuevo('mano_sola', D.manos[0]['relax'].data.copy()); pon(H, D.sk); H.scale = (-1, 1, 1); BR = tubos('brazo_solo', [([(0, 0, 0), (.22, .03, -.04), (.62, .12, -.1)], .058, [.86, 1, 1.05])], D.mm, None, 5); TQ = .36
    def an(t):
        v = t - t0; q = K(v, (0, .1), (.26, .96), (TQ, 1.06), (.5, .93), (.75, .97)); x = .5 - .42 * q; y = -.83 + .03 * q; z = 1.13 - .23 * q
        for m, si in ((MA, v < TQ + .02), (MB, v >= TQ + .02)): m.location = (x, y, z); m.rotation_euler = (1.25, .0, .22 - .1 * K(v, (TQ, 0), (.5, 1))); [setattr(o, 'hide_render', not si) for o in hijos(m)]
        H.rotation_euler = MANO_D; H.location = (x + .085, y + .05, z - .05); BR.location = (x + .1, y + .05, z - .05)
    return dict(r=r, act=hijos(MA) + hijos(MB) + [H, BR], an=an, punto=lambda: (-.06, -.66, .92), cam=((.05, -1.95, 1.02), (.02, -.62, .85), 60, (-.03, -.66, .85), 2.2))
CHU, CHO = V3((.1, -.64, ZM)), V3((.37, -.86, ZM))
def s12(t0, t1):   # «¡y churros!»
    r = tasca(); T_ = mesa_esp(r); M0 = resacoso('espa', (-.02, .26, 0)); L, pone = conga(ng=5, x0=-1.3); PL, TZ = churros(1.25), chocolate(1.3); TP = .14; rg = random.Random(4); AZ_ = [(caja((0, 0, 0), (.009,) * 3, mat('azucar', (.95, .95, .95), .2, coat=.6, var=0), 0, 'azuc'), rg.uniform(0, 6.28), rg.uniform(.3, 1), rg.uniform(.5, 1)) for _ in range(40)]
    def an(t):
        v = t - t0; pone(t); c = v - TP; u = min(1, v / TP); PL.location = CHU + V3((0, 0, .55 * (1 - u * u) + .03 * abs(osc(c, 1, 20, 9)) * (c > 0))); c2 = v - TP - .12; u2 = min(1, max(0, v / (TP + .12))); TZ.location = CHO + V3((0, 0, .75 * (1 - u2 * u2) + .02 * abs(osc(c2, 1, 20, 9)) * (c2 > 0))); T_.location.z = ZM - .002 + (max(0, .06 * 4 * (c / .2) * (1 - c / .2)) if 0 < c < .2 else 0)
        for o, a, k, h in AZ_: w_ = max(0, c) / .5; o.location = CHU + V3((math.cos(a) * (.1 + .34 * k * w_), math.sin(a) * (.1 + .3 * k * w_), .15 + h * (.95 * w_ - 1.25 * w_ * w_))) if c > 0 else V3((0, 0, -3)); o.rotation_euler = (a + w_ * 9, a, w_ * 7); o.location.z = max(ZM + .005, o.location.z) if c > 0 else -3
        q = K(v, (TP, 0), (TP + .1, 1)); M0.pose(sube=max(0, osc(c, .05, 16, 7)), incl=(.12 * (1 - q) + .1 * q, 0, 0), cab=(.1, .03 * math.sin(v * 9), 0), ceja=.1 + 1.0 * q, triste=.6, parp=.5 - .55 * q, mirada=(.15, -.4), boca=(0, .04, -.7) if v < TP + .05 else (.45, .07, .9), ma=(.36, -.3, .8 + .08 * q), mb=(-.34, -.3, .8 + .08 * q), gira=(-.7, 0), girb=(-.7, 0))
    act = M0.todos() + sum([m.todos() for m in L], []) + hijos(PL) + hijos(TZ) + hijos(T_) + [o for o, *_ in AZ_]; return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=lambda: sombra_de([M0] + L)() + [((o.location.x, o.location.y, ZM + .001), r_, max(0, o.location.z - ZM)) for o, r_ in ((PL, .2), (TZ, .15))], cabeza=[M0], puntos=lambda: [tuple(CHU)], cam=((.62, -3.05, 1.68), (.05, 0, 1.05), 45, (0, -.4, 1.0), 5))
def s13(t0, t1):   # «Aunque aquí… ¡nadie se ha acostado!»: moja… el móvil
    r = tasca(); T_ = mesa_esp(r); r['near'] += hijos(T_); M0 = resacoso('espa', (-.02, .26, 0)); L, pone = conga(); PL, TZ = churros(1.25), chocolate(1.45); PL.location = CHU + V3((-.12, .1, 0)); CH2 = V3((.2, -.86, ZM)); TZ.location = CH2; r['near'] += hijos(PL) + hijos(TZ); MO = movil(T + 'churros1.png', 'movil_m'); md = mat('choco_l', (.03, .01, .004), .5, coat=0, var=.15); MAN = pon(fundir([esfera(((i - 6) * .0098, -.125, 0), (.032, .07 + .011 * math.sin(i * 1.15 + .6) + .005 * math.sin(i * 2.3), .0165), 18) for i in range(13)], .0045, 6, 'mancha'), md, MO); rg = random.Random(3); GT = [(pon(esfera((0, 0, 0), (.008, .008, .012), 12), md), rg.uniform(-.06, .06), rg.random()) for _ in range(7)]; T1, T2, T3 = .42, .6, 1.0
    def an(t):
        v = t - t0; pone(t, .35); z = K(v, (0, .42), (T1 - .12, .42), (T1, .185), (T2, .185), (T2 + .09, .25), (T2 + .18, .185), (T3 - .08, .185), (T3 + .16, .44)); p = CH2 + V3((.0, .0, z)); al = K(v, (T3, 0), (T3 + .22, 1)); p = p.lerp(V3((.16, -.47, 1.1)), al); MO.location = p; MO.rotation_euler = (1.35 - .05 * al, .06 * math.sin(v * 9) * (1 - al), .12 - .3 * al); vis_([MAN], v > T1); hel = v > T3 + .2
        M0.pose(sube=0, incl=(.14, .02, 0), cab=(.06 - .03 * al, .05 * math.sin(v * 5) * (1 - hel), .15 * al), parp=.5 if not hel else -.16, pinf=.2 * (not hel), ceja=.1 + 1.5 * hel, triste=.5 + .4 * hel, mirada=(0, 0) if v < T3 else (.3, -.1), boca=(0, .045, .4) if v < T3 + .05 else (.5, .07, .3) if not hel else (.35, .045, -.6), ma=tuple(de(M0, p + V3((.085, .03, .07)))), mb=(-.3, -.34, .76) if not hel else (-.36, -.2, 1.02), gira=(-.2, 1.2), girb=(0, 0) if not hel else (-.8, 0))
        for o, x, a in GT: u = ((v - T3) * 2.2 + a) % 1; si = v > T3 + .02; o.location = MO.matrix_world @ V3((x, -.17, 0)) + V3((0, 0, -.42 * u * u)) if si else V3((0, 0, -3)); o.scale = (1, 1, 1 + u)
    act = M0.todos() + sum([m.todos() for m in L], []) + hijos(MO) + [o for o, *_ in GT]; return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0] + L), cabeza=[M0], puntos=lambda: [tuple(CH2 + V3((0, 0, .17))), tuple(MO.location)], cam=((.0, -2.85, 1.52), (.04, 0, 1.06), 47, (0, -.4, 1.05), 5))
def s14(t0, t1):   # «¡¿ALGO MÁS?!»: se agarran la cabeza… y la bandeja se le va
    r = tasca(); M0 = resacoso('espa', (-.45, -.1, 0), .1); W_ = crea('cama', (.36, .05, 0), -.38); BA, _ = bandeja(False); BA.scale = (1.2,) * 3; L = [crea(n, (x, y, 0), a) for n, x, y, a in (('padre', -1.05, 1.15, .3), ('g1', 1.25, 1.2, -.3), ('g3', -.1, 1.45, 0), ('g2', .75, 1.6, -.1))]; [gorro(m, *SACA[i], giro=.16 * (-1) ** i) for i, m in enumerate(L) if i % 2 == 0]; TS = .8
    def an(t):
        v = t - t0; s_ = math.sin(v * 50); ab, aw, as_ = labios('c', t, .5, .092, 1.35); g = K(v, (.0, .2), (.12, 1)); W_.pose(sube=.02 * abs(s_) * g, incl=(.14 * g, -.1 * g, 0), cab=(-.1 * g, .0, -.1), ceja=.9, parp=.25 if ab > .5 else .05, boca=(max(.2, min(1.25, ab * 1.3)), aw, as_), ma=(.38, -.16, 1.05 + .0 * v) if v < TS else (.46, -.25, 1.2), mb=(-.31, -.33, 1.0), girb=(-.9, .9), gira=(1.2, 0) if v < TS else (-.9, 0))
        q = K(v, (.05, 0), (.17, 1)); M0.root.location = (-.45 + .012 * s_ * q, -.1, max(0, osc(v - .08, .08, 15, 6))); M0.pose(incl=(.06, -.14 * q, 0), cab=(.06, -.1 * q + .03 * s_ * q, -.1), parp=.35 + .65 * q, ceja=.2 - .5 * q, triste=1, boca=(0, .04, -.5) if v < .1 else (.55, .085, -.9), ma=K(q, (0, (.3, -.35, .8)), (1, (.335, -.02, 1.24))), mb=K(q, (0, (-.3, -.35, .8)), (1, (-.335, -.02, 1.24))), gira=(-.8, 0), girb=(-.8, 0)); M0.gor.location = V3((-.03, .03, .255)) + V3((0, 0, max(0, osc(v - .1, .18, 12, 5))))
        for i, m in enumerate(L): k = K(v, (.12 + .04 * i, 0), (.26 + .04 * i, 1)); m.pose(sube=max(0, osc(v - .14 - .04 * i, .1, 14, 6)), incl=(0, .05 * math.sin(v * 8 + i) * (1 - k), 0), cab=(.05 * k, .04 * s_ * k, 0), ceja=.8 + .5 * k, triste=.9 * k, parp=-.1, boca=(.5, .085, 1.1 - 1.8 * k), ma=K(k, (0, (.34, -.1, 1.3)), (1, (.335, -.02, 1.24))), mb=K(k, (0, (-.34, -.1, 1.3)), (1, (-.335, -.02, 1.24))), gira=(-.8, 0), girb=(-.8, 0))
        bpy.context.view_layer.update(); h = en(W_, 0, (0, -.03, .035))
        if v < TS: BA.location = h; BA.rotation_euler = (.05 * s_, .06 * math.sin(v * 9) + .5 * max(0, v - TS + .2), 0); an.h = h.copy()
        else: u = (v - TS) / .38; a = getattr(an, 'h', h); BA.location = a.lerp(V3((.02, -2.1, 1.35)), min(1.1, u)) + V3((0, 0, .32 * 4 * u * (1 - u) * .8)); BA.rotation_euler = (1.5 * u, .5 + .6 * u, 2 * u)
    act = sum([m.todos() for m in [M0, W_] + L], []) + hijos(BA); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0, W_] + L), cabeza=[W_, M0], puntos=lambda: [tuple(W_.cara.matrix_world @ V3((0, -.3, -.14)))], cam=((.02, -3.15, 1.4), (-.03, 0, 1.17), 48, (0, -.2, 1.2), 5))
TOMAS = dict(s01=(0, 2.31, s01), s02=(2.31, 3.85, s02), s03=(3.85, 5.96, s03), s04=(5.96, 8.02, s04), s05=(8.02, 9.82, s05), s06=(9.82, 11.42, s06), s07=(11.42, 13.08, s07), s08=(13.08, 15.5, s08), s09=(15.5, 17.04, s09), s10=(17.04, 18.31, s10), s11=(18.31, 19.26, s11), s12=(19.26, 20.06, s12), s13=(20.06, 21.78, s13), s14=(21.78, 22.96, s14))
if __name__ == '__main__': principal(TOMAS)
