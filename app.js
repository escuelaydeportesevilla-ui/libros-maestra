// Taller de Libros · versión maestra
// Datos en localStorage; si hay URL de Apps Script en Ajustes, se sincroniza con la Google Sheet.

const TABLAS = ["libros", "autores", "sagas", "ninos", "personajes", "textos"];
const LS = "taller-libros-v1";
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const uid = p => p + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let DB = { libros: [], autores: [], sagas: [], ninos: [], personajes: [], textos: [] };
let API = localStorage.getItem(LS + "-api") || "";
let CLAVE = localStorage.getItem(LS + "-clave") || "";

// ---------- almacenamiento ----------
function guardarLocal() { localStorage.setItem(LS, JSON.stringify(DB)); }
function estado(txt, cls = "") { const s = $("#sync"); s.textContent = txt; s.className = "sync " + cls; }
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 1800); }

async function api(body) {
  // text/plain evita la petición previa CORS con Apps Script
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...body, clave: CLAVE }) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || "Error de la Sheet");
  return j;
}

async function cargar() {
  const local = localStorage.getItem(LS);
  DB = local ? JSON.parse(local) : structuredClone(window.SEED);
  TABLAS.forEach(t => DB[t] ||= []);
  if (API) {
    try {
      estado("Sincronizando…");
      const j = await api({ action: "all" });
      const vacia = TABLAS.every(t => !(j.data[t] || []).length);
      if (vacia) { await api({ action: "bulk", data: DB }); }
      else { TABLAS.forEach(t => DB[t] = j.data[t] || []); }
      estado("Google Sheet", "ok");
    } catch (e) { estado(/clave/i.test(e.message) ? "Contraseña incorrecta" : "Sin conexión: local", "err"); console.error(e); }
  } else estado("Solo en este navegador");
  guardarLocal();
}

async function guardar(tabla, obj) {
  const i = DB[tabla].findIndex(x => x.id === obj.id);
  if (i >= 0) DB[tabla][i] = obj; else DB[tabla].push(obj);
  guardarLocal();
  if (API) try { await api({ action: "save", tabla, obj }); estado("Google Sheet", "ok"); } catch (e) { estado("Error al guardar", "err"); }
  toast("Guardado");
}
async function borrar(tabla, id) {
  if (!confirm("¿Borrar este elemento?")) return;
  DB[tabla] = DB[tabla].filter(x => x.id !== id);
  guardarLocal();
  if (API) try { await api({ action: "delete", tabla, id }); } catch (e) { estado("Error al borrar", "err"); }
  render();
}

// ---------- utilidades de formulario ----------
const campo = (n, l, v = "", tipo = "text") => tipo === "area"
  ? `<label>${l}<textarea name="${n}">${esc(v)}</textarea></label>`
  : `<label>${l}<input name="${n}" type="${tipo}" value="${esc(v)}"></label>`;
const selector = (n, l, opts, v = "") => `<label>${l}<select name="${n}">${opts.map(([k, t]) => `<option value="${esc(k)}"${k == v ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
const leer = f => Object.fromEntries(new FormData(f).entries());
const sagaOpts = () => DB.sagas.map(s => [s.id, s.titulo]);
const nombreSaga = id => (DB.sagas.find(s => s.id === id) || {}).titulo || "";
let editando = {};

// ---------- pestañas ----------
let TAB = "catalogo";
document.getElementById("tabs").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  TAB = b.dataset.tab; editando = {};
  document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("on", x === b));
  render();
});

const VISTAS = {};
function render() { $("#main").innerHTML = VISTAS[TAB](); (VISTAS[TAB + "_on"] || (() => {}))(); }

// ---------- Catálogo de libros ----------
const tipoOpts = () => Object.entries(TIPOS_LIBRO).map(([k, t]) => [k, t.nombre]);
const leerPiezas = l => { try { return typeof l.piezas_estado === "string" ? JSON.parse(l.piezas_estado || "{}") : (l.piezas_estado || {}); } catch { return {}; } };
const ESTADO_PIEZA = ["pendiente", "en curso", "hecho"];
function progreso(l) {
  const piezas = piezasDeLibro(l), st = leerPiezas(l);
  const fin = ["Terminado", "A la venta"].includes(l.estado);
  const hechas = piezas.filter(p => (st[p] || (fin ? "hecho" : "pendiente")) === "hecho").length;
  return { piezas, st, fin, hechas, total: piezas.length };
}
let LIBRO = null; // id del libro abierto
let FILTRO_CAT = "";

VISTAS.catalogo = () => {
  if (LIBRO) return vistaLibro(DB.libros.find(x => x.id === LIBRO));
  const l = editando.libros || {};
  const t = TIPOS_LIBRO[l.tipo || "cuento"];
  const lista = DB.libros.filter(x => !FILTRO_CAT || x.tipo === FILTRO_CAT);
  return `<h2>Catálogo de libros</h2>
  ${DB.libros.length || API ? "" : '<p class="muted">Aún no hay datos. Pega en «Ajustes» la URL de la Google Sheet y tu contraseña para cargar tus libros.</p>'}
  <details class="panel" ${l.id || !DB.libros.length ? "open" : ""}><summary><b>${l.id ? "Editar libro" : "Nuevo libro"}</b></summary>
  <form id="f" style="border:0;padding:0;margin:12px 0 0">
    <div class="row">${campo("titulo", "Título", l.titulo)}${selector("tipo", "Tipo de libro", tipoOpts(), l.tipo || "cuento")}${selector("estado", "Estado", ESTADOS.map(e => [e, e]), l.estado || "Idea")}</div>
    <div class="row">${campo("destinatario", "Destinatario", l.destinatario || t.destinatario)}${selector("formato", "Formato de página", Object.entries(FORMATOS), l.formato || t.formato)}${selector("estilo", "Estilo de página", Object.keys(ESTILOS_PAGINA).map(k => [k, k[0].toUpperCase() + k.slice(1)]), l.estilo || t.estilo)}</div>
    <div class="row">${campo("capitulos", "Capítulos o módulos", l.capitulos || t.capitulos, "number")}${selector("saga", "Saga (cuentos)", [["", "—"], ...sagaOpts()], l.saga)}${selector("autor", "Autor", [["", "—"], ...DB.autores.map(a => [a.id, a.nombre])], l.autor || (DB.autores[0] || {}).id)}</div>
    <div class="row">${campo("lema", "Subtítulo o lema", l.lema)}${campo("edicion", "Edición (familiar, comercial, versión…)", l.edicion)}</div>
    ${campo("sinopsis", "Sinopsis o idea", l.sinopsis, "area")}
    ${campo("normativa", "Normativa de referencia (manuales): una por línea, con enlace", l.normativa, "area")}
    <p class="muted" id="cierre"><b>Criterio editorial:</b> ${esc(t.cierre)}</p>
    <button class="b">${l.id ? "Guardar cambios" : "Crear libro"}</button> ${l.id ? '<button type="button" class="b b2" id="cancel">Cancelar</button>' : ""}
  </form></details>
  <div class="chips"><span class="chip${!FILTRO_CAT ? " on" : ""}" data-ft="">Todos (${DB.libros.length})</span>${Object.entries(TIPOS_LIBRO).map(([k, x]) => `<span class="chip${FILTRO_CAT === k ? " on" : ""}" data-ft="${k}">${x.nombre} (${DB.libros.filter(b => b.tipo === k).length})</span>`).join("")}</div>
  <div class="grid">${lista.map(x => { const p = progreso(x); return `<div class="card libro" data-abrir="${x.id}">
    <h4>${esc(x.titulo)}</h4><p class="muted">${esc((TIPOS_LIBRO[x.tipo] || {}).nombre)} · ${esc(x.destinatario)}</p>
    <p><span class="tag">${esc(x.estado)}</span>${x.edicion ? `<span class="tag">${esc(x.edicion)}</span>` : ""}<span class="tag">${esc(FORMATOS[x.formato] || x.formato)}</span><span class="tag">${esc(x.estilo)}</span></p>
    <div class="barra"><i style="width:${Math.round(100 * p.hechas / p.total)}%"></i></div><p class="muted">${p.hechas} de ${p.total} piezas</p></div>`; }).join("")}</div>`;
};
VISTAS.catalogo_on = () => {
  if (LIBRO) return libroEventos();
  fichaEventos("libros", "l", f => ({ ...f, capitulos: Number(f.capitulos) || "" }));
  $("[name=tipo]").onchange = e => { const t = TIPOS_LIBRO[e.target.value]; const f = $("#f");
    f.destinatario.value = t.destinatario; f.formato.value = t.formato; f.estilo.value = t.estilo; f.capitulos.value = t.capitulos;
    $("#cierre").innerHTML = "<b>Criterio editorial:</b> " + esc(t.cierre); };
  $("#main").querySelectorAll("[data-ft]").forEach(c => c.onclick = () => { FILTRO_CAT = c.dataset.ft; render(); });
  $("#main").querySelectorAll("[data-abrir]").forEach(c => c.onclick = () => { LIBRO = c.dataset.abrir; render(); scrollTo(0, 0); });
};

function vistaLibro(l) {
  if (!l) { LIBRO = null; return VISTAS.catalogo(); }
  const t = TIPOS_LIBRO[l.tipo] || TIPOS_LIBRO.cuento, p = progreso(l);
  const autor = DB.autores.find(a => a.id === l.autor);
  const prots = DB.ninos.filter(n => l.saga && n.saga === l.saga);
  return `<p><button class="b b2" id="volver">← Catálogo</button></p>
  <h2>${esc(l.titulo)}</h2>${l.lema ? `<p><i>${esc(l.lema)}</i></p>` : ""}
  <div class="panel"><div class="row">
    <p><b>Tipo</b><br>${esc(t.nombre)}</p><p><b>Destinatario</b><br>${esc(l.destinatario)}</p>
    <p><b>Formato</b><br>${esc(FORMATOS[l.formato] || l.formato)}</p><p><b>Estilo</b><br>${esc(ESTILOS_PAGINA[l.estilo] || l.estilo)}</p>
    <p><b>Estado</b><br>${esc(l.estado)}${l.edicion ? " · " + esc(l.edicion) : ""}</p><p><b>Autor</b><br>${esc(autor ? autor.nombre : "Sin asignar")}</p>
  </div>
  ${l.saga ? `<p><b>Saga:</b> ${esc(nombreSaga(l.saga))}${prots.length ? " · " + prots.map(n => esc(n.nombre)).join(", ") : ""}</p>` : ""}
  ${l.sinopsis ? `<p><b>Sinopsis:</b> ${esc(l.sinopsis)}</p>` : ""}
  <p class="muted"><b>Criterio editorial:</b> ${esc(t.cierre)}</p>
  ${l.normativa ? `<p><b>Normativa de referencia:</b></p><ul>${String(l.normativa).split("\n").filter(Boolean).map(n => `<li>${esc(n).replace(/(https?:\/\/\S+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')}</li>`).join("")}</ul>` : ""}
  <p><button class="b b2" id="editar">Editar datos</button> <button class="b del" id="borrarL">Borrar libro</button></p></div>
  <h3>Piezas del libro · ${p.hechas} de ${p.total}</h3>
  <p class="muted">Pulsa una pieza para cambiar su estado: pendiente → en curso → hecho.</p>
  <div class="barra"><i style="width:${Math.round(100 * p.hechas / p.total)}%"></i></div>
  <div class="piezas">${p.piezas.map(x => { const s = p.st[x] || (p.fin ? "hecho" : "pendiente"); return `<span class="pieza ${s.replace(" ", "-")}" data-pz="${esc(x)}">${esc(x)}<small>${s}</small></span>`; }).join("")}</div>`;
}
function libroEventos() {
  const l = DB.libros.find(x => x.id === LIBRO);
  $("#volver").onclick = () => { LIBRO = null; render(); };
  $("#editar").onclick = () => { editando.libros = l; LIBRO = null; render(); scrollTo(0, 0); };
  $("#borrarL").onclick = async () => { await borrar("libros", l.id); LIBRO = null; render(); };
  $("#main").querySelectorAll("[data-pz]").forEach(el => el.onclick = async () => {
    const p = progreso(l), st = { ...p.st };
    const actual = st[el.dataset.pz] || (p.fin ? "hecho" : "pendiente");
    st[el.dataset.pz] = ESTADO_PIEZA[(ESTADO_PIEZA.indexOf(actual) + 1) % 3];
    await guardar("libros", { ...l, piezas_estado: JSON.stringify(st) }); render();
  });
}

// ---------- Perfil profesional del autor ----------
VISTAS.autor = () => {
  const a = editando.autores || DB.autores[0] || {};
  return `<h2>Perfil profesional del autor</h2>
  <p class="muted">Se guarda una vez y entra en todos los libros: la versión corta en la contraportada y la larga en la página final.</p>
  <form id="f">
    <div class="row">${campo("nombre", "Nombre completo", a.nombre)}${campo("titulacion", "Titulación y cargos", a.titulacion)}${campo("web", "Web o contacto público", a.web)}</div>
    ${campo("experiencia", "Experiencia profesional (deporte, ocio y tiempo libre, educación…)", a.experiencia, "area")}
    ${campo("bio_corta", "Biografía corta (2-3 líneas, para contraportada)", a.bio_corta, "area")}
    ${campo("bio_larga", "Biografía larga (página «Sobre el autor»)", a.bio_larga, "area")}
    ${campo("foto", "Enlace a una foto (opcional)", a.foto)}
    <button class="b">${a.id ? "Guardar perfil" : "Crear perfil"}</button>
    ${a.id ? `<button type="button" class="b b2" id="promptBio">Crear prompt para redactar la biografía</button>` : ""}
  </form>
  ${DB.autores.length > 1 ? `<div class="grid">${DB.autores.map(x => `<div class="card"><h4>${esc(x.nombre)}</h4><p>${esc(x.titulacion)}</p><div class="acc"><button class="b b2" data-ed="${x.id}">Editar</button><button class="b del" data-del="${x.id}">Borrar</button></div></div>`).join("")}</div>` : ""}
  ${a.id ? `<p><button class="b b2" id="otro">Añadir otro autor</button></p>` : ""}
  <div id="bioOut"></div>`;
};
VISTAS.autor_on = () => {
  const a = editando.autores || DB.autores[0];
  if (a && !editando.autores) editando.autores = a;
  fichaEventos("autores", "a");
  const o = $("#otro"); if (o) o.onclick = () => { editando.autores = { nuevo: true }; render(); };
  if (editando.autores && editando.autores.nuevo) { editando.autores = {}; }
  const pb = $("#promptBio"); if (pb) pb.onclick = () => {
    const f = leer($("#f"));
    const txt = `Redacta en español dos biografías profesionales para el autor de libros educativos del ámbito del deporte, el ocio y el tiempo libre.\n\nNombre: ${f.nombre}\nTitulación y cargos: ${f.titulacion}\nExperiencia: ${f.experiencia}\nWeb: ${f.web}\n\n1) Biografía corta para contraportada: 2-3 líneas, tercera persona, cercana y profesional.\n2) Biografía larga para la página «Sobre el autor»: 120-180 palabras, tercera persona, que transmita experiencia, vocación educativa y rigor, sin exagerar.`;
    $("#bioOut").innerHTML = `<div class="panel"><textarea class="out" id="out">${esc(txt)}</textarea><p><button class="b" id="copiarB">Copiar</button></p></div>`;
    $("#copiarB").onclick = () => { navigator.clipboard.writeText(txt); toast("Copiado"); };
  };
};

// ---------- Niños ----------
VISTAS.ninos = () => {
  const n = editando.ninos || {};
  return `<h2>Fichas de los niños</h2>
  <form id="f">
    <div class="row">${campo("nombre", "Nombre", n.nombre)}${campo("edad", "Edad", n.edad, "number")}${selector("saga", "Saga", sagaOpts(), n.saga)}</div>
    <div class="row">${campo("rol", "Su héroe (caballero, mago, amazona…)", n.rol)}${campo("valor", "Valor a trabajar", n.valor)}${selector("estilo", "Estilo de ilustración", Object.keys(ESTILOS).map(k => [k, k]), n.estilo)}</div>
    <div class="row">${campo("gustos", "Gustos", n.gustos, "area")}${campo("objeto", "Objeto o compañero favorito", n.objeto, "area")}</div>
    ${campo("aspecto", "Aspecto físico para las ilustraciones (mejor en inglés)", n.aspecto, "area")}
    <button class="b">${n.id ? "Guardar cambios" : "Añadir niño"}</button> ${n.id ? '<button type="button" class="b b2" id="cancel">Cancelar</button>' : ""}
  </form>
  ${DB.ninos.length || API ? "" : '<p class="muted">Aún no hay datos. Pega en «Ajustes» la URL de la Google Sheet para cargar tus sagas.</p>'}
  <div class="grid">${DB.ninos.map(x => `<div class="card"><h4>${esc(x.nombre)} · ${esc(x.edad)} años</h4>
    <p><span class="tag">${esc(x.rol)}</span><span class="tag">${esc(x.valor)}</span><span class="tag">${esc(x.estilo)}</span></p>
    <p>${esc(x.gustos)}</p><p><b>Objeto:</b> ${esc(x.objeto)}</p><p class="muted">${esc(nombreSaga(x.saga))}</p>
    <div class="acc"><button class="b b2" data-ed="${x.id}">Editar</button><button class="b del" data-del="${x.id}">Borrar</button></div></div>`).join("")}</div>`;
};
VISTAS.ninos_on = () => fichaEventos("ninos", "n", f => ({ ...f, edad: Number(f.edad) || "" }));

function fichaEventos(tabla, pref, ajustar = f => f) {
  $("#f").onsubmit = async e => {
    e.preventDefault();
    const obj = { ...(editando[tabla] || {}), ...ajustar(leer(e.target)) };
    obj.id ||= uid(pref);
    await guardar(tabla, obj); editando = {}; render();
  };
  const c = $("#cancel"); if (c) c.onclick = () => { editando = {}; render(); };
  $("#main").querySelectorAll("[data-ed]").forEach(b => b.onclick = () => { editando[tabla] = DB[tabla].find(x => x.id === b.dataset.ed); render(); scrollTo(0, 0); });
  $("#main").querySelectorAll("[data-del]").forEach(b => b.onclick = () => borrar(tabla, b.dataset.del));
}

// ---------- Sagas ----------
VISTAS.sagas = () => {
  const s = editando.sagas || {};
  return `<h2>Sagas</h2>
  <form id="f">
    <div class="row">${campo("titulo", "Título de la saga", s.titulo)}${campo("lema", "Lema", s.lema)}${campo("capitulos", "Capítulos por libro", s.capitulos || 12, "number")}${campo("comunes", "Capítulos comunes", s.comunes || "1, 2, 11, 12")}</div>
    ${campo("mensaje", "Mensaje de fondo", s.mensaje, "area")}
    ${campo("trama", "Trama común", s.trama, "area")}
    ${campo("estructura", "Estructura de capítulos", s.estructura, "area")}
    <div class="row">${campo("guia", "Personaje guía (reflexiones)", s.guia, "area")}${campo("sabio", "Personaje sabio (preguntas para pensar)", s.sabio, "area")}</div>
    ${campo("ambientacion", "Ambientación", s.ambientacion, "area")}
    <button class="b">${s.id ? "Guardar cambios" : "Añadir saga"}</button> ${s.id ? '<button type="button" class="b b2" id="cancel">Cancelar</button>' : ""}
  </form>
  <div class="grid">${DB.sagas.map(x => `<div class="card"><h4>${esc(x.titulo)}</h4><p><i>${esc(x.lema)}</i></p><p>${esc(x.mensaje)}</p>
    <p class="muted">${DB.ninos.filter(n => n.saga === x.id).map(n => esc(n.nombre)).join(", ") || "Sin niños"} · ${x.capitulos} capítulos</p>
    <div class="acc"><button class="b b2" data-ed="${x.id}">Editar</button><button class="b del" data-del="${x.id}">Borrar</button></div></div>`).join("")}</div>`;
};
VISTAS.sagas_on = () => fichaEventos("sagas", "s", f => ({ ...f, capitulos: Number(f.capitulos) || 12 }));

// ---------- Personajes ----------
VISTAS.personajes = () => {
  const p = editando.personajes || {};
  return `<h2>Personajes secundarios</h2>
  <p class="muted">Los niños protagonistas están en «Niños». Aquí van el resto: padres, guía, sabio, animales, villano…</p>
  <form id="f">
    <div class="row">${campo("nombre", "Nombre (edición familiar)", p.nombre)}${campo("comercial", "Nombre en la edición comercial", p.comercial)}${selector("saga", "Saga", sagaOpts(), p.saga)}</div>
    ${campo("papel", "Papel en la historia", p.papel)}
    ${campo("aspecto", "Rasgos fijos para las ilustraciones (mejor en inglés)", p.aspecto, "area")}
    <button class="b">${p.id ? "Guardar cambios" : "Añadir personaje"}</button> ${p.id ? '<button type="button" class="b b2" id="cancel">Cancelar</button>' : ""}
  </form>
  <div class="grid">${DB.personajes.map(x => `<div class="card"><h4>${esc(x.nombre)} <span class="muted">→ ${esc(x.comercial)}</span></h4><p>${esc(x.papel)}</p><p class="muted">${esc(x.aspecto)}</p>
    <div class="acc"><button class="b b2" data-ed="${x.id}">Editar</button><button class="b del" data-del="${x.id}">Borrar</button></div></div>`).join("")}</div>`;
};
VISTAS.personajes_on = () => fichaEventos("personajes", "p");

// ---------- Generador de texto ----------
const TIPOS = {
  personaje: ["Personaje", "Crea un personaje nuevo para la historia: nombre, cómo es, qué quiere, qué le da miedo, cómo habla, y qué relación tiene con el protagonista. Debe encajar con el mensaje de la saga."],
  ambiente: ["Ambiente", "Describe un lugar de la historia con detalle sensorial (qué se ve, se oye, se huele), su peligro o misterio y por qué importa para la trama. Propón 3 opciones distintas."],
  problema: ["Situación problema", "Propón 3 situaciones problema para un capítulo propio del protagonista. Cada una debe obligarle a usar su don u objeto favorito y poner a prueba el valor a trabajar, sin soluciones fáciles."],
  desenlace: ["Desenlace", "Propón 3 desenlaces posibles para la situación indicada. Que el protagonista resuelva gracias a su valor y no por suerte, y que conecte con el mensaje de la saga."],
  anecdota: ["Anécdota / eco del pasado", "Inventa 3 anécdotas del pasado compartido entre el protagonista y el adulto protagonista (un «eco») que puedan aparecer en la historia como recuerdo, con un detalle concreto, divertido o tierno."],
  reflexion: ["Reflexión del guía", "Escribe 3 reflexiones breves (una o dos frases) del personaje guía para cerrar el capítulo indicado. Que inviten a pensar, sin moralina."],
  capitulo: ["Capítulo completo", "Escribe el capítulo indicado completo, con título, y termina con «Reflexión del guía» en cursiva."],
  preguntas: ["Preguntas para pensar", "Escribe 8 «Preguntas para pensar» sobre el libro. Cada una con una nota del personaje sabio, adaptada a la edad, que no da la respuesta sino otra forma de verlo."],
  dedicatoria: ["Dedicatoria", "Escribe 3 dedicatorias de papá y mamá: cariñosas, algo bobitas, que inviten a pensar. Una cuarta versión general para la edición comercial, sin nombres reales."],
  guia: ["Guía para adultos", "Escribe el esquema de una guía para adultos que acompañe a esta saga: cómo leerla con los niños, qué conversación abrir en cada capítulo, actividades en familia y señales de que el mensaje ha llegado."]
};
const pautaEdad = e => e <= 7 ? "Frases cortas, vocabulario sencillo, mucha repetición rítmica, humor tierno, nada de miedo real. Unas 900-1.200 palabras por capítulo."
  : e <= 9 ? "Frases variadas, vocabulario rico pero claro, humor y aventura, algo de tensión que se resuelve. Unas 1.400-1.800 palabras por capítulo."
  : "Narración más madura, diálogos con matices, emociones complejas, tensión real y épica. Unas 1.800-2.400 palabras por capítulo.";

let GEN = { tipo: "problema" };
VISTAS.texto = () => {
  const n = DB.ninos.find(x => x.id === GEN.nino) || DB.ninos[0] || {};
  return `<h2>Generador de texto</h2>
  <p class="muted">Rellena y pulsa «Crear prompt». Cópialo en Claude, y guarda el resultado en la Biblioteca.</p>
  <div class="panel">
    <div class="chips">${Object.entries(TIPOS).map(([k, [t]]) => `<span class="chip${GEN.tipo === k ? " on" : ""}" data-tipo="${k}">${t}</span>`).join("")}</div>
    <form id="g"><div class="row">
      ${selector("nino", "Niño protagonista", DB.ninos.map(x => [x.id, `${x.nombre} (${x.edad})`]), n.id)}
      ${campo("edad", "Edad del lector", GEN.edad || n.edad || 9, "number")}
      ${campo("capitulo", "Capítulo (si aplica)", GEN.capitulo || "")}
    </div>
    <label>Narración ↔ diálogo: <b id="nd-v">${GEN.dialogo ?? 40}% diálogo</b><input type="range" name="dialogo" min="0" max="100" step="10" value="${GEN.dialogo ?? 40}"></label>
    ${campo("notas", "Notas o idea concreta (opcional)", GEN.notas || "", "area")}
    <label><input type="checkbox" name="comercial" style="display:inline;width:auto"${GEN.comercial ? " checked" : ""}> Edición comercial (nombres neutros)</label>
    <button class="b">Crear prompt</button></form>
  </div>
  ${GEN.salida ? `<div class="panel"><h3>Prompt</h3><textarea class="out" id="out">${esc(GEN.salida)}</textarea>
    <p><button class="b" id="copiar">Copiar</button> <button class="b b2" id="guardarP">Guardar prompt en la biblioteca</button></p>
    <h3>Resultado (pega aquí lo que te devuelva Claude)</h3><textarea id="res" style="min-height:160px"></textarea>
    <p><button class="b" id="guardarR">Guardar resultado en la biblioteca</button></p></div>` : ""}`;
};
VISTAS.texto_on = () => {
  $("#main").querySelectorAll("[data-tipo]").forEach(c => c.onclick = () => { Object.assign(GEN, leer($("#g")), { tipo: c.dataset.tipo, salida: "" }); render(); });
  const r = $("[name=dialogo]"); r.oninput = () => $("#nd-v").textContent = r.value + "% diálogo";
  $("[name=nino]").onchange = e => { GEN.nino = e.target.value; GEN.edad = (DB.ninos.find(x => x.id === GEN.nino) || {}).edad; render(); };
  $("#g").onsubmit = e => { e.preventDefault(); const f = leer(e.target); Object.assign(GEN, f, { comercial: !!f.comercial, salida: promptTexto(f) }); render(); };
  if (GEN.salida) {
    $("#copiar").onclick = () => { navigator.clipboard.writeText($("#out").value); toast("Copiado"); };
    const meta = () => { const n = DB.ninos.find(x => x.id === GEN.nino) || {}; return { saga: n.saga, nino: n.id, tipo: TIPOS[GEN.tipo][0], titulo: `${TIPOS[GEN.tipo][0]} · ${n.nombre || ""}${GEN.capitulo ? " · cap. " + GEN.capitulo : ""}` }; };
    $("#guardarP").onclick = () => guardar("textos", { id: uid("t"), ...meta(), clase: "prompt", contenido: $("#out").value, fecha: new Date().toISOString() });
    $("#guardarR").onclick = () => { const v = $("#res").value.trim(); if (!v) return toast("Pega primero el resultado"); guardar("textos", { id: uid("t"), ...meta(), clase: "texto", contenido: v, fecha: new Date().toISOString() }); };
  }
};

function promptTexto(f) {
  const n = DB.ninos.find(x => x.id === f.nino) || {};
  const s = DB.sagas.find(x => x.id === n.saga) || {};
  const otros = DB.ninos.filter(x => x.saga === s.id && x.id !== n.id);
  const pers = DB.personajes.filter(p => p.saga === s.id);
  const nom = p => f.comercial ? (p.comercial || p.nombre) : p.nombre;
  const dlg = Number(f.dialogo);
  const tipo = TIPOS[GEN.tipo];
  return `Eres un autor de literatura infantil en español de España. Vamos a trabajar en un libro personalizado.

SAGA: «${s.titulo || ""}»
Mensaje de fondo: ${s.mensaje || ""}
Trama común: ${s.trama || ""}
Lema: ${s.lema || ""}
Estructura: ${s.estructura || ""} (${s.capitulos || 12} capítulos; comunes: ${s.comunes || ""})
Ambientación: ${s.ambientacion || ""}
Personaje guía: ${s.guia || ""}
Personaje sabio: ${s.sabio || ""}

PROTAGONISTA: ${f.comercial ? "(nombre neutro a elegir)" : n.nombre}, ${n.edad} años. Es ${n.rol || ""}.
Gustos: ${n.gustos || ""}
Objeto o compañero favorito: ${n.objeto || ""}
Valor a trabajar: ${n.valor || ""}
${otros.length ? "Otros protagonistas de la saga: " + otros.map(o => `${f.comercial ? o.rol : o.nombre} (${o.rol}, ${o.edad} años, ${o.objeto})`).join("; ") : ""}
${pers.length ? "Personajes secundarios: " + pers.map(p => `${nom(p)} (${p.papel})`).join("; ") : ""}

LECTOR: ${f.edad} años. ${pautaEdad(Number(f.edad))}
Proporción: aproximadamente ${100 - dlg}% narración y ${dlg}% diálogo.
${f.comercial ? "EDICIÓN COMERCIAL: no uses ningún nombre real; usa los nombres comerciales y «alguien de tu familia» en lugar de «papá o mamá».\n" : ""}${f.capitulo ? "Capítulo: " + f.capitulo + "\n" : ""}
TAREA (${tipo[0]}): ${tipo[1]}
${f.notas ? "\nIdea o indicaciones: " + f.notas : ""}`.replace(/\n{3,}/g, "\n\n");
}

// ---------- Prompts de imágenes ----------
let IMG = {};
const escenasBase = n => ["Portada: el protagonista en su momento más heroico, con su objeto favorito, fondo temático de la saga",
  "Contraportada: escena tranquila del grupo, mismo estilo que la portada",
  ...Array.from({ length: 12 }, (_, i) => `Capítulo ${i + 1}: `), "Extra: "].join("\n");
VISTAS.imagenes = () => {
  const n = DB.ninos.find(x => x.id === IMG.nino) || DB.ninos[0] || {};
  const pers = DB.personajes.filter(p => p.saga === n.saga);
  const otros = DB.ninos.filter(x => x.saga === n.saga && x.id !== n.id);
  return `<h2>Prompts de imágenes</h2>
  <p class="muted">Una escena por línea (como «Capítulo 3: …»). Puedes escribirlas en español; los rasgos fijos y el estilo se añaden en inglés a cada texto.</p>
  <form class="panel" id="g">
    <div class="row">${selector("nino", "Libro de", DB.ninos.map(x => [x.id, x.nombre]), n.id)}
      ${selector("estilo", "Estilo", Object.keys(ESTILOS).map(k => [k, k]), IMG.estilo || n.estilo)}
      ${selector("formato", "Formato", [["16:9", "Apaisado 16:9"], ["3:2", "3:2"], ["1:1", "Cuadrado"], ["2:3", "Vertical 2:3"]], IMG.formato || "16:9")}</div>
    <label>Personajes que pueden salir (sus rasgos se fijan en cada texto)</label>
    <div class="chips">${[n, ...otros, ...pers].map(p => `<label class="chip"><input type="checkbox" name="pj" value="${p.id}" style="display:inline;width:auto;margin:0 4px 0 0" ${!IMG.pj || IMG.pj.includes(p.id) ? "checked" : ""}>${esc(p.nombre)}</label>`).join("")}</div>
    ${campo("escenas", "Escenas", IMG.escenas || escenasBase(n), "area")}
    <button class="b">Crear prompts</button>
  </form>
  ${IMG.salida ? `<div class="panel"><p><button class="b" id="copiarT">Copiar todos</button> <button class="b b2" id="guardarT">Guardar en la biblioteca</button></p>
    ${IMG.salida.map((p, i) => `<div class="prompt"><b>${esc(p.titulo)}</b> <button class="b b2" data-cp="${i}" style="padding:3px 10px;font-size:12px">Copiar</button><pre>${esc(p.texto)}</pre></div>`).join("")}</div>` : ""}`;
};
VISTAS.imagenes_on = () => {
  $("[name=nino]").onchange = e => { IMG = { nino: e.target.value }; render(); };
  $("[name=escenas]").style.minHeight = "260px";
  $("#g").onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    IMG = { nino: fd.get("nino"), estilo: fd.get("estilo"), formato: fd.get("formato"), pj: fd.getAll("pj"), escenas: fd.get("escenas") };
    const todos = [...DB.ninos, ...DB.personajes];
    const fijos = IMG.pj.map(id => todos.find(x => x.id === id)).filter(p => p && p.aspecto);
    const lineas = IMG.escenas.split("\n").map(l => l.trim()).filter(l => /:\s*\S/.test(l));
    IMG.salida = lineas.map(l => {
      const [titulo, ...resto] = l.split(":");
      const escena = resto.join(":").trim();
      const mencion = fijos.filter(p => escena.toLowerCase().includes(p.nombre.toLowerCase()));
      const usar = mencion.length ? mencion : fijos;
      return { titulo: titulo.trim(), texto: `Scene: ${escena}. Characters: ${usar.map(p => `${p.nombre}: ${p.aspecto}`).join(". ")}. Style: ${ESTILOS[IMG.estilo]}. Aspect ratio ${IMG.formato}.` };
    });
    render();
  };
  if (IMG.salida) {
    const todo = () => IMG.salida.map(p => `## ${p.titulo}\n${p.texto}`).join("\n\n");
    $("#copiarT").onclick = () => { navigator.clipboard.writeText(todo()); toast("Copiados"); };
    $("#main").querySelectorAll("[data-cp]").forEach(b => b.onclick = () => { navigator.clipboard.writeText(IMG.salida[b.dataset.cp].texto); toast("Copiado"); });
    $("#guardarT").onclick = () => { const n = DB.ninos.find(x => x.id === IMG.nino) || {}; guardar("textos", { id: uid("t"), saga: n.saga, nino: n.id, tipo: "Prompts de imágenes", clase: "prompt", titulo: `Imágenes · ${n.nombre} · ${IMG.estilo}`, contenido: todo(), fecha: new Date().toISOString() }); };
  }
};

// ---------- Biblioteca ----------
let FILTRO = "";
VISTAS.biblioteca = () => {
  const lista = DB.textos.filter(t => !FILTRO || JSON.stringify(t).toLowerCase().includes(FILTRO.toLowerCase())).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  return `<h2>Biblioteca</h2>
  <div class="panel"><input id="q" placeholder="Buscar por niño, tipo o palabra…" value="${esc(FILTRO)}"></div>
  ${lista.length ? "" : '<p class="muted">Aún no hay textos guardados. Créalos desde los generadores.</p>'}
  ${lista.map(t => `<div class="prompt"><b>${esc(t.titulo)}</b> <span class="tag">${esc(t.clase)}</span><span class="tag">${esc(nombreSaga(t.saga))}</span>
    <span class="muted">${esc((t.fecha || "").slice(0, 10))}</span>
    <button class="b b2" data-cp="${t.id}" style="padding:3px 10px;font-size:12px">Copiar</button>
    <button class="b del" data-del="${t.id}" style="padding:3px 10px;font-size:12px">Borrar</button>
    <pre>${esc(t.contenido)}</pre></div>`).join("")}`;
};
VISTAS.biblioteca_on = () => {
  const q = $("#q"); q.oninput = () => { FILTRO = q.value; render(); const n = $("#q"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  $("#main").querySelectorAll("[data-cp]").forEach(b => b.onclick = () => { navigator.clipboard.writeText(DB.textos.find(t => t.id === b.dataset.cp).contenido); toast("Copiado"); });
  $("#main").querySelectorAll("[data-del]").forEach(b => b.onclick = () => borrar("textos", b.dataset.del));
};

// ---------- Ajustes ----------
VISTAS.ajustes = () => `<h2>Ajustes</h2>
  <div class="panel">
    <label>URL de la aplicación web de Apps Script (la Google Sheet)<input id="api" value="${esc(API)}" placeholder="https://script.google.com/macros/s/…/exec"></label>
    <label>Contraseña de acceso (la misma que pusiste en Code.gs)<input id="clave" type="password" value="${esc(CLAVE)}"></label>
    <button class="b" id="conectar">Guardar y sincronizar</button>
    <p class="muted">Sin URL, los datos se guardan solo en este navegador. Con URL, se leen y se guardan en la Sheet.</p>
  </div>
  <div class="panel"><h3>Copia de seguridad</h3>
    <button class="b b2" id="exp">Descargar todo (JSON)</button>
    <label>Importar JSON<input type="file" id="imp" accept=".json"></label>
    </div>`;
VISTAS.ajustes_on = () => {
  $("#conectar").onclick = async () => { API = $("#api").value.trim(); CLAVE = $("#clave").value; localStorage.setItem(LS + "-api", API); localStorage.setItem(LS + "-clave", CLAVE); await cargar(); toast(API ? "Conectado" : "Modo local"); };
  $("#exp").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(DB, null, 2)], { type: "application/json" })); a.download = "taller-libros.json"; a.click(); };
  $("#imp").onchange = async e => { const t = await e.target.files[0].text(); DB = JSON.parse(t); guardarLocal(); if (API) await api({ action: "bulk", data: DB }); toast("Importado"); };
};

cargar().then(render);
