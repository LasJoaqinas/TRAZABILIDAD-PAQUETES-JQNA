/* =====================================================================
   Las Joaquinas / Pick Me — Trazabilidad de pedidos (PWA Fase 1)
   Datos locales en localStorage con capa `db` aislada para conectar
   la API / Tiendanube en la etapa siguiente sin reescribir la UI.
   ===================================================================== */

const ESTADOS = [
  'PARA_ARMAR',
  'EN_PREPARACION',
  'ARMADO',
  'CONTROLADO',
  'FACTURADO',
  'LISTO_PARA_DESPACHO',
  'DESPACHADO'
];

const NOMBRE_ESTADO = {
  PARA_ARMAR: 'Para armar',
  EN_PREPARACION: 'En preparación',
  ARMADO: 'Armado',
  CONTROLADO: 'Controlado',
  FACTURADO: 'Facturado',
  LISTO_PARA_DESPACHO: 'Listo para despacho',
  DESPACHADO: 'Despachado'
};

const ACCION = {
  PARA_ARMAR: {
    verbo: 'Tomar pedido',
    pista: 'Pasa a preparación y queda asignado a tu nombre.'
  },
  EN_PREPARACION: {
    verbo: 'Finalizar armado',
    pista: 'Solo puede finalizarlo quien lo tomó.'
  },
  ARMADO: {
    verbo: 'Confirmar control',
    pista: 'Tildá cada prenda antes de confirmar. Lo controla otra persona, nunca quien armó.'
  },
  CONTROLADO: {
    verbo: 'Marcar facturado',
    pista: 'Se factura en el sistema y se deja registrado acá.'
  },
  FACTURADO: {
    verbo: 'Bajar a despacho',
    pista: 'Queda listo en el estante de despacho.'
  },
  LISTO_PARA_DESPACHO: {
    verbo: 'Despachar',
    pista: 'Elegí cómo sale el paquete para cerrar el pedido.'
  }
};

const ENVIOS = [
  'COMISIONISTA',
  'EXPRESO',
  'CORREO_ARGENTINO',
  'ANDREANI',
  'ENVIO_PROPIO',
  'RETIRO',
  'OTRO'
];

const NOMBRE_ENVIO = {
  COMISIONISTA: 'Comisionista',
  EXPRESO: 'Expreso',
  CORREO_ARGENTINO: 'Correo Argentino',
  CORREO: 'Correo Argentino',
  ANDREANI: 'Andreani',
  ENVIO_PROPIO: 'Envío propio',
  RETIRO: 'Retiro',
  RETIRO_DUEÑO: 'Retiro del dueño',
  OTRO: 'Otro'
};

const uid = () => 'x' + Math.random().toString(36).slice(2, 10);
const ahora = () => new Date().toISOString();
const haceMinutos = min => new Date(Date.now() - min * 60000).toISOString();

/* ---------------- capa de datos ---------------- */
const CLAVE = 'trazabilidad.v1';
let db = null;

function semilla() {
  const emp = [
    { id_empleado: 'e_jefe',  nombre: 'Marcela Ríos',  usuario: 'jefe',  password: '1234', rol: 'JEFE',     activo: true },
    { id_empleado: 'e_ana',   nombre: 'Ana Gutiérrez', usuario: 'ana',   password: '1234', rol: 'OPERADOR', activo: true },
    { id_empleado: 'e_bruno', nombre: 'Bruno Paz',     usuario: 'bruno', password: '1234', rol: 'OPERADOR', activo: true },
    { id_empleado: 'e_carla', nombre: 'Carla Medina',  usuario: 'carla', password: '1234', rol: 'OPERADOR', activo: true },
    { id_empleado: 'e_diego', nombre: 'Diego Sosa',    usuario: 'diego', password: '1234', rol: 'OPERADOR', activo: true }
  ];

  const crearPedido = (id, comprador, whatsapp, estado, asignado, envio, items) => ({
    id_pedido: id,
    comprador,
    whatsapp,
    estado_actual: estado,
    empleado_asignado_id: asignado,
    metodo_envio: envio,
    productos: items.map(([sku, nombre, cantidad]) => ({ id: uid(), sku, nombre, cantidad }))
  });

  const pedidos = [
    crearPedido('TN-10432', 'Laura Benítez', '11 5421-8832', 'PARA_ARMAR', null, null, [
      ['CAM-001', 'Campera de nylon talle M', 1],
      ['MED-220', 'Medias térmicas x3', 2]
    ]),
    crearPedido('TN-10433', 'Comercio San Justo', '11 6309-4410', 'PARA_ARMAR', null, null, [
      ['ZAP-310', 'Zapatilla urbana 41', 4],
      ['ZAP-311', 'Zapatilla urbana 42', 2],
      ['CIN-008', 'Cinturón de cuero', 3]
    ]),
    crearPedido('TN-10434', 'Pablo Ferreyra', '351 482-1900', 'EN_PREPARACION', 'e_ana', null, [
      ['REM-115', 'Remera lisa talle L', 3]
    ]),
    crearPedido('TN-10435', 'Distribuidora del Sur', '221 514-7720', 'ARMADO', 'e_bruno', null, [
      ['BUZ-090', 'Buzo con capucha XL', 6],
      ['GOR-045', 'Gorra visera curva', 10]
    ]),
    crearPedido('TN-10436', 'Sofía Arrieta', '11 4987-3315', 'CONTROLADO', 'e_carla', null, [
      ['PAN-220', 'Pantalón cargo 38', 1],
      ['REM-115', 'Remera lisa talle L', 2]
    ]),
    crearPedido('TN-10437', 'Kiosco La Esquina', '', 'LISTO_PARA_DESPACHO', 'e_ana', null, [
      ['MED-220', 'Medias térmicas x3', 12]
    ])
  ];

  const ev = (pedido, ant, nuevo, empId, minAtras, obs = '') => ({
    id_evento: uid(),
    id_pedido: pedido,
    estado_anterior: ant,
    estado_nuevo: nuevo,
    id_empleado: empId,
    timestamp: haceMinutos(minAtras),
    observaciones: obs
  });

  const eventos = [
    ev('TN-10434', 'PARA_ARMAR', 'EN_PREPARACION', 'e_ana', 42),
    ev('TN-10435', 'PARA_ARMAR', 'EN_PREPARACION', 'e_bruno', 95),
    ev('TN-10435', 'EN_PREPARACION', 'ARMADO', 'e_bruno', 75),
    ev('TN-10436', 'PARA_ARMAR', 'EN_PREPARACION', 'e_carla', 160),
    ev('TN-10436', 'EN_PREPARACION', 'ARMADO', 'e_carla', 140),
    ev('TN-10436', 'ARMADO', 'CONTROLADO', 'e_diego', 120),
    ev('TN-10437', 'PARA_ARMAR', 'EN_PREPARACION', 'e_ana', 240),
    ev('TN-10437', 'EN_PREPARACION', 'ARMADO', 'e_ana', 220),
    ev('TN-10437', 'ARMADO', 'CONTROLADO', 'e_bruno', 195),
    ev('TN-10437', 'CONTROLADO', 'FACTURADO', 'e_carla', 170),
    ev('TN-10437', 'FACTURADO', 'LISTO_PARA_DESPACHO', 'e_diego', 150)
  ];

  return { empleados: emp, pedidos, eventos, sesion: null };
}

function normalizarDB(datos) {
  if (!datos || !Array.isArray(datos.empleados) || !Array.isArray(datos.pedidos)) {
    return semilla();
  }
  datos.eventos = Array.isArray(datos.eventos) ? datos.eventos : [];
  datos.pedidos.forEach(p => {
    if (typeof p.whatsapp !== 'string') p.whatsapp = '';
    if (!Array.isArray(p.productos)) p.productos = [];
  });
  return datos;
}

function cargar() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (crudo) return normalizarDB(JSON.parse(crudo));
  } catch (e) { /* sin almacenamiento: la sesión vive en memoria */ }
  return semilla();
}

function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(db));
  } catch (e) { /* sin cuota de almacenamiento */ }
}

function reiniciar() {
  try { localStorage.removeItem(CLAVE); } catch (e) {}
  db = semilla();
  guardar();
  const yo = sesion();
  vista = yo && yo.rol === 'JEFE' ? 'estantes' : 'terminal';
  aviso = null;
  pedidoAbierto = null;
  render();
}

const empleadoPorId = id => db.empleados.find(e => e.id_empleado === id);
const eventosDe = id =>
  db.eventos
    .filter(ev => ev.id_pedido === id)
    .sort((a, b) => (a.timestamp < b.timestamp ? -1 : 1));
const sesion = () => empleadoPorId(db.sesion);
const siguiente = estado => ESTADOS[ESTADOS.indexOf(estado) + 1] || null;

// Acepta código exacto ("TN-10432"), con "#" ("#10432") o solo dígitos ("10432")
function pedidoPorId(consulta) {
  const limpio = String(consulta || '').trim().toUpperCase().replace(/^#/, '');
  if (!limpio) return null;

  const exacto = db.pedidos.find(p => p.id_pedido.toUpperCase() === limpio);
  if (exacto) return exacto;

  const soloDigitos = limpio.replace(/\D/g, '');
  if (!soloDigitos || soloDigitos !== limpio) return null;

  const coincidencias = db.pedidos.filter(p => {
    const numPedido = p.id_pedido.replace(/\D/g, '');
    return numPedido === soloDigitos;
  });
  return coincidencias.length === 1 ? coincidencias[0] : null;
}

/* ---------------- helpers de trazabilidad y contacto ---------------- */
function etiquetaEmpleado(id, fallback = 'Pendiente') {
  if (!id) return fallback;
  const e = empleadoPorId(id);
  if (!e) return 'Empleado no registrado';
  return e.activo ? e.nombre : `${e.nombre} (baja)`;
}

function resumenTrazabilidad(pedido, evs) {
  const evArmado = evs.filter(ev => ev.estado_nuevo === 'ARMADO').pop();
  const evPrep = evs.filter(ev => ev.estado_nuevo === 'EN_PREPARACION').pop();
  const evControl = evs.filter(ev => ev.estado_nuevo === 'CONTROLADO').pop();
  const ultimo = evs.length ? evs[evs.length - 1] : null;

  let armo = 'Pendiente';
  if (evArmado) {
    armo = etiquetaEmpleado(evArmado.id_empleado);
  } else if (evPrep || pedido.empleado_asignado_id) {
    const idResp = evPrep ? evPrep.id_empleado : pedido.empleado_asignado_id;
    armo = `${etiquetaEmpleado(idResp)} (armando)`;
  }

  const controlo = evControl ? etiquetaEmpleado(evControl.id_empleado) : 'Pendiente';

  let ultimoMov = null;
  if (ultimo) {
    ultimoMov = {
      nombre: etiquetaEmpleado(ultimo.id_empleado),
      estado: NOMBRE_ESTADO[ultimo.estado_nuevo] || ultimo.estado_nuevo,
      fecha: fechaCorta(ultimo.timestamp)
    };
  }

  return { armo, controlo, ultimoMov };
}

function urlWhatsApp(telefono) {
  let dig = String(telefono || '').replace(/\D/g, '');
  if (!dig) return null;
  if (dig.startsWith('00')) dig = dig.slice(2);
  if (dig.startsWith('0')) dig = dig.slice(1);
  if (dig.length === 10 && !dig.startsWith('54')) dig = '549' + dig;
  return `https://wa.me/${dig}`;
}

/* ---------------- reglas de negocio ---------------- */
function puedeAvanzar(pedido, empleado) {
  const sig = siguiente(pedido.estado_actual);
  if (!sig) {
    return { ok: false, motivo: 'El pedido ya fue despachado. No admite más cambios.' };
  }
  if (!empleado.activo) {
    return { ok: false, motivo: 'Tu cuenta está dada de baja.' };
  }
  if (empleado.rol === 'JEFE') {
    return {
      ok: false,
      soloSupervision: true,
      motivo: 'Perfil de supervisión y gestión: el jefe no opera armado, control, facturación ni despacho.'
    };
  }

  // R2 — control cruzado: quien armó no puede controlar
  if (pedido.estado_actual === 'ARMADO') {
    const armado = eventosDe(pedido.id_pedido).filter(e => e.estado_nuevo === 'ARMADO').pop();
    if (armado && armado.id_empleado === empleado.id_empleado) {
      return {
        ok: false,
        motivo: 'Control cruzado: este pedido lo armaste vos. Tiene que controlarlo otra persona.'
      };
    }
  }

  // Coherencia: el armado lo termina quien lo tomó
  if (pedido.estado_actual === 'EN_PREPARACION' && pedido.empleado_asignado_id !== empleado.id_empleado) {
    const otro = empleadoPorId(pedido.empleado_asignado_id);
    return {
      ok: false,
      motivo: 'Lo está preparando ' + (otro ? otro.nombre : 'otra persona') + '. Solo esa persona puede darlo por armado.'
    };
  }

  return { ok: true, sig };
}

function avanzar(pedido, empleado, datos = {}) {
  const chequeo = puedeAvanzar(pedido, empleado);
  if (!chequeo.ok) return chequeo;

  const anterior = pedido.estado_actual;
  pedido.estado_actual = chequeo.sig;
  if (chequeo.sig === 'EN_PREPARACION') pedido.empleado_asignado_id = empleado.id_empleado;
  if (chequeo.sig === 'DESPACHADO') pedido.metodo_envio = datos.metodo_envio || 'OTRO';

  const obs = [];
  if (chequeo.sig === 'DESPACHADO') obs.push('Envío: ' + (NOMBRE_ENVIO[pedido.metodo_envio] || pedido.metodo_envio));
  if (datos.observaciones && datos.observaciones.trim()) obs.push(datos.observaciones.trim());

  db.eventos.push({
    id_evento: uid(),
    id_pedido: pedido.id_pedido,
    estado_anterior: anterior,
    estado_nuevo: chequeo.sig,
    id_empleado: empleado.id_empleado,
    timestamp: ahora(),
    observaciones: obs.join(' · ')
  });
  guardar();
  return { ok: true, nuevo: chequeo.sig };
}

/* ---------------- estado de la interfaz ---------------- */
let vista = 'terminal';
let aviso = null;
let pedidoAbierto = null;
let controlTildado = {};
let ocultarDespachados = false;
let borradorPedido = { id_pedido: '', comprador: '', whatsapp: '' };
let borradorProductos = [{ sku: '', nombre: '', cantidad: 1 }];
let eventoInstalacion = null;

const esc = s =>
  String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

const fecha = iso => {
  const d = new Date(iso);
  const p = n => String(n).padStart(2, '0');
  return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + '<br>' + p(d.getHours()) + ':' + p(d.getMinutes());
};

const fechaCorta = iso => {
  const d = new Date(iso);
  const p = n => String(n).padStart(2, '0');
  return p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
};

/* ---------------- render ---------------- */
const app = document.getElementById('app');

function render() {
  if (!db.sesion || !sesion()) {
    app.innerHTML = vistaLogin();
    return enganchar();
  }
  const yo = sesion();
  const tabs = yo.rol === 'JEFE'
    ? [['estantes', 'Estantes'], ['terminal', 'Terminal'], ['nuevo', 'Cargar pedido'], ['empleados', 'Empleados']]
    : [['terminal', 'Terminal'], ['estantes', 'Estantes'], ['nuevo', 'Cargar pedido']];

  if (!tabs.some(([k]) => k === vista)) vista = tabs[0][0];

  app.innerHTML = `
    <header class="encabezado-app">
      <div class="barra">
        <div class="marca">Las Joaquinas<span>Trazabilidad de depósito</span></div>
        <div class="sesion">
          ${eventoInstalacion ? '<button class="btn-instalar" type="button" data-act="instalar">Instalar app</button>' : ''}
          <span><b>${esc(yo.nombre)}</b></span>
          <span class="chip-rol ${yo.rol === 'OPERADOR' ? 'operador' : ''}">${yo.rol}</span>
          <button class="salir" type="button" data-act="salir">Cerrar sesión</button>
        </div>
      </div>
      <nav class="tabs" aria-label="Secciones">
        ${tabs.map(([k, t]) => `<button type="button" data-tab="${k}" aria-current="${vista === k}">${t}</button>`).join('')}
      </nav>
    </header>
    <main>${
      vista === 'terminal' ? vistaTerminal() :
      vista === 'estantes' ? vistaEstantes() :
      vista === 'nuevo' ? vistaNuevo() :
      vistaEmpleados()
    }</main>
    <div class="pie">Datos locales en este dispositivo · Carga manual (Fase 1). · <a href="#" data-act="reiniciar">Volver a los datos de ejemplo</a></div>
  `;
  enganchar();
}

function vistaLogin() {
  return `
  <div class="login-wrap">
    <div class="login">
      <header>
        <h1>Las Joaquinas · Depósito</h1>
        <p>Entrá con tu usuario. Cada movimiento queda firmado.</p>
      </header>
      <form data-form="login">
        <label for="u">Usuario</label>
        <input class="campo" id="u" name="usuario" autocomplete="username" autocapitalize="none" required>
        <label for="p">Contraseña</label>
        <input class="campo" id="p" name="password" type="password" autocomplete="current-password" required>
        ${aviso ? `<div class="msg err"><b>${esc(aviso.titulo)}</b>${esc(aviso.texto)}</div>` : ''}
        <button class="btn" type="submit">Entrar</button>
      </form>
      <div class="demo">Cuentas de prueba: <code>jefe</code> (supervisión), <code>ana</code>, <code>bruno</code>, <code>carla</code>, <code>diego</code> — clave <code>1234</code>.</div>
    </div>
  </div>`;
}

function vistaTerminal() {
  const yo = sesion();
  const p = pedidoAbierto ? pedidoPorId(pedidoAbierto) : null;
  const subtitulo = yo.rol === 'JEFE'
    ? 'Buscá cualquier pedido por número o código para consultar su ficha, responsables e historial.'
    : 'Escribí el número del pedido para ver en qué estado está y hacerlo avanzar.';

  return `
    <h2 class="tit">Terminal</h2>
    <p class="sub">${subtitulo}</p>
    <div class="terminal">
      <form data-form="buscar">
        <input class="cod" name="codigo" inputmode="numeric" placeholder="10432 o TN-10432" autocomplete="off" autocapitalize="characters" spellcheck="false" required>
        <button class="btn senal" type="submit">Buscar</button>
      </form>
      <p class="ayuda-busq">Podés escribir solo los números (ej. <code>10432</code>) o el código completo.</p>
    </div>
    ${avisoHTML()}
    ${p ? fichaHTML(p) : ''}
  `;
}

function avisoHTML() {
  if (!aviso) return '';
  return `<div class="msg ${aviso.tipo}"><b>${esc(aviso.titulo)}</b>${esc(aviso.texto)}</div>`;
}

function fichaHTML(p) {
  const yo = sesion();
  const sig = siguiente(p.estado_actual);
  const chequeo = puedeAvanzar(p, yo);
  const enControl = p.estado_actual === 'ARMADO' && chequeo.ok;
  const enDespacho = p.estado_actual === 'LISTO_PARA_DESPACHO';
  const total = p.productos.reduce((a, x) => a + x.cantidad, 0);
  const evs = eventosDe(p.id_pedido);
  const traza = resumenTrazabilidad(p, evs);
  const waHref = urlWhatsApp(p.whatsapp);

  const todoTildado = !enControl || p.productos.every(x => controlTildado[x.id]);

  return `
  <div class="ficha">
    <div class="ficha-top">
      <div>
        <div class="ficha-cod">${esc(p.id_pedido)}</div>
        <div class="ficha-comp">${esc(p.comprador)} · ${total} ítem${total === 1 ? '' : 's'} en ${p.productos.length} línea${p.productos.length === 1 ? '' : 's'}${p.metodo_envio ? ' · ' + esc(NOMBRE_ENVIO[p.metodo_envio] || p.metodo_envio) : ''}</div>
      </div>
      <span class="estado e-${p.estado_actual}">${NOMBRE_ESTADO[p.estado_actual]}</span>
    </div>

    <div class="ficha-meta">
      <div class="meta-item">
        <span class="meta-lbl">WhatsApp cliente</span>
        <div class="meta-val">
          ${p.whatsapp
            ? `<a class="wa-link" href="${esc(waHref)}" target="_blank" rel="noopener">${esc(p.whatsapp)}</a><span class="meta-sub">Tocar para abrir WhatsApp</span>`
            : '<span class="meta-vacio">Sin WhatsApp cargado</span>'}
        </div>
      </div>
      <div class="meta-item">
        <span class="meta-lbl">Armó</span>
        <div class="meta-val">${traza.armo === 'Pendiente' ? '<span class="meta-vacio">Pendiente</span>' : esc(traza.armo)}</div>
      </div>
      <div class="meta-item">
        <span class="meta-lbl">Controló</span>
        <div class="meta-val">${traza.controlo === 'Pendiente' ? '<span class="meta-vacio">Pendiente</span>' : esc(traza.controlo)}</div>
      </div>
      <div class="meta-item">
        <span class="meta-lbl">Último movimiento</span>
        <div class="meta-val">
          ${traza.ultimoMov
            ? `${esc(traza.ultimoMov.nombre)}<span class="meta-sub">${esc(traza.ultimoMov.estado)} · ${esc(traza.ultimoMov.fecha)}</span>`
            : '<span class="meta-vacio">Sin movimientos</span>'}
        </div>
      </div>
    </div>

    <div class="ficha-cuerpo">
      <h3 style="font-family:var(--cond);font-size:17px;margin:0 0 2px">Productos</h3>
      ${enControl ? '<p class="nota">Tildá cada producto a medida que lo verificás. El botón se habilita cuando están todos.</p>' : ''}
      <table class="prod">
        <thead><tr><th>SKU</th><th>Producto</th><th style="text-align:right">Cant.</th></tr></thead>
        <tbody>
        ${p.productos.map(x => `
          <tr>
            <td class="sku">${esc(x.sku)}</td>
            <td>${enControl ? `<label class="check-fila"><input type="checkbox" data-check="${x.id}" ${controlTildado[x.id] ? 'checked' : ''}> <span>${esc(x.nombre)}</span></label>` : esc(x.nombre)}</td>
            <td class="cant">${x.cantidad}</td>
          </tr>`).join('')}
        </tbody>
      </table>

      <h3 style="font-family:var(--cond);font-size:17px;margin:22px 0 0">Historial</h3>
      ${evs.length ? `<ul class="hist">${evs.map(ev => `
        <li>
          <span class="marca-t">${fecha(ev.timestamp)}</span>
          <span>
            <span class="estado e-${ev.estado_nuevo}">${NOMBRE_ESTADO[ev.estado_nuevo]}</span>
            <div class="quien">${esc(etiquetaEmpleado(ev.id_empleado, 'Empleado dado de baja'))} · desde ${NOMBRE_ESTADO[ev.estado_anterior]}</div>
            ${ev.observaciones ? `<div class="obs">${esc(ev.observaciones)}</div>` : ''}
          </span>
        </li>`).join('')}</ul>` : '<p class="nota" style="margin-top:8px">Todavía no se movió. Ingresó al depósito para armar.</p>'}
    </div>

    ${sig ? `
    <div class="accion">
      ${!chequeo.ok
        ? `<div class="msg ${chequeo.soloSupervision ? 'info' : 'err'}" style="margin:0">
             <b>${chequeo.soloSupervision ? 'Modo supervisión' : 'No podés hacer este paso'}</b>
             ${esc(chequeo.motivo)}
           </div>`
        : `
          <p class="nota">${esc(ACCION[p.estado_actual].pista)}</p>
          <form data-form="avanzar" data-pedido="${esc(p.id_pedido)}">
            ${enDespacho ? `
              <div class="envio-bloque">
                <p class="envio-titulo">¿Cómo sale el paquete?</p>
                <div class="envio-opciones" role="radiogroup" aria-label="Método de despacho">
                  ${ENVIOS.map(m => `
                    <label class="envio-pill">
                      <input type="radio" name="metodo_envio" value="${m}" required>
                      <span>${esc(NOMBRE_ENVIO[m])}</span>
                    </label>
                  `).join('')}
                </div>
              </div>
            ` : ''}
            <div class="fila">
              <input class="obs" name="observaciones" placeholder="${enDespacho ? 'Detalle opcional (ej. nombre del comisionista o nro. de guía)' : 'Observaciones (opcional)'}" autocomplete="off">
              <button class="btn senal chico" type="submit" ${todoTildado ? '' : 'disabled'}>${ACCION[p.estado_actual].verbo}</button>
            </div>
          </form>
        `}
    </div>` : `<div class="accion"><p class="nota" style="margin:0">Pedido cerrado. Salió por <b>${esc(NOMBRE_ENVIO[p.metodo_envio] || p.metodo_envio || 'sin dato')}</b>.</p></div>`}
  </div>`;
}

function vistaEstantes() {
  const porEstado = {};
  ESTADOS.forEach(e => { porEstado[e] = []; });
  db.pedidos.forEach(p => {
    if (porEstado[p.estado_actual]) porEstado[p.estado_actual].push(p);
  });

  const despachados = porEstado.DESPACHADO.length;
  const activosDeposito = db.pedidos.length - despachados;
  const pendientesArmar = porEstado.PARA_ARMAR.length + porEstado.EN_PREPARACION.length;
  const listosYSalida = porEstado.ARMADO.length + porEstado.CONTROLADO.length + porEstado.FACTURADO.length + porEstado.LISTO_PARA_DESPACHO.length;
  const estadosVisibles = ocultarDespachados ? ESTADOS.filter(e => e !== 'DESPACHADO') : ESTADOS;

  return `
    <h2 class="tit">Estantes</h2>
    <p class="sub">Controlá la cantidad de pedidos por estante para detectar faltantes o sobrantes al toque. Tocá un código para ver la ficha.</p>

    <section class="estantes-resumen" aria-label="Resumen de estantes">
      <div class="resumen-totales">
        <div class="kpi destacado">
          <strong>${activosDeposito}</strong>
          <span>En depósito (activos)</span>
        </div>
        <div class="kpi">
          <strong>${pendientesArmar}</strong>
          <span>Para armar / En prep.</span>
        </div>
        <div class="kpi">
          <strong>${listosYSalida}</strong>
          <span>Armados a despacho</span>
        </div>
        <div class="kpi">
          <strong>${despachados}</strong>
          <span>Despachados</span>
        </div>
      </div>

      <div class="resumen-barra">
        <div class="conteos-strip">
          ${ESTADOS.map(e => {
            const cant = porEstado[e].length;
            return `<a class="conteo-chip ${cant === 0 ? 'vacio' : ''}" href="#est-${e}">
              <span>${NOMBRE_ESTADO[e]}</span>
              <b>${cant}</b>
            </a>`;
          }).join('')}
        </div>
        <div class="filtro-estantes">
          <button type="button" data-act="ver-todos" aria-pressed="${!ocultarDespachados}">Todos (${db.pedidos.length})</button>
          <button type="button" data-act="solo-deposito" aria-pressed="${ocultarDespachados}">Solo en depósito (${activosDeposito})</button>
        </div>
      </div>
    </section>

    <div class="estantes">
    ${estadosVisibles.map(e => {
      const lista = porEstado[e];
      const cantPedidos = lista.length;
      const totalItems = lista.reduce((acc, p) => acc + p.productos.reduce((s, x) => s + x.cantidad, 0), 0);
      return `<section class="estante l-${e}" id="est-${e}">
        <div class="estante-cab">
          <h3><span class="n ${cantPedidos ? '' : 'cero'}">${cantPedidos}</span> ${NOMBRE_ESTADO[e]}</h3>
          <span class="estante-cant-txt">${cantPedidos} ${cantPedidos === 1 ? 'pedido' : 'pedidos'}${cantPedidos ? ` · ${totalItems} ítems` : ''}</span>
        </div>
        ${cantPedidos
          ? `<ul>${lista.map(p => `
              <li>
                <button type="button" data-abrir="${esc(p.id_pedido)}">
                  <span class="p-cod">${esc(p.id_pedido)}</span>
                  <span class="p-nom">${esc(p.comprador)}${e === 'DESPACHADO' && p.metodo_envio ? ' · ' + esc(NOMBRE_ENVIO[p.metodo_envio] || p.metodo_envio) : ''}</span>
                </button>
              </li>`).join('')}</ul>`
          : `<p class="vacio">Estante vacío (0 pedidos).</p>`}
      </section>`;
    }).join('')}
    </div>`;
}

function vistaNuevo() {
  return `
    <h2 class="tit">Cargar pedido</h2>
    <p class="sub">Carga manual rápida mientras no esté conectada Tiendanube. Entra directo al estante “Para armar”.</p>
    ${avisoHTML()}
    <div class="panel">
      <form data-form="nuevo">
        <div class="grid2" style="margin-bottom:16px">
          <div>
            <label for="np">Código del pedido</label>
            <input class="campo" id="np" name="id_pedido" value="${esc(borradorPedido.id_pedido)}" placeholder="TN-10438 o 27390" autocapitalize="characters" required>
          </div>
          <div>
            <label for="nc">Comprador</label>
            <input class="campo" id="nc" name="comprador" value="${esc(borradorPedido.comprador)}" placeholder="Nombre y apellido" required>
          </div>
          <div>
            <label for="nw">WhatsApp / teléfono (opcional)</label>
            <input class="campo" id="nw" name="whatsapp" type="tel" inputmode="tel" value="${esc(borradorPedido.whatsapp)}" placeholder="Ej: 11 5555-1234">
          </div>
        </div>
        <label>Productos</label>
        <div id="lineas">
        ${borradorProductos.map((l, i) => `
          <div class="prod-linea">
            <input class="campo" data-l="${i}" data-k="sku" value="${esc(l.sku)}" placeholder="SKU" required>
            <input class="campo" data-l="${i}" data-k="nombre" value="${esc(l.nombre)}" placeholder="Descripción" required>
            <input class="campo" data-l="${i}" data-k="cantidad" type="number" min="1" value="${l.cantidad}" required>
            <button type="button" class="quitar" data-quitar="${i}" aria-label="Quitar línea" ${borradorProductos.length === 1 ? 'disabled' : ''}>✕</button>
          </div>`).join('')}
        </div>
        <button type="button" class="btn fantasma chico" data-act="sumar-linea" style="margin:4px 0 18px">Agregar producto</button>
        <button class="btn" type="submit">Cargar pedido</button>
      </form>
    </div>`;
}

function vistaEmpleados() {
  return `
    <h2 class="tit">Empleados</h2>
    <p class="sub">La lista es cerrada: solo el jefe da de alta o de baja. Las bajas son lógicas, así el historial nunca pierde quién armó, controló o movió cada pedido.</p>
    ${avisoHTML()}
    <div class="panel">
      <h3>Equipo</h3>
      <table class="emp">
        <thead><tr><th>Nombre</th><th>Usuario</th><th>Rol</th><th></th></tr></thead>
        <tbody>
        ${db.empleados.map(e => `
          <tr class="${e.activo ? '' : 'inactivo'}">
            <td>${esc(e.nombre)}</td>
            <td class="usr">${esc(e.usuario)}</td>
            <td><span class="chip-rol ${e.rol === 'OPERADOR' ? 'operador' : ''}">${e.rol}</span></td>
            <td style="text-align:right">${
              e.id_empleado === db.sesion ? '<span class="quien" style="font-size:13px;color:var(--tinta-suave)">sos vos</span>'
              : e.activo ? `<button type="button" class="baja" data-baja="${e.id_empleado}">Dar de baja</button>`
              : `<button type="button" class="baja" style="color:var(--ok);border-color:#BFDCCB" data-alta="${e.id_empleado}">Reactivar</button>`}
            </td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div class="panel">
      <h3>Agregar una cuenta</h3>
      <form data-form="empleado">
        <div class="grid2" style="margin-bottom:16px">
          <div><label for="en">Nombre</label><input class="campo" id="en" name="nombre" required></div>
          <div><label for="eu">Usuario</label><input class="campo" id="eu" name="usuario" autocapitalize="none" required></div>
          <div><label for="ep">Contraseña</label><input class="campo" id="ep" name="password" required></div>
          <div><label for="er">Rol</label><select class="campo" id="er" name="rol"><option value="OPERADOR">Operador</option><option value="JEFE">Jefe (supervisión)</option></select></div>
        </div>
        <button class="btn chico" type="submit">Crear cuenta</button>
      </form>
    </div>`;
}

/* ---------------- eventos ---------------- */
function enganchar() {
  app.querySelectorAll('[data-tab]').forEach(b => (b.onclick = () => {
    vista = b.dataset.tab;
    aviso = null;
    render();
  }));

  const acciones = {
    salir() {
      db.sesion = null;
      guardar();
      vista = 'terminal';
      pedidoAbierto = null;
      aviso = null;
      render();
    },
    reiniciar() {
      if (confirm('Se borran los pedidos y movimientos cargados y vuelven los datos de ejemplo. ¿Seguimos?')) reiniciar();
    },
    'sumar-linea'() {
      leerBorrador();
      borradorProductos.push({ sku: '', nombre: '', cantidad: 1 });
      render();
    },
    'ver-todos'() {
      ocultarDespachados = false;
      render();
    },
    'solo-deposito'() {
      ocultarDespachados = true;
      render();
    },
    async instalar() {
      if (!eventoInstalacion) return;
      eventoInstalacion.prompt();
      await eventoInstalacion.userChoice;
      eventoInstalacion = null;
      render();
    }
  };

  app.querySelectorAll('[data-act]').forEach(b => (b.onclick = ev => {
    ev.preventDefault();
    acciones[b.dataset.act]();
  }));

  app.querySelectorAll('[data-abrir]').forEach(b => (b.onclick = () => {
    abrirPedido(b.dataset.abrir);
  }));

  app.querySelectorAll('[data-check]').forEach(c => (c.onchange = () => {
    controlTildado[c.dataset.check] = c.checked;
    render();
  }));

  app.querySelectorAll('[data-quitar]').forEach(b => (b.onclick = () => {
    leerBorrador();
    borradorProductos.splice(Number(b.dataset.quitar), 1);
    render();
  }));

  app.querySelectorAll('[data-baja]').forEach(b => (b.onclick = () => {
    empleadoPorId(b.dataset.baja).activo = false;
    guardar();
    aviso = {
      tipo: 'ok',
      titulo: 'Cuenta dada de baja',
      texto: 'No puede iniciar sesión. Sus movimientos anteriores siguen en el historial.'
    };
    render();
  }));

  app.querySelectorAll('[data-alta]').forEach(b => (b.onclick = () => {
    empleadoPorId(b.dataset.alta).activo = true;
    guardar();
    aviso = { tipo: 'ok', titulo: 'Cuenta reactivada', texto: 'Ya puede volver a iniciar sesión.' };
    render();
  }));

  const formularios = {
    login(d) {
      const e = db.empleados.find(
        x => x.usuario.toLowerCase() === d.usuario.trim().toLowerCase() && x.password === d.password
      );
      if (!e) return (aviso = { tipo: 'err', titulo: 'No pudimos entrar', texto: 'Usuario o contraseña incorrectos.' });
      if (!e.activo) return (aviso = { tipo: 'err', titulo: 'Cuenta dada de baja', texto: 'Pedile al jefe que la reactive.' });
      db.sesion = e.id_empleado;
      aviso = null;
      pedidoAbierto = null;
      vista = e.rol === 'JEFE' ? 'estantes' : 'terminal';
      guardar();
    },
    buscar(d) {
      abrirPedido(d.codigo);
      return 'sin-render';
    },
    avanzar(d, form) {
      const p = pedidoPorId(form.dataset.pedido);
      const r = avanzar(p, sesion(), d);
      aviso = r.ok
        ? {
            tipo: 'ok',
            titulo: p.id_pedido + ' → ' + NOMBRE_ESTADO[r.nuevo],
            texto: 'Movimiento registrado a nombre de ' + sesion().nombre + '.'
          }
        : { tipo: 'err', titulo: 'No se pudo avanzar', texto: r.motivo };
      controlTildado = {};
    },
    nuevo(d) {
      leerBorrador();
      const id = d.id_pedido.trim().toUpperCase().replace(/^#/, '');
      if (db.pedidos.some(p => p.id_pedido.toUpperCase() === id)) {
        return (aviso = {
          tipo: 'err',
          titulo: 'Código repetido',
          texto: 'Ya existe un pedido ' + id + '. Cada pedido tiene un código único.'
        });
      }
      db.pedidos.push({
        id_pedido: id,
        comprador: d.comprador.trim(),
        whatsapp: (d.whatsapp || '').trim(),
        estado_actual: 'PARA_ARMAR',
        empleado_asignado_id: null,
        metodo_envio: null,
        productos: borradorProductos.map(l => ({
          id: uid(),
          sku: l.sku.trim().toUpperCase(),
          nombre: l.nombre.trim(),
          cantidad: Math.max(1, Number(l.cantidad) || 1)
        }))
      });
      borradorPedido = { id_pedido: '', comprador: '', whatsapp: '' };
      borradorProductos = [{ sku: '', nombre: '', cantidad: 1 }];
      guardar();
      aviso = { tipo: 'ok', titulo: id + ' cargado', texto: 'Ya figura en el estante “Para armar”.' };
    },
    empleado(d) {
      if (db.empleados.some(e => e.usuario.toLowerCase() === d.usuario.trim().toLowerCase())) {
        return (aviso = { tipo: 'err', titulo: 'Usuario ocupado', texto: 'Ya hay una cuenta con ese usuario. Elegí otro.' });
      }
      db.empleados.push({
        id_empleado: uid(),
        nombre: d.nombre.trim(),
        usuario: d.usuario.trim(),
        password: d.password,
        rol: d.rol,
        activo: true
      });
      guardar();
      aviso = { tipo: 'ok', titulo: 'Cuenta creada', texto: d.nombre.trim() + ' ya puede iniciar sesión.' };
    }
  };

  app.querySelectorAll('[data-form]').forEach(f => (f.onsubmit = ev => {
    ev.preventDefault();
    const datos = Object.fromEntries(new FormData(f).entries());
    const r = formularios[f.dataset.form](datos, f);
    if (r !== 'sin-render') render();
  }));
}

function leerBorrador() {
  const np = document.getElementById('np');
  const nc = document.getElementById('nc');
  const nw = document.getElementById('nw');
  if (np) borradorPedido.id_pedido = np.value;
  if (nc) borradorPedido.comprador = nc.value;
  if (nw) borradorPedido.whatsapp = nw.value;

  app.querySelectorAll('[data-l]').forEach(i => {
    borradorProductos[Number(i.dataset.l)][i.dataset.k] = i.value;
  });
}

function abrirPedido(codigo) {
  const p = pedidoPorId(codigo || '');
  vista = 'terminal';
  if (!p) {
    pedidoAbierto = null;
    aviso = {
      tipo: 'err',
      titulo: 'No encontramos ese pedido',
      texto: 'Revisá el número. Si es nuevo, cargalo desde “Cargar pedido”.'
    };
  } else {
    pedidoAbierto = p.id_pedido;
    aviso = null;
    controlTildado = {};
  }
  render();
}

/* ---------------- registro PWA ---------------- */
window.addEventListener('beforeinstallprompt', ev => {
  ev.preventDefault();
  eventoInstalacion = ev;
  render();
});

window.addEventListener('appinstalled', () => {
  eventoInstalacion = null;
  render();
});

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

db = cargar();
render();
