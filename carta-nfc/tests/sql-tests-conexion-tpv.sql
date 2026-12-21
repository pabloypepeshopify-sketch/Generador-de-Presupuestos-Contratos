-- Pruebas de la conexión con el TPV (012_conexion_tpv.sql). Requiere bash db-local.sh.
\set ON_ERROR_STOP 1
select carta._alta('Bar Tpv', 'bar-tpv', 3, 'admin-t', 'cocina-t');
select carta._alta('Bar Otro', 'bar-otro', 1, 'admin-o', 'cocina-o');
select carta.fijar_clave_plataforma('plataforma-de-pruebas');

do $$
declare
  v jsonb; q carta.tpv_cola; ok boolean; tok text; tok2 text; tok_otro text;
  cat uuid; cana uuid; tapa uuid; rara uuid; m1 text; m3 text; lin jsonb; p uuid; n int;
  k text := 'plataforma-de-pruebas';
begin
  cat  := (public.carta_admin('bar-tpv', 'admin-t', 'categoria', '{"nombre":"Todo"}')->>'id')::uuid;
  cana := (public.carta_admin('bar-tpv', 'admin-t', 'producto', jsonb_build_object('nombre', 'Caña', 'precio', '1.5', 'categoria_id', cat))->>'id')::uuid;
  tapa := (public.carta_admin('bar-tpv', 'admin-t', 'producto', jsonb_build_object('nombre', 'Ensaladilla rusa · Tapa', 'precio', '3.9', 'categoria_id', cat))->>'id')::uuid;
  rara := (public.carta_admin('bar-tpv', 'admin-t', 'producto', jsonb_build_object('nombre', 'Plato raro', 'precio', '9', 'categoria_id', cat))->>'id')::uuid;
  select codigo into m1 from carta.mesas where nombre = 'Mesa 1' and restaurante_id = (select id from carta.restaurantes where slug = 'bar-tpv');
  select codigo into m3 from carta.mesas where nombre = 'Mesa 3' and restaurante_id = (select id from carta.restaurantes where slug = 'bar-tpv');
  lin := jsonb_build_array(jsonb_build_object('producto_id', cana, 'cantidad', 2, 'nota', 'fría'), jsonb_build_object('producto_id', tapa, 'cantidad', 1));

  -- Apagado por defecto: nada en la cola
  perform public.carta_pedir(m1, lin);
  assert (select count(*) from carta.tpv_cola) = 0, 'sin conexión: no se encola';
  assert public.carta_tpv_panel('bar-tpv', 'cocina-t') = '{"activo":false}'::jsonb, 'panel: apagado';

  -- Permisos
  begin perform public.carta_tpv_config('mala', 'bar-tpv'); ok := false; exception when others then ok := sqlerrm = 'clave_incorrecta'; end;
  assert ok, 'configurar solo con la clave de plataforma';
  begin perform public.carta_tpv_config('admin-t', 'bar-tpv'); ok := false; exception when others then ok := sqlerrm = 'clave_incorrecta'; end;
  assert ok, 'la clave del dueño no configura';
  begin perform public.carta_tpv_puente(null); ok := false; exception when others then ok := sqlerrm = 'token_no_valido'; end;
  assert ok, 'puente sin token';
  begin perform public.carta_tpv_config(k, 'bar-tpv', 'guardar', '{"config":{"api_token":"x"}}'); ok := false; exception when others then ok := sqlerrm = 'tpv_sin_secretos'; end;
  assert ok, 'secretos en config: no';

  -- Token, catálogo y emparejado
  tok := public.carta_tpv_config(k, 'bar-tpv', 'token')->>'token';
  tok2 := public.carta_tpv_config(k, 'bar-tpv', 'token')->>'token';
  tok_otro := public.carta_tpv_config(k, 'bar-otro', 'token')->>'token';
  begin perform public.carta_tpv_puente(tok); ok := false; exception when others then ok := sqlerrm = 'token_no_valido'; end;
  assert ok, 'token nuevo: el anterior deja de valer';
  tok := tok2;
  assert public.carta_tpv_config(k, 'bar-tpv')::text not like '%' || tok || '%', 'el token no se vuelve a enseñar';
  perform public.carta_tpv_config(k, 'bar-tpv', 'sincronizar');
  assert (public.carta_tpv_puente(tok)->>'sincronizar')::boolean, 'el puente recibe "sincronizar"';
  perform public.carta_tpv_puente(tok, 'catalogo', '{"articulos":[{"id":10,"nombre":"CAÑA","precio":1.6},{"id":"11","nombre":"ENSALADILLA RUSA TAPA"},{"id":"12","nombre":"VARIOS"},{"id":"13","nombre":"Varios"}],"mesas":[{"id":"101","nombre":"01"},{"id":"102","nombre":"MESA 2"}]}');
  v := public.carta_tpv_config(k, 'bar-tpv', 'emparejar');
  assert (select count(*) from jsonb_array_elements(v->'productos') x where x->>'tpv_id' is not null) = 2, 'empareja Caña y Ensaladilla por nombre';
  assert (select count(*) from jsonb_array_elements(v->'mesas') x where x->>'tpv_id' is not null) = 2, 'empareja Mesa 1 = 01 y Mesa 2';
  begin perform public.carta_tpv_config(k, 'bar-otro', 'producto', jsonb_build_object('id', cana, 'tpv_id', '1')); ok := false; exception when others then ok := sqlerrm = 'no_encontrado'; end;
  assert ok, 'no se empareja un plato de otro bar';

  -- Camino bueno
  perform public.carta_tpv_config(k, 'bar-tpv', 'guardar', '{"tipo":"simulador","activo":true}');
  perform public.carta_pedir(m1, lin, 'sin prisa');
  assert public.carta_tpv_puente(tok_otro)->'pedido' = 'null'::jsonb, 'otro bar no ve este pedido';
  v := public.carta_tpv_puente(tok)->'pedido'; p := (v->>'ref')::uuid;
  assert v->'mesa'->>'id' = '101' and v->'lineas'->0->>'articulo_id' = '10' and v->'lineas'->0->>'nota' = 'fría' and v->>'nota' = 'sin prisa'
     and not (v->>'comprobar')::boolean, 'pedido traducido: ' || v;
  assert public.carta_tpv_puente(tok)->'pedido' = 'null'::jsonb, 'no se entrega dos veces';
  begin perform public.carta_tpv_puente(tok_otro, 'confirmar', jsonb_build_object('ref', p)); ok := false; exception when others then ok := sqlerrm = 'pedido_no_encontrado'; end;
  assert ok, 'otro bar no puede confirmarlo';
  perform public.carta_tpv_puente(tok, 'confirmar', jsonb_build_object('ref', p, 'tpv_ref', 'T-1'));
  perform public.carta_tpv_puente(tok, 'confirmar', jsonb_build_object('ref', p, 'tpv_ref', 'T-2'));
  select * into q from carta.tpv_cola where pedido_id = p;
  assert q.estado = 'ok' and q.tpv_ref = 'T-1' and q.aviso is null and (select estado from carta.pedidos where id = p) = 'preparando', 'confirmado: apuntado solo';

  -- Cancelar algo que ya está en el TPV: aviso
  perform public.carta_cocina('bar-tpv', 'cocina-t', 'estado', jsonb_build_object('id', p, 'estado', 'cancelado'));
  assert public.carta_tpv_panel('bar-tpv', 'cocina-t')->'avisos'->0->>'aviso' = 'anular', 'cancelado tras entrar: anúlalo en el TPV';
  assert jsonb_array_length(public.carta_tpv_panel('bar-tpv', 'cocina-t', 'visto', jsonb_build_object('id', p))->'avisos') = 0, 'Entendido lo quita';

  -- 3 fallos → error; ya no se entrega solo; Reintentar pide comprobar
  perform public.carta_pedir(m1, lin);
  for n in 1..3 loop
    update carta.tpv_cola set proximo = now() where estado = 'pendiente';
    p := (public.carta_tpv_puente(tok)->'pedido'->>'ref')::uuid;
    assert p is not null, 'intento ' || n;
    perform public.carta_tpv_puente(tok, 'error', jsonb_build_object('ref', p, 'error', 'rechazado'));
  end loop;
  select * into q from carta.tpv_cola where pedido_id = p;
  assert q.estado = 'error' and q.intentos = 3 and not q.dudoso, 'tres fallos: error';
  assert public.carta_tpv_puente(tok)->'pedido' = 'null'::jsonb, 'en error no se reenvía solo';
  assert public.carta_tpv_panel('bar-tpv', 'cocina-t')->'cola'->(p::text)->>'estado' = 'error', 'el panel lo ve en rojo';
  perform public.carta_tpv_panel('bar-tpv', 'cocina-t', 'reintentar', jsonb_build_object('id', p));
  assert (public.carta_tpv_puente(tok)->'pedido'->>'comprobar')::boolean, 'Reintentar: comprobar antes si ya entró';
  -- Lo apunta a mano mientras se envía y luego entra: aviso de doble
  perform public.carta_tpv_panel('bar-tpv', 'cocina-t', 'manual', jsonb_build_object('id', p));
  assert (select estado from carta.tpv_cola where pedido_id = p) = 'manual' and (select estado from carta.pedidos where id = p) = 'preparando', 'Ya lo he apuntado';
  perform public.carta_tpv_puente(tok, 'confirmar', jsonb_build_object('ref', p, 'tpv_ref', 'T-3'));
  assert (select aviso from carta.tpv_cola where pedido_id = p) = 'doble', 'apuntado a mano y además entró: aviso de doble';

  -- Sin emparejar: error directo, sin mandar medio pedido (y el siguiente sí sale)
  perform public.carta_pedir(m1, jsonb_build_array(jsonb_build_object('producto_id', cana, 'cantidad', 1), jsonb_build_object('producto_id', rara, 'cantidad', 1)));
  perform public.carta_pedir(m3, lin);
  perform public.carta_pedir(m1, lin);
  update carta.tpv_cola set creado = creado + (select numero from carta.pedidos where id = pedido_id) * interval '1 ms';
  p := (public.carta_tpv_puente(tok)->'pedido'->>'ref')::uuid;
  assert (select count(*) from carta.tpv_cola where estado = 'error' and ultimo_error in ('sin_emparejar:Plato raro', 'sin_emparejar:Mesa 3')) = 2, 'sin emparejar: plato y mesa';

  -- El puente se cae a medias: a los 30 s se entrega otra vez, con comprobar
  update carta.tpv_cola set reclamado = now() - interval '31 seconds' where pedido_id = p;
  v := public.carta_tpv_puente(tok)->'pedido';
  assert (v->>'ref')::uuid = p and (v->>'comprobar')::boolean, 'a medias: se comprueba antes de reenviar';
  -- …y si además caduca: error dudoso. Una confirmación tardía lo arregla sola.
  update carta.tpv_cola set reclamado = now() - interval '31 seconds', caduca = now() - interval '1 second' where pedido_id = p;
  v := public.carta_tpv_panel('bar-tpv', 'cocina-t')->'cola'->(p::text);
  assert v->>'estado' = 'error' and (v->>'dudoso')::boolean, 'sin respuesta: error dudoso';
  perform public.carta_tpv_puente(tok, 'confirmar', jsonb_build_object('ref', p));
  select * into q from carta.tpv_cola where pedido_id = p;
  assert q.estado = 'ok' and q.aviso is null, 'confirmación tardía';

  update carta.pedidos set creado = creado - interval '2 minutes';  -- el máximo de 6 por minuto no estorba
  -- Puente apagado: caduca a los 60 s y al volver no lo manda
  v := public.carta_pedir(m1, lin);
  select id into p from carta.pedidos where token = v->>'token';
  update carta.tpv_cola set caduca = now() - interval '1 second' where pedido_id = p;
  assert public.carta_tpv_puente(tok)->'pedido' = 'null'::jsonb, 'caducado: el puente ya no lo recibe';
  assert public.carta_tpv_panel('bar-tpv', 'cocina-t')->'cola'->(p::text)->>'error' = 'puente_apagado', 'rojo: puente apagado';
  -- Cancelar en rojo sin haber salido: sin aviso
  perform public.carta_cocina('bar-tpv', 'cocina-t', 'estado', jsonb_build_object('id', p, 'estado', 'cancelado'));
  select * into q from carta.tpv_cola where pedido_id = p;
  assert q.estado = 'cancelado' and q.aviso is null, 'cancelado antes de salir';

  -- Avisos (camarero / cuenta) no van al TPV; apagar la conexión suelta la cola
  select count(*) into n from carta.tpv_cola;
  perform public.carta_avisar(m1, 'cuenta');
  assert (select count(*) from carta.tpv_cola) = n, 'los avisos no se encolan';
  perform public.carta_pedir(m1, lin);
  perform public.carta_tpv_config(k, 'bar-tpv', 'guardar', '{"activo":false}');
  assert not exists (select 1 from carta.tpv_cola where estado in ('pendiente', 'enviando', 'error')), 'apagar: nada pendiente';
  raise notice 'TODAS LAS PRUEBAS DE LA CONEXIÓN TPV OK';
end $$;

-- Desde fuera (anon): solo las funciones públicas
do $$
begin
  assert (select bool_and(has_function_privilege('anon', p.oid, 'execute')) from pg_proc p where p.proname in ('carta_tpv_puente', 'carta_tpv_panel', 'carta_tpv_config')), 'RPC accesibles';
  assert not exists (select 1 from pg_proc p where p.proname like '\_tpv\_%' and has_function_privilege('anon', p.oid, 'execute')), 'internas cerradas';
  assert not has_table_privilege('anon', 'carta.tpv_conexion', 'select') and not has_table_privilege('anon', 'carta.tpv_cola', 'select'), 'tablas cerradas';
end $$;
