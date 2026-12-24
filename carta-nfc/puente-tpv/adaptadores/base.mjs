// Lo común a todos los adaptadores. Un adaptador es un módulo que exporta crear(tpv) → { catalogo, buscar, enviar }:
//   catalogo()       → { articulos: [{ id, nombre, precio }], mesas: [{ id, nombre }] }
//   buscar(ref, pedido) → referencia del TPV si ese pedido ya entró, o null. Ante la duda, lanzar: null hace que se reenvíe
//   enviar(pedido)   → referencia del TPV. Tiene que usar la orden que además lo manda a cocina.
// Si algo falla lanzan ErrorTpv: `definitivo` = reintentar no lo arregla; `dudoso` = puede que haya entrado.
export class ErrorTpv extends Error {
  constructor(codigo, { definitivo = false, dudoso = false } = {}) {
    super(codigo);
    this.definitivo = definitivo;
    this.dudoso = dudoso;
  }
}

// JSON por HTTP con límite de tiempo. Solo es seguro decir "no ha entrado" si no se llegó a conectar.
export async function pedirJson(url, { metodo = 'GET', cuerpo, cabeceras = {}, ms = 8000 } = {}) {
  let res, texto;
  try {
    res = await fetch(url, {
      method: metodo, signal: AbortSignal.timeout(ms),
      headers: { 'Content-Type': 'application/json', ...cabeceras }, body: cuerpo && JSON.stringify(cuerpo),
    });
    texto = await res.text();
  } catch (e) {
    const sinConectar = ['ECONNREFUSED', 'ENOTFOUND', 'EHOSTUNREACH', 'ENETUNREACH'].includes(e.cause && e.cause.code);
    throw new ErrorTpv(sinConectar ? 'tpv_apagado' : 'sin_respuesta', { dudoso: metodo !== 'GET' && !sinConectar });
  }
  let datos = null;
  try { datos = texto ? JSON.parse(texto) : null; } catch { /* respuesta que no es JSON */ }
  return { estado: res.status, datos };
}
