# Puente TPV

Mete en el TPV del bar los pedidos que los clientes hacen desde la mesa.

```
 Carta (mesa) ─► Supabase: cola ◄── cada 2,5 s ── puente (ordenador del bar) ─► TPV ─► cocina
                       └─► panel del camarero: "✓ Apuntado" solo, o aviso rojo si no entra
```

Solo hace conexiones de salida. Sin dependencias: Node 18 o superior.

**Estado:** funciona con el TPV simulado. `lastapp` y `revo` son **borradores**: siguen la documentación pública pero no
se han probado con el TPV de verdad, y por eso no salen en Gestión. Falta también `.exe`, arranque con Windows y
actualización automática. Lo que se sabe de cada TPV: `../docs/tpv-investigacion.md`.

## Probarlo en local

1. Base de datos y web: `bash ../tests/db-local.sh` y `WEB_ROOT=../lite PORT=8788 node ../tests/servidor-local.mjs`.
2. TPV simulado: `node simulador/servidor.mjs` → http://localhost:8990 (con botones para que falle).
3. Gestión → 🔒 Modo VISAX → **Conexión TPV** → *Generar token*.
4. Copiar `config.ejemplo.json` a `config.json` (no se sube al repo) y poner `supabaseUrl`, `supabaseKey` y el token.
   En local: `http://localhost:8788` y `sb_publishable_local`.
5. `node puente.mjs`, y en Gestión: *Probar y traer artículos* → *Emparejar por nombre* → repasar → *Activa* → *Guardar*.

La prueba automática hace todo eso: `cd ../tests && node e2e-conexion-tpv.mjs`.
Adaptadores y cortes de internet (sin base de datos): `node adaptadores-tpv.mjs`.

## Reglas para no perder ni duplicar

- Un pedido es una fila de la cola. Se entrega de uno en uno.
- 3 intentos y 60 segundos. Después sale en rojo y **no se reintenta solo**: el camarero puede estar tecleándolo.
- Si no se sabe si entró (sin respuesta, puente caído a medias), antes de reenviar se busca en el TPV por nuestra referencia.
- Con un plato o la mesa sin emparejar no se manda nada: nunca medio pedido.
- Apuntado a mano y además entró, o cancelado después de entrar: aviso en el panel.

## Añadir un TPV

1. `adaptadores/<tpv>.mjs` con `crear(tpv)` → `catalogo()`, `buscar(ref)`, `enviar(pedido)` (ver `adaptadores/base.mjs`).
2. Su nombre en `TIPOS` de `../lite/assets/tpv.js`.
3. Los datos y claves de ese TPV van en `"tpv"` de `config.json`, en el ordenador del bar. Nunca en la base de datos.

Hace falta que el TPV permita **buscar un pedido por nuestra referencia** (o que rechace repetidos). Sin eso no se puede
garantizar que no se duplique.
