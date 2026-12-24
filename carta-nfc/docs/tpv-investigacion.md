# Qué se sabe de cada TPV (diciembre de 2026)

Sacado de páginas públicas, sin hablar con nadie. "Documentado" = lo dice el fabricante. "Según terceros" = lo dice
otra empresa que se conecta. **Nada de esto está probado con un TPV de verdad.**

| TPV | ¿Se puede meter un pedido en una mesa? | Qué hace falta | Quién lo activa | Estado nuestro |
|---|---|---|---|---|
| **Last.app** | Sí, documentado. También añadir a una mesa ya abierta | Cuenta gratis de desarrollador; el bar añade nuestra integración | Nosotros y el bar | Adaptador en borrador |
| **Revo XEF** (Cegid) | Sí, documentado. Se junta con la mesa abierta | Token de integrador (formulario) + usuario y token del bar | Revo nos aprueba; el bar da su token | Adaptador en borrador |
| **Ágora** | Según terceros: imprime y queda en la mesa, pero la mesa **no se ve abierta** en pantalla | Licencia del módulo "Servicios de Integración" + clave | El distribuidor del bar | Falta el manual |
| **BDP** | Según terceros (Sinqro): sí. Los artículos, según la versión | Documentación, sin publicar | El instalador (p. ej. TPV Osorio) | Falta el manual |
| **Cuiner** | API REST con comandas, documentado; el detalle no es público | Token al registrar la aplicación | Cuiner | Falta el manual |
| **Glop** | Tiene API; no dice públicamente si admite mesas | Registro de desarrollador contando el proyecto | Glop | Falta el manual |
| **Numier** | Tiene API. Sinqro lo conecta para reparto y recogida; mesas sin confirmar | Documentación, sin publicar | Numier | Falta el manual |
| **ICG FrontRest / HIOPOS** | Sinqro los conecta; mesas sin confirmar | Documentación, sin publicar | El distribuidor | Falta el manual |
| **Hosteltáctil** | Tiene integraciones (Waitry entre ellas); mesas sin confirmar | Documentación, sin publicar | Hosteltáctil | Falta el manual |

## Orden recomendado

1. **Last.app**: portal abierto y local de pruebas gratis, con TPV incluido. Se puede probar entero sin tener ningún bar.
2. **Revo**: documentación completa, pero hay que rellenar un formulario y esperar.
3. **Ágora y BDP**: cuando haya un bar interesado, con su distribuidor delante.

Alternativa para los que no publiquen nada: **Sinqro** ya conecta con unos 70 TPV y tiene portal para integradores
(developer.sinqro.com). Sería pagar a un intermediario; precio sin averiguar.

## Last.app: qué comprobar en el local de pruebas

- [ ] Un pedido creado por la API **sale en cocina** solo (la documentación no lo dice expresamente).
- [ ] La mesa aparece abierta, y el segundo pedido se suma a la misma cuenta.
- [ ] `externalId` de cada línea vuelve igual al leer la cuenta. De eso depende no duplicar.
- [ ] Qué catálogo usa el bar en mesa (`defaultPosCatalogId` u otro → `catalogoId`).
- [ ] El precio que manda la carta se respeta o lo cambia el TPV.
- Para que lo vean todos sus bares, Last.app tiene que pasarnos a "producción" (se pide por correo).
- Límite: 20 peticiones por segundo.

## Revo: qué comprobar

- [ ] `extraId` sigue ahí cuando el pedido se **junta** con una mesa abierta. Si no, tras un corte sale en rojo
      "mirar_en_el_tpv" en vez de reenviarse (ya programado así, para no duplicar).
- [ ] El pedido **sale en cocina** solo.
- [ ] La nota de un plato, enviada como modificador a 0 €, se imprime bien.
- [ ] Platos con modificador obligatorio: no se detectan todavía.
- Límite: 120 peticiones por minuto. Hay entorno de pruebas para integradores.

## Ágora: qué preguntar al distribuidor

- ¿Tiene el módulo "Servicios de Integración"? ¿Cuánto cuesta añadirlo?
- Un pedido que entra por la API, ¿se ve en la mesa abierta en pantalla? (Waitry dice que no.)
- ¿Se puede buscar un pedido por una referencia nuestra, o rechaza los repetidos?
- La API está en el ordenador del bar, sin salir a internet: nuestro puente va ahí y no hace falta abrir nada.

## Límites para cualquier TPV

- Los menús y los platos que obligan a elegir (punto de la carne, guarnición) no se mandan solos: van a mano.
- Los TPV en la nube no necesitan instalar nada en el bar: el puente puede correr en un ordenador nuestro.

## Fuentes

- Last.app: https://developers.last.app/docs/index.html
- Revo XEF: https://api.revo.works/sections/xef.html · https://api.revo.works/
- Ágora: https://help.waitry.net/en/article/agora-integration-1ut80sf · https://help.deliverect.com/en/articles/7979177-igt-agora-obtain-the-api-token
- BDP: https://sinqro.com/en-ar/store/bdp
- Cuiner: https://cuiner.com/connect-cuiner-api/
- Glop: https://www.glop.es/api-integraciones/
- Numier: https://numier.com/numier-api/ · https://www.sinqro.com/store/numiertpv
- Sinqro, lista de TPV: https://sinqro.com/en-ar/store/categories/pos-apps
- Hosteltáctil: https://www.hosteltactil.com/integraciones-hosteltactil.html
