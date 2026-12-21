-- =============================================================================
-- 012 · Conexión con el TPV del bar (versión "Solo pedidos"): el pedido del cliente entra solo en el TPV.
-- Aquí está la parte común a todos los TPV: cola de envío, emparejado de platos y mesas, y avisos si falla.
-- Quien habla con el TPV es el programa puente (../puente-tpv), con un adaptador por marca.
-- Idempotente y sin drop. Viene apagado: un bar sin conexión sigue exactamente igual.
--
--   carta.tpv_conexion            una por bar: tipo de TPV, activa o no, token del puente (solo el hash), catálogo del TPV
--   carta.tpv_mapeo_producto      nuestro plato → su artículo
--   carta.tpv_mapeo_mesa          nuestra mesa → su mesa
--   carta.tpv_cola                un envío por pedido (pedido_id es la clave: nunca dos)
--   public.carta_pedir            la de 011 + encolar para el TPV
--   public.carta_tpv_puente       token del puente       pedidos por enviar, confirmar, error, catálogo
--   public.carta_tpv_panel        clave cocina o admin   estado, Reintentar, Ya lo he apuntado
--   public.carta_tpv_config       clave de plataforma    configurar, emparejar, token, cola (Modo VISAX)
--
-- Vida de un envío: pendiente → enviando → ok. Si el TPV lo rechaza se reintenta (3 veces en total) y, si no entra
-- en 60 segundos, pasa a error y NO se reintenta solo: el camarero ya lo está viendo en rojo y puede estar
-- tecleándolo, así que mandarlo entonces lo duplicaría. Los secretos del TPV no se guardan aquí.
-- =============================================================================

create table if not exists carta.tpv_conexion (
  restaurante_id    uuid primary key references carta.restaurantes(id) on delete cascade,
  tipo              text not null default 'simulador' check (tipo ~ '^[a-z0-9_]{2,30}$'),
  modo              text not null default 'puente' check (modo in ('puente', 'nube')),
  activo            boolean not null default false,
  config            jsonb not null default '{}',     -- nunca secretos
  puente_token_hash text unique,
  ultimo_contacto   timestamptz,
  sincronizar       boolean not null default false,  -- pide al puente probar el TPV y traer artículos y mesas
  sync_en           timestamptz,
  sync_error        text,
  catalogo          jsonb not null default '{"articulos":[],"mesas":[]}'
);

create table if not exists carta.tpv_mapeo_producto (
  producto_id      uuid primary key references carta.productos(id) on delete cascade,
  tpv_articulo_id  text not null check (length(tpv_articulo_id) between 1 and 80)
);

create table if not exists carta.tpv_mapeo_mesa (
  mesa_id      uuid primary key references carta.mesas(id) on delete cascade,
  tpv_mesa_id  text not null check (length(tpv_mesa_id) between 1 and 80)
);

create table if not exists carta.tpv_cola (
  pedido_id       uuid primary key references carta.pedidos(id) on delete cascade,
  restaurante_id  uuid not null references carta.restaurantes(id) on delete cascade,
  estado          text not null default 'pendiente'
                    check (estado in ('pendiente', 'enviando', 'ok', 'error', 'manual', 'cancelado')),
  intentos        int not null default 0,          -- veces que se ha entregado al puente (total)
  fallos          int not null default 0,          -- fallos desde la última vez que se tocó "Reintentar"
  dudoso          boolean not null default false,  -- no sabemos si llegó a entrar: antes de reenviar, comprobar
  ultimo_error    text,
  tpv_ref         text,
  aviso           text check (aviso in ('doble', 'anular')),  -- para el camarero, hasta que toque "Entendido"
  proximo         timestamptz not null default now(),
  caduca          timestamptz not null default now() + interval '60 seconds',
  reclamado       timestamptz,
  creado          timestamptz not null default now(),
  actualizado     timestamptz not null default now()
);
create index if not exists tpv_cola_idx on carta.tpv_cola (restaurante_id, estado, creado);

alter table carta.tpv_conexion       enable row level security;
alter table carta.tpv_mapeo_producto enable row level security;
alter table carta.tpv_mapeo_mesa     enable row level security;
alter table carta.tpv_cola           enable row level security;
revoke all on carta.tpv_conexion, carta.tpv_mapeo_producto, carta.tpv_mapeo_mesa, carta.tpv_cola from public, anon, authenticated;

-- ------------------------------------------------------- utilidades internas ----

-- Mete el pedido en la cola si el bar tiene la conexión activa. Si algo falla aquí el pedido sale igual en el panel.
create or replace function carta._tpv_encolar(p carta.pedidos) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  insert into carta.tpv_cola (pedido_id, restaurante_id)
  select p.id, p.restaurante_id from carta.tpv_conexion c
   where c.restaurante_id = p.restaurante_id and c.activo and p.tipo = 'pedido'
  on conflict (pedido_id) do nothing;
exception when others then
  raise warning 'tpv: pedido % sin encolar: %', p.id, sqlerrm;
end $$;

-- Lo que no ha entrado a tiempo pasa a error (rojo en el panel) y ya no se envía solo.
create or replace function carta._tpv_caducar(p_rest uuid) returns void
language sql volatile security definer set search_path = '' as $$
  update carta.tpv_cola
     set dudoso = dudoso or estado = 'enviando',
         ultimo_error = case when estado = 'enviando' then 'sin_respuesta' else coalesce(ultimo_error, 'puente_apagado') end,
         estado = 'error', actualizado = now()
   where restaurante_id = p_rest and caduca < now()
     and (estado = 'pendiente' or (estado = 'enviando' and reclamado < now() - interval '30 seconds'));
$$;

-- Para emparejar por nombre: sin acentos, mayúsculas ni signos ("Ensaladilla rusa · Tapa" = "ENSALADILLA RUSA TAPA").
create or replace function carta._tpv_norm(p text) returns text
language sql immutable set search_path = '' as $$
  select trim(regexp_replace(translate(lower(coalesce(p, '')), 'áàäâéèëêíìïîóòöôúùüûñç', 'aaaaeeeeiiiioooouuuunc'), '[^a-z0-9]+', ' ', 'g'))
$$;
-- Mesas: además "Mesa 04" = "4".
create or replace function carta._tpv_norm_mesa(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(carta._tpv_norm(p), '^mesa ', ''), '(^| )0+([0-9])', '\1\2', 'g')
$$;

-- Lista del TPV saneada: [{ id, nombre, precio? }]
create or replace function carta._tpv_lista(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', x->>'id', 'nombre', left(x->>'nombre', 120),
           'precio', case when jsonb_typeof(x->'precio') = 'number' then x->'precio' end)) order by x->>'nombre'), '[]'::jsonb)
    from jsonb_array_elements(case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end) x
   where length(coalesce(x->>'id', '')) between 1 and 80 and coalesce(x->>'nombre', '') <> ''
$$;

-- Primer plato (o mesa) del pedido sin emparejar, o null si está todo.
create or replace function carta._tpv_falta(p carta.pedidos) returns text
language sql stable set search_path = '' as $$
  select case
    when not exists (select 1 from carta.tpv_mapeo_mesa where mesa_id = p.mesa_id) then p.mesa_nombre
    else (select l.nombre from carta.pedido_lineas l
           where l.pedido_id = p.id
             and not exists (select 1 from carta.tpv_mapeo_producto x where x.producto_id = l.producto_id)
           order by l.id limit 1) end
$$;

-- El camarero lo apunta, lo cancela o cobra la mesa a mano: el envío se para. Si ya había entrado, se le avisa.
create or replace function carta._tpv_pedido_cambiado() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.estado = 'cancelado' and old.estado <> 'cancelado' then
    update carta.tpv_cola
       set aviso = case when estado = 'ok' or (estado = 'error' and dudoso) then 'anular' else aviso end,
           estado = case when estado in ('pendiente', 'enviando', 'error') then 'cancelado' else estado end,
           actualizado = now()
     where pedido_id = new.id;
  elsif new.estado <> 'nuevo' or new.cerrado then
    update carta.tpv_cola set estado = 'manual', actualizado = now()
     where pedido_id = new.id and estado in ('pendiente', 'enviando', 'error');
  end if;
  return null;
end $$;
create or replace trigger pedidos_tpv
  after update of estado, cerrado on carta.pedidos
  for each row when (new.tipo = 'pedido' and (new.estado is distinct from old.estado or new.cerrado is distinct from old.cerrado))
  execute function carta._tpv_pedido_cambiado();

-- ------------------------------------------------------------------- pedir ----

-- carta_pedir: idéntica a la de 011 salvo el bloque "012 · Encolar para el TPV".
create or replace function public.carta_pedir(p_mesa text, p_lineas jsonb, p_nota text default null)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  r      carta.restaurantes;
  m      carta.mesas;
  v      carta.pedidos;
  prod   carta.productos;
  l      jsonb;
  v_cant int;
  v_tot  numeric(10,2) := 0;
  v_n    int;
begin
  select * into m from carta.mesas where codigo = lower(trim(coalesce(p_mesa, ''))) and activa;
  if not found then raise exception 'mesa_no_valida'; end if;
  select * into r from carta.restaurantes where id = m.restaurante_id;
  if not r.activo then raise exception 'restaurante_no_encontrado'; end if;
  if not r.pedidos_abiertos then raise exception 'pedidos_cerrados'; end if;

  -- 009 · Código de mesa: si el bar lo tiene activo, solo pide quien tiene el código que dio el camarero
  -- (lo pasa carta_pedir_mesa). Un código vale 12 horas o hasta que se libera la mesa.
  if r.codigo_mesa and (m.clave_sesion is null or m.abierta_en is null or m.abierta_en < now() - interval '12 hours'
       or coalesce(current_setting('carta.codigo_mesa', true), '') <> m.clave_sesion) then
    raise exception 'codigo_mesa';
  end if;
  -- 011 · Código del día: si el bar lo tiene activo, hace falta el código de hoy (lo pasa carta_pedir_mesa).
  if r.codigo_dia and coalesce(current_setting('carta.codigo_mesa', true), '') <> carta._clave_dia(r) then
    raise exception 'codigo_dia';
  end if;

  if p_lineas is null or jsonb_typeof(p_lineas) <> 'array' or jsonb_array_length(p_lineas) = 0 then
    raise exception 'pedido_vacio';
  end if;
  if jsonb_array_length(p_lineas) > 40 then raise exception 'pedido_demasiado_grande'; end if;
  if length(coalesce(p_nota, '')) > 300 then raise exception 'nota_demasiado_larga'; end if;

  -- Anti-broma: máx. 6 pedidos por mesa y minuto.
  select count(*) into v_n from carta.pedidos
   where mesa_id = m.id and tipo = 'pedido' and creado > now() - interval '1 minute';
  if v_n >= 6 then raise exception 'demasiados_pedidos'; end if;

  v := carta._nuevo_pedido(r, m, 'pedido', p_nota);

  for l in select value from jsonb_array_elements(p_lineas) loop
    if jsonb_typeof(l) <> 'object' or coalesce(l->>'cantidad', '') !~ '^[0-9]{1,2}$' then
      raise exception 'cantidad_no_valida';
    end if;
    v_cant := (l->>'cantidad')::int;
    if v_cant not between 1 and 20 then raise exception 'cantidad_no_valida'; end if;
    if length(coalesce(l->>'nota', '')) > 140 then raise exception 'nota_demasiado_larga'; end if;

    select x.* into prod
      from carta.productos x
      left join carta.categorias c on c.id = x.categoria_id
     where x.id = carta._uuid(l->>'producto_id') and x.restaurante_id = r.id
       and (x.categoria_id is null or c.activa);
    if not found then raise exception 'producto_no_valido'; end if;
    if not prod.disponible then raise exception 'producto_agotado:%', prod.nombre; end if;

    insert into carta.pedido_lineas (pedido_id, producto_id, nombre, precio, cantidad, nota)
    values (v.id, prod.id, prod.nombre, prod.precio, v_cant, nullif(trim(l->>'nota'), ''));
    v_tot := v_tot + prod.precio * v_cant;
  end loop;

  update carta.pedidos set total = v_tot where id = v.id returning * into v;
  -- 012 · Encolar para el TPV: con las líneas ya puestas, y solo si el bar tiene la conexión activa.
  perform carta._tpv_encolar(v);
  return jsonb_build_object('numero', v.numero, 'token', v.token, 'total', v.total,
                            'mesa', v.mesa_nombre, 'estado', v.estado, 'creado', v.creado);
end $$;

-- ------------------------------------------------------------------ puente ----

-- La llama el programa puente cada pocos segundos, solo con su token (de un bar y de nada más).
--   pendientes  → { tipo, activo, sincronizar, pedido }   entrega como mucho un pedido, ya traducido
--   confirmar   { ref, tpv_ref }                          ha entrado: "✓ Apuntado" automático
--   error       { ref, error, definitivo, dudoso }        no ha entrado (definitivo: no merece la pena reintentar)
--   catalogo    { articulos, mesas } o { error }          respuesta a "sincronizar"
create or replace function public.carta_tpv_puente(p_token text, p_accion text default 'pendientes', p_datos jsonb default '{}')
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  c   carta.tpv_conexion;
  d   jsonb := coalesce(p_datos, '{}'::jsonb);
  q   carta.tpv_cola;
  p   carta.pedidos;
  v_falta  text;
  v_pedido jsonb;
  v_antes  text;
begin
  select x.* into c from carta.tpv_conexion x join carta.restaurantes r on r.id = x.restaurante_id
   where x.puente_token_hash = carta._hash(p_token) and r.activo;
  if not found or coalesce(p_token, '') = '' then raise exception 'token_no_valido'; end if;
  update carta.tpv_conexion set ultimo_contacto = now()
   where restaurante_id = c.restaurante_id and (ultimo_contacto is null or ultimo_contacto < now() - interval '8 seconds');

  case coalesce(p_accion, 'pendientes')
    when 'pendientes' then
      perform carta._tpv_caducar(c.restaurante_id);
      while c.activo and v_pedido is null loop
        select * into q from carta.tpv_cola
         where restaurante_id = c.restaurante_id
           and ((estado = 'pendiente' and proximo <= now())
             or (estado = 'enviando' and reclamado < now() - interval '30 seconds'))  -- el puente se cayó a medias
         order by creado limit 1 for update skip locked;
        exit when not found;
        select * into p from carta.pedidos where id = q.pedido_id;
        v_falta := carta._tpv_falta(p);
        if v_falta is not null then  -- medio pedido no se manda nunca
          update carta.tpv_cola set estado = 'error', ultimo_error = 'sin_emparejar:' || v_falta, actualizado = now()
           where pedido_id = q.pedido_id;
          continue;
        end if;
        update carta.tpv_cola set estado = 'enviando', intentos = intentos + 1, reclamado = now(), actualizado = now(),
               dudoso = dudoso or q.estado = 'enviando'
         where pedido_id = q.pedido_id returning * into q;
        v_pedido := jsonb_build_object(
          'ref', p.id, 'numero', p.numero, 'nota', p.nota, 'total', p.total, 'creado', p.creado, 'comprobar', q.dudoso,
          'mesa', (select jsonb_build_object('id', x.tpv_mesa_id, 'nombre', p.mesa_nombre) from carta.tpv_mapeo_mesa x where x.mesa_id = p.mesa_id),
          'lineas', (select jsonb_agg(jsonb_build_object('articulo_id', x.tpv_articulo_id, 'nombre', l.nombre,
                                      'precio', l.precio, 'cantidad', l.cantidad, 'nota', l.nota) order by l.id)
                       from carta.pedido_lineas l join carta.tpv_mapeo_producto x on x.producto_id = l.producto_id
                      where l.pedido_id = p.id));
      end loop;
      return jsonb_build_object('tipo', c.tipo, 'activo', c.activo, 'config', c.config, 'sincronizar', c.sincronizar, 'pedido', v_pedido);

    when 'confirmar', 'error' then
      -- Primero el pedido y luego la cola, en el mismo orden que el panel (así no se bloquean entre ellos).
      select * into p from carta.pedidos where id = carta._uuid(d->>'ref') and restaurante_id = c.restaurante_id for update;
      if not found then raise exception 'pedido_no_encontrado'; end if;
      select * into q from carta.tpv_cola where pedido_id = p.id for update;
      if not found then raise exception 'pedido_no_encontrado'; end if;
      v_antes := q.estado;
      if p_accion = 'confirmar' then
        if v_antes <> 'ok' then
          update carta.tpv_cola set estado = 'ok', tpv_ref = left(d->>'tpv_ref', 80), ultimo_error = null, dudoso = false, actualizado = now(),
                 aviso = case v_antes when 'manual' then 'doble' when 'cancelado' then 'anular' else aviso end
           where pedido_id = p.id;
          update carta.pedidos set estado = 'preparando', actualizado = now() where id = p.id and estado = 'nuevo' and not cerrado;
        end if;
      elsif v_antes = 'enviando' then
        update carta.tpv_cola
           set fallos = fallos + 1, dudoso = coalesce((d->>'dudoso')::boolean, false), actualizado = now(),
               ultimo_error = left(coalesce(nullif(trim(d->>'error'), ''), 'error'), 200),
               estado = case when coalesce((d->>'definitivo')::boolean, false) or fallos >= 2 or caduca < now() then 'error' else 'pendiente' end,
               proximo = now() + case when fallos = 0 then interval '3 seconds' else interval '8 seconds' end
         where pedido_id = p.id;
      end if;
      return jsonb_build_object('ok', true);

    when 'catalogo' then
      if d ? 'error' then
        update carta.tpv_conexion set sincronizar = false, sync_error = left(coalesce(d->>'error', 'error'), 200), sync_en = now()
         where restaurante_id = c.restaurante_id;
      else
        if jsonb_array_length(carta._tpv_lista(d->'articulos')) > 5000 then raise exception 'catalogo_demasiado_grande'; end if;
        update carta.tpv_conexion set sincronizar = false, sync_error = null, sync_en = now(),
               catalogo = jsonb_build_object('articulos', carta._tpv_lista(d->'articulos'), 'mesas', carta._tpv_lista(d->'mesas'))
         where restaurante_id = c.restaurante_id;
      end if;
      return jsonb_build_object('ok', true);
    else
      raise exception 'accion_no_valida';
  end case;
end $$;

-- ------------------------------------------------------------------- panel ----

-- Panel del camarero: estado, reintentar { id }, manual { id } ("Ya lo he apuntado"), visto { id } (quita un aviso).
create or replace function public.carta_tpv_panel(p_slug text, p_clave text, p_accion text default 'estado', p_datos jsonb default '{}')
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  r  carta.restaurantes;
  c  carta.tpv_conexion;
  d  jsonb := coalesce(p_datos, '{}'::jsonb);
  v_id uuid;
begin
  r := carta._auth(p_slug, p_clave, 'cocina');
  select * into c from carta.tpv_conexion where restaurante_id = r.id;
  if not found then return jsonb_build_object('activo', false); end if;
  v_id := carta._uuid(d->>'id');

  case coalesce(p_accion, 'estado')
    when 'estado' then null;
    when 'reintentar' then
      if not c.activo then raise exception 'tpv_apagado'; end if;
      -- Si ya se había intentado, se comprueba en el TPV antes de reenviar.
      update carta.tpv_cola set estado = 'pendiente', fallos = 0, dudoso = dudoso or intentos > 0, ultimo_error = null,
             proximo = now(), caduca = now() + interval '60 seconds', actualizado = now()
       where pedido_id = v_id and restaurante_id = r.id and estado = 'error';
    when 'manual' then
      -- El trigger pedidos_tpv para el envío al cambiar el estado.
      update carta.pedidos set estado = 'preparando', actualizado = now()
       where id = v_id and restaurante_id = r.id and estado = 'nuevo' and tipo = 'pedido';
    when 'visto' then
      update carta.tpv_cola set aviso = null, actualizado = now() where pedido_id = v_id and restaurante_id = r.id;
    else raise exception 'accion_no_valida';
  end case;

  perform carta._tpv_caducar(r.id);
  return jsonb_build_object(
    'activo', c.activo,
    'conectado', coalesce(c.ultimo_contacto > now() - interval '30 seconds', false),
    'cola', coalesce((select jsonb_object_agg(q.pedido_id, jsonb_build_object('estado', q.estado, 'error', q.ultimo_error, 'dudoso', q.dudoso))
                        from carta.tpv_cola q join carta.pedidos p on p.id = q.pedido_id
                       where q.restaurante_id = r.id and not p.cerrado and p.creado > now() - interval '18 hours'), '{}'::jsonb),
    'avisos', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'aviso', q.aviso, 'mesa', p.mesa_nombre, 'numero', p.numero) order by p.creado)
                          from carta.tpv_cola q join carta.pedidos p on p.id = q.pedido_id
                         where q.restaurante_id = r.id and q.aviso is not null and p.creado > now() - interval '18 hours'), '[]'::jsonb));
end $$;

-- ------------------------------------------------------------- Modo VISAX ----

-- datos · guardar { tipo, modo, activo, config } · token (se enseña una vez) · sincronizar · emparejar (por nombre)
-- · producto { id, tpv_id } · mesa { id, tpv_id }   (tpv_id vacío = quitar)
create or replace function public.carta_tpv_config(p_clave text, p_slug text, p_accion text default 'datos', p_datos jsonb default '{}')
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  r  carta.restaurantes;
  c  carta.tpv_conexion;
  d  jsonb := coalesce(p_datos, '{}'::jsonb);
  v_extra jsonb := '{}'::jsonb;
  v_token text;
  v_tpv   text := nullif(trim(d->>'tpv_id'), '');
  v_id    uuid;
begin
  if coalesce(p_clave, '') = '' or not exists (
       select 1 from carta.plataforma where clave_hash = carta._hash(p_clave)) then
    raise exception 'clave_incorrecta';
  end if;
  select * into r from carta.restaurantes where slug = lower(trim(coalesce(p_slug, '')));
  if not found then raise exception 'restaurante_no_encontrado'; end if;
  if coalesce(p_accion, 'datos') <> 'datos' then
    insert into carta.tpv_conexion (restaurante_id) values (r.id) on conflict do nothing;
  end if;

  case coalesce(p_accion, 'datos')
    when 'datos' then null;
    when 'guardar' then
      if coalesce(d->>'tipo', 'simulador') !~ '^[a-z0-9_]{2,30}$' or coalesce(d->>'modo', 'puente') not in ('puente', 'nube') then
        raise exception 'tpv_no_valido';
      end if;
      if d ? 'config' and (jsonb_typeof(d->'config') <> 'object' or d->>'config' ~* '"[^"]*(token|clave|secret|passw|api_?key)[^"]*"\s*:') then
        raise exception 'tpv_sin_secretos';  -- van en el ordenador del bar, no en la base de datos
      end if;
      update carta.tpv_conexion set tipo = coalesce(d->>'tipo', tipo), modo = coalesce(d->>'modo', modo),
             activo = coalesce((d->>'activo')::boolean, activo), config = coalesce(d->'config', config)
       where restaurante_id = r.id returning * into c;
      if not c.activo then  -- apagada: lo que estuviera a medias se apunta a mano, como siempre
        update carta.tpv_cola set estado = 'manual', actualizado = now()
         where restaurante_id = r.id and estado in ('pendiente', 'enviando', 'error');
      end if;
    when 'token' then
      v_token := 'vxp_' || carta._clave() || carta._clave();
      update carta.tpv_conexion set puente_token_hash = carta._hash(v_token), ultimo_contacto = null where restaurante_id = r.id;
      v_extra := jsonb_build_object('token', v_token);
    when 'sincronizar' then
      update carta.tpv_conexion set sincronizar = true, sync_error = null where restaurante_id = r.id;
    when 'emparejar' then  -- solo lo que falta y solo si el nombre no se repite en ninguno de los dos lados
      select * into c from carta.tpv_conexion where restaurante_id = r.id;
      insert into carta.tpv_mapeo_producto (producto_id, tpv_articulo_id)
      select a.ids[1], b.ids[1]
        from (select carta._tpv_norm(nombre) as n, array_agg(id) as ids from carta.productos where restaurante_id = r.id group by 1) a
        join (select carta._tpv_norm(x->>'nombre') as n, array_agg(x->>'id') as ids from jsonb_array_elements(c.catalogo->'articulos') x group by 1) b
          on b.n = a.n
       where a.n <> '' and cardinality(a.ids) = 1 and cardinality(b.ids) = 1
      on conflict do nothing;
      insert into carta.tpv_mapeo_mesa (mesa_id, tpv_mesa_id)
      select a.ids[1], b.ids[1]
        from (select carta._tpv_norm_mesa(nombre) as n, array_agg(id) as ids from carta.mesas where restaurante_id = r.id group by 1) a
        join (select carta._tpv_norm_mesa(x->>'nombre') as n, array_agg(x->>'id') as ids from jsonb_array_elements(c.catalogo->'mesas') x group by 1) b
          on b.n = a.n
       where a.n <> '' and cardinality(a.ids) = 1 and cardinality(b.ids) = 1
      on conflict do nothing;
    when 'producto' then
      select id into v_id from carta.productos where id = carta._uuid(d->>'id') and restaurante_id = r.id;
      if not found then raise exception 'no_encontrado'; end if;
      if v_tpv is null then delete from carta.tpv_mapeo_producto where producto_id = v_id;
      else insert into carta.tpv_mapeo_producto values (v_id, v_tpv) on conflict (producto_id) do update set tpv_articulo_id = excluded.tpv_articulo_id; end if;
    when 'mesa' then
      select id into v_id from carta.mesas where id = carta._uuid(d->>'id') and restaurante_id = r.id;
      if not found then raise exception 'no_encontrado'; end if;
      if v_tpv is null then delete from carta.tpv_mapeo_mesa where mesa_id = v_id;
      else insert into carta.tpv_mapeo_mesa values (v_id, v_tpv) on conflict (mesa_id) do update set tpv_mesa_id = excluded.tpv_mesa_id; end if;
    else raise exception 'accion_no_valida';
  end case;

  select * into c from carta.tpv_conexion where restaurante_id = r.id;
  perform carta._tpv_caducar(r.id);
  return jsonb_build_object(
    'conexion', case when c.restaurante_id is null then null else jsonb_build_object(
      'tipo', c.tipo, 'modo', c.modo, 'activo', c.activo, 'config', c.config, 'con_token', c.puente_token_hash is not null,
      'conectado', coalesce(c.ultimo_contacto > now() - interval '30 seconds', false), 'ultimo_contacto', c.ultimo_contacto,
      'sincronizando', c.sincronizar, 'sync_en', c.sync_en, 'sync_error', c.sync_error) end,
    'catalogo', coalesce(c.catalogo, '{"articulos":[],"mesas":[]}'::jsonb),
    'productos', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'nombre', p.nombre, 'precio', p.precio, 'tpv_id', x.tpv_articulo_id)
                                            order by k.orden, k.nombre, p.orden, p.nombre)
                             from carta.productos p left join carta.categorias k on k.id = p.categoria_id
                             left join carta.tpv_mapeo_producto x on x.producto_id = p.id where p.restaurante_id = r.id), '[]'::jsonb),
    'mesas', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'nombre', m.nombre, 'tpv_id', x.tpv_mesa_id) order by m.orden, m.nombre)
                         from carta.mesas m left join carta.tpv_mapeo_mesa x on x.mesa_id = m.id
                        where m.restaurante_id = r.id and m.activa), '[]'::jsonb),
    'cola', coalesce((select jsonb_agg(jsonb_build_object('numero', x.numero, 'mesa', x.mesa_nombre, 'estado', x.estado, 'intentos', x.intentos,
                                       'error', x.ultimo_error, 'tpv_ref', x.tpv_ref, 'creado', x.creado) order by x.creado desc)
                        from (select q.*, p.numero, p.mesa_nombre from carta.tpv_cola q join carta.pedidos p on p.id = q.pedido_id
                               where q.restaurante_id = r.id order by q.creado desc limit 30) x), '[]'::jsonb)
  ) || v_extra;
end $$;

-- ---------------------------------------------------------------- permisos ----

revoke all on function carta._tpv_encolar(carta.pedidos)  from public, anon, authenticated;
revoke all on function carta._tpv_caducar(uuid)           from public, anon, authenticated;
revoke all on function carta._tpv_norm(text)              from public, anon, authenticated;
revoke all on function carta._tpv_norm_mesa(text)         from public, anon, authenticated;
revoke all on function carta._tpv_lista(jsonb)            from public, anon, authenticated;
revoke all on function carta._tpv_falta(carta.pedidos)    from public, anon, authenticated;
revoke all on function carta._tpv_pedido_cambiado()       from public, anon, authenticated;
revoke all on function public.carta_tpv_puente(text, text, jsonb)       from public;
revoke all on function public.carta_tpv_panel(text, text, text, jsonb)  from public;
revoke all on function public.carta_tpv_config(text, text, text, jsonb) from public;
grant execute on function public.carta_tpv_puente(text, text, jsonb)       to anon, authenticated;
grant execute on function public.carta_tpv_panel(text, text, text, jsonb)  to anon, authenticated;
grant execute on function public.carta_tpv_config(text, text, text, jsonb) to anon, authenticated;
