"""«7 noches para salvar este bar», parte 2: solo han venido dos. Tomas en Cycles por capas.
  python noche2.py <toma> prueba t[,t…] | fijas | munecos | capas"""
import os, sys
os.environ.setdefault('HISTORIA', 'siete_noches2'); os.environ.setdefault('CARPETA', os.environ.get('NOCHE2', '/tmp/claude-0/s/395794575478/scratchpad/noche2/'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comun as C; from abuelo import *; from uva12 import de, mano, congela, espera; C.FPS_M = 15
GENTE.update(
 julian=dict(tono='vieja', viejo=1, pelo='calvo', cpelo=(.85, .83, .8), ropa=(.28, .09, .07), punto=True, camisa=((.75, .78, .82), .13), pantalon=(.09, .08, .075), barriga=.02, bigote=(.88, .86, .83), cejas=(.8, .78, .75), delantal=(.045, .12, .085), iris=(.16, .3, .42), nariz=1.18, cej=1.25, labios=(.5, .2, .16)),
 april=dict(tono='clara', pelo='melena', cpelo=(.23, .09, .03), ropa=(.8, .4, .06), punto=True, pantalon=(.07, .1, .22), nariz=.76, iris=(.1, .22, .08), cej=.85, labios=(.62, .16, .16), esc=.95, zapato=(.75, .72, .68)),
 diego=dict(tono='media', pelo='rizos', cpelo=(.03, .016, .008), ropa=(.05, .27, .36), punto=True, pantalon=(.05, .05, .07), nariz=1.0, iris=(.1, .05, .02), cej=1.1, zapato=(.75, .72, .68)),
 traje=dict(tono='media', viejo=1, pelo='corto', cpelo=(.1, .1, .11), ropa=(.022, .024, .032), camisa=((.86, .86, .9), .15), pantalon=(.022, .024, .032), nariz=1.25, cejas=(.05, .05, .055), cej=1.5, iris=(.12, .14, .17), labios=(.42, .18, .15), esc=1.06))

# ---------------------------------------------------------------- decorado
def sala(modo, luz=(0, -.4, 1.1), esc=1.0, mesa_=(0, -.6), fuera=lambda x, y: False, lamp=7, clientes=False):
    """El bar con las cien sillas en filas (diez de diez; las dos que estorban a la mesa van junto a la puerta)."""
    r = bar(tex=T, sillas=False); [setattr(q, 'hide_render', True) for _, _, o in r['mesas'] for q in hijos(o)]; luces(modo, luz, esc); r['near'] = hijos(mesa(*mesa_)) if mesa_ else []
    caja((0, -7.5, -.05), (9, 5, .1), bpy.data.materials['suelo'], 0, 'suelo'); caja((0, 3.36, 4.2), (7, .1, 1.9), bpy.data.materials['pared'], 0, 'pared_f')   # más suelo y pared para los planos abiertos
    XS = [s_ * (.34 + .645 * i) for i in range(5) for s_ in (-1, 1)]; P = [(x, .7 - .62 * k) for k in range(10) for x in XS if not (k == 2 and abs(x) < .4)] + [(2.92, 1.4), (2.28, 1.4)]; assert len(P) == 100
    base_ = hijos(silla(0, 0, 0)); r['sillas100'] = []; rg = random.Random(5)
    for x, y in P:
        if fuera(x, y): continue
        E = vacio('silla', (x + rg.uniform(-.02, .02), y + rg.uniform(-.02, .02), 0)); E.rotation_euler = (0, 0, rg.uniform(-.07, .07)); L = []
        for o in base_[1:]: c = o.copy(); bpy.context.collection.objects.link(c); c.parent = E; L.append(c)
        r['sillas100'].append((x, y, L))
    for o in base_: o.hide_render = True
    for l in r['lamp']: l.data.energy = lamp
    letrero('barcarmen', (-1.1, 3.2, 2.72), 1.5, .386); return r
def pasillo(ancho=.95, y1=-.3): return lambda x, y: abs(x) < ancho and y < y1 or (abs(x) < .4 and y < .2)   # sin las sillas que taparían a la cámara
def cartelitos(r): r['near'] += hijos(letrero('res_a', (-.21, -.82, .757), .32, .15, (-.2, 0, .06))) + hijos(letrero('res_d', (.21, -.82, .757), .32, .15, (-.2, 0, -.06)))
def corbata(m, col=(.42, .02, .03)):
    t = tela('corbata', col, r=.5); L = [m._st(0, z, .012) or Vector((0, -.17, z)) for z in (.4, .33, .25, .17, .1)]; k = pon(esfera((0, 0, 0), (.028, .02, .024), 16), t, m.cuerpo); k.location = L[0]; tubos('corbata', [(L[0:], .03, [.6, .8, 1.0, 1.15, .5])], t, m.cuerpo, 4)
def lampara(x, y, z=.68, e=22):
    P = vacio('lampara_m', (x, y, z)); la = mat('laton', (.75, .5, .2), .25, metal=1); torno([(0, 0), (.075, 0), (.08, .012), (.03, .03), (.013, .05), (.012, .2), (0, .2)], la, padre=P, seg=36, n='pie_l'); torno([(.125, .17), (.072, .33), (.069, .33), (.121, .17)], mat('tulipa', (1, .62, .3), .7, emi=1.5, var=0), padre=P, seg=44, n='tulipa')
    pon(esfera((0, 0, .235), .032, 16), mat('bombi', (1, .66, .34), emi=14, var=0), P); l = bpy.data.lights.new('lm', 'POINT'); l.energy = e; l.color = (1, .62, .3); l.shadow_soft_size = .07; o = nuevo('lm', l); o.location = (x, y - .02, z + .27); return P
def lagrima(n='lagrima'): return pon(esfera((0, 0, 0), (.012, .01, .016), 20), mat('lagrima', (.62, .86, 1), .06, coat=1, var=0))
def cae(J, L, v, a, b, lado=1): bpy.context.view_layer.update(); u = K(v, (a, 0), (b, 1)); p = J.supo(lado * (.115 + .03 * u), -.03 - .13 * u, .006); L.location = J.cara.matrix_world @ p; k = K(v, (a - .15, .01), (a + .15, 1)); L.scale = (k, k, k * (1 + .5 * u))
def triste(J, t, **k):
    d = dict(sent=1, incl=(-.1 + .012 * math.sin(t * 2.2), 0, .01 * math.sin(t * 1.3)), triste=1, ceja=.35, parp=parpadeo(t, .3), pinf=.35, boca=labios('a', t, -.5, .062, .75), ma=(.2, -.36, .735), mb=(-.2, -.36, .735)); d.update(k); J.pose(**d)
def calle_luz(e=90, col=(1, .85, .65), pos=(2.6, 1.2, 1.9)): foco('calle', pos, (1.95, 3.6, 1.0), e, col, .8)
def pareja(x=.36, y=.04): return crea('april', (-x, y, 0), .1), crea('diego', (x, y, 0), -.1)
def sentados(A, D, t, a={}, d={}):
    b = dict(sent=1, incl=(-.03 + .012 * math.sin(t * 1.9), 0, 0), parp=parpadeo(t, .1, 2.6), boca=(0, .062, .25), ma=(.17, -.34, .745), mb=(-.17, -.34, .745)); A.pose(**{**b, **a}); D.pose(**{**b, 'parp': parpadeo(t, .1, 3.1, 1.7), 'incl': (-.03 + .012 * math.sin(t * 1.7 + 1), 0, 0), **d})

# ================================================================ TOMAS
def s01(t0, t1):   # abre la puerta de golpe, ilusionado
    r = sala('alegre', (1.95, 2.3, 1.2), 1.0, None, lambda x, y: x > .8, 12); J = crea('julian'); P = r['puerta']; calle_luz(70)
    def an(t):
        v = t - t0; P.rotation_euler = (0, 0, -K(v, (-.25, .8), (.15, 1.75)) - rebote(v, .15, .14)); y = K(v, (-.25, 3.2), (.5, 2.35)); q = K(v, (-.15, 0), (.25, 1)); s_ = .05 * math.sin(v * 9)
        andar(J, t, 1.95, y, .02, 12, paso=t * 12 if v < .5 else 0, incl=(-.06, 0, 0), cab=(-.08, .05 * math.sin(v * 5), K(v, (.4, 0), (.7, .3), (1.1, .3), (1.5, -.25))), ceja=1.15, parp=.0, triste=.15, mirada=(K(v, (.4, 0), (.7, .3), (1.1, .3), (1.5, -.3)), 0), boca=max((.5, .088, .9), labios('a', t, .85, .09, 1.2)), ma=(.3 + .18 * q, -.26, .7 + .42 * q + s_), mb=(-.3 - .18 * q, -.26, .7 + .42 * q - s_), gira=(-1.15, 0), girb=(-1.15, 0))
        if v > .5: J.root.location.z = 0; J.root.rotation_euler = (0, 0, .02)
    return dict(r=r, act=J.todos() + hijos(P), an=an, cam=((1.98, -.35, 1.28), (1.95, 2.4, 1.15), 57, (1.95, 2.25, 1.2), 2.0))
def s02(t0, t1):   # cien sillas; solo dos ocupadas
    r = sala('triste', (0, -.6, .9), 2.6, lamp=9); [setattr(q, 'hide_render', True) for x, y, L in r['sillas100'] if abs(x) < .4 and abs(y - .08) < .1 for q in L if 'patas' not in q.name and False]; A, D = pareja(.34, .1); J = crea('julian', (1.95, 2.35, 0), .35); r['near'] += [q for x, y, L in r['sillas100'] if abs(x) < 1.2 and -1.8 < y < -.5 for q in L]
    l = bpy.data.lights.new('sp', 'SPOT'); l.energy = 420; l.color = (1, .82, .56); l.spot_size = .42; l.spot_blend = .6; l.shadow_soft_size = .1; o = nuevo('sp', l); o.location = (0, -1.6, 4.6); o.rotation_euler = (Vector((0, -.15, .5)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    def an(t):
        v = t - t0; g = K(v, (.7, 0), (1.5, 1)); J.pose(incl=(.12 * g, 0, 0), cab=(.2 * g, 0, 0), triste=g, ceja=.6, boca=labios('a', t, .2 - .8 * g, .07), ma=(.48 - .2 * g, -.2, 1.05 - .55 * g), mb=(-.48 + .2 * g, -.2, 1.05 - .55 * g)); s_ = K(v, (.5, 0), (.8, 1)); h = .06 * math.sin(v * 12) * s_
        sentados(A, D, t, dict(mb=(-.17 - .2 * s_ + h, -.3, .745 + .4 * s_), girb=(-1.2 * s_, 0), cab=(-.1, 0, 0)), dict(cab=(-.1, 0, .1 * math.sin(v * 3))))
    return dict(r=r, act=A.todos() + D.todos() + J.todos(), an=an, nitido=1, cabeza=[A, D], cam=((0, -6.7, 6.1), (0, -1.0, .3), 32, (0, 0, .8), 8))
def s03(t0, t1):   # ellos dos, con su arroba
    r = sala('triste', (0, -.4, 1.1), 1.15, fuera=pasillo(1.1), lamp=11); cartelitos(r); A, D = pareja()
    def an(t):
        v = t - t0; a = K(v, (.2, 0), (.5, 1), (1.3, 1), (1.6, 0)); d = K(v, (1.35, 0), (1.65, 1), (2.4, 1)); ha, hd = .07 * math.sin(v * 13) * a, .07 * math.sin(v * 13) * d
        sentados(A, D, t, dict(mb=(-.17 - .19 * a + ha, -.34 - .02 * a, .745 + .3 * a), girb=(-1.25 * a, 0), ceja=.5 + .4 * a, cab=(-.03, .06 * a, K(v, (1.2, 0), (1.6, .35))), mirada=(K(v, (1.2, 0), (1.5, .25)), 0), boca=(.35 * a, .075, .75)), dict(ma=(.17 + .19 * d - hd, -.34 - .02 * d, .745 + .3 * d), gira=(-1.25 * d, 0), ceja=.3 + .6 * d, cab=(-.03, -.06 * d, K(v, (.2, 0), (.5, -.3), (1.2, -.3), (1.5, 0))), boca=(.3 * d, .078, .7)))
    return dict(r=r, act=A.todos() + D.todos(), an=an, cabeza=[A, D], cam=((0, -3.6, 1.32), (0, 0, 1.02), 43, (0, -.3, 1.15), 2.4))
def s04(t0, t1):   # los dos cafés que hace cada noche
    r = sala('alegre', (0, -.4, 1.05), .9, fuera=pasillo(1.0), lamp=9); J = crea('julian', (0, .02, 0)); c1, c2 = taza(0, 0, 0), taza(0, 0, 0); L = lagrima(); c2.scale = (-1, 1, 1)
    def an(t):
        v = t - t0; q = K(v, (.1, 0), (.95, 1)); z = .92 - .238 * q; y = -.4 - .28 * q; x = .19; c1.location = (x, y, z); c2.location = (-x, y, z); s_ = K(v, (1.05, 0), (1.5, 1)); ho = K(v, (1.1, 0), (1.55, 1)); m = (x + .09 - (x + .02) * ho, y - .02 + (.44) * ho, z + .075 + .16 * ho)
        triste(J, t, sent=0, sube=.02, incl=(K(v, (0, -.02), (.9, .1), (1.5, 0)), 0, 0), cab=(K(v, (0, .12), (.9, .2), (1.3, 0)), 0, K(v, (.9, 0), (1.3, .22), (1.8, .22), (2.2, -.2))), ceja=.9, triste=.95, pinf=.75, parp=parpadeo(t, .16), mirada=(K(v, (.9, 0), (1.3, .15), (1.8, .15), (2.2, -.15)), K(v, (0, -.35), (.9, -.35), (1.25, 0))), boca=labios('a', t, .45, .066, .85), ma=m, mb=(-.28 + .23 * ho, m[1] + .02 * ho, m[2] - .05 * ho), tipoa='puno' if v > 1.15 else 'relax', tipob='puno' if v > 1.15 else 'relax', gira=(-.2 * ho, 0), girb=(-.2 * ho, 0)); cae(J, L, v, 1.3, 2.5, 1)
    return dict(r=r, act=J.todos() + hijos(c1) + hijos(c2) + [L], an=an, sinhuella=1, sombras=lambda: [((o.location.x, o.location.y, .682), .1, o.location.z - .682) for o in (c1, c2)], cam=((.06, -2.95, 1.42), (0, 0, 1.03), 58, (0, -.3, 1.15), 1.8))
def s05(t0, t1):   # portazo: el hombre del traje
    r = sala('triste', (1.95, 2.3, 1.2), .95, None, lambda x, y: x > .8, 5); H = crea('traje'); corbata(H); P = r['puerta']; calle_luz(170, (.55, .7, 1), (1.95, 4.5, 2.6)); foco('contra', (2.3, 5.2, 1.7), (1.95, 3, 1.1), 160, (.5, .66, 1), .9)
    def an(t):
        v = t - t0; P.rotation_euler = (0, 0, -K(v, (0, .15), (.2, 1.75)) - rebote(v, .2, .2, 14, 6)); y = K(v, (.15, 3.75), (1.35, 2.35)); mv = .1 < v < 1.35; andar(H, t, 1.95, y, 0, 8, paso=t * 8 if mv else 0, cejag=.75, ceja=-.2, parp=.3, pinf=.35, triste=0, cab=(.08, 0, 0), boca=(0, .07, -.55), ma=(.27, -.08 + .1 * math.sin(t * 8), .5), mb=(-.27, -.08 - .1 * math.sin(t * 8), .5))
        if not mv: H.root.location.z = 0; H.root.rotation_euler = (0, 0, 0)
    return dict(r=r, act=H.todos() + hijos(P), an=an, andan=1, cam=((1.98, -.6, .72), (1.95, 2.8, 1.0), 52, (1.95, 2.6, 1.2), 2.4))
def severo(H, t, **k):
    d = dict(incl=(-.02, 0, .012 * math.sin(t * 1.4)), cejag=.8, ceja=-.25, parp=parpadeo(t, .32, 3.7), pinf=.4, boca=labios('h', t, -.45, .066, .85), mb=(-.26, -.1, .52), ma=(.26, -.1, .52)); d.update(k); H.pose(**d)
def s06(t0, t1):   # los cuenta con el dedo
    r = sala('triste', (1.95, 2.0, 1.2), .8, None, lambda x, y: x > .8, 5); H = crea('traje', (1.95, 2.2, 0)); corbata(H)
    def an(t): v = t - t0; x = K(v, (.3, -.2), (.55, .04)); p = max(math.exp(-((v - .22) / .07) ** 2), math.exp(-((v - .72) / .07) ** 2)); severo(H, t, cab=(.06 + .05 * p, 0, K(v, (.3, -.16), (.55, .16))), mirada=(K(v, (.3, -.2), (.5, .2)), -.05), ma=(.12 + x, -.55 - .05 * p, .93 - .06 * p), tipoa='indice')
    return dict(r=r, act=H.todos(), an=an, cam=((1.93, -.45, 1.12), (1.97, 2.2, 1.12), 58, (1.95, 1.75, 1.15), 2.4))
def s07(t0, t1):   # uno… dos
    r = sala('triste', (0, -.4, 1.1), 1.1, fuera=pasillo(1.1), lamp=7); cartelitos(r); r['near'] += hijos(taza(-.33, -.5, .68)) + hijos(taza(.33, -.5, .68)); A, D = pareja()
    def an(t):
        v = t - t0; a, d = K(v, (.1, 0), (.25, 1)), K(v, (.62, 0), (.77, 1)); sentados(A, D, t, dict(incl=(.0, 0, 0), sube=-.03 * a, cab=(-.1, 0, .25), mirada=(.2, .25), ceja=.9, triste=.7, parp=-.05, boca=(.1, .045, -.4), ma=(.09, -.3, .8), mb=(-.09, -.3, .79)), dict(sube=-.03 * d, cab=(-.1, 0, K(v, (.4, -.3), (.6, .1))), mirada=(K(v, (.4, -.2), (.6, .15)), .25), ceja=.9, triste=.6, parp=-.05, boca=(.1, .045, -.4)))
    return dict(r=r, act=A.todos() + D.todos(), an=an, cabeza=[A, D], cam=((.1, -3.2, 1.75), (0, 0, .95), 50, (0, -.3, 1.15), 2.4))
def s08(t0, t1):   # «Dos.»
    r = sala('triste', (0, -.3, 1.2), .85, None, pasillo(1.1), 5); H = crea('traje', (0, 0, 0)); corbata(H)
    def an(t): v = t - t0; severo(H, t, cab=(K(v, (0, .1), (.5, .1), (1.0, .02)), 0, K(v, (0, .2), (.75, .2), (1.05, 0))), mirada=(K(v, (0, .15), (.75, .15), (1.0, 0)), -.12), ma=K(v, (0, (.26, -.1, .52)), (1.0, (.26, -.1, .52)), (1.35, (.17, -.55, .84)), (1.7, (.17, -.55, .88)), (2.0, (.17, -.55, .84))), tipoa='indice' if v > 1.05 else 'relax', incl=(K(v, (.9, 0), (1.4, .05)), 0, 0))
    return dict(r=r, act=H.todos(), an=an, cam=((.12, -2.75, .82), (0, 0, 1.08), 60, (0, -.28, 1.2), 2.2))
def s09(t0, t1):   # le pone el cartel delante: seis noches
    r = sala('triste', (0, -.3, 1.15), 1.05, None, pasillo(1.2), 6); H = crea('traje', (-.4, .02, 0), .55); corbata(H); J = crea('julian', (.42, .05, 0), -.45); K_ = letrero('cierra6', (0, 0, 0), .27, .33)
    def an(t):
        v = t - t0; q = K(v, (.0, 0), (.35, 1)); p = Vector((.02, -.5, .55 + .3 * q)); K_.location = p; K_.rotation_euler = (-.1, 0, .05 * math.sin(v * 2)); severo(H, t, incl=(.1 * q, 0, 0), cab=(.12, 0, .12), mirada=(.15, -.15), ma=de(H, p + Vector((-.165, .02, -.1))), tipoa='puno', gira=(-1, 0)); s_ = 1 - K(v, (.3, 0), (1.2, 1))
        triste(J, t, sent=0, sube=-.035 + .03 * s_, incl=(-.08, 0, 0), cab=(K(v, (0, -.08), (.9, .1), (2.2, .1), (2.9, .22)), 0, -.05), mirada=(-.2, K(v, (0, .15), (.5, -.2), (1.4, -.2), (1.8, .1))), ceja=1.0, pinf=.6, parp=parpadeo(t, .08), ma=(.1, -.27, .72), mb=(-.09, -.28, .72))
    return dict(r=r, act=H.todos() + J.todos() + hijos(K_), an=an, cam=((0, -3.5, 1.2), (0, 0, .98), 50, (0, -.35, 1.1), 2.2))
def s10(t0, t1):   # «Si no… cerramos el bar»
    r = sala('foco', (0, -.3, 1.25), .75, None, pasillo(1.1), 3); H = crea('traje', (0, 0, 0)); corbata(H); foco('lado', (-1.5, -.9, 1.5), (0, -.2, 1.3), 34, (.6, .75, 1), .4)
    def an(t): v = t - t0; severo(H, t, incl=(K(v, (0, 0), (2.6, .09)), 0, 0), cab=(K(v, (0, .1), (1.2, .02), (2.6, .06)), .03, .1), mirada=(-.06, -.05), parp=K(v, (0, .3), (1.3, .48)), pinf=.5)
    return dict(r=r, act=H.todos(), an=an, cam=((.05, -2.0, 1.1), (0, 0, 1.22), 66, (0, -.28, 1.28), 2.0))
def s11(t0, t1):   # «Pero… han venido»
    r = sala('triste', (-.2, -.5, 1.1), .9, (.6, .7), lambda x, y: x > -1.1 and x < 1.2 and y < 1.6, 9); A, D = crea('april', (.3, 1.3, 0), 0), crea('diego', (.9, 1.3, 0), 0); r['near'] = []; foco('dos', (.4, -.6, 2.4), (.5, 1.2, .9), 38, (1, .78, .5), .5); [hijos(taza(x, .8, .68)) for x in (.4, .8)]
    sentados(A, D, 0, dict(boca=(.1, .07, .5), cab=(0, 0, .1), ceja=.5), dict(boca=(.1, .07, .5), cab=(0, 0, -.15), ceja=.5)); congela([A, D]); J = crea('julian', (-.27, -.35, 0), .1); L = lagrima()
    def an(t): v = t - t0; triste(J, t, sent=0, incl=(-.04, 0, 0), cab=(K(v, (0, .02), (.5, .26), (1.2, .2), (1.6, .02), (2.1, .0), (2.8, .1)), 0, K(v, (1.15, 0), (1.6, .62), (2.3, .62), (2.7, .3))), mirada=(K(v, (1.1, 0), (1.4, .3), (2.3, .3)), K(v, (0, 0), (.4, -.4), (1.1, -.4), (1.4, 0))), ceja=.85, pinf=.6, parp=parpadeo(t, K(v, (0, .15), (.5, .42), (1.1, .42), (1.4, .12))), boca=labios('a', t, K(v, (0, -.6), (1.5, -.5), (2.1, .3)), .062, .8), ma=(.09, -.29, .7), mb=(-.09, -.28, .69)); cae(J, L, v, .6, 1.9, 1)
    return dict(r=r, act=J.todos() + [L], an=an, cam=((-.05, -3.3, 1.32), (.09, 0, 1.03), 53, (-.2, -.6, 1.2), 3.4))
def noche(r):   # de noche: todo apagado menos lo que toque
    for l in r['lamp']: l.data.energy = 0
    for n in ('bombilla',):
        b = bpy.data.materials.get(n)
        if b: b.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .15
    b = bpy.data.materials.get('tira'); b and setattr(b.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value', .8)
def s12(t0, t1):   # la lámpara encendida
    r = sala('foco', (0, -.4, .95), .8, fuera=pasillo(1.0)); noche(r); r['near'] += hijos(lampara(.24, -.62, .68, 26)); J = crea('julian', (0, .02, 0)); F = marco('foto'); L = lagrima()
    def an(t):
        v = t - t0; a = K(v, (.0, (.2, -.42, .78)), (.35, (.2, -.42, .78)), (.75, (.12, -.33, .77))); F.location = (-.17, -.47, .87); F.rotation_euler = (-.14, .03 * math.sin(t * 1.5), .12)
        triste(J, t, incl=(-.03, 0, 0), cab=(K(v, (0, .16), (1.3, .16), (2.2, .1)), 0, K(v, (.2, .3), (.9, .3), (1.5, -.22))), mirada=(K(v, (.3, .2), (1.2, -.18)), -.3), ceja=.8, pinf=.7, parp=parpadeo(t, .3), boca=labios('a', t, .3, .06, .7), ma=a, tipoa='relax', mb=(-.33, -.4, .79), tipob='puno', girb=(-.7, 0)); cae(J, L, v, 1.5, 2.8, -1)
    return dict(r=r, act=J.todos() + hijos(F) + [L], an=an, cam=((.02, -2.75, 1.28), (0, 0, .99), 58, (0, -.4, 1.05), 1.8))
def s13(t0, t1):   # el bar a oscuras, las sillas vacías y una sola luz
    r = sala('foco', (0, -.4, .8), 1.2, lamp=0); noche(r); r['near'] += hijos(lampara(.24, -.62, .68, 60)) + [q for x, y, L in r['sillas100'] if abs(x) < 1.6 and y < -.6 for q in L]; J = crea('julian', (0, .12, 0)); F = marco('foto')
    def an(t): v = t - t0; F.location = (-.17, -.47, .87); F.rotation_euler = (-.14, 0, .12); triste(J, t, cab=(K(v, (0, .14), (.9, 0)), 0, K(v, (.4, 0), (1.2, .75))), mirada=(K(v, (.4, 0), (1.0, .3)), 0), pinf=.5, ma=(.12, -.33, .77), mb=(-.33, -.4, .79), tipob='puno', girb=(-.7, 0))
    return dict(r=r, act=J.todos() + hijos(F), an=an, nitido=1, cam=((.0, -6.3, 3.3), (0, -.45, .55), 46, (0, -.3, .8), 5))
def s14(t0, t1):   # ¡ding! se gira
    r = sala('foco', (0, -.4, .95), .9, fuera=pasillo(1.0)); noche(r); r['near'] += hijos(lampara(.24, -.62, .68, 30)); J = crea('julian', (0, .02, 0)); F = marco('foto')
    def an(t): v = t - t0; q = K(v, (.12, 0), (.42, 1)); F.location = (-.17, -.47, .87 - .04 * q); F.rotation_euler = (-.14, 0, .12); triste(J, t, incl=(-.03 - .05 * q, 0, 0), squash=rebote(v, .12, .05, 16, 9), cab=(.14 - .18 * q, 0, -.72 * q), mirada=(-.32 * q, -.25 * (1 - q)), ceja=.7 + .5 * q, triste=1 - .5 * q, pinf=.6 - .4 * q, parp=.25 - .35 * q, boca=(.45 * q, .05, 0), ma=(.12, -.33, .77), mb=(-.33, -.4, .79 - .04 * q), tipob='puno', girb=(-.7, 0))
    return dict(r=r, act=J.todos() + hijos(F), an=an, cam=((.0, -2.45, 1.3), (0, 0, 1.05), 60, (0, -.35, 1.15), 1.8))
def s15(t0, t1):   # el móvil junto a la tarjeta, en la barra
    X, Y, Z = -1.0, 2.22, .31; r = sala('alegre', (X, 1.35, 1.2), .7, None, lambda x, y: y > -.2 and x < .8 or y > .4, 12); Q = tarjeta(X - .05, 1.6, .99, .08, tex=T + 'tarjeta.png'); hijos(taza(X - .33, 1.72, .99)); m = movil(T + 'carta0.png'); A = crea('april', (.9, 9, 0)); [setattr(o, 'hide_render', True) for o in A.todos()]; h = A.manos[0]['relax']
    M_ = nuevo('mano_sola', h.data.copy()); pon(M_, A.sk); M_.scale = (-1, 1, 1); BR = tubos('brazo_solo', [([(0, 0, 0), (.22, .03, -.04), (.62, .12, -.1)], .055, [.86, 1, 1.05])], A.mm, None, 5)
    def an(t): v = t - t0; q = K(v, (-.1, 0), (.5, 1), (.95, .86), (1.35, 1)); x = X + .5 - .42 * q; y = Y - .83 + .02 * q; z = Z + 1.13 - .23 * q; m.location = (x, y, z); m.rotation_euler = (1.25, 0, .22); M_.rotation_euler = MANO_D; M_.location = (x + .085, y + .05, z - .05); BR.location = (x + .1, y + .05, z - .05)
    return dict(r=r, act=hijos(m) + [M_, BR], an=an, nitido=1, punto=lambda: (X - .05, 1.56, 1.23), cam=((X + .05, .1, 1.35), (X + .06, 1.6, 1.17), 58, (X - .03, 1.5, 1.16), 5.0))
def s16(t0, t1):   # los dos siguen ahí
    X = -1.25; r = sala('alegre', (X, .7, 1.2), .95, None, lambda x, y: x < .4 and y > -3 or y > .4, 10); hijos(tarjeta(X + .02, 1.52, .99, 0, tex=T + 'tarjeta.png')); A, D = crea('april', (X - .43, .98, 0), .16), crea('diego', (X + .47, .98, 0), -.16); m = movil(T + 'carta4.png'); c = taza(0, 0, 0)
    def an(t):
        v = t - t0; h = K(v, (0, .6), (.4, .66), (1.5, .66), (1.9, .63)); A.pose(incl=(0, .025 * math.sin(v * 2), 0), cab=(-.03, .05 * math.sin(v * 2.4), .1 + .05 * math.sin(v * 1.7)), ceja=.55, triste=K(v, (0, .1), (1.9, .5)), parp=parpadeo(t, .1), pinf=.35, boca=labios('n', t, .65, .07), ma=(.1, -.36, h), tipoa='puno', gira=(-.8, 0), mb=(-.15, -.28, .7)); p = mano(A, 0) @ Vector((0, -.05, 0)); m.location = p + Vector((.02, -.03, .075)); m.rotation_euler = (1.42, 0, .1 + .05 * math.sin(v * 3))
        g = K(v, (1.4, 0), (1.9, 1)); D.pose(incl=(0, -.02 * math.sin(v * 2), 0), cab=(.02 + .06 * abs(math.sin(v * 3)) * (v > 1.8), 0, K(v, (0, -.35), (1.6, -.35), (2.0, .05))), mirada=(K(v, (1.5, -.2), (1.9, 0)), 0), ceja=.5, triste=.25, parp=parpadeo(t, .1, 3.1, 1.2), pinf=.35, boca=(.1, .075, .8), ma=(.13, -.36, .78 + .14 * g), mb=(-.13, -.36, .78 + .14 * g)); c.location = D.root.matrix_world @ Vector((0, -.4, .77 + .14 * g)); c.rotation_euler = (0, 0, -.16)
    return dict(r=r, act=A.todos() + D.todos() + hijos(m) + hijos(c), an=an, nitido=1, cabeza=[A, D], cam=((X, -2.5, 1.34), (X, 1.0, 1.06), 50, (X, .8, 1.15), 4.5))
def s17(t0, t1):   # sonríe con los ojos llorosos
    r = sala('alegre', (0, -.3, 1.2), .72, fuera=pasillo(1.0)); noche(r); [setattr(l.data, 'energy', 9) for l in r['lamp']]; r['near'] = []; J = crea('julian', (0, .02, 0)); L, L2 = lagrima(), lagrima()
    def an(t): v = t - t0; triste(J, t, sent=0, incl=(-.03, 0, 0), cab=(K(v, (0, .02), (1.0, -.02), (1.6, .1)), .05 * math.sin(v * 1.6), -.22 + .06 * v), mirada=(-.18, 0), ceja=K(v, (0, .7), (.8, 1.05)), triste=.85, pinf=K(v, (0, .4), (.7, .95)), parp=parpadeo(t, .16, 2.3, .4), boca=(K(v, (.1, 0), (.6, .2)), .078, K(v, (0, -.2), (.7, .95))), ma=(.05, -.27, K(v, (0, .72), (.6, .8))), mb=(-.05, -.29, K(v, (0, .69), (.6, .77))), tipoa='puno', tipob='puno'); cae(J, L, v, .3, 1.35, 1); cae(J, L2, v, .75, 1.75, -1)
    return dict(r=r, act=J.todos() + [L, L2], an=an, cam=((.08, -2.35, 1.3), (0, 0, 1.19), 70, (0, -.25, 1.25), 1.8))
def s18(t0, t1):   # fuera: CERRADO
    r = sala('foco', (1.95, 1.4, 1.1), .9, None, lambda x, y: .9 < x < 3.0 and y > -.4, 10); [setattr(o, 'hide_render', True) for o in bpy.data.objects if o.type == 'MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith(('noche', 'bok'))]; hijos(mesa(2.02, 1.1)); hijos(lampara(2.02, 1.1, .68, 70))
    J, A, D = crea('julian', (1.52, 1.35, 0), 1.9), crea('april', (2.5, 1.3, 0), -1.9), crea('diego', (2.42, .72, 0), -1.2); triste(J, 0, sent=0, incl=(.05, 0, 0), triste=.5, boca=(.5, .08, .9), ma=(.24, -.36, .95), mb=(-.24, -.36, .95), gira=(-1, 0), girb=(-1, 0)); sentados(A, D, 0, dict(boca=(.4, .08, .8)), dict(boca=(.4, .08, .8))); congela([J, A, D]); foco('dentro', (1.95, 2.9, 2.1), (1.98, 1.0, .9), 75, (1, .68, .38), .5); [setattr(o, 'visible_' + k_, False) for o in bpy.data.objects if o.type == 'LIGHT' for k_ in ('camera', 'transmission', 'glossy')]
    H = crea('traje', (2.66, 4.02, 0), -1.95); corbata(H); foco('farola', (.6, 5.6, 2.7), (2.2, 3.4, 1.2), 55, (.62, .76, 1), .5); foco('farola2', (3.6, 5.2, 2.0), (2.5, 4, 1.2), 28, (1, .72, .45), .5)
    G = vacio('giro', (1.93, 3.42, 1.66)); hijos(letrero('abierto', (0, .008, 0), .56, .29, (0, 0, math.pi), padre=G)); hijos(letrero('cerrado', (0, -.008, 0), .56, .29, (0, 0, 0), padre=G)); tubos('cordel', [([(-.2, 0, .14), (0, 0, .3), (.2, 0, .14)], .006, [1, 1, 1])], mat('hierro', (.02, .02, .022), .42), G)
    def an(t):
        v = t - t0; g = K(v, (.45, 0), (.85, 1)); G.rotation_euler = (rebote(v, .85, .1, 13, 5), 0, math.pi * g); p = G.matrix_basis @ Vector((.3 * math.cos(math.pi * g) if g < .5 else .3, .0, -.06)); p = Vector((2.23 - .06 * math.sin(math.pi * g), 3.5 + .22 * math.sin(math.pi * g), 1.58)); q = K(v, (.95, 0), (1.3, 1)); w_ = Vector((2.62, 4.3, .62)) * q + p * (1 - q)
        severo(H, t, cab=(.05, 0, K(v, (1.1, .35), (1.45, -.45))), mirada=(K(v, (1.1, .2), (1.4, -.2)), 0), ma=de(H, w_), tipoa='relax', boca=(0, .07, K(v, (1.2, -.4), (1.6, .35))))
    return dict(r=r, act=H.todos() + hijos(G), an=an, nitido=1, cam=((2.16, 6.6, 1.4), (2.16, 3.4, 1.2), 42, (2.1, 3.6, 1.2), 5))
def s19(t0, t1):   # la silla que falta es la tuya: comenta «YO»
    Y = -2.6; r = sala('alegre', (0, Y - .2, 1.2), 1.0, None, lambda x, y: y < Y + .45 or abs(x) < .5 and y < Y + .9, 9); C_ = silla(.3, Y - .1, -.12); r['near'] = hijos(C_) + hijos(letrero('res_tu', (.31, Y - .2, .625), .36, .252, (-.2, 0, -.12))); J = crea('julian', (-.27, Y, 0), .1)
    def an(t):
        v = t - t0; q = K(v, (1.35, 0), (1.75, 1)); s_ = .02 * math.sin(v * 6)
        J.pose(incl=(-.03, .02 * math.sin(v * 2), 0), squash=rebote(v, 1.4, .03, 14, 6), cab=(.02 - .06 * abs(math.sin(v * 3)) * q, .06 * math.sin(v * 2.2), K(v, (0, .4), (.7, .4), (1.1, -.05))), mirada=(K(v, (0, .3), (.7, .3), (1.0, 0)), K(v, (0, -.3), (.7, -.3), (1.0, 0))), ceja=.95, triste=K(v, (0, .5), (1.4, .2)), parp=parpadeo(t, .05, 2.4, .9), pinf=.35, boca=labios('a', t, .75, .08), ma=de(J, Vector((.215, Y + .1, .9))), tipoa='relax', mb=(-.2 + .12 * q, -.3 - .06 * q, .72 + .04 * q + s_), tipob='relax', girb=(-.5 * q, 0))
    return dict(r=r, act=J.todos(), an=an, nitido=1, cabeza=[J], cam=((0, Y - 2.9, 1.42), (0, Y, .93), 50, (0, Y - .1, 1.1), 3.2))
def s20(t0, t1):   # arranque: abre de golpe y te habla a ti
    r = sala('alegre', (1.95, 2.3, 1.2), 1.0, None, lambda x, y: x > .8, 12); J = crea('julian'); P = r['puerta']; calle_luz(70)
    def an(t):
        v = t - t0; P.rotation_euler = (0, 0, -K(v, (-.25, .8), (.15, 1.75)) - rebote(v, .15, .14)); y = K(v, (-.25, 3.2), (.45, 2.3), (1.9, 2.2)); q = K(v, (-.15, 0), (.25, 1)); p = K(v, (.45, 0), (.62, 1), (1.05, 1), (1.3, 0)); s_ = .05 * math.sin(v * 11)
        andar(J, t, 1.95, y, .02, 12, paso=t * 12 if v < .45 else 0, incl=(-.06 + .12 * p, 0, 0), squash=rebote(v, .5, .06, 15, 7), cab=(-.08 + .1 * p, .06 * math.sin(v * 5), .1 * math.sin(v * 3)), ceja=1.2, parp=.0, triste=.1, mirada=(0, 0), boca=max((.4, .088, 1), labios('a', t, .9, .09, 1.25)), ma=(.3 + .18 * q, -.26, .7 + .42 * q + s_), mb=(-.3 - .18 * q, -.26, .7 + .42 * q - s_), gira=(-1.15, 0), girb=(-1.15, 0))
        if v > .45: J.root.location.z = .05 * abs(math.sin(v * 7)); J.root.rotation_euler = (0, 0, .02)
    return dict(r=r, act=J.todos() + hijos(P), an=an, cam=((1.98, -.35, 1.28), (1.95, 2.4, 1.18), 55, (1.95, 2.25, 1.2), 2.0))
def s21(t0, t1):   # «por si viene alguien más», más cerca y desde el otro lado
    r = sala('foco', (0, -.4, .95), .85, fuera=pasillo(1.0)); noche(r); r['near'] += hijos(lampara(.24, -.62, .68, 26)); J = crea('julian', (0, .02, 0)); F = marco('foto')
    def an(t): v = t - t0; F.location = (-.17, -.47, .87); F.rotation_euler = (-.14, 0, .12); triste(J, t, incl=(-.03, 0, 0), cab=(K(v, (0, .1), (.6, -.04)), 0, K(v, (0, -.1), (.7, .5))), mirada=(K(v, (.1, 0), (.6, .3)), .08), ceja=K(v, (0, .7), (.8, 1.1)), pinf=.6, parp=parpadeo(t, .2, 2.4, 1.0), boca=labios('a', t, .35, .062, .85), ma=(.12, -.33, .77), mb=(-.33, -.4, .79), tipob='puno', girb=(-.7, 0))
    return dict(r=r, act=J.todos() + hijos(F), an=an, cam=((.75, -2.3, 1.12), (.02, -.05, 1.07), 58, (0, -.35, 1.1), 1.8))
def s22(t0, t1):   # «si lleno cien sillas, no me cierran el bar»
    Y = -2.9; r = sala('alegre', (0, Y - .1, 1.25), 1.5, None, lambda x, y: y < Y + .45 or abs(x) < .5 and y < Y + .9, 9); J = crea('julian', (0, Y, 0))
    def an(t):
        v = t - t0; q = K(v, (0, 0), (.3, 1), (1.15, 1), (1.45, 0)); s_ = .03 * math.sin(v * 9); J.pose(incl=(-.05 * q + .05 * (1 - q), .03 * math.sin(v * 4), 0), squash=rebote(v, 1.3, .05, 14, 6), cab=(-.05, .06 * math.sin(v * 3), K(v, (0, .1), (.35, .4), (.8, -.35), (1.25, 0))), mirada=(K(v, (0, 0), (.35, .3), (.8, -.3), (1.2, 0)), 0), ceja=1.0, triste=K(v, (1.1, .1), (1.6, .6)), parp=parpadeo(t, .0, 2.4, 1.3), boca=max((.12, .08, .6), labios('a', t, .7, .085, 1.1)), ma=(.2 + .38 * q, -.28 + .06 * q, .82 + .22 * q + s_), mb=(-.2 - .38 * q, -.28 + .06 * q, .82 + .22 * q - s_), gira=(-.9 * q, 0), girb=(-.9 * q, 0))
    return dict(r=r, act=J.todos(), an=an, nitido=1, cam=((0, Y - 3.1, 2.15), (0, Y + .35, .98), 46, (0, Y - .1, 1.1), 4))
TOMAS = dict(s01=(0, 1.55, s01), s02=(1.55, 3.75, s02), s03=(3.75, 6.35, s03), s04=(6.35, 9.0, s04), s05=(9.0, 10.5, s05), s06=(10.5, 11.6, s06), s07=(11.6, 13.0, s07), s08=(13.0, 15.2, s08), s09=(15.2, 18.4, s09), s10=(18.4, 21.5, s10), s11=(21.5, 24.3, s11), s12=(24.3, 27.35, s12), s13=(27.35, 29.6, s13), s14=(29.6, 30.85, s14), s15=(30.85, 32.9, s15), s16=(32.9, 36.6, s16), s17=(36.6, 38.4, s17), s18=(38.4, 40.6, s18), s19=(40.6, 45.4, s19), s20=(50.0, 52.05, s20), s22=(52.05, 54.65, s22), s21=(27.35, 29.4, s21))
if __name__ == '__main__': principal(TOMAS)
