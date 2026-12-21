// Gestión → Conexión TPV (solo Modo VISAX): activar, token del puente, traer artículos, emparejar y ver la cola.
// Uso: CartaTpv.montar(elemento, { slug: () => 'bar', clave: () => clave de plataforma, moneda: () => 'EUR' })
(function () {
  const { rpc, esc, dinero, toast, hora } = window.Carta;
  const TIPOS = { simulador: 'Simulador (pruebas y demo)' };  // cada TPV nuevo: aquí y en puente-tpv/adaptadores
  const ESTADOS = { pendiente: 'En cola', enviando: 'Enviando', ok: '✓ En el TPV', error: '⚠ No ha entrado', manual: 'Apuntado a mano', cancelado: 'Cancelado' };

  function montar(el, { slug, clave, moneda }) {
    let t = null, token = null, timer = null, bar = null;

    async function op(accion, datos, msg) {
      try {
        t = await rpc('carta_tpv_config', { p_clave: clave(), p_slug: slug(), p_accion: accion || 'datos', p_datos: datos || {} });
        if (t.token) token = t.token;
        pintar();
        if (msg) toast(msg);
      } catch (e) {
        if (accion) { toast(e.humano, 'error'); if (t) pintar(); }
        else if (!t) el.innerHTML = `<div class="card pad"><p>${esc(e.humano)}</p></div>`;
      }
      // Mientras el puente responde a "Probar", se mira cada 2 s.
      clearTimeout(timer);
      if (t && t.conexion && t.conexion.sincronizando && !el.hidden) timer = setTimeout(() => op(), 2000);
    }

    function fila(tipo, x, lista) {
      const sel = lista.find((a) => a.id === x.tpv_id);
      const perdido = x.tpv_id && !sel;
      const otroPrecio = sel && x.precio != null && sel.precio != null && Number(sel.precio) !== Number(x.precio);
      return `<div class="tpv-fila${sel ? '' : ' falta'}"><span>${esc(x.nombre)}${x.precio != null ? ` <small class="muted">${dinero(x.precio, moneda())}</small>` : ''}
          ${otroPrecio ? `<small class="mal">En el TPV: ${dinero(sel.precio, moneda())}</small>` : ''}</span>
        <select data-tpv-${tipo}="${esc(x.id)}" aria-label="${esc(x.nombre)} en el TPV"><option value="">— Sin emparejar —</option>
          ${perdido ? `<option value="${esc(x.tpv_id)}" selected>⚠ Ya no está en el TPV (${esc(x.tpv_id)})</option>` : ''}
          ${lista.map((a) => `<option value="${esc(a.id)}"${a === sel ? ' selected' : ''}>${esc(a.nombre)}</option>`).join('')}</select></div>`;
    }

    function pintar() {
      const c = t.conexion || { tipo: 'simulador', activo: false };
      const faltan = (l) => l.filter((x) => !x.tpv_id).length;
      const fp = faltan(t.productos), fm = faltan(t.mesas);
      const tipos = TIPOS[c.tipo] ? TIPOS : { ...TIPOS, [c.tipo]: c.tipo };
      el.innerHTML = `
        <div class="card pad"><h2>Conexión con el TPV del bar</h2>
          <p class="tpv-estado"><span class="${c.activo ? 'bien' : 'muted'}">${c.activo ? '● Activa' : '○ Apagada'}</span>
            <span class="${c.conectado ? 'bien' : 'mal'}">Puente ${c.conectado ? 'conectado' : 'sin conexión'}</span>
            <span class="${fp || fm ? 'mal' : 'bien'}">${fp || fm ? `Sin emparejar: ${fp} platos, ${fm} mesas` : 'Todo emparejado'}</span></p>
          <form id="tpv-form">
            <label class="field"><span>TPV</span><select name="tipo">${Object.entries(tipos).map(([k, v]) =>
              `<option value="${esc(k)}"${k === c.tipo ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
            <label class="check"><input type="checkbox" name="activo"${c.activo ? ' checked' : ''}> Activa: los pedidos entran solos en el TPV</label>
            <button class="btn primary" type="submit" style="margin-top:12px">Guardar</button>
          </form></div>
        <div class="card pad"><h2>Programa puente</h2>
          <p class="muted small">Va en el ordenador del bar y necesita este token. Al generar uno nuevo, el anterior deja de valer.</p>
          <div class="toolbar"><button class="btn" type="button" data-tpv="token">🔑 ${c.con_token ? 'Generar otro token' : 'Generar token'}</button>
            <button class="btn" type="button" data-tpv="sincronizar"${c.sincronizando ? ' disabled' : ''}>${c.sincronizando ? '⏳ Esperando al puente…' : '🔄 Probar y traer artículos'}</button></div>
          ${token ? `<div class="secreto"><strong>Token del puente</strong><br><code>${esc(token)}</code>
            <div class="acc"><button class="btn sm" type="button" data-copiar="${esc(token)}">Copiar</button></div>
            <p class="small muted">Guárdalo ahora: no se vuelve a mostrar.</p></div>` : ''}
          ${c.sync_error ? `<p class="tpv-estado"><span class="mal">El TPV no responde: ${esc(c.sync_error)}</span></p>`
            : c.sync_en ? `<p class="muted small">Última lectura ${hora(c.sync_en)}: ${t.catalogo.articulos.length} artículos y ${t.catalogo.mesas.length} mesas.</p>` : ''}</div>
        <div class="card pad"><h2>Emparejar</h2>
          <p class="muted small">Un pedido con algo sin emparejar no se manda: sale en rojo en el panel para apuntarlo a mano.</p>
          <button class="btn" type="button" data-tpv="emparejar">✨ Emparejar por nombre</button>
          <h3>Mesas</h3>${t.mesas.map((m) => fila('mesa', m, t.catalogo.mesas)).join('') || '<p class="muted">No hay mesas.</p>'}
          <h3>Platos</h3>${t.productos.map((p) => fila('producto', p, t.catalogo.articulos)).join('') || '<p class="muted">La carta está vacía.</p>'}</div>
        <div class="card pad"><h2>Últimos envíos</h2><button class="btn sm" type="button" data-tpv="datos">↻ Actualizar</button>
          ${t.cola.map((q) => `<div class="tpv-fila"><span>#${esc(q.numero)} · ${esc(q.mesa)} <small class="muted">${hora(q.creado)}</small></span>
            <span class="${q.estado === 'error' ? 'mal' : ''}">${ESTADOS[q.estado]} <small class="muted">${esc(q.tpv_ref || q.error || '')}</small></span></div>`).join('')
            || '<p class="muted">Todavía no se ha enviado nada.</p>'}</div>`;
    }

    el.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = ev.target;
      op('guardar', { tipo: f.tipo.value, activo: f.activo.checked }, f.activo.checked ? 'Conexión activa' : 'Conexión apagada');
    });
    el.addEventListener('change', (ev) => {
      const { tpvMesa, tpvProducto } = ev.target.dataset;
      if (tpvMesa) op('mesa', { id: tpvMesa, tpv_id: ev.target.value });
      else if (tpvProducto) op('producto', { id: tpvProducto, tpv_id: ev.target.value });
    });
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-tpv]');
      if (!b) return;
      const acc = b.dataset.tpv;
      if (acc === 'token' && t.conexion && t.conexion.con_token
        && !confirm('El puente que ya esté instalado dejará de funcionar hasta que le pongas el token nuevo. ¿Seguir?')) return;
      b.disabled = true;
      op(acc, {}, acc === 'emparejar' ? 'Emparejado por nombre: revisa lo que falte' : '');
    });
    return { recargar: () => { if (bar !== slug()) { bar = slug(); t = null; token = null; } op(); } };
  }

  window.CartaTpv = { montar };
})();
