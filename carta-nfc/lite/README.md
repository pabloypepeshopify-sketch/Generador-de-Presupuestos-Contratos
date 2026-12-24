# Carta NFC — versión "Solo pedidos"

El cliente pide desde la mesa (NFC o QR) y **el pedido llega al móvil del bar**, junto al TPV.
El camarero lo apunta en su TPV de siempre y toca **✓ Apuntado**. Nada más: sin cobros, sin caja,
sin facturación. El bar sigue cobrando con su TPV.

```
 NFC/QR Mesa 2 ──► /m/<codigo> ──► carta ──► Enviar pedido ──► Supabase (valida mesa y precios)
                                                                   │
        Móvil junto al TPV (cocina.html) ◄──── cada 3 s ───────────┘
        🔔 suena → el camarero lo pasa al TPV → "✓ Apuntado" → el cliente lo ve
```

Es un frontal **separado** de la versión completa (`../web/`, con TPV). Usa **la misma base de datos**.
Lo propio de esta versión está en `../supabase/009_panel_bar.sql` (mapa, agotados desde el panel, cuenta de la mesa y
código de mesa) y `../supabase/010_extras.sql` (WiFi, opciones por plato, valoraciones + reseña de Google, trivial y
resumen "Hoy") y `../supabase/011_codigo_dia.sql` (código del día); todo viene apagado, así que los bares que ya
existen siguen igual.

## Qué incluye

| Página | Para quién | Qué hace |
|---|---|---|
| `index.html` (`/m/<codigo>`, `/r/<slug>`) | Cliente | Carta por categorías con fotos, precios y alérgenos. Tamaños (Tapa / Media / Ración) en una sola tarjeta. **Buscador**, filtro **"Sin gluten / sin lácteos…"** (según los alérgenos marcados), carrito con nota por plato, **opciones por plato** (punto de la carne, picante…: se eligen al añadir y van a cocina), **Enviar pedido**, **🔁 Repetir** (otra ronda en un toque), estado (Recibido → ✓ Apuntado → 🍽 ¡Listo! → Servido), **menú fijo abajo** (siempre a la vista): **🙋 Camarero**, **🧾 Cuenta**, **📶 WiFi** (si el bar la ha puesto; red y contraseña), **⭐ Reseña** y **🧠 Trivial** (solo el nombre, ranking del día). Cuando el bar cobra y libera la mesa (una sola vez por móvil, y siempre desde ⭐ Reseña) pregunta **"¿Qué tal todo?"** (estrellas + comentario privado para el dueño) y ofrece a todos la **reseña de Google**. Con la carta general (`/r/<slug>`) el cliente elige su mesa. |
| `cocina.html` | Móvil del bar | **Pedidos**: los nuevos en letra grande, **timbre fuerte** que se repite cada 20 s mientras haya algo sin atender, pantalla siempre encendida, **✓ Apuntado** con ↩ para deshacer, **🍽 Listos para servir** (lo que la cocina ha terminado → **✓ Servido**) y avisos de camarero y cuenta. **Mesas**: **mapa con colores** (verde, acaba de pedir; naranja, llama o pide la cuenta; azul, listo para servir; con consumo; libre); al tocar una mesa se ve lo que lleva, **🖨 Imprimir ticket**, **Cobrada · liberar mesa** y, si el bar lo usa, el **código de mesa**. **Carta**: **agotado en un toque**. **🖥 Pantalla**: "Camarero" (lo de arriba) o **"Cocina / barra"**: tres columnas **Nuevos → Preparando → ¡Listos!** con el tiempo de cada pedido en verde/amarillo/rojo (10 y 20 min), solo las categorías que elijas (cocina sin bebidas, barra solo bebidas) y, si quieres, **recibir los pedidos solo cuando el camarero los apunta** (así no se cocina nada que no esté en el TPV). "¡Listo!" avisa al camarero con su propio timbre. **📱 QR carta**, pausar pedidos y, sin internet, "Conectando…" hasta que vuelve, sin pedir la clave. |
| `admin.html` | Dueño | Carta: el dueño solo marca **Agotado** en un toque; **no puede crear, editar ni cambiar precios** (lo haces tú, va en la cuota: **🔒 Modo VISAX**, abajo en Carta, con tu clave de plataforma, guardada solo en esa pestaña). Mesas y NFC (grabar NFC desde Chrome Android, QR por mesa, hoja de QR para imprimir con la carta general), Ajustes (nombre, mensaje, color, abrir/pausar pedidos, elegir mesa, código de mesa, **WiFi, enlace de reseñas de Google y trivial**), claves, **Informes**, **⭐ Opiniones** (estrellas y comentarios) y arriba el resumen **Hoy** (vendido, pedidos, mesas con consumo, ⭐ media de 30 días y quién gana el trivial). En Modo VISAX, en cada plato, **opciones** ("Punto: Poco hecho, Al punto, Hecho"). |
| `demo.html` | Tú, para vender | **Demo en directo**: la carta del cliente y el móvil del bar lado a lado (en el móvil, con pestañas). Haces un pedido y el dueño ve cómo suena y llega. Enlace: `demo.html?r=<slug>&k=<clave del panel>&m=<código de mesa>` (sale en `alta.html`). |
| `privacidad.html` | Cliente | Qué se guarda (nada personal). Enlazada en el pie de la carta. TODO(gestoría): revisar. |
| `kit.html` | Tú (desde Gestión → Mesas y NFC) | **Kit de instalación**: un adhesivo por mesa (nombre, QR, zona del NFC, logo) en A4 o para imprenta, y el QR de la carta general en PNG para la galería del camarero. |
| `alta.html` | Tú | Alta de bares (te da los 3 enlaces) y activar/desactivar (impagos). |
| `clientes.html` | Tú | **Mis clientes y cobros**: cuota de cada bar (29 €/mes por defecto), quién debe, marcar "Pagado" y desactivar por impago (`supabase/008_cuotas.sql`). |
| `papeles/` | Tú | Hojas de visita (rápida y completa), hoja de venta (con QR a la demo), guía del camarero, checklist de instalación y contrato (TODO gestoría). |

**Código del día** (Gestión → Ajustes → Código para pedir, recomendado): 4 cifras que cambian solas cada día a las 5:00
(hora del bar) y salen arriba en el panel del bar (🔑 1234). El camarero lo dice o lo pone en la pizarra; el cliente lo
mete una vez y vale todo el día. Sin él no se pide, así nadie pide desde casa con el enlace de otro día. Si alguien lo
filtra (el típico niño), tocar 🔑 en el panel → **↻ Cambiar ahora**: el anterior deja de valer al momento.

**Código de mesa** (la otra opción, Gestión → Ajustes): el camarero abre la mesa en el panel y le sale un código de 4 cifras
que da a los clientes. Sin él no se puede pedir, así nadie pide desde fuera del bar con la foto del QR. Al liberar la mesa
el código deja de valer, y caduca a las 12 horas. Viene apagado: frena un poco al cliente, así que conviene solo en bares
con terraza abierta o con problemas de bromas.

**La cuenta de la mesa** ("Lo que habéis pedido"): el cliente ve todo lo que lleva pedido su mesa, desde todos los móviles,
con el total.

**Informes** (Gestión → 📊 Informes): ventas por día y por hora, lo más pedido (con buscador), mesas,
comparación con el periodo anterior y **Excel** del periodo. Salen de los pedidos que entran por el sistema
(lo que se pide en barra sin pasar por él no aparece).

**No incluye** (está en la versión completa): modo TPV y comandero, cobros y formas de pago, cuentas
separadas, propinas, descuentos, devoluciones, tickets fiscales, facturas, VERI\*FACTU, caja y arqueo,
stock, mover/juntar mesas, "Varios", puestos y "Corregir".

### Estados

| En la BD (`carta.pedidos.estado`) | Panel | Cliente |
|---|---|---|
| `nuevo` | Nuevos (suena) | Recibido |
| `preparando` | "✓ Apuntado" → Apuntados hace poco · en la pantalla de cocina: Nuevos / Preparando | ✓ Apuntado |
| `listo` | Cocina tocó "¡Listo!" → 🍽 Listos para servir | 🍽 ¡Listo! |
| `servido` | "✓ Servido" | ✓ Servido |
| `cancelado` (✕) | — | Cancelado |

"Cobrada · liberar mesa" marca los pedidos y avisos de la mesa como `cerrado`. Sin pantalla de cocina el pedido se queda
en `preparando` (✓ Apuntado) hasta liberar la mesa. Si la cocina toca "¡Listo!" antes de que el camarero lo apunte, se
queda listo en la cocina y pasa a `listo` en cuanto el camarero lo apunta. "Preparando" en la pantalla de cocina es de
ese aparato (no cambia nada en la BD).

**Reseñas**: la carta pide la valoración a todos y ofrece Google a todos, ponga las estrellas que ponga: Google no permite
pedir reseñas solo a los contentos ("review gating"). El comentario es privado para el dueño.

**Editar la carta**: los botones solo salen en Modo VISAX; la base de datos sigue aceptando cambios con la clave del dueño
(quien sepa usar la API podría). Para el dueño normal, no existe.

**Trivial**: 44 preguntas comunes (cultura general y Sevilla) en `carta.trivia_preguntas`; cada partida son 10 al azar.
Las respuestas buenas nunca salen al navegador: corrige el servidor y cuenta el tiempo. Solo se guarda el nombre que pone
el cliente, la mesa y la puntuación. Máx. 8 partidas por mesa cada media hora.

### El ticket impreso

Es una **pre-cuenta** de 80 mm con "IVA incluido. Pre-cuenta: no válida como factura." (constante
`PIE_TICKET` en `assets/cocina.js`). Sin numeración fiscal ni VERI\*FACTU.
TODO(gestoría): si un día se cobra con este ticket porque falla el TPV, el bar debe emitir después su factura en el TPV.

### Conexión con el TPV del bar (`supabase/012_conexion_tpv.sql`)

Apagada por defecto. Con ella el pedido entra solo en el TPV y se apunta solo; si no entra, sale en rojo con **↻ Reintentar**
y **✓ Ya lo he apuntado**. Se configura en Gestión → Modo VISAX → **🔌 Conexión TPV**. Necesita el programa de
[`../puente-tpv`](../puente-tpv/README.md) en el ordenador del bar. De momento solo hay TPV simulado.

## Montar un bar en 15 minutos

1. **Alta** (2 min): `alta.html` → clave de plataforma → *Nuevo restaurante* (nombre, identificador, nº de mesas).
   Copia los 3 enlaces (carta, gestión, panel) y **guárdalos fuera del repo**: las claves solo se ven esa vez.
2. **Carta** (3 min):
   - si el bar tiene web con la plantilla de Martínez:
     `node ../herramientas/importar-carta.mjs --url <su carta.html> --slug <slug> --clave <clave admin>`;
   - si no, a mano en Gestión → Carta. Fotos: Editar → "Foto (URL https)".
3. **NFC y QR** (5 min): Gestión → *Mesas y NFC* → **🧾 Kit de instalación**: imprime los adhesivos (QR + zona del NFC).
   En un **Android con Chrome**, **📶 Grabar NFC** en cada mesa (iPhone: app NFC Tools, ver `../docs/guia-nfc.md`)
   y pega cada adhesivo en su mesa.
4. **Móvil del bar** (2 min): abre el enlace del **panel** en el móvil junto al TPV (con soporte de carga),
   **añádelo a la pantalla de inicio** (icono "Pedidos"), toca **"toca aquí para activarlo"** (sonido) y deja la
   pantalla a la vista. El panel la mantiene encendida.
   En Ajustes del móvil: no molestar desactivado y volumen alto.
5. **Camarero** (1 min): que guarde el QR de la carta general (Gestión → Mesas y NFC → Carta general → QR →
   Descargar) o que use **📱 QR carta** en el panel, para el cliente al que no le funcione el NFC.
6. **Prueba** (2 min): acerca un móvil al NFC de una mesa, pide algo, comprueba que suena, toca ✓ Apuntado,
   imprime el ticket desde *Mesas* y libera la mesa. Deja al camarero la guía (`papeles/manual-camarero.html`).
7. **Cuota**: apúntala en `clientes.html`. Si no paga, "Desactivar por impago".

## Estilo propio de un bar

Por defecto la carta usa el **color** de Ajustes. Para un estilo completo (como Martínez: negro y amarillo,
Instrument Serif + Montserrat) se añade su slug en `TEMAS` de `assets/api.js` y su hoja `assets/tema-<nombre>.css`.
Hoy: `martinez-demo` → `tema-martinez.css`.

## Ejemplo: Martínez Bar (demo)

Restaurante de demostración `martinez-demo` (10 mesas) con la carta de `https://martinez-bar.vercel.app/carta.html`
(123 productos con tamaños) y fotos de su web. Es **independiente** del bar real `martinez-bar`.
Los enlaces con claves y los códigos de mesa no están en el repo: se entregan aparte.

## Publicar

Es una carpeta estática: se publica tal cual, sin build.

- **Cloudflare Pages (publicado ahora):** proyecto `pedidos-nfc` → **https://pedidos-nfc.pages.dev**.
  Con un token de API (permiso *Cuenta · Cloudflare Pages · Editar*) en `CLOUDFLARE_API_TOKEN` y el id de cuenta en
  `CLOUDFLARE_ACCOUNT_ID`, desde esta carpeta:
  `npx -y wrangler@4 pages deploy . --project-name pedidos-nfc --branch main`
  (Cloudflare quita el `.html` de las direcciones: `/cocina.html?…` redirige a `/cocina?…` y funciona igual.)

- **Netlify**, proyecto `pedidos-nfc-lite` (https://pedidos-nfc-lite.netlify.app): herramienta de Netlify
  `deploy-site` con el site id del proyecto y el comando que devuelve, ejecutado **dentro de `carta-nfc/lite/`**.
  (El 15/10/2026 la cuenta se quedó sin créditos y Netlify rechaza los despliegues.)
- **Otro hosting estático** que entienda `_redirects` y `_headers` (p. ej. Cloudflare Pages): subir esta carpeta.
  Lo imprescindible es que `/m/*` y `/r/*` sirvan `index.html`.

Los NFC llevan grabado el dominio: decide el dominio definitivo **antes** de grabar en serie.

## Pruebas

```bash
cd carta-nfc/tests
node e2e-lite.mjs     # levanta su BD y su servidor (puerto 8788) → E2E LITE OK
bash db-local.sh && psql -h /tmp -p 54329 -U postgres -d carta_test -v ON_ERROR_STOP=1 -f sql-tests-panel.sql
                      # → TODAS LAS PRUEBAS DEL PANEL OK (mapa, agotados, cuenta de la mesa, código de mesa)
bash db-local.sh && psql -h /tmp -p 54329 -U postgres -d carta_test -v ON_ERROR_STOP=1 -f sql-tests-extras.sql
                      # → TODAS LAS PRUEBAS DE EXTRAS OK (WiFi, opciones, valoraciones, trivial)
WEB_ROOT=../lite PORT=8789 node e2e-kit.mjs        # kit contra lite → E2E KIT OK
WEB_ROOT=../lite PORT=8789 node e2e-clientes.mjs   # cuotas contra lite → E2E CLIENTES OK
WEB_ROOT=../lite PORT=8789 node e2e-papeles.mjs    # papeles contra lite → E2E PAPELES OK
```

Cubre: pedir desde el NFC → llega al panel con sonido → ✓ Apuntado (y deshacer) → el cliente lo ve →
pedir la cuenta → valorar + reseña de Google → imprimir ticket → liberar mesa (y al liberar, "¿Qué tal todo?" en el móvil
del cliente); el dueño no edita la carta y el Modo VISAX sí; resumen Hoy y Opiniones; WiFi, opciones
por plato y trivial; pantalla de cocina (Empezar → ¡Listo! → Listos para servir → Servido, y "solo cuando el camarero lo
apunta"); carta general eligiendo mesa; QR en el panel; tamaños
agrupados; tema Martínez; agotado; informe y Excel; sin scroll horizontal en el móvil; nada de TPV/cobros.

## Límites

- Sin internet no llegan pedidos: router 4G de respaldo o el móvil compartiendo datos.
- El sonido necesita **un toque** en el panel tras abrirlo o recargarlo (lo exigen los navegadores): sale un aviso grande.
- Si el móvil bloquea la pantalla o cambia de app, el navegador puede dejar de sondear: panel siempre delante y cargando.
- Alérgenos: la web de Martínez no los publica; en el demo están sin marcar.
