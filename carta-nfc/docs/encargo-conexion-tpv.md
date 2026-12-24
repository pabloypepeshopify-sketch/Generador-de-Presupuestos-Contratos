# Encargo para Claude Code: conectar la carta "Solo pedidos" con el TPV del bar

> **Para Pablo:** abre un chat nuevo de Claude Code sobre el repo
> `pabloypepeshopify-sketch/Generador-de-Presupuestos-Contratos`, rama `claude/carta-nfc-solo-pedidos`, y escribe:
> *"Lee `carta-nfc/docs/encargo-conexion-tpv.md` y empieza por la fase 1."*
> Las **claves** (plataforma, gestión, panel) y los **tokens de los TPV** pégalos aparte en el chat,
> **nunca** en el repo: es público.

---

## 1. Qué quiero, en una frase

Que el pedido que hace el cliente desde la mesa **entre solo en el TPV del bar**, en su mesa, como si lo hubiera
metido el camarero. El TPV lo manda a cocina como siempre y el camarero ya no tiene que teclear nada.

Es lo que más piden los bares: hoy dicen que no porque "el sistema está incompleto". El camarero tiene que volver
a meter en su TPV lo que el cliente ya ha pedido.

## 2. Quién soy y cómo lo vendo

- Soy **Pablo** (VISAX AI): 17 años, Sevilla, poco tiempo. Respuestas **cortas y en español**.
- **Lo que vendo:** web premium (400 €) + menú digital con pedidos (300 €) + NFC por mesa (15 €/mesa) + cuota de 29 €/mes.
- La conexión con el TPV será un **extra**: unos 150–250 € de alta (emparejar la carta e instalar) y 10–15 €/mes.
  La licencia del TPV, si la hay, la paga el bar.
- "**Lo adaptamos a tu negocio**": antes de montar, le paso al bar un cuestionario (local, TPV, cocina, carta…).
  Con sus respuestas sabemos qué TPV tiene y cómo conectarlo.

## 3. Lo que ya existe (no romperlo)

**Frontal** `carta-nfc/lite/` (estático, sin compilar), publicado en **Vercel**, proyecto `visax-pedidos` del equipo
`visax-ai`, en https://visax-pedidos.vercel.app. La rama `claude/carta-nfc-solo-pedidos` es la que se despliega.

| Página | Qué hace |
|---|---|
| `index.html` (`/m/<codigo>`, `/r/<slug>`) | Carta del cliente: fotos, alérgenos, opciones por plato, carrito, enviar pedido, estado del pedido, cuenta de la mesa. Menú fijo abajo: Camarero, Cuenta, WiFi, Reseña y Trivial. Código del día. |
| `cocina.html` | Panel del camarero: pedidos nuevos con timbre, "✓ Apuntado" (estado `preparando`), "🍽 Listos para servir" → "✓ Servido", avisos, mapa de mesas, ticket, liberar mesa, agotados, 🔑 código de hoy. En modo **Pantalla de cocina/barra**: Nuevos → Preparando → ¡Listo! por categorías. |
| `admin.html` | Gestión del dueño: agotados, mesas y NFC, ajustes, informes, opiniones y resumen de "Hoy". **Editar la carta y los precios solo en 🔒 Modo VISAX**, con la clave de plataforma de Pablo. |
| `alta.html`, `clientes.html`, `kit.html`, `demo.html`, `papeles/` | Alta de bares, cuotas, kit de adhesivos, demo lado a lado, papeles de venta. |

**Base de datos:** **Supabase**, proyecto `giazlntdbfhnnfizmfao` (eu-west-1).
- Esquemas privados `carta` y `fiscal`, con RLS y sin políticas.
- El navegador solo llama a funciones `public.carta_*` con `SECURITY DEFINER` y `search_path = ''`.
- Las claves se comprueban con `carta._auth(slug, clave, 'cocina'|'admin')`.
- La clave publicable de Supabase es pública a propósito.

Migraciones en `carta-nfc/supabase/`:
- 001–008: esquema, fiscal, informes, TPV propio, cuotas.
- **009**: panel del bar y código de mesa.
- **010**: WiFi, opciones por plato, valoraciones, trivial.
- **011**: código del día.

Todas están aplicadas en producción.

**Ciclo de un pedido hoy** (`carta.pedidos.estado`):
1. `nuevo`: lo crea `carta_pedir`, normalmente a través de `carta_pedir_mesa`.
2. `preparando`: el camarero toca "✓ Apuntado".
3. `listo`: la cocina toca "¡Listo!".
4. `servido`: el camarero toca "✓ Servido".

Además:
- `cancelado`: el camarero lo anula con ✕.
- `cerrado = true`: la mesa se ha cobrado y liberado.

Los precios los pone siempre el servidor, nunca el navegador.

Tablas que interesan:
- `carta.pedidos`: `id`, `restaurante_id`, `mesa_id`, `mesa_nombre`, `numero`, `tipo`, `estado`, `nota`, `total`, `token`, `cerrado`, `creado`.
- `carta.pedido_lineas`: `pedido_id`, `producto_id`, `nombre`, `precio`, `cantidad`, `nota`. Las opciones del plato ya van dentro de `nota`, por ejemplo "Punto: Al punto · sin cebolla".
- `carta.productos`, `carta.mesas`, `carta.restaurantes`.

**La versión completa** `carta-nfc/web/` tiene su propio TPV y la parte fiscal (VERI\*FACTU pendiente de gestoría).
**No se toca** en este encargo.

## 4. Cómo tiene que funcionar

1. El cliente pide desde la mesa, igual que ahora.
2. Si el bar tiene la conexión activa, el pedido se mete en una **cola de envío al TPV**.
3. El **conector** lo traduce al formato de ese TPV:
   - nuestra mesa → su mesa;
   - nuestro plato → su artículo;
   - las notas y opciones → notas o modificadores del TPV.
4. Lo envía. El TPV lo mete en la mesa y **lo manda a cocina**. Hay que usar la orden de la API que imprime o
   "marcha" directamente, no una que solo deja las líneas en la mesa.
5. Si el TPV dice OK: el pedido pasa solo a `preparando` ("✓ Apuntado" automático) y se guarda la referencia del TPV.
6. Si falla: se reintenta. Si sigue fallando, en el panel del camarero sale un **aviso rojo**: "No ha entrado en el TPV:
   apúntalo a mano", con los botones **Reintentar** y **Ya lo he apuntado**. Nunca se pierde un pedido.
7. **Nunca duplicar**:
   - un pedido se envía como mucho una vez (la cola tiene `pedido_id` único);
   - si el TPV lo permite, se le pasa nuestra referencia;
   - si el envío se queda sin respuesta, antes de reenviar se comprueba si ya entró.
8. **Fase 2** (si la API lo da):
   - cuando la mesa se cobra en el TPV, se libera sola en nuestro sistema y salta "¿Qué tal todo?";
   - leer la carta, los precios y los agotados del TPV, para no mantener dos cartas.

**Dos formas de conectar, según el TPV:**
- **TPV en la nube** (Revo, Last.app…): el conector vive en nuestro servidor (Supabase Edge Function).
  En el bar no se instala nada.
- **TPV instalado en el ordenador del bar** (Ágora y similares): un **programita puente** en ese ordenador.
  - Cada 2–3 segundos pregunta a nuestro servidor si hay pedidos nuevos y se los pasa al TPV por su API, dentro de la red del bar.
  - Solo hace conexiones de salida: no abre puertos ni deja entrar a nadie desde fuera.
  - Arranca solo con el ordenador y se actualiza solo.
  - Se instala en 15 minutos con el código del bar.

**Lo que ya sabemos de los TPV** (sin confirmar con cada empresa):
- **Revo (Cegid)**: tiene catálogo de integraciones certificadas. Otras empresas, como Waitry, se conectan con un usuario y un token de API del bar.
- **Ágora**: tiene una API HTTP, pero el bar debe tener **activado y con licencia el módulo de "servicios de integración"**.
- **Last.app**: tiene "Open API"; la documentación es pública (ver `tpv-investigacion.md`).
- Agregadores (Deliverect, Chift…): conectan con muchos TPV a la vez, pero cobran cada mes por local.

## 5. Diseño técnico propuesto

Puedes mejorarlo, pero respetando las reglas del punto 8.

**Migración `012_conexion_tpv.sql`** (idempotente, sin drop y apagada por defecto):
- `carta.tpv_conexion` (una por bar):
  - `tipo` (`simulador`, `revo`, `agora`…), `modo` (`nube` o `puente`), `activo`;
  - `config jsonb`, **sin secretos**: id del local en el TPV, IP local…;
  - `puente_token_hash`, `ultimo_contacto`, `estado`.
- **Secretos** (tokens de la API del TPV): en **Supabase Vault** o en los secretos de la Edge Function.
  Nunca en una tabla legible ni en el repo.
- `carta.tpv_mapeo_producto` (`producto_id` → `tpv_articulo_id`, `tpv_nombre`).
- `carta.tpv_mapeo_mesa` (`mesa_id` → `tpv_mesa_id`).
- `carta.tpv_cola`:
  - `pedido_id` **único**, `restaurante_id`;
  - `estado` (`pendiente`, `enviando`, `ok`, `error`, `manual`);
  - `intentos`, `ultimo_error`, `tpv_ref`, fechas.
- **Encolar**: hay que hacerlo **al final de `carta_pedir`**, cuando ya existen las líneas (un trigger en el insert del
  pedido salta antes de que haya líneas). Se redefine `carta_pedir` igual que hicieron 009 y 011: copia de la de 011
  más un bloque "012 · encolar para el TPV". Solo encola si `tipo = 'pedido'` y el bar tiene la conexión activa.
- **RPC del puente** `public.carta_tpv_puente(p_token, p_accion, p_datos)`:
  - acciones `pendientes`, `confirmar` (con `tpv_ref`) y `error`;
  - se autentica con el hash del token del puente;
  - devuelve los pedidos ya traducidos con el mapeo.
- **RPC de gestión** (Modo VISAX, con la clave de plataforma):
  - configurar la conexión, emparejar platos (automático por nombre y corrección a mano) y mesas;
  - probar la conexión, ver la cola y los errores;
  - generar el token del puente (se enseña una sola vez).
- `carta_panel` (redefinida, copia de la de 011 + lo nuevo) devuelve el estado de la conexión y los pedidos de la
  cola con error, para el aviso rojo. Incluye las acciones **Reintentar** y **Ya lo he apuntado** (estado `manual`).

**Conector en la nube:** Supabase Edge Function `tpv-enviar` (Deno).
- Se dispara con un Database Webhook o `pg_net` al insertar en la cola.
- `pg_cron` reintenta cada minuto los pendientes y los que dieron error.
- Un adaptador por TPV, en un archivo cada uno: `adaptadores/<tpv>.ts`, con la interfaz
  `enviarPedido(config, secreto, pedido) → { ok, ref } | { error }`.

**Puente local:** carpeta `carta-nfc/puente-tpv/`.
- Node.js empaquetado en un `.exe` (o Go, un solo binario), instalado como servicio de Windows.
- Configuración: URL de Supabase, clave publicable y token del puente.
- Llama a `carta_tpv_puente` cada 2–3 s, usa el adaptador local del TPV, confirma, y reintenta lo que falle.
- Mira cada cierto tiempo si hay versión nueva.

**Frontal** (`carta-nfc/lite/`):
- **Panel** (`cocina.js`): "✓ Apuntado" automático cuando el TPV confirma, aviso rojo con Reintentar y
  "Ya lo he apuntado", y un punto de estado "TPV conectado / sin conexión".
- **Gestión** (`admin.js`, solo en Modo VISAX): pestaña "Conexión TPV" con tipo y datos, probar, emparejar platos
  y mesas, cola y errores, y token del puente.
- La **pantalla de cocina** propia sigue igual: el bar elige si su cocina usa la impresora del TPV o nuestra pantalla.

**TPV "simulador"**: un adaptador falso (registra en una tabla y responde OK, o error a voluntad) para poder montar
y probar todo **sin tener ningún TPV real**.

## 6. Orden de trabajo

1. **Fase 1: la base común**, que se puede hacer ya sin TPV real:
   - migración 012 con la cola, el mapeo y las RPC;
   - adaptador simulador;
   - aviso rojo y apuntado automático en el panel;
   - pestaña "Conexión TPV" en Modo VISAX;
   - pruebas SQL y e2e.
2. **Fase 2: el primer TPV real**. El que más se repita entre los bares interesados (Pablo dirá cuál).
   Conseguir la documentación y el acceso; nube o puente según el TPV.
3. **Fase 3: piloto** de una semana en un bar, con la red de seguridad puesta.
4. **Fase 4**: el siguiente TPV y los extras (cobro → liberar mesa; carta y agotados desde el TPV).

**Qué preguntar a cada empresa de TPV:**
- ¿Tenéis API para que un sistema externo meta pedidos en una mesa?
- ¿El pedido que entra por API **se imprime solo en cocina**, o se queda en la mesa sin marchar?
- ¿Cómo se autentica (token, usuario)? ¿Hay entorno de pruebas?
- ¿Cuánto cuesta: licencia o módulo de integración, alta como partner, cuota por local?
- ¿Podemos pasar nuestra referencia del pedido para evitar duplicados?
- ¿Avisáis (webhook) cuando se cobra una mesa? ¿Podemos leer artículos, precios y agotados?
- ¿La API está en la nube o en el ordenador del bar (red local)?

## 7. Probar y publicar

**En local** (en un contenedor nuevo hay que montarlo primero):
```bash
mkdir -p /var/lib/postgresql/carta && chown postgres /var/lib/postgresql/carta
su postgres -c "/usr/lib/postgresql/16/bin/initdb -D /var/lib/postgresql/carta/data -U postgres -A trust"
su postgres -c "/usr/lib/postgresql/16/bin/pg_ctl -D /var/lib/postgresql/carta/data -o '-p 54329 -k /tmp' -l /tmp/pg-carta.log start"
cd carta-nfc/tests && npm install
bash db-local.sh                       # crea carta_test y aplica supabase/0*.sql (salvo 002)
psql -h /tmp -p 54329 -U postgres -d carta_test -v ON_ERROR_STOP=1 -f sql-tests-codigo-dia.sql
node e2e-lite.mjs                      # levanta su servidor (puerto 8788) → E2E LITE OK
```
- Playwright ya viene en el contenedor: `/opt/node22/lib/node_modules/playwright/index.mjs`.
- Antes de cada `psql -f sql-tests-*.sql` hay que ejecutar `bash db-local.sh`.
- Con 012 hay que pasar todas: `sql-tests*.sql`, `e2e-lite.mjs`, `e2e.mjs` (con `PORT=8787 node servidor-local.mjs`
  aparte), `e2e-martinez.mjs`, `e2e-informes.mjs`, `e2e-tpv2.mjs`, `e2e-movil.mjs`, y
  `WEB_ROOT=../lite node e2e-kit.mjs` / `e2e-clientes.mjs`.
- Aviso: `e2e-papeles` (contrato en 2 páginas) y `e2e-web-bar` (fotos WebP) ya fallaban por el contenedor antes de esto.

**En producción:**
1. Aplicar la migración en Supabase con `apply_migration`, **con el texto exacto del archivo**.
2. Comprobar que el `md5(pg_get_functiondef(...))` de cada función redefinida es igual en local y en remoto.
3. Commit y push a `claude/carta-nfc-solo-pedidos`. Desplegar a producción el proyecto Vercel `visax-pedidos`
   (equipo `visax-ai`) desde esa rama, si no se despliega solo.
4. Prueba de humo **solo con `martinez-demo`**. Pablo pasa las claves en el chat.
5. Si se quedan pedidos de prueba, cerrarlos.

## 8. Reglas (no negociables)

- **Repo público**: nada de claves, tokens de TPV, códigos de mesa de bares reales, NIF ni certificados.
  Revisar el diff antes de cada commit.
- **No tocar** el Martínez real (`martinez-bar`) ni los sitios de Netlify `carta-nfc-pedidos` y `martinez-bar-pedidos`.
  No tocar `carta-nfc/web` salvo que Pablo lo pida.
- Pruebas en producción **solo con `martinez-demo`**.
- **Migraciones nuevas** `0NN_*.sql`: idempotentes, **sin `drop`** y **apagadas por defecto**, para que un bar sin
  conexión siga exactamente igual. Las funciones redefinidas son copia exacta de la versión anterior más un bloque
  comentado.
- El servidor pone los precios. Escapar siempre el texto que viene de la BD (`esc()` en `assets/api.js`).
- Lo legal dudoso: `TODO(gestoría)`.
- No poner el modelo ni el nombre de la IA en commits ni en el código.

## 9. Pendiente aparte (no es de este encargo)

- El Martínez real está caído en Netlify (créditos agotados). Pablo tiene que decidir si paga Netlify o lo pasa a Vercel.
- Cuando cobre a bares: Vercel Pro (unos 20 $/mes) y Supabase Pro (unos 25 $/mes). El plan gratis de Supabase
  pausa los proyectos y solo deja 2 activos.
