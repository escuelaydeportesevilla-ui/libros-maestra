// Gestor de Libros · versión maestra
// Datos en una Google Sheet a través de Apps Script, protegidos por contraseña. Copia local en el navegador.

const TABLAS = ["libros", "autores", "sagas", "ninos", "personajes", "textos"];
const LS = "taller-libros-v1";
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const uid = p => p + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let DB = { libros: [], autores: [], sagas: [], ninos: [], personajes: [], textos: [] };
let API = localStorage.getItem(LS + "-api") || window.API_DEFAULT || "";
let CLAVE = localStorage.getItem(LS + "-clave") || "";

// ---------- iconos (trazos de 24×24) ----------
const ICON = {
  guia: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  inicio: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
  catalogo: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zm0 0A2 2 0 0 0 6 22h14v-3"/>',
  idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  texto: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  imagenes: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  sagas: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 12 10 5 10-5M2 17l10 5 10-5"/>',
  personajes: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>',
  ninos: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  biblioteca: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8M10 12h4"/>',
  autor: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  ojo: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  ojoNo: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  volver: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  chispa: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  copiar: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>'
};
const ico = (n, cls = "") => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[n] || ""}</svg>`;

// ---------- almacenamiento ----------
// Copia local para abrir rápido. Si no cabe (muchas imágenes), se guarda sin imágenes: la Sheet las tiene y vuelven al cargar.
function guardarLocal() {
  try { localStorage.setItem(LS, JSON.stringify(DB)); }
  catch { try { localStorage.setItem(LS, JSON.stringify({ ...DB, textos: DB.textos.filter(t => !/^(imagen|portada|estilo)$/.test(t.clase)) })); } catch {} }
}
function estado(txt, cls = "") { const s = $("#sync"); if (s) { s.innerHTML = `<i></i>${txt}`; s.className = "sync " + cls; } }
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 1800); }

async function api(body) {
  // text/plain evita la petición previa CORS con Apps Script
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...body, clave: CLAVE }) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || "Error de la Sheet");
  return j;
}

// Devuelve "ok", "clave" o "red"
async function cargar() {
  const local = localStorage.getItem(LS);
  DB = local ? JSON.parse(local) : structuredClone(window.SEED);
  TABLAS.forEach(t => DB[t] ||= []);
  if (!API) { estado("Solo en este navegador"); return "ok"; }
  try {
    estado("Sincronizando…");
    const j = await api({ action: "all" });
    const vacia = TABLAS.every(t => !(j.data[t] || []).length);
    if (vacia) await api({ action: "bulk", data: DB });
    else TABLAS.forEach(t => DB[t] = j.data[t] || []);
    guardarLocal();
    estado("Conectado a la Sheet", "ok");
    return "ok";
  } catch (e) {
    console.error(e);
    if (/clave/i.test(e.message)) return "clave";
    estado("Sin conexión: copia local", "err");
    return "red";
  }
}

async function guardar(tabla, obj, callado) {
  const i = DB[tabla].findIndex(x => x.id === obj.id);
  if (i >= 0) DB[tabla][i] = obj; else DB[tabla].push(obj);
  guardarLocal();
  if (!callado) toast("Guardado");
  if (API) try { await api({ action: "save", tabla, obj }); estado("Conectado a la Sheet", "ok"); } catch (e) { estado("Error al guardar", "err"); }
}
async function borrar(tabla, id) {
  if (!confirm("¿Borrar este elemento?")) return;
  DB[tabla] = DB[tabla].filter(x => x.id !== id);
  guardarLocal();
  render();
  if (API) try { await api({ action: "delete", tabla, id }); } catch (e) { estado("Error al borrar", "err"); }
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

// ---------- navegación ----------
const MENU = [
  ["Escritorio", [["inicio", "Inicio"], ["catalogo", "Mis libros"], ["guia", "Cómo se trabaja"]]],
  ["Crear", [["texto", "Generador de texto"], ["imagenes", "Prompts de imágenes"]]],
  ["Universo", [["sagas", "Sagas"], ["personajes", "Personajes"], ["ninos", "Protagonistas"]]],
  ["Archivo", [["biblioteca", "Biblioteca"], ["autor", "Perfil del autor"], ["ajustes", "Ajustes"]]]
];
let TAB = "inicio";
function ir(tab) { TAB = tab; editando = {}; if (tab !== "catalogo") LIBRO = null; document.body.classList.remove("menu-abierto"); render(); scrollTo(0, 0); refrescarDatos(); }
function pintarMenu() {
  $("#nav").innerHTML = `<button class="cta" id="btnIdea">${ico("chispa")}Tengo una idea</button><button class="cta-2" id="btnBorr">${ico("catalogo")}Subir un borrador</button>` +
    MENU.map(([g, items]) => `<div class="grupo">${g}</div>` + items.map(([k, t]) => `<button data-tab="${k}" class="${TAB === k ? "on" : ""}">${ico(k)}${t}</button>`).join("")).join("");
  $("#nav").querySelectorAll("[data-tab]").forEach(b => b.onclick = () => ir(b.dataset.tab));
  $("#btnIdea").onclick = abrirIdea;
  $("#btnBorr").onclick = abrirBorrador;
}

const VISTAS = {};
function render() {
  pintarMenu();
  const pill = $("#guiaPill"); if (pill && !(TAB === "catalogo" && LIBRO)) pill.remove();
  const m = $("#main"); m.innerHTML = VISTAS[TAB](); m.classList.remove("entra"); void m.offsetWidth; m.classList.add("entra");
  (VISTAS[TAB + "_on"] || (() => {}))();
  if (TAB === "catalogo" && LIBRO) marcarUltimo(LIBRO, { vista: "ficha" });
  else if (TAB === "imagenes" && IMG.libro) marcarUltimo(IMG.libro, { vista: "imagenes" });
}
// ---------- avances guardados en la Sheet ----------
// Filas propias de la pestaña textos (clase "estado"), una por libro y tipo, para no reescribir la fila del libro:
// u_<libro> = último sitio donde trabajaste (ficha, imágenes o una pieza); ig_<libro> = cómo vas en Prompts de imágenes.
const estadoDe = id => { try { return JSON.parse((DB.textos.find(t => t.id === id) || {}).contenido || "{}"); } catch { return {}; } };
let _ultimoT = {};
function guardarEstado(id, libro, titulo, obj) {
  guardar("textos", { id, libro, saga: "", nino: "", tipo: "", clase: "estado", titulo, contenido: JSON.stringify(obj), fecha: new Date().toISOString() }, true);
}
function marcarUltimo(libro, que) {
  const prev = estadoDe("u_" + libro), clave = libro + "|" + que.vista + "|" + (que.pieza || "");
  if (prev.vista === que.vista && (prev.pieza || "") === (que.pieza || "") && Date.now() - (_ultimoT[clave] || 0) < 600000) return;
  _ultimoT[clave] = Date.now();
  guardarEstado("u_" + libro, libro, "Último trabajo", { ...que, fecha: new Date().toISOString() });
}
function ultimoLibro() {
  const us = DB.textos.filter(t => t.clase === "estado" && /^u_/.test(t.id) && DB.libros.some(l => l.id === t.libro && l.estado !== "A la venta"));
  const u = us.sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""))[0];
  return u ? { l: DB.libros.find(l => l.id === u.libro), ...estadoDe(u.id) } : null;
}
function seguirCon(u) {
  if (u.vista === "imagenes") { IMG = { libro: u.l.id }; return ir("imagenes"); }
  LIBRO = u.l.id; TAB = "catalogo"; render(); scrollTo(0, 0);
  if (u.vista === "pieza" && u.pieza && piezasDeLibro(u.l).includes(u.pieza)) abrirPieza(u.l, u.pieza);
}
function guardarIMG() {
  if (!IMG.libro) return;
  guardarEstado("ig_" + IMG.libro, IMG.libro, "Imágenes · avance", { escenas: IMG.escenas, escenasOk: !!IMG.escenasOk, copiado: !!IMG.copiado, salida: IMG.salida || null });
}

// ---------- pantalla de acceso ----------
function mostrarLogin(msg = "") {
  document.body.classList.add("bloqueado");
  $("#login-msg").textContent = msg;
  $("#login-clave").value = "";
  setTimeout(() => $("#login-clave").focus(), 50);
}
function initLogin() {
  const inp = $("#login-clave"), ojo = $("#login-ojo");
  ojo.innerHTML = ico("ojo");
  ojo.onclick = () => { const ver = inp.type === "password"; inp.type = ver ? "text" : "password"; ojo.innerHTML = ico(ver ? "ojoNo" : "ojo"); ojo.setAttribute("aria-label", ver ? "Ocultar contraseña" : "Ver contraseña"); inp.focus(); };
  $("#login-url").value = API;
  $("#login-form").onsubmit = async e => {
    e.preventDefault();
    const btn = $("#login-btn"); btn.disabled = true; btn.textContent = "Abriendo…";
    CLAVE = inp.value; API = $("#login-url").value.trim() || window.API_DEFAULT || "";
    const r = await cargar();
    btn.disabled = false; btn.textContent = "Entrar";
    if (r === "clave") { $("#login-card").classList.remove("tiembla"); void $("#login-card").offsetWidth; $("#login-card").classList.add("tiembla"); $("#login-msg").textContent = "Esa no es la contraseña. Prueba otra vez."; return; }
    if (r === "red") { $("#login-msg").textContent = "No consigo conectar con la Sheet. Revisa la conexión o la URL."; return; }
    localStorage.setItem(LS + "-clave", CLAVE); localStorage.setItem(LS + "-api", API);
    entrar();
  };
}
function pintarAutor() {
  const a = DB.autores[0];
  $("#autorMini").innerHTML = a ? `<span class="avatar">${a.foto ? `<img src="${esc(a.foto)}" alt="">` : ico("autor")}</span><span><b>${esc(String(a.nombre).split(" ").slice(0, 2).join(" "))}</b><small>Ver perfil</small></span>` : "";
}
function entrar() { document.body.classList.remove("bloqueado"); pintarAutor(); render(); sincronizarTodos(); }
function salir() { CLAVE = ""; localStorage.removeItem(LS + "-clave"); localStorage.removeItem(LS); DB = structuredClone(window.SEED); mostrarLogin("Sesión cerrada."); }
// ---------- libros: utilidades ----------
const tipoOpts = () => Object.entries(TIPOS_LIBRO).map(([k, t]) => [k, t.nombre]);
const leerPiezas = l => { try { return typeof l.piezas_estado === "string" ? JSON.parse(l.piezas_estado || "{}") : (l.piezas_estado || {}); } catch { return {}; } };
const ESTADO_PIEZA = ["pendiente", "en curso", "hecho"];
function progreso(l) {
  const piezas = piezasDeLibro(l), st = leerPiezas(l);
  const fin = ["Terminado", "A la venta"].includes(l.estado);
  const de = p => st[p] || (fin ? "hecho" : "pendiente");
  const hechas = piezas.filter(p => de(p) === "hecho").length;
  return { piezas, st, fin, de, hechas, total: piezas.length, pct: piezas.length ? Math.round(100 * hechas / piezas.length) : 0 };
}
// Estado automático del libro: avanza solo según las piezas, la portada y el PDF. Solo «Terminado» y «A la venta» los decide el autor.
const MANUALES = ["Terminado", "A la venta"];
function situacion(l) {
  const p = progreso(l), esImg = x => /^Prompts de imágenes/.test(x);
  const textos = p.piezas.filter(x => !esImg(x)), r = resumenPiezas(l), faltan = [...r.arreglar, ...r.leer, ...r.pendiente];
  const empezado = p.piezas.some(x => p.de(x) !== "pendiente") || DB.textos.some(t => t.libro === l.id && t.clase === "texto");
  const imgs = p.piezas.filter(esImg).filter(x => p.de(x) !== "hecho"), sinPortada = !portadaImg(l);
  if (MANUALES.includes(l.estado) && problemasLibro(l).length) return { estado: "Revisión", que: `Estaba como «${l.estado}», pero ${problemasLibro(l).length === 1 ? "una pieza tiene" : problemasLibro(l).length + " piezas tienen"} avisos sin resolver. Resuélvelos y vuelve a marcarlo.`, bloqueado: l.estado };
  if (maquetaPendiente(l)) return { estado: "Maquetando", que: `Has elegido otra maquetación («${(MAQUETAS[maquetaDe(l).opcion] || MAQUETAS.actual)[0]}»). Cuando tengas el PDF nuevo, pega su enlace: luego toca repetir la revisión final.`, bloqueado: MANUALES.includes(l.estado) ? l.estado : "" };
  // Si se revisó un PDF y luego se cambió por otro, hay que revisar el nuevo antes de seguir como terminado
  if (MANUALES.includes(l.estado) && driveId(l.pdf) && (revisionDe(l).pdf || l.pdf_fecha) && !revisionVigente(l)) return { estado: "Revisión", que: "Has guardado un PDF nuevo: pasa la «🔍 Revisión final» sobre él. Cuando salga sin fallos, vuelve a darlo por terminado." };
  if (MANUALES.includes(l.estado)) return { estado: l.estado, que: l.estado === "Terminado" ? "Maquetado y revisado. Siguiente: publicarlo en Amazon KDP y, cuando esté publicado, ponerlo «A la venta»." : "Publicado y a la venta." };
  if (!empezado) return { estado: "Idea", que: "Abre la primera pieza y escríbela con Claude: el libro pasará a «Escribiendo»." };
  if (faltan.length) return { estado: "Escribiendo", que: `Faltan ${faltan.length} de ${piezasTexto(l).length} piezas de texto en el libro (por escribir, leer o arreglar). Cuando estén todas, pasará a «Ilustrando».` };
  if ((imgs.length || sinPortada) && !driveId(l.pdf)) return { estado: "Ilustrando", que: `Textos terminados. Falta ${[sinPortada ? "subir la imagen de portada" : "", imgs.length ? "terminar los prompts de imágenes" : ""].filter(Boolean).join(" y ")}.` };
  if (!driveId(l.pdf)) return { estado: "Maquetando", que: "Todo escrito e ilustrado. Siguiente: maquetar el PDF con Claude y pegar aquí su enlace de Drive." };
  return { estado: "Revisión", que: revisadoOk(l) ? "PDF revisado sin fallos: márcalo como terminado." : "Pasa la «🔍 Revisión final» del PDF. Cuando salga sin fallos, márcalo como terminado." };
}
// Piezas con avisos o sin visto bueno: mientras haya alguna, el libro no puede estar «Terminado» ni «A la venta»
const problemasLibro = l => { const r = resumenPiezas(l); return [...r.arreglar, ...r.leer, ...r.pendiente]; };
async function sincronizarEstado(l) {
  const si = situacion(l), e = si.estado;
  if (!l || e === (l.estado || "Idea")) return false;
  // Al bajar un libro terminado se fijan como hechas las piezas que ya lo eran, para que no vuelvan a «pendiente»
  if (si.bloqueado) { const pr = progreso(l), st = { ...leerPiezas(l) }; pr.piezas.forEach(x => { if (!st[x]) st[x] = pr.de(x); }); await guardar("libros", { ...l, estado: e, piezas_estado: JSON.stringify(st) }, true); toast(`«${l.titulo}» deja de estar «${si.bloqueado}»: ${si.que}`); return true; }
  await guardar("libros", { ...l, estado: e }, true); return true;
}
function puedeTerminar(l) { const pb = problemasLibro(l);
  if (!pb.length && !(driveId(l.pdf) && revisadoOk(l))) { toast(driveId(l.pdf) ? "Aún no: falta la «🔍 Revisión final» del PDF sin fallos" : "Aún no: falta el PDF maquetado y su revisión final"); return false; }
  if (!pb.length) return true;
  toast(`Aún no: ${pb.length === 1 ? "queda 1 pieza" : "quedan " + pb.length + " piezas"} con avisos o sin tu visto bueno (${pb.slice(0, 3).join(", ")}${pb.length > 3 ? "…" : ""})`); return false; }
async function sincronizarTodos() { let c = false; for (const l of [...DB.libros]) c = (await sincronizarEstado(l)) || c; if (c && !$("#modal").classList.contains("abierto")) render(); }
let LIBRO = null;
let FILTRO_CAT = "", FILTRO_EST = "";

const idImagen = (l, pieza) => pieza === "Portada" ? "pt_" + l.id : "im_" + l.id + "_" + pieza.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "_").toLowerCase();
// Las imágenes grandes van repartidas en dos celdas (contenido + contenido2), porque una celda de la Sheet admite ~50.000 caracteres
// Corte en una letra o cifra: si la segunda parte empezara por «+» o «=», la Sheet la tomaría por una fórmula
const partirImg = img => { let k = Math.min(45000, img.length); while (k > 44000 && k < img.length && !/[A-Za-z0-9]/.test(img[k])) k--; return { contenido: img.slice(0, k), contenido2: img.slice(k) }; };
const imgDe = t => t ? (t.contenido || "") + (t.contenido2 || "") : "";
const imagenPieza = (l, pieza) => pieza === "Portada" ? portadaImg(l) : imgDe(DB.textos.find(t => t.id === idImagen(l, pieza)));
async function subirImagenPieza(l, pieza, file) {
  const img = await reducirImagen(file, pieza === "Portada" ? 300 : 900, pieza === "Portada" ? 45000 : 90000);
  const previo = DB.textos.find(t => t.id === idImagen(l, pieza)) || {};
  const sub = pieza.match(RE_SUB); if (sub) await activarHistorias(l, sub[1]);
  const hd = await subirHD(l, pieza, file);
  await guardar("textos", { ...previo, id: previo.id || idImagen(l, pieza), libro: l.id, saga: l.saga || "", nino: "", tipo: pieza, clase: pieza === "Portada" ? "portada" : "imagen", titulo: `Imagen · ${pieza}`, ...partirImg(img), hd: hd || "", fecha: new Date().toISOString() });
}
// El original en alta resolución (hasta 3000 px) va a Drive, carpeta «Gestor de Libros · Imágenes HD» / título del libro, a través del
// Apps Script (acción «hd»). La Sheet solo guarda la copia de 900 px para la app y el id del original (columna hd).
// Si el Apps Script aún no tiene la acción «hd», se avisa una vez y la imagen se guarda igual, solo reducida.
let HD_NO = false;
const hdDe = (l, pieza) => (DB.textos.find(t => pieza === "Portada" ? t.clase === "portada" && t.libro === l.id : t.id === idImagen(l, pieza)) || {}).hd || "";
async function subirHD(l, pieza, file) {
  if (!API || HD_NO) return "";
  try {
    const datos = await reducirImagen(file, 3000, 1e9, .92);
    const nombre = archivoDe(pieza).replace(/\.png$/, ".jpg");
    const r = await api({ action: "hd", carpeta: String(l.titulo || l.id).slice(0, 80), nombre, tipo: "image/jpeg", datos: datos.split(",")[1] });
    return r.id || "";
  } catch (e) {
    if (/desconocida/i.test(String(e))) { HD_NO = true; toast("Imagen guardada solo reducida: para guardar también el original en Drive, actualiza el Apps Script (Ajustes → Guardar los originales…)"); }
    return "";
  }
}
// Subida en bloque: la app reparte las imágenes por su nombre (portada, contraportada, modulo_3, cap-02, 05…) y el resto en orden
const norm = x => String(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// ---------- Una imagen por historia ----------
// Una pieza con varias historias o secciones «### Título» (p. ej. «Historias breves») puede llevar una imagen por historia.
// La historia 1 usa la imagen de la pieza; las demás son «subpiezas» de imagen: «Capítulo 15 · Historia 2» (archivo capitulo_15_historia_02.png).
// Las piezas con esta opción se guardan en piezas_estado._historias.
const historiasDe = (l, pieza) => { const tx = textoPieza(l, pieza); if (!tx) return [];
  const lin = tx.contenido.split("\n"), out = []; lin.forEach((x, i) => { if (/^###\s+\S/.test(x)) out.push({ titulo: x.replace(/^###\s+/, "").replace(/\*/g, "").trim(), i }); });
  return out.map((h, k) => ({ ...h, n: k + 1, texto: lin.slice(h.i + 1, k + 1 < out.length ? out[k + 1].i : lin.length).join("\n") })); };
const conHistorias = l => leerPiezas(l)._historias || [];
const RE_SUB = /^(.+) · Historia (\d+)$/;
const subPiezas = (l, pieza) => historiasDe(l, pieza).slice(1).map(h => `${pieza} · Historia ${h.n}`);
// Piezas que pueden llevar imagen: las del libro, con las subpiezas detrás de su pieza (si la opción está activa o ya tienen imagen)
function piezasImg(l) {
  const op = conHistorias(l);
  return piezasDeLibro(l).flatMap(p => { const subs = subPiezas(l, p); return [p, ...subs.filter(x => op.includes(p) || imagenPieza(l, x))]; });
}
async function activarHistorias(l, pieza, si = true) {
  const la = DB.libros.find(x => x.id === l.id) || l, st = leerPiezas(la), h = st._historias || [];
  if (si === h.includes(pieza)) return;
  await guardar("libros", { ...la, piezas_estado: JSON.stringify({ ...st, _historias: si ? [...h, pieza] : h.filter(x => x !== pieza) }) }, true);
}
// Orden en que se generaron las imágenes: el de la lista que se mandó a ChatGPT (si existe) o el de las escenas por defecto
function ordenLote(l) {
  const g = IMG.libro === l.id && IMG.salida ? IMG.salida : estadoDe("ig_" + l.id).salida;
  const lista = g ? g.map(x => x.titulo) : escenasDeLibro(l).split("\n").map(x => x.split(":")[0].trim());
  const piezas = piezasImg(l);
  return lista.filter(p => piezas.includes(p));
}
// Nombres que pone ChatGPT o el móvil al descargar («ChatGPT Image 15 dic 2026, 09_10_11.png», «IMG_2034.jpg»…): no dicen
// a qué pieza van y sus cifras (hora, contador) no son números de capítulo
const nombreGenerico = n => /chatgpt|dall|image|imagen|img|foto|photo|captura|screenshot|whatsapp|descarga|download|\d{4}[-_ ]\d{1,2}[-_ ]\d{1,2}|\d{1,2}[_.:]\d{2}[_.:]\d{2}/.test(n);
function asignarImagenes(l, files) {
  const piezas = piezasImg(l), caps = piezasDeLibro(l).filter(p => /^(Capítulo|Módulo|Unidad) \d+$/.test(p));
  const usadas = new Set(), out = [];
  for (const f of files) {
    const n = norm(f.name.replace(/\.[^.]+$/, ""));
    let pz = "";
    if (/contra|trasera|back/.test(n)) pz = "Contraportada";
    else if (/portada|cubierta|cover|front/.test(n)) pz = "Portada";
    else if (n.match(/(?:cap(?:itulo)?|mod(?:ulo)?|unidad|tema|ud)[\s_.-]*0*(\d{1,2})[\s_.-]*(?:historia|hist|seccion|h)[\s_.-]*0*(\d{1,2})\b/)) {
      const mh = n.match(/(?:cap(?:itulo)?|mod(?:ulo)?|unidad|tema|ud)[\s_.-]*0*(\d{1,2})[\s_.-]*(?:historia|hist|seccion|h)[\s_.-]*0*(\d{1,2})\b/), cp = caps[Number(mh[1]) - 1];
      if (cp) pz = Number(mh[2]) === 1 ? cp : `${cp} · Historia ${Number(mh[2])}`;
    }
    else {
      const m = n.match(/(?:cap(?:itulo)?|mod(?:ulo)?|unidad|tema|ud)[\s_.-]*0*(\d{1,2})\b/) || (!nombreGenerico(n) && (n.match(/^0*(\d{1,2})(?:\D|$)/) || n.match(/[\s_.-]0*(\d{1,2})$/)));
      if (m && caps[Number(m[1]) - 1]) pz = caps[Number(m[1]) - 1];
      else pz = piezas.find(p => norm(p).length > 4 && !/^(capitulo|modulo|unidad)/.test(norm(p)) && n.includes(norm(p).split(" ")[0])) || "";
    }
    if (pz && usadas.has(pz)) pz = "";
    if (pz) usadas.add(pz);
    out.push({ f, pz });
  }
  // Las que no se reconocen, por orden de descarga (fecha del archivo) y en el orden de la lista de ChatGPT.
  // Si son menos que las que faltan, primero van a las piezas que aún no tienen imagen.
  const sinNombre = out.filter(x => !x.pz).sort((a, b) => (a.f.lastModified || 0) - (b.f.lastModified || 0) || a.f.name.localeCompare(b.f.name, "es", { numeric: true }));
  const orden = [...ordenLote(l), ...caps, "Contraportada", ...piezas.filter(p => p !== "Portada")].filter((p, i, a) => a.indexOf(p) === i && !usadas.has(p));
  const faltan = orden.filter(p => !imagenPieza(l, p)), libres = sinNombre.length >= orden.length || sinNombre.length > faltan.length ? orden : faltan;
  sinNombre.forEach(x => { const p = libres.shift(); if (p) { x.pz = p; usadas.add(p); } });
  return out.sort((a, b) => (piezas.indexOf(a.pz) + 1 || 999) - (piezas.indexOf(b.pz) + 1 || 999));
}
// Revisar y cambiar qué imagen va en cada pieza, con la escena que se pidió al lado para comparar
function ordenarImagenes(l) {
  const m = $("#modal"), piezas = piezasImg(l), con = piezas.filter(p => imagenPieza(l, p));
  const g = estadoDe("ig_" + l.id), escenas = {};
  (g.salida || []).forEach(x => escenas[x.titulo] = x.escena);
  String(g.escenas || escenasDeLibro(l)).split("\n").forEach(x => { const [t, ...r] = x.split(":"); if (t && r.length && !escenas[t.trim()]) escenas[t.trim()] = r.join(":").trim(); });
  m.innerHTML = `<div class="modal-caja reparto"><button class="cerrar" aria-label="Cerrar">×</button>
    <p class="eyebrow">${esc(l.titulo)}</p><h2>¿Cada imagen está en su sitio?</h2>
    <p class="muted">Debajo de cada imagen tienes lo que se pidió para esa pieza. Si una no corresponde, elige en el desplegable dónde va. Si cambias dos entre sí, se intercambian.</p>
    <div class="reparto-grid orden-grid">${con.map((p, i) => `<div class="reparto-item"><img src="${esc(imagenPieza(l, p))}" alt=""><b class="orden-pz">${esc(p)}</b>${escenas[p] ? `<small class="orden-esc">${esc(escenas[p].slice(0, 220))}</small>` : ""}
      <select data-de="${esc(p)}"><option value="">— Quitar del libro —</option>${piezas.map(x => `<option${x === p ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></div>`).join("")}</div>
    <p class="reparto-pie"><button class="b grande" id="ordGuardar">Guardar el orden</button></p></div>`;
  m.classList.add("abierto");
  const cerrar = () => { m.classList.remove("abierto"); m.onclick = null; render(); };
  m.querySelector(".cerrar").onclick = cerrar; m.onclick = e => { if (e.target === m) cerrar(); };
  const sels = [...m.querySelectorAll("select[data-de]")];
  // al mover una imagen a una pieza ocupada, la que estaba allí pasa al hueco que queda libre (intercambio)
  sels.forEach(sel => sel.onchange = () => { const otra = sels.find(o => o !== sel && o.value === sel.value && sel.value); if (otra) otra.value = sel.dataset.de; });
  $("#ordGuardar").onclick = async () => {
    const cambios = sels.filter(s => s.value !== s.dataset.de).map(s => ({ de: s.dataset.de, a: s.value }));
    const dup = sels.map(s => s.value).filter(Boolean).find((p, i, a) => a.indexOf(p) !== i);
    if (dup) return toast(`Hay dos imágenes en «${dup}»`);
    if (!cambios.length) return cerrar();
    const b = $("#ordGuardar"); b.disabled = true; b.textContent = "Guardando…";
    const datos = Object.fromEntries(cambios.map(c => [c.de, imagenPieza(l, c.de)])), hds = Object.fromEntries(cambios.map(c => [c.de, hdDe(l, c.de)]));
    const destinos = new Set(cambios.map(c => c.a).filter(Boolean));
    for (const c of cambios) if (!destinos.has(c.de)) await quitarImagenPieza(l, c.de);
    for (const c of cambios.filter(c => c.a)) {
      const img = datos[c.de], id = idImagen(l, c.a);
      if (c.a === "Portada") { const pt = DB.textos.find(t => t.clase === "portada" && t.libro === l.id); await guardar("textos", { ...(pt || { id: "pt_" + l.id, libro: l.id, saga: l.saga || "", nino: "", tipo: "Portada", clase: "portada", titulo: "Imagen · Portada" }), ...partirImg(img), hd: hds[c.de] || "", fecha: new Date().toISOString() }, true); }
      else await guardar("textos", { id, libro: l.id, saga: l.saga || "", nino: "", tipo: c.a, clase: "imagen", titulo: `Imagen · ${c.a}`, ...partirImg(img), hd: hds[c.de] || "", fecha: new Date().toISOString() }, true);
    }
    toast(`${cambios.length} imágenes recolocadas`); cerrar();
  };
}
function repartirImagenes(l, files) {
  const m = $("#modal"), lista = asignarImagenes(l, files), piezas = [...new Set([...piezasImg(l), ...lista.map(x => x.pz).filter(Boolean)])].sort((a, b) => piezasImg(l).concat(lista.map(x => x.pz)).indexOf(a) - piezasImg(l).concat(lista.map(x => x.pz)).indexOf(b));
  const urls = lista.map(x => URL.createObjectURL(x.f));
  m.innerHTML = `<div class="modal-caja reparto"><button class="cerrar" aria-label="Cerrar">×</button>
    <p class="eyebrow">${esc(l.titulo)}</p><h2>Colocar ${lista.length} imágenes</h2>
    <p class="muted">Las he colocado por su nombre de archivo (portada, contraportada, capitulo_3…) y las que no lo dicen, en el orden en que las descargaste de ChatGPT. Revisa y cambia lo que haga falta.</p>
    <div class="reparto-grid">${lista.map((x, i) => `<div class="reparto-item"><img src="${urls[i]}" alt=""><small>${esc(x.f.name)}</small>
      <select data-i="${i}"><option value="">— No usar —</option>${piezas.map(p => `<option${p === x.pz ? " selected" : ""}>${esc(p)}</option>`).join("")}</select>
      ${x.pz && imagenPieza(l, x.pz) ? `<small class="aviso">Sustituye la imagen actual</small>` : ""}</div>`).join("")}</div>
    <p class="reparto-pie"><button class="b grande" id="repGuardar">Guardar imágenes</button></p></div>`;
  m.classList.add("abierto");
  const cerrar = () => { urls.forEach(u => URL.revokeObjectURL(u)); m.classList.remove("abierto"); m.onclick = null; render(); };
  m.querySelector(".cerrar").onclick = cerrar; m.onclick = e => { if (e.target === m) cerrar(); };
  $("#repGuardar").onclick = async () => {
    const elegidas = [...m.querySelectorAll("select[data-i]")].map(sel => ({ f: lista[sel.dataset.i].f, pz: sel.value })).filter(x => x.pz);
    const dup = elegidas.map(x => x.pz).find((p, i, a) => a.indexOf(p) !== i);
    if (dup) return toast(`Hay dos imágenes en «${dup}»`);
    const b = $("#repGuardar"); b.disabled = true;
    let n = 0; for (const x of elegidas) { b.textContent = `Guardando ${++n} de ${elegidas.length}…`; try { await subirImagenPieza(DB.libros.find(y => y.id === l.id) || l, x.pz, x.f); } catch { toast("No he podido leer " + x.f.name); } }
    toast(`${elegidas.length} imágenes guardadas`); cerrar();
  };
}
async function subirImagenesLibro(l, input) {
  let fs = [...input.files]; input.value = ""; if (!fs.length) return;
  const zips = fs.filter(f => /\.zip$/i.test(f.name) || f.type.includes("zip"));
  if (zips.length) { toast("Abriendo el zip…"); try { for (const z of zips) fs.push(...await imagenesDeZip(z)); } catch (err) { return toast("No he podido abrir el zip"); } }
  fs = fs.filter(f => !zips.includes(f) && /^image\//.test(f.type));
  if (!fs.length) return toast("No he encontrado imágenes");
  repartirImagenes(l, fs);
}
// Lee las imágenes de un .zip en el navegador (sin librerías: DecompressionStream)
async function archivoDeZip(file, ruta) { // devuelve el contenido (texto) de un archivo dentro de un zip (p. ej. word/document.xml de un .docx)
  const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer);
  let e = buf.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("zip");
  const total = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
  for (let i = 0; i < total; i++) {
    const metodo = dv.getUint16(p + 10, true), tam = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), loc = dv.getUint32(p + 42, true);
    const nombre = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (nombre !== ruta) continue;
    const ini = loc + 30 + dv.getUint16(loc + 26, true) + dv.getUint16(loc + 28, true), datos = buf.subarray(ini, ini + tam);
    const bytes = metodo === 8 ? new Uint8Array(await new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()) : datos;
    return new TextDecoder().decode(bytes);
  }
  return null;
}
async function imagenesDeZip(file) {
  const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer);
  let e = buf.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("zip");
  const total = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
  const tipos = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" }, out = [];
  for (let i = 0; i < total; i++) {
    const metodo = dv.getUint16(p + 10, true), tam = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), loc = dv.getUint32(p + 42, true);
    const nombre = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    const ext = (nombre.match(/\.(\w+)$/) || [])[1]?.toLowerCase(), base = nombre.split("/").pop();
    if (!tipos[ext] || !base || base.startsWith(".") || nombre.includes("__MACOSX")) continue;
    const ini = loc + 30 + dv.getUint16(loc + 26, true) + dv.getUint16(loc + 28, true), datos = buf.subarray(ini, ini + tam);
    let bytes = datos;
    if (metodo === 8) bytes = new Uint8Array(await new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    else if (metodo !== 0) continue;
    out.push(new File([bytes], base, { type: tipos[ext] }));
  }
  return out;
}
// ---------- Continuar un libro empezado: importar un borrador (Word, texto o pegado) ----------
async function textoDeArchivo(f) {
  if (/\.docx$/i.test(f.name)) {
    const xml = await archivoDeZip(f, "word/document.xml"); if (!xml) throw new Error("docx");
    const doc = new DOMParser().parseFromString(xml, "application/xml"), W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    return [...doc.getElementsByTagNameNS(W, "p")].map(pp => {
      const st = (pp.getElementsByTagNameNS(W, "pStyle")[0] || { getAttributeNS: () => "" }).getAttributeNS(W, "val") || "";
      const txt = [...pp.getElementsByTagNameNS(W, "t")].map(t => t.textContent).join("");
      const niv = (st.match(/(?:Heading|Ttulo|Titulo|Título)(\d)/i) || [])[1];
      return niv && txt.trim() ? "#".repeat(Math.min(3, Number(niv))) + " " + txt.trim() : /^(Title|Ttulo|Titulo|Título)$/i.test(st) && txt.trim() ? "# " + txt.trim() : txt;
    }).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") return await textoDePdf(f);
  return (await f.text()).replace(/\r/g, "").trim();
}
// PDF: pdf.js (en lib/pdfjs, se carga solo al subir un PDF). Junta las líneas en párrafos y marca como título lo que va en letra más grande.
async function textoDePdf(f) {
  const pdfjs = await import("./lib/pdfjs/pdf.min.js");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("lib/pdfjs/pdf.worker.min.js", location.href).href;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
  const lineas = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const pag = await doc.getPage(n), tc = await pag.getTextContent();
    let cur = null;
    for (const it of tc.items) {
      if (!("str" in it)) continue;
      const y = it.transform[5], h = Math.abs(it.transform[3]) || it.height || 0;
      if (cur && Math.abs(cur.y - y) < Math.max(2, h * 0.5)) { cur.t += (cur.t && it.str && !/\s$/.test(cur.t) && !/^\s/.test(it.str) && it.hasEOL === false && (it.transform[4] - cur.x) > h * 0.15 ? " " : "") + it.str; cur.h = Math.max(cur.h, h); cur.x = it.transform[4] + (it.width || 0); }
      else { if (cur) lineas.push(cur); cur = { y, h, t: it.str, x: it.transform[4] + (it.width || 0), pag: n }; }
      if (it.hasEOL) { lineas.push(cur); cur = null; }
    }
    if (cur) lineas.push(cur);
    lineas.push({ salto: true });
  }
  const reales = lineas.filter(l => !l.salto && l.t.trim());
  // Quitar cabeceras y pies repetidos (número de página, título corrido)
  const cuenta = {}; reales.forEach(l => { const k = l.t.trim().replace(/\d+/g, "#"); cuenta[k] = (cuenta[k] || 0) + 1; });
  const repetida = l => { const k = l.t.trim().replace(/\d+/g, "#"); return (cuenta[k] > Math.max(3, doc.numPages * 0.4) && l.t.trim().length < 80) || /^\s*\d{1,4}\s*$/.test(l.t); };
  const tamanos = reales.map(l => Math.round(l.h * 10) / 10).sort((a, b) => a - b), normal = tamanos[Math.floor(tamanos.length / 2)] || 10;
  // Cada tamaño de letra de título es un nivel (# el más grande, ## el siguiente…): así se distinguen capítulos, apartados e índice.
  const tamTit = [...new Set(reales.filter(l => l.h > normal * 1.18 && !repetida(l)).map(l => Math.round(l.h)))].sort((a, b) => b - a);
  const nivelDe = h => Math.min(6, tamTit.indexOf(Math.round(h)) + 1 || 6);
  const out = []; let par = "", prevY = null, prevH = normal;
  const cerrar = () => { if (par.trim()) out.push(par.trim()); par = ""; };
  for (const l of lineas) {
    if (l.salto) { prevY = null; continue; }
    const t = l.t.replace(/\s+/g, " ").trim(); if (!t || repetida(l)) continue;
    if (l.h > normal * 1.18 && t.length < 120) { cerrar(); const prev = out[out.length - 1], nv = nivelDe(l.h);
      const sigue = prev && /^#+ /.test(prev) && prevY !== null && Math.abs(l.h - prevH) < 0.6 && prevY - l.y < l.h * 1.7 && prev.length + t.length < 160 && (/^[a-záéíóúñ(]/.test(t) || (/[A-ZÁÉÍÓÚÑ]{3}/.test(prev) && t === t.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(t)));
      if (sigue) out[out.length - 1] = prev + " " + t; else out.push("#".repeat(nv) + " " + t); prevY = l.y; prevH = l.h; continue; }
    const hueco = prevY !== null ? prevY - l.y : 0;
    if (hueco > prevH * 1.9 || hueco < 0 || /^[•\-–—·]\s|^\d+[.)]\s/.test(t) || (par && /[.!?:»"]$/.test(par) && /^[A-ZÁÉÍÓÚÑ¿¡«—–]/.test(t) && prevY === null)) cerrar();
    par = par ? (/[a-záéíóúñ]-$/i.test(par) ? par.slice(0, -1) + t : par + " " + t) : t;
    prevY = l.y; prevH = l.h;
  }
  cerrar();
  const texto = out.join("\n\n").trim();
  if (texto.replace(/\s/g, "").length < 50) throw new Error("pdf sin texto");
  return texto;
}
const SECCIONES_FIJAS = [[/^(pr[oó]logo|introducci[oó]n|presentaci[oó]n)/i, "Prólogo"], [/^dedicatoria/i, "Dedicatoria"], [/^[ií]ndice/i, "Índice"], [/^(ep[ií]logo|conclusi[oó]n|despedida)/i, "Epílogo"], [/^bibliograf[ií]a|^referencias/i, "Bibliografía básica"], [/^glosario/i, "Glosario"], [/^(sobre el autor|el autor|perfil)/i, "Perfil profesional del autor"], [/^anexos?\b/i, "Anexos"], [/^solucionario/i, "Solucionario"], [/^(preguntas para pensar)/i, "Preguntas para pensar"]];
const limpiaTit = t => t.replace(/^#+\s*/, "").replace(/[\u200b\u200c\u200d\ufeff]/g, "").replace(/^[^\p{L}\p{N}¿¡«"“(]+/u, "").trim();
// Trocea el borrador en partes. Si los capítulos van numerados («Capítulo 3», «3. Título»), corta solo por ellos y por las secciones fijas
// (prólogo, índice, anexos…); el resto de títulos quedan como apartados dentro. Descarta el índice (entradas sin texto debajo).
function trocearBorrador(texto) {
  const lineas = texto.split("\n"), cabs = [];
  const palabrasEntre = (i, j) => lineas.slice(i + 1, j).join(" ").split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
  lineas.forEach((x, i) => {
    const t = x.trim(); if (!t || t.length > 160) return;
    const m = t.match(/^(#{1,6})\s+\S/), tit = limpiaTit(t); if (!tit) return;
    const mc = norm(tit).match(/^(?:capitulo|modulo|unidad|tema|leccion)\s+(\d+|[a-z]+)\b/);
    const mn = !mc && tit.match(/^(\d{1,2})\s*[.)\-–]\s*[A-ZÁÉÍÓÚÑ¿¡«"“]/);
    const num = mc ? (Number(mc[1]) || NUMS[mc[1]] || 0) : mn ? Number(mn[1]) : 0;
    const fija = SECCIONES_FIJAS.find(([re]) => re.test(tit));
    if (!m && !(mc && tit.length < 90) && !(mn && tit.length < 90 && !/[.;:]$/.test(tit)) && !(fija && tit.length < 40)) return;
    cabs.push({ i, nivel: m ? m[1].length : 9, titulo: tit, num, fija: fija ? fija[1] : "", grupo: (mc ? "c" : "n") + (m ? m[1].length : 9) });
  });
  // Capítulos: el grupo (mismo estilo y nivel) con la serie 1, 2, 3… más larga en la que cada uno tiene texto de verdad.
  const grupos = {}; cabs.filter(c => c.num).forEach(c => (grupos[c.grupo] = grupos[c.grupo] || []).push(c));
  let caps = [];
  for (const g of Object.values(grupos)) {
    const ok = g.map((c, k) => ({ c, cuerpo: palabrasEntre(c.i, (g[k + 1] || { i: lineas.length }).i) })).filter(x => x.cuerpo >= 40);
    let serie = [], esp = 0;
    for (const x of ok) { if (!serie.length || x.c.num >= esp) { serie.push(x.c); esp = x.c.num + 1; } }
    // Capítulos que solo tienen el título (aún sin escribir) pero están en su sitio entre dos de la serie.
    if (serie.length >= 2) g.forEach(c => { if (serie.includes(c) || serie.some(x => x.num === c.num)) return;
      const a = serie.filter(x => x.i < c.i).pop(), b = serie.find(x => x.i > c.i); if (a && b && a.num < c.num && c.num < b.num) serie.push(c); });
    serie.sort((x, y) => x.i - y.i);
    if (serie.length > caps.length || (serie.length === caps.length && serie[0] && caps[0] && serie[0].nivel < caps[0].nivel)) caps = serie;
  }
  // Si hay índice (entradas numeradas sin texto debajo), busca en el cuerpo los capítulos que faltan por su título,
  // aunque allí no lleven número o tengan otro estilo.
  if (caps.length >= 2) {
    const clave = t => norm(t.replace(/^\d{1,2}\s*[.)\-–]\s*/, "").replace(/^(historia breve|capitulo \w+)\s*[:.]\s*/i, "")).split(/\s[–—-]\s|[:"“”«»(]/).map(x => x.trim()).filter(Boolean)[0] || "";
    const indice = cabs.filter(c => c.num && c.i < caps[0].i && !caps.some(x => x.num === c.num));
    indice.forEach(e => { const k = clave(e.titulo); if (k.split(" ").length < 2) return;
      const a = caps.filter(x => x.num < e.num).pop(), b = caps.find(x => x.num > e.num);
      const c = cabs.find(c => c.i > (a ? a.i : caps[0].i) && (!b || c.i < b.i) && !caps.includes(c) && (clave(c.titulo) === k || (clave(c.titulo).length > 12 && (clave(c.titulo).startsWith(k) || k.startsWith(clave(c.titulo))))));
      if (c) { c.num = e.num; caps.push(c); caps.sort((x, y) => x.i - y.i); } });
  }
  let cortes;
  if (caps.length >= 2) {
    const fijas = cabs.filter(c => c.fija && !caps.includes(c));
    const sig = (c, lista) => Math.min(...lista.map(x => x.i).filter(i => i > c.i), lineas.length);
    const elegir = (cands, lista, mejor) => { cands.forEach(c => { const n = palabrasEntre(c.i, sig(c, lista)); if (n >= 25 && (!mejor[c.fija] || n > mejor[c.fija].n)) mejor[c.fija] = { c, n }; }); return mejor; };
    const mejor = elegir(fijas, [...caps, ...fijas], {});
    // Segunda vuelta para las secciones que quedaron sin elegir (p. ej. el índice, que lista otras secciones fijas dentro).
    elegir(fijas.filter(c => !mejor[c.fija]), [...caps, ...Object.values(mejor).map(x => x.c)], mejor);
    cortes = [...caps, ...Object.values(mejor).map(x => x.c)];
  } else {
    // Sin capítulos numerados: corta por el nivel de título más alto que se repite (sin contar el título del libro).
    const niveles = cabs.map(c => c.nivel).filter(n => n < 9), cuenta = {}; niveles.forEach(n => cuenta[n] = (cuenta[n] || 0) + 1);
    const top = Object.keys(cuenta).map(Number).sort((a, b) => a - b).find(n => cuenta[n] >= 2);
    cortes = cabs.filter(c => (top !== undefined && c.nivel === top) || c.nivel === 9 || c.fija);
  }
  const corteEn = new Map(cortes.map(c => [c.i, c])), subEn = new Map(cabs.filter(c => !corteEn.has(c.i)).map(c => [c.i, c]));
  const secciones = []; let actual = { titulo: "Inicio del borrador", lineas: [] }, pend = [];
  lineas.forEach((x, i) => {
    if (corteEn.has(i)) { if (pend.length > 4) actual.lineas.push(...pend.splice(0)); secciones.push(actual); actual = { titulo: corteEn.get(i).titulo, num: caps.includes(corteEn.get(i)) ? corteEn.get(i).num : 0, lineas: pend.splice(0) }; return; }
    if (subEn.has(i)) { pend.push("## " + subEn.get(i).titulo, ""); return; } // un apartado sin texto antes del siguiente corte va con el siguiente
    if (x.trim() && pend.length) actual.lineas.push(...pend.splice(0));
    actual.lineas.push(x.replace(/^#{1,6}\s+/, "## "));
  });
  actual.lineas.push(...pend); secciones.push(actual);
  return secciones.map(sc => ({ titulo: sc.titulo, num: sc.num || 0, texto: sc.lineas.join("\n").replace(/\n{3,}/g, "\n\n").trim() })).filter(sc => sc.texto || sc.titulo !== "Inicio del borrador");
}
// Título: el título más grande del principio del borrador (si lleva «: subtítulo», solo la primera parte); si no, el nombre del archivo.
function tituloDeBorrador(texto, nombre) {
  const ini = texto.slice(0, Math.max(3000, texto.length * 0.06)).split("\n").map(x => x.trim()).filter(x => /^#{1,6}\s/.test(x)).map(x => ({ n: x.match(/^#+/)[0].length, t: limpiaTit(x) })).filter(x => x.t && !/^(cap[ií]tulo|pr[oó]logo|introducci|[ií]ndice)/i.test(x.t));
  let t = ini.length ? ini.reduce((a, b) => (b.n < a.n ? b : a)).t : (texto.split("\n").map(x => x.trim()).find(Boolean) || "");
  if (t.length > 80 || !t) t = nombre || "";
  const dos = t.split(/\s*[:—]\s+/); if (dos.length > 1 && dos[0].split(" ").length >= 2) t = dos[0];
  if (t === t.toUpperCase()) t = t.charAt(0) + t.slice(1).toLowerCase();
  return t.trim();
}
const NUMS = { uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, primero: 1, segundo: 2, tercero: 3 };
function asignarSecciones(secciones, piezas, tituloLibro) {
  const caps = piezas.filter(p => /^(Capítulo|Módulo|Unidad) \d+$/.test(p)); let k = 0; const usadas = new Set();
  // Si el borrador numera sus capítulos, los títulos sin número son apartados: van con la pieza anterior.
  const numerados = secciones.filter(sc => /^(?:capitulo|modulo|unidad|tema|leccion)\s+(\d+|[a-z]+)/.test(norm(sc.titulo))).length >= 2;
  let anterior = "";
  return secciones.map((sc, i) => {
    const r = asignar1(sc, i); anterior = r.pz || anterior; return r;
  });
  function asignar1(sc, i) {
    if (i === 0 && tituloLibro && sc.titulo === tituloLibro) return { ...sc, pz: "" }; // el título del libro y su entradilla
    const fija = SECCIONES_FIJAS.find(([re]) => re.test(sc.titulo));
    let pz = fija ? (piezas.find(p => p.startsWith(fija[1].split(" ")[0])) || "+") : "";
    if (!pz && i === 0 && sc.titulo === "Inicio del borrador") return { ...sc, pz: secciones.some(x => /^pr[oó]logo/i.test(limpiaTit(x.titulo))) || palabras(sc.texto) < 60 ? "" : (piezas.find(p => /^Prólogo/.test(p)) || "") };
    const mn = !pz && (norm(sc.titulo).match(/^(?:capitulo|modulo|unidad|tema|leccion)\s+(\d+|[a-z]+)/) || sc.titulo.match(/^(\d{1,2})\s*[.)\-–]/));
    const num = sc.num || (mn ? (Number(mn[1]) || NUMS[mn[1]] || 0) : 0);
    if (num && caps[num - 1] && !usadas.has(caps[num - 1])) { pz = caps[num - 1]; k = Math.max(k, num); }
    if (!pz && !num && numerados && /^(Capítulo|Módulo|Unidad) \d+$/.test(anterior)) return { ...sc, pz: anterior };
    if (!pz) { while (caps[k] && usadas.has(caps[k])) k++; pz = caps[k++] || "+"; }
    if (pz !== "+" && usadas.has(pz)) pz = "+"; if (pz && pz !== "+") usadas.add(pz);
    return { ...sc, pz };
  }
}
function abrirBorrador() {
  const m = $("#modal"); let texto = "", nombre = "";
  const paso1 = () => {
    m.innerHTML = `<div class="modal-caja borrador"><button class="cerrar" aria-label="Cerrar">×</button>
      <p class="eyebrow">${ico("catalogo")} Subir un borrador</p><h2>Trae tu borrador</h2>
      <p class="muted">Sube el archivo (Word .docx, PDF, .txt o .md) o pega el texto. La app lo reparte en piezas por sus títulos de capítulo, y después lo terminas con Claude en el hilo del libro. Si lo tienes en Google Docs: Archivo → Descargar → Microsoft Word. Si es un PDF escaneado (una foto de las páginas) no se puede leer: pega el texto.</p>
      <label class="subir-borrador">${ico("imagenes")}<span><b>Elegir archivo</b><small>.docx · .pdf · .txt · .md</small></span><input type="file" id="fBorr" accept=".docx,.pdf,.txt,.md,text/plain,application/pdf" hidden></label>
      <p class="paso">o pega el texto</p><textarea id="tBorr" class="idea-txt" placeholder="Pega aquí tu borrador completo…"></textarea>
      <p><button class="b grande" id="sigBorr">Continuar</button></p></div>`;
    m.classList.add("abierto"); m.querySelector(".cerrar").onclick = cerrar; m.onclick = e => { if (e.target === m) cerrar(); };
    $("#fBorr").onchange = async e => { const f = e.target.files[0]; if (!f) return; try { toast("Leyendo " + f.name + "…"); texto = await textoDeArchivo(f); nombre = f.name.replace(/\.[^.]+$/, ""); paso2(); } catch (er) { console.warn(er); toast(/pdf sin texto/.test(er && er.message) ? "Ese PDF no tiene texto (parece escaneado). Pega el texto a mano." : "No he podido leer ese archivo. Prueba a pegar el texto."); } };
    $("#sigBorr").onclick = () => { texto = $("#tBorr").value.trim(); if (texto.length < 50) return toast("Pega el borrador o elige un archivo"); paso2(); };
  };
  const paso2 = () => {
    const secciones = trocearBorrador(texto), prop = proponerTipo(texto.slice(0, 4000)) || { tipo: "abierto", motivo: "" };
    let tipo = prop.tipo;
    const titulo = tituloDeBorrador(texto, nombre);
    const maxNum = Math.max(0, ...secciones.map(sc => sc.num || 0));
    const ncap = maxNum || secciones.filter((sc, i) => !SECCIONES_FIJAS.some(([re]) => re.test(sc.titulo)) && sc.titulo !== "Inicio del borrador" && !(i === 0 && sc.titulo === titulo)).length;
    const pinta = () => {
      const t = TIPOS_LIBRO[tipo], piezas = piezasDeLibro({ tipo, capitulos: Math.max(ncap, t.capitulos), piezas_estado: "" }), asig = asignarSecciones(secciones, piezas, titulo);
      const largas = secciones.filter(sc => sc.texto.length > 45000).length;
      m.innerHTML = `<div class="modal-caja borrador"><button class="cerrar" aria-label="Cerrar">×</button>
        <p class="eyebrow">${ico("catalogo")} Subir un borrador</p><h2>Así queda tu borrador</h2>
        <p class="muted">${palabras(texto).toLocaleString("es")} palabras · ${secciones.length} partes encontradas. Revisa a qué pieza va cada parte y crea el libro.</p>
        <form id="fBorr2">
          <div class="row">${campo("titulo", "Título", titulo)}${selector("tipo", "Tipo de libro", tipoOpts(), tipo)}</div>
          ${prop.motivo ? `<p class="propuesta">${ico("chispa")}<span>Te propongo <b>${esc(TIPOS_LIBRO[prop.tipo].nombre)}</b>, porque ${esc(prop.motivo)}.</span></p>` : ""}
          <div class="row">${campo("destinatario", "¿Para quién?", t.destinatario)}${selector("tono", "Tono", Object.entries(TONOS).map(([k, v]) => [k, v.split(":")[0]]), t.tono || "cercano")}${campo("capitulos", "Capítulos", Math.max(ncap, t.capitulos), "number")}</div>
          ${campo("sinopsis", "¿De qué va? (una o dos frases; si lo dejas así, uso el principio del borrador)", ((secciones[0] && secciones[0].titulo === titulo && secciones[0].texto) || texto.replace(/^#.*$/gm, "")).replace(/\s+/g, " ").trim().slice(0, 300), "area")}
          <p class="paso">Partes del borrador → piezas del libro</p>
          <div class="reparto-textos">${asig.map((sc, i) => `<div class="rt-fila"><div><b>${esc(sc.titulo)}</b><small>${palabras(sc.texto)} palabras · ${esc(sc.texto.slice(0, 90))}…</small></div>
            <select data-sec="${i}"><option value="">— No usar —</option>${piezas.map(p => `<option${p === sc.pz ? " selected" : ""}>${esc(p)}</option>`).join("")}<option value="+"${sc.pz === "+" ? " selected" : ""}>+ Pieza nueva con este título</option></select></div>`).join("")}</div>
          ${largas ? `<p class="aviso-titulo">Hay ${largas} parte(s) muy largas (más de 45.000 caracteres): se guardarán cortadas. Mejor divídelas con títulos de capítulo antes de subirlas.</p>` : ""}
          <p><button class="b grande">${ico("chispa")}Crear el libro con mi borrador</button> <button type="button" class="link" id="atrasBorr">Volver</button></p>
        </form></div>`;
      m.querySelector(".cerrar").onclick = cerrar; $("#atrasBorr").onclick = paso1;
      $("[name=tipo]").onchange = e => { tipo = e.target.value; pinta(); };
      $("#fBorr2").onsubmit = async e => {
        e.preventDefault(); const f = leer(e.target), b = e.target.querySelector("button.grande"); b.disabled = true; b.textContent = "Creando…";
        const sel = [...m.querySelectorAll("select[data-sec]")].map(x => ({ sc: secciones[x.dataset.sec], pz: x.value === "+" ? secciones[x.dataset.sec].titulo : x.value })).filter(x => x.pz);
        const base = piezasDeLibro({ tipo, capitulos: Number(f.capitulos) || 1, piezas_estado: "" });
        const extra = [...new Set(sel.map(x => x.pz).filter(p => !base.includes(p)))];
        const st = {}; sel.forEach(x => st[x.pz] = "en curso"); if (extra.length) st._extra = extra;
        const l = { id: uid("l"), titulo: f.titulo.trim() || tituloDesdeIdea(f.sinopsis, tipo), tipo, estado: "Escribiendo", destinatario: f.destinatario, formato: TIPOS_LIBRO[tipo].formato, estilo: TIPOS_LIBRO[tipo].estilo, capitulos: Number(f.capitulos) || TIPOS_LIBRO[tipo].capitulos, autor: (DB.autores[0] || {}).id || "", sinopsis: f.sinopsis, tono: f.tono, borrador: "1", lema: "", normativa: "", edicion: "", saga: "", piezas_estado: JSON.stringify(st) };
        await guardar("libros", l, true);
        const juntos = {}; sel.forEach(x => { juntos[x.pz] = (juntos[x.pz] ? juntos[x.pz] + "\n\n" : "") + (x.pz === x.sc.titulo ? "" : `## ${x.sc.titulo}\n\n`) + x.sc.texto; });
        let n = 0; for (const [pz, cont] of Object.entries(juntos)) { b.textContent = `Guardando ${++n} de ${Object.keys(juntos).length}…`;
          await guardar("textos", { id: uid("t"), libro: l.id, saga: "", nino: "", tipo: pz, clase: "texto", titulo: `${pz} · ${l.titulo}`, contenido: cont.slice(0, 45000), fecha: new Date().toISOString() }, true); }
        toast("Libro creado con tu borrador"); cerrar(); abrirLibro(l.id);
      };
    };
    pinta();
  };
  const cerrar = () => { m.classList.remove("abierto"); m.onclick = null; };
  paso1();
}
function encargoAnalizarBorrador(l) {
  const p = progreso(l);
  return `${contextoLibro(l)}

ENCARGO: ANALIZAR MI BORRADOR Y PLANEAR CÓMO TERMINARLO
Este libro lo empecé yo. Mi borrador está en la Sheet «Libros Infantiles · Maestra», pestaña textos, filas con libro = ${l.id} (clase «texto»).
Piezas y lo que ya hay: ${p.piezas.map(x => { const tx = textoPieza(l, x); return `${x} (${tx ? palabras(tx.contenido) + " palabras" : "vacía"})`; }).join(" · ")}.

Quiero, en este orden:
1. Qué funciona bien del borrador (voz, enfoque, ideas) y qué hay que conservar sí o sí.
2. Qué le falta para ser un libro terminado de este tipo, siguiendo el criterio editorial.
3. El índice completo propuesto, integrando lo que ya está escrito y marcando qué es nuevo.
4. Qué piezas añadir, quitar o renombrar en la app, y el número de capítulos.
5. Un «criterio propio» del libro, listo para pegar en Editar datos, que recoja mi voz y mi estilo para que todo lo nuevo suene como yo.
6. El orden de trabajo recomendado.
No reescribas nada todavía: espera mi visto bueno.`;
}
function encargoReorganizar(l) {
  const p = progreso(l), ids = ideasDe(l);
  return `${contextoLibro(l)}

ENCARGO: REORGANIZAR EL LIBRO CON LAS IDEAS NUEVAS
Ideas nuevas que todavía no están integradas:
${ids.filter(i => !i.integrada).map(i => `- (${i.fecha}) ${i.texto}`).join("\n")}

Piezas actuales y su estado: ${p.piezas.map(x => `${x} (${p.de(x)})`).join(" · ")}.

Propón, en este orden:
1. El índice actualizado (partes y capítulos), marcando qué cambia y por qué.
2. Qué piezas hay que añadir o quitar en la app (nombres exactos) y si cambia el número de capítulos.
3. Qué piezas ya escritas hay que revisar para que encajen, y en qué.
4. El «criterio propio» del libro actualizado, listo para pegar en Editar datos.
No escribas aún las piezas: espera mi visto bueno.`;
}
// ---------- Copiar un encargo y abrir directamente el hilo de Claude del libro (si está guardado) ----------
const hiloDe = l => /^https:\/\/claude\.ai\//.test(String((l && l.hilo) || "").trim()) ? String(l.hilo).trim() : "";
function copiarEncargo(l, texto, msg) {
  try { navigator.clipboard.writeText(texto).catch(() => {}); } catch {}
  const h = hiloDe(l);
  if (h) { open(h, "_blank"); toast(`${msg || "Encargo copiado"}. Se abre el hilo del libro: pégalo allí y vuelve aquí con la respuesta.`); }
  else toast(`${msg || "Encargo copiado"}: pégalo en el hilo de este libro en Claude. Consejo: guarda el enlace del hilo en la ficha («🔗 Hilo de Claude») y se abrirá solo.`);
}
async function pedirHilo(l) {
  const v = (prompt("Pega el enlace del hilo de Claude de este libro (en Claude: menú del chat → Compartir/Copiar enlace, o la dirección https://claude.ai/… de la barra)", l.hilo || "") || "").trim();
  if (!v) return false; if (!/^https:\/\/claude\.ai\//.test(v)) { toast("Ese enlace no es de claude.ai"); return false; }
  await guardar("libros", { ...l, hilo: v, guia: JSON.stringify({ ...guiaDe(l), hilo: true }) }); toast("Hilo guardado: los encargos lo abrirán solos"); return true;
}
// ---------- Opciones de maquetación (libros.maqueta = {opcion, indicaciones, pendiente, fecha}) ----------
const MAQUETAS = {
  actual: ["La actual", "La maquetación que ya tiene el libro (o, si aún no tiene PDF, la propia de su tipo de libro)."],
  clasica: ["Clásica editorial", "Letra con remate (serif) para el texto, márgenes generosos, títulos sobrios centrados, una sola tinta de acento, imágenes enmarcadas en blanco. Aspecto de libro de editorial tradicional."],
  moderna: ["Moderna y limpia", "Letra sin remate (sans), mucho espacio en blanco, títulos grandes alineados a la izquierda, bloques de color plano y pocos adornos. Aspecto actual y ligero."],
  cuaderno: ["Cuaderno de trabajo", "Muy práctica: recuadros e iconos para lo importante, fichas y tablas destacadas, márgenes para anotar, numeración visible de apartados. Pensada para usarse con boli en la mano."],
  ilustrada: ["Ilustrada tipo revista", "Imágenes grandes, a sangre en las aperturas, citas destacadas en grande, alguna doble página y más color. Más visual y atractiva para hojear."]
};
const maquetaDe = l => { try { return { opcion: "actual", indicaciones: "", ...JSON.parse(l.maqueta || "{}") }; } catch { return { opcion: "actual", indicaciones: "" }; } };
// Se pidió otra maquetación para un libro que ya tiene PDF: hasta que llegue el PDF nuevo, el libro vuelve a «Maquetando»
// Deja de estar pendiente en cuanto hay un PDF distinto del que había al pedirla (aunque el enlace se guarde fuera de la app)
const maquetaPendiente = l => { const mq = maquetaDe(l), id = driveId(l.pdf); if (!mq.pendiente || !id) return false;
  return mq.pdfAntes ? id === mq.pdfAntes : !(l.pdf_fecha && mq.fecha && l.pdf_fecha > mq.fecha); };
function bloqueMaqueta(l) {
  const mq = maquetaDe(l), [nom, desc] = MAQUETAS[mq.opcion] || MAQUETAS.actual;
  const base = mq.opcion === "actual" ? (driveId(l.pdf) ? `Mantén el diseño del PDF actual (https://drive.google.com/file/d/${driveId(l.pdf)}/view): tipografías, colores, márgenes, aperturas y recuadros.` : "El diseño propio de este tipo de libro.") : `${nom}: ${desc}`;
  return `DISEÑO DE MAQUETACIÓN ELEGIDO: ${base}${String(mq.indicaciones || "").trim() ? `\nIndicaciones del autor (mandan sobre lo anterior): ${String(mq.indicaciones).trim()}` : ""}`;
}
function encargoMuestrasMaqueta(l) {
  return `MUESTRAS DE MAQUETACIÓN · «${l.titulo}»
Antes de rehacer el libro quiero ver opciones. Maqueta LAS MISMAS DOS PÁGINAS del libro (una apertura de capítulo con su imagen y una página interior con texto, un recuadro y, si hay, una tabla) en cada una de estas opciones, y júntalas en un solo PDF de muestra con el nombre de cada opción arriba:
${Object.entries(MAQUETAS).map(([k, [n, d]]) => `- ${n}: ${k === "actual" ? (driveId(l.pdf) ? "copia exacta del diseño del PDF actual" : "el diseño propio de este tipo de libro") : d}`).join("\n")}
${String(maquetaDe(l).indicaciones || "").trim() ? `Ten en cuenta también estas indicaciones mías: ${String(maquetaDe(l).indicaciones).trim()}\n` : ""}Formato: ${FORMATOS[l.formato] || l.formato}. Usa los textos y las imágenes reales del libro (pestaña textos de la Sheet, libro = ${l.id}). No rehagas el libro todavía.
Sube el PDF de muestra a Drive y dame su enlace. Termina con una línea por opción: qué tiene de bueno para este libro y para quién lo recomiendas.`;
}
function encargoMaquetacion(l) {
  const piezas = piezasDeLibro(l), con = piezasImg(l).filter(p => imagenPieza(l, p)), conHD = con.filter(p => hdDe(l, p)), sinHD = con.filter(p => !hdDe(l, p));
  const g = estadoDe("ig_" + l.id), esc0 = {}; (g.salida || []).forEach(x => esc0[x.titulo] = x.escena);
  return `MAQUETAR EL LIBRO «${l.titulo}»${l.lema ? ` — ${l.lema}` : ""}

Los textos están en la Sheet «Libros Infantiles · Maestra», pestaña textos, filas con libro = ${l.id} (clase «texto»; usa la más reciente de cada pieza).
IMÁGENES: ${conHD.length ? `los originales en alta resolución están en Google Drive, carpeta «Gestor de Libros · Imágenes HD» / «${String(l.titulo).slice(0, 80)}». Ids por pieza:\n${conHD.map(p => `- ${p}: ${hdDe(l, p)}`).join("\n")}` : "no hay originales en alta guardados desde la app."}${sinHD.length ? `\nDe ${sinHD.join(", ")} solo hay la copia reducida de la app (columna contenido + contenido2 de su fila «imagen», ~900 px). Si no te paso el original, úsala y avísame de qué páginas quedarán con poca resolución para imprenta; no esperes un zip.` : ""}
Antes de maquetar, MIRA cada imagen y comprueba que corresponde a su pieza${Object.keys(esc0).length ? " (escena que se pidió para cada una, abajo)" : ""}. Si alguna no encaja (otra escena, una foto ajena al libro, una imagen con texto o rótulos dentro), no la uses: dímelo y la cambio.${Object.keys(esc0).length ? "\n" + con.filter(p => esc0[p]).map(p => `- ${p}: ${esc0[p].slice(0, 160)}`).join("\n") : ""}

Formato: ${FORMATOS[l.formato] || l.formato}. Estilo de página: ${ESTILOS_PAGINA[l.estilo] || l.estilo}.
${bloqueMaqueta(l)}${maquetaPendiente(l) ? "\nEs una REMAQUETACIÓN: el texto no cambia, solo el diseño. Al terminar, comprueba que está TODO el texto de la app (ninguna línea ni palabra perdida al pasar de página)." : ""}
Diseño editorial y descanso visual:
${PREMISAS.diseno.map(p => "- " + p).join("\n")}
Orden de las piezas: ${piezas.join(" · ")}.${piezas.some(p => /^Introducci[oó]n.*parte/i.test(p)) ? "\nCada «Introducción · Parte N» va justo tras la portadilla de su parte, antes de su primer capítulo." : ""}
Antes de maquetar, revisa: la Dedicatoria debe tener una sola opción; la página de copyright no puede llevar huecos entre [corchetes]; en cada capítulo, «🛠️ En la práctica» y «📌 Para llevar» al final y en ese orden. Si algo falla, dímelo antes de seguir.
Piezas con imagen en la app: ${con.length ? con.join(", ") : "ninguna"}.${con.some(p => RE_SUB.test(p)) ? "\n«Capítulo N · Historia M»: esa imagen va justo antes del título «### » número M de la pieza (la historia 1 usa la imagen de la pieza)." : ""}

PDF NAVEGABLE (autoguiado), en los dos PDF:
- Índice con enlaces: al pulsar cada capítulo, módulo o apartado, salta a su página.
- Marcadores (panel lateral del lector de PDF) con la misma estructura: partes, módulos y apartados.
- En cada página, un enlace discreto «↑ Índice» en el encabezado o el pie para volver al índice.
- Referencias internas clicables («ver Módulo 3», «ver Anexo», «ver Solucionario») y enlaces web activos (BOE, BOJA…).
- En el de imprenta, los enlaces no deben verse como botones ni cambiar el diseño impreso.

Quiero dos PDF: uno de lectura (comprimido, para la app) y otro de imprenta (interior y cubiertas por separado; para Amazon KDP o 360imprimir, según te diga). Sube el de lectura a la carpeta de Drive «Gestor de Libros · PDF» y dame su enlace para pegarlo en la app (Editar datos → Enlace al PDF).${encargoReedicion(l)}`;
}
// ---------- Reedición: cambios posteriores al último PDF maquetado ----------
// libros.pdf_fecha = cuándo se guardó el enlace del PDF; libros.ediciones = historial [{edicion, pdf, fecha}]; libros.reedicion = cambios pendientes de maquetar
// Al guardar un enlace de PDF nuevo: se apunta la fecha (base para detectar cambios) y se cierra la reedición pendiente
// libros.pdfs = PDFs anteriores [{pdf, fecha, revision, maqueta}] para poder volver a uno (p. ej. si no gusta una remaquetación)
const pdfsDe = l => { let h = []; try { h = JSON.parse(l.pdfs || "[]"); } catch {} const ids = new Set(h.map(x => driveId(x.pdf)));
  const rv = revisionDe(l); if (rv.pdf && rv.pdf !== driveId(l.pdf) && !ids.has(rv.pdf)) h.push({ pdf: `https://drive.google.com/file/d/${rv.pdf}/view`, fecha: rv.fecha || "", revision: JSON.stringify(rv) });
  return h.filter(x => driveId(x.pdf) && driveId(x.pdf) !== driveId(l.pdf)); };
const conHistorial = l => { if (!driveId(l.pdf)) return l.pdfs || ""; const rv = revisionDe(l), h = pdfsDe(l).filter(x => driveId(x.pdf) !== driveId(l.pdf));
  h.unshift({ pdf: l.pdf, fecha: l.pdf_fecha || "", revision: rv.pdf === driveId(l.pdf) ? JSON.stringify(rv) : "", maqueta: l.maqueta || "" }); return JSON.stringify(h.slice(0, 10)); };
const conPdf = (l, v) => String(v || "") === String(l.pdf || "") ? { ...l } : { ...l, pdfs: conHistorial(l), pdf: v, pdf_fecha: driveId(v) ? new Date().toISOString() : "", reedicion: driveId(v) ? "" : l.reedicion || "", maqueta: driveId(v) && l.maqueta ? JSON.stringify({ ...maquetaDe(l), pendiente: false }) : l.maqueta || "" };
const fechaCorta = f => f ? new Date(f).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "";
const edicionesDe = l => { try { return JSON.parse(l.ediciones || "[]"); } catch { return []; } };
const reedicionDe = l => { try { return l.reedicion ? JSON.parse(l.reedicion) : null; } catch { return null; } };
function cambiosDesdeEdicion(l) {
  if (!l.pdf_fecha || !driveId(l.pdf)) return { textos: [], imagenes: [] };
  const nuevos = DB.textos.filter(t => t.libro === l.id && ["texto", "imagen"].includes(t.clase) && (t.fecha || "") > l.pdf_fecha);
  const uno = c => [...new Set(nuevos.filter(t => t.clase === c).map(t => t.tipo))].sort((a, b) => piezasDeLibro(l).indexOf(a) - piezasDeLibro(l).indexOf(b));
  return { textos: uno("texto"), imagenes: uno("imagen") };
}
const puedeReeditar = l => MANUALES.includes(l.estado);
function siguienteEdicion(ed) {
  ed = String(ed || "").trim();
  if (/v\s*\d+/i.test(ed)) return ed.replace(/v\s*(\d+)/i, (m, n) => "v" + (Number(n) + 1));
  return ed ? ed + " · v2" : "v2";
}
function avisoReedicion(l) {
  const c = cambiosDesdeEdicion(l), n = c.textos.length + c.imagenes.length;
  if (!n) return "";
  const lista = [c.textos.length ? "textos: " + c.textos.join(", ") : "", c.imagenes.length ? "imágenes: " + c.imagenes.join(", ") : ""].filter(Boolean).join(" · ");
  return `<section class="reedicion-aviso"><span class="re-ico">⚠️</span><div><b>Hay cambios desde la última edición</b>${l.edicion ? ` («${esc(l.edicion)}», ${esc(fechaCorta(l.pdf_fecha))})` : ` (${esc(fechaCorta(l.pdf_fecha))})`}<p>El PDF ya no recoge ${n === 1 ? "este cambio" : `estos ${n} cambios`}: ${esc(lista)}.</p></div><button class="b peq" data-reeditar="1">↻ Reeditar</button></section>`;
}
function encargoReedicion(l) {
  const r = reedicionDe(l); if (!r) return "";
  const ant = r.pdf ? `https://drive.google.com/file/d/${driveId(r.pdf)}/view` : "";
  const lista = [r.textos && r.textos.length ? "- Textos cambiados: " + r.textos.join(", ") : "", r.imagenes && r.imagenes.length ? "- Imágenes cambiadas: " + r.imagenes.join(", ") : ""].filter(Boolean).join("\n");
  return `

REEDICIÓN: esta es la edición «${r.nueva}». La anterior es «${r.anterior || "primera edición"}»${r.fecha ? ` (maquetada el ${fechaCorta(r.fecha)})` : ""}${ant ? `: ${ant}` : ""}.
${lista ? "Cambios desde la edición anterior (son las filas de textos con fecha posterior):\n" + lista : "No hay registro de qué cambió: compara los textos y las imágenes de la Sheet con el PDF anterior y dime qué cambia antes de maquetar."}${r.nota ? "\nNota del autor: " + r.nota : ""}
- Mantén el formato, el estilo y el diseño de la edición anterior: rehaz solo lo necesario (paginación, índice, marcadores y referencias internas).
- Actualiza la página de copyright con la nueva edición y la fecha.
- No borres el PDF de la edición anterior en Drive: sube el nuevo como archivo aparte y dame su enlace.`;
}
function reeditarLibro(l) {
  const c = cambiosDesdeEdicion(l), nueva = siguienteEdicion(l.edicion), m = $("#modal");
  const lista = [...c.textos.map(x => "📝 " + x), ...c.imagenes.map(x => "🖼️ " + x)];
  m.innerHTML = `<div class="modal-caja reeditar"><button class="cerrar" aria-label="Cerrar">×</button>
    <p class="eyebrow">${esc(l.titulo)}</p><h2>↻ Reeditar el libro</h2>
    ${lista.length ? `<div class="reedicion-aviso"><span class="re-ico">⚠️</span><div><b>Cambios desde la edición ${esc(l.edicion ? "«" + l.edicion + "»" : "anterior")}${l.pdf_fecha ? " · " + esc(fechaCorta(l.pdf_fecha)) : ""}</b><ul>${lista.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></div>`
      : `<p class="nota">${l.pdf_fecha ? "No veo cambios en textos ni imágenes desde el último PDF." : "Este PDF se guardó antes de que la app registrara las fechas, así que no sé qué ha cambiado: Claude lo comparará con el PDF anterior."} Puedes reeditar igualmente.</p>`}
    <p><b>Al reeditar:</b></p>
    <ol class="re-pasos"><li>La edición pasa a <b>«${esc(nueva)}»</b> (puedes cambiar el nombre abajo).</li><li>El PDF actual se guarda como edición anterior: sigue en Drive y en el historial.</li><li>El libro vuelve a <b>Maquetando</b>${MANUALES.includes(l.estado) ? ` (ahora está «${esc(l.estado)}»)` : ""}.</li><li>Se copia el encargo de reedición, con la lista de cambios, para pegarlo en el hilo del libro en Claude.</li></ol>
    <label>Nombre de la nueva edición<input id="reNueva" value="${esc(nueva)}"></label>
    <label>¿Algo más que deba saber Claude? (opcional)<textarea id="reNota" placeholder="Por ejemplo: he corregido erratas del capítulo 3 y cambiado la dedicatoria"></textarea></label>
    <p class="reparto-pie"><button class="b grande" id="reOk">↻ Reeditar y copiar encargo</button> <button class="b b2" id="reNo">Cancelar</button></p></div>`;
  m.classList.add("abierto");
  const cerrar = () => { m.classList.remove("abierto"); m.onclick = null; };
  m.querySelector(".cerrar").onclick = cerrar; $("#reNo").onclick = cerrar; m.onclick = e => { if (e.target === m) cerrar(); };
  $("#reOk").onclick = async () => {
    const nv = $("#reNueva").value.trim() || nueva;
    const r = { nueva: nv, anterior: l.edicion || "", pdf: l.pdf || "", fecha: l.pdf_fecha || "", textos: c.textos, imagenes: c.imagenes, nota: $("#reNota").value.trim() };
    const hist = [...edicionesDe(l), { edicion: l.edicion || "", pdf: l.pdf || "", fecha: l.pdf_fecha || "" }].filter(x => x.pdf || x.edicion);
    // Las piezas de un libro terminado cuentan como hechas: se fijan para que al quitar «Terminado» no vuelvan a «pendiente»
    const pr = progreso(l), st = { ...leerPiezas(l) }; pr.piezas.forEach(x => st[x] = pr.de(x));
    const n = { ...l, edicion: nv, pdf: "", pdf_fecha: "", ediciones: JSON.stringify(hist), reedicion: JSON.stringify(r), piezas_estado: JSON.stringify(st), estado: "" };
    n.estado = situacion(n).estado;
    try { await navigator.clipboard.writeText(encargoMaquetacion(n)); } catch {}
    await guardar("libros", n, true); cerrar();
    toast(`Edición «${nv}» abierta. Encargo copiado: pégalo en el hilo de este libro`); render();
  };
}
async function quitarImagenPieza(l, pieza) {
  const id = idImagen(l, pieza); DB.textos = DB.textos.filter(t => t.id !== id); guardarLocal();
  if (API) try { await api({ action: "delete", tabla: "textos", id }); } catch {}
}
const portadaImg = l => imgDe(DB.textos.find(t => t.clase === "portada" && t.libro === l.id));
function portada(l, grande = false) {
  const t = TIPOS_LIBRO[l.tipo] || TIPOS_LIBRO.cuento, img = portadaImg(l);
  // Mientras no esté maquetada (sin PDF ni terminada), la imagen es solo la ilustración: la app le pone el título encima.
  const rotular = !driveId(l.pdf) && !MANUALES.includes(l.estado);
  if (img) return `<div class="portada con-img${grande ? " grande" : ""}"><img src="${esc(img)}" alt="Portada de ${esc(l.titulo)}" loading="lazy">${rotular ? `<div class="p-rotulo"><span class="p-titulo">${esc(String(l.titulo || "").length > 50 && String(l.titulo).includes(". ") ? String(l.titulo).split(". ")[0] : l.titulo || "")}</span>${l.lema ? `<span class="p-lema">${esc(l.lema)}</span>` : ""}</div>` : ""}</div>`;
  return `<div class="portada t-${esc(l.tipo || "cuento")}${grande ? " grande" : ""}">
    <span class="p-tipo">${esc(t.nombre)}</span>
    <span class="p-titulo">${esc(l.titulo || "Sin título")}</span>
    ${l.lema ? `<span class="p-lema">${esc(l.lema)}</span>` : ""}
    <span class="p-pie"></span></div>`;
}
const barra = pct => `<div class="barra"><i style="width:${pct}%"></i></div>`;
function tarjetaLibro(x) {
  const p = progreso(x);
  return `<article class="tlibro" data-abrir="${x.id}">${portada(x)}
    <div class="t-info"><h4>${esc(x.titulo)}</h4><p>${esc(x.destinatario || "")}</p>
    <div class="t-meta"><span class="estado e-${esc((x.estado || "Idea").replace(/\s/g, "-"))}">${esc(x.estado || "Idea")}</span>${x.edicion ? `<span class="tag">${esc(x.edicion)}</span>` : ""}${(() => { const c = cambiosDesdeEdicion(x); return c.textos.length + c.imagenes.length ? `<span class="tag tag-re" title="Hay cambios posteriores al PDF">⚠️ cambios sin reeditar</span>` : ""; })()}</div>
    ${barra(p.pct)}<small>${p.hechas} de ${p.total} piezas</small></div></article>`;
}
function abrirLibro(id) { LIBRO = id; TAB = "catalogo"; editando = {}; render(); scrollTo(0, 0); }
const enlazarTarjetas = () => $("#main").querySelectorAll("[data-abrir]").forEach(c => c.onclick = () => abrirLibro(c.dataset.abrir));

// ---------- Inicio ----------
function saludo() { const h = new Date().getHours(); return h < 14 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches"; }
const FRASES = ["Cada gran libro empezó siendo una idea pequeña.", "Escribe para el niño que fuiste y para el adulto que acompaña.", "Un buen manual no solo enseña: se usa.", "Lo que está unido no puede romperse.", "Hoy es buen día para terminar un capítulo."];
// ---------- Guía: qué se hace en la app y qué en Claude o ChatGPT ----------
const DONDE = { app: ["En la app", "d-app"], claude: ["En Claude", "d-claude"], gpt: ["En ChatGPT", "d-gpt"], drive: ["En Drive", "d-drive"] };
const donde = k => `<span class="donde ${DONDE[k][1]}">${DONDE[k][0]}</span>`;
const ETAPAS = [
  { estado: "Idea", titulo: "Nace la idea", pasos: [
    ["app", "Pulsa «Tengo una idea», escríbela y elige el tipo de libro. La app crea la ficha con todas sus piezas. ¿Ya tienes algo escrito? Usa «Subir un borrador»: subes tu Word o PDF, o pegas el texto y la app lo reparte en piezas."],
    ["claude", "Abre un hilo nuevo para este libro en el proyecto de Claude. Todo lo que escribas de este libro irá a ese hilo."]] },
  { estado: "Escribiendo", titulo: "Escribir las piezas", pasos: [
    ["app", "Abre una pieza y pulsa «Copiar encargo». Lleva ya los datos del libro y su criterio editorial."],
    ["claude", "Pégalo en el hilo del libro. Pide los cambios que quieras hasta que te guste."],
    ["app", "Pega la respuesta en el cuadro en blanco de la pieza y pulsa «✅ Al libro». Si la app ve fallos, te dará el encargo para arreglarla; si no, léela con «📖 Leer». Para casos, actividades o autoevaluaciones sueltas usa el «Generador de texto»."]] },
  { estado: "Ilustrando", titulo: "Ilustrar", pasos: [
    ["app", "En «Prompts de imágenes» elige el libro y pulsa «Copiar mensaje para ChatGPT»."],
    ["gpt", "Pégalo en ChatGPT y escribe «sigue» para cada imagen. Descárgalas con el nombre que te da (portada.png, modulo_3.png…)."],
    ["app", "En la ficha del libro pulsa «Subir imágenes o zip»: la app las coloca sola. Guarda los originales para la maquetación."]] },
  { estado: "Maquetando", titulo: "Maquetar el PDF", pasos: [
    ["app", "En la ficha pulsa «🎨 Maquetación»: elige la actual u otra opción (puedes pedir antes muestras) y escribe tus indicaciones. Luego «Guardar y copiar el encargo de maquetación»."],
    ["claude", "Pégalo en el hilo del libro y adjunta el zip con las imágenes originales. Claude te devuelve el PDF de lectura (lo sube a Drive) y el de imprenta."],
    ["app", "Pega el enlace del PDF de lectura con «Ya tengo el PDF: pegar el enlace». El libro pasa solo a «Revisión». Si cambias la maquetación de un libro terminado, vuelve a «Maquetando» hasta que pegues el PDF nuevo, y luego toca repetir la revisión final."]] },
  { estado: "Revisión", titulo: "Revisar", pasos: [
    ["app", "Pulsa «🔍 Revisión final» y copia el encargo."],
    ["claude", "Pégalo en el hilo del libro con el PDF adjunto: Claude lo revisa entero (ortografía, gramática, formato, espacios, colores, estilos, imágenes, requisitos de KDP)."],
    ["app", "Pega su respuesta. Si hay fallos, copia el encargo de corrección, pega los textos corregidos y el enlace del PDF nuevo, y repite. Sin fallos: «Darlo por terminado»."]] },
  { estado: "Terminado", titulo: "Publicar", pasos: [
    ["app", "«🛒 Ficha de venta» del libro: copia el encargo, pega la respuesta de Claude y copia cada campo en Amazon KDP."],
    ["claude", "En el hilo del libro, pide los archivos de imprenta si aún no los tienes."],
    ["app", "Cuando esté publicado, pulsa «Poner a la venta»."]] }
];
const pasosHTML = pasos => `<ol class="pasos-guia">${pasos.map(([d, t]) => `<li>${donde(d)}<span>${esc(t)}</span></li>`).join("")}</ol>`;
VISTAS.guia = () => `<div class="cabecera"><div><p class="eyebrow">Escritorio</p><h2>Cómo se trabaja</h2></div></div>
  <p class="muted">La app es tu mesa de trabajo: organiza, guarda y te enseña el libro. Claude escribe, corrige y maqueta. ChatGPT hace las imágenes.</p>
  <section class="tres-donde">
    <div class="d-app">${ico("catalogo")}<b>En la app</b><p>Crear libros, copiar encargos, guardar textos e imágenes, ver el avance y leer el libro.</p></div>
    <div class="d-claude">${ico("texto")}<b>En Claude</b><p>Un hilo por libro: escribir y corregir las piezas, maquetar el PDF y preparar la publicación. Otro hilo, «Mejorar la app», para cambios en la app.</p></div>
    <div class="d-gpt">${ico("imagenes")}<b>En ChatGPT</b><p>Generar las ilustraciones con el mensaje que te prepara la app.</p></div>
  </section>
  <h3 class="guia-tit">El camino de un libro</h3>
  <div class="etapas">${ETAPAS.map((e, i) => `<section class="etapa"><div class="etapa-num">${i + 1}</div><div><p class="eyebrow">${esc(e.estado)}</p><h4>${esc(e.titulo)}</h4>${pasosHTML(e.pasos)}</div></section>`).join("")}</div>
  <section class="panel reglas"><h3>Nuestra forma de escribir</h3><p class="muted">Va dentro de todos los encargos que copias para Claude, así que no tienes que repetirlo.</p><ul>${PREMISAS.todos.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
    <p><b>En cuentos y novelas juveniles:</b></p><ul>${PREMISAS.ficcion.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
    <p><b>En manuales, guías y libros para profesionales o familias:</b></p><ul>${PREMISAS.tecnico.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
    <p><b>Al maquetar (va en el encargo de maquetación):</b></p><ul>${PREMISAS.diseno.map(p => `<li>${esc(p)}</li>`).join("")}</ul></section>
  <section class="panel reglas"><h3>Reglas de oro</h3><ul>
    <li><b>Los textos se guardan siempre desde la app</b>, pegándolos en su pieza. No los escribas a mano en la Sheet.</li>
    <li><b>Un hilo de Claude por libro.</b> Así Claude recuerda todo lo que habéis decidido de ese libro.</li>
    <li><b>Sigue la guía paso a paso</b> de cada libro: está arriba en su ficha, te dice qué toca y cada paso se marca solo al hacerlo.</li>
    <li><b>El estado avanza solo.</b> Solo «Terminado» y «A la venta» los marcas tú.</li>
    <li><b>Si la app te avisa de una versión nueva</b>, pulsa «Actualizar ahora» antes de seguir.</li>
    <li><b>Para algo que la app no hace</b> (una pantalla nueva, un error), pídelo en el hilo «Mejorar la app».</li></ul></section>`;
VISTAS.guia_on = () => {};
// ---------- Guía paso a paso del libro (como el tutorial de Entorno Seguro) ----------
// Una barra fija arriba de la ficha con el paso que toca, su explicación y botones que hacen la acción.
// Cada paso se marca solo cuando la app lo comprueba con los datos del libro. Se puede saltar, pausar y retomar.
const guiaDe = l => { try { return JSON.parse((l && l.guia) || "{}") || {}; } catch { return {}; } };
const guiaActiva = l => { const g = guiaDe(l); return g.estado ? g.estado === "activo" : !MANUALES.includes(l.estado); };
async function guardarGuia(l, cambios) { const la = DB.libros.find(x => x.id === l.id) || l; await guardar("libros", { ...la, guia: JSON.stringify({ ...guiaDe(la), ...cambios }) }, true); }
let GUIA_UI = { ver: null, lista: false };
// Orden en que conviene escribir: primero el contenido (prólogo, capítulos, anexos…) y al final lo que lo resume
// (portada, contraportada, índice, copyright, perfil), que necesita el libro entero.
const AL_FINAL = /^(Portada|Contraportada|Página de copyright|Índice|Perfil)/;
// ---------- Estado claro de cada pieza (lo que ve el autor) ----------
// libro = dada por buena (hecha) y sin avisos · revisar = tiene texto pero falta su visto bueno (o tiene avisos) · pendiente = sin texto
function estadoClaro(l, x) {
  const p = progreso(l), tx = textoPieza(l, x), av = tx ? revisarPieza(l, x, tx.contenido) : [], hecha = p.de(x) === "hecho";
  // Marcada como hecha pero sin texto guardado en la app (y sin PDF que la contenga): no hay nada que leer, sigue pendiente
  if (hecha && !tx && !driveId(l.pdf) && x !== "Portada") return { k: "pendiente", ico: "⏳", txt: "Pendiente: el texto no está guardado en la app", av };
  if (hecha && !av.length) return { k: "libro", ico: "✅", txt: "En el libro" + (tx && tx.fecha ? " desde el " + fechaCorta(tx.fecha) : ""), av };
  if (av.length) return { k: "arreglar", ico: "🔧", txt: "Hay que arreglarla", av };
  if (tx || hecha) return { k: "leer", ico: "👀", txt: "Escrita y sin fallos: solo falta que la leas", av };
  return { k: "pendiente", ico: "⏳", txt: "Pendiente de escribir", av };
}
const piezasTexto = l => progreso(l).piezas.filter(x => !/^Prompts de imágenes/.test(x));
function resumenPiezas(l) { const r = { libro: [], leer: [], arreglar: [], pendiente: [] }; piezasTexto(l).forEach(x => r[estadoClaro(l, x).k].push(x)); return r; }
// Lo siguiente que toca: primero lo escrito que falta revisar (en el orden del libro), luego lo pendiente (contenido antes que preliminares)
function siguientePieza(l, salvo) {
  const r = resumenPiezas(l), arr = r.arreglar.filter(x => x !== salvo), rev = r.leer.filter(x => x !== salvo), pen = ordenEscritura(l).filter(x => r.pendiente.includes(x) && x !== salvo);
  if (arr.length) return { pieza: arr[0], k: "arreglar", que: "Tiene fallos: " + estadoClaro(l, arr[0]).av.join(" · ") + ". Ábrela y copia el encargo para arreglarla." };
  if (rev.length) return { pieza: rev[0], k: "leer", que: "Está escrita y sin fallos: léela y, si te gusta, pulsa «✅ Al libro»." };
  if (pen.length) return { pieza: pen[0], k: "pendiente", que: "Copia el encargo, pégalo en el hilo del libro en Claude y pega aquí el texto que te dé." };
  return null;
}
function ordenEscritura(l, desde) {
  const p = progreso(l), textos = p.piezas.filter(x => !/^Prompts de imágenes/.test(x) && p.de(x) !== "hecho");
  let lista = [...textos.filter(x => !AL_FINAL.test(x)), ...textos.filter(x => AL_FINAL.test(x))];
  if (desde) { const todas = p.piezas.filter(x => !AL_FINAL.test(x)).concat(p.piezas.filter(x => AL_FINAL.test(x))), i = todas.indexOf(desde);
    lista = lista.filter(x => x !== desde).sort((a, b) => ((todas.indexOf(a) - i + todas.length) % todas.length) - ((todas.indexOf(b) - i + todas.length) % todas.length)); }
  return lista;
}
function pasosGuia(l) {
  const p = progreso(l), si = situacion(l), g = guiaDe(l), k = ESTADOS.indexOf(si.estado), pasado = e => k > ESTADOS.indexOf(e);
  // Mismo criterio que el panel «El libro, pieza a pieza»: una pieza está hecha cuando está en el libro (sin avisos)
  const textos = piezasTexto(l), hechas = resumenPiezas(l).libro.length, sgP = siguientePieza(l), sig = sgP && sgP.pieza;
  const pasos = [];
  if (l.borrador) {
    pasos.push({ id: "analizar", t: "Analiza tu borrador con Claude", d: "Copia el encargo y pégalo en el hilo de este libro en Claude (si no lo tienes, ábrelo nuevo). Claude te dirá qué conservar, qué falta, el índice completo y te dará un «criterio propio» con tu voz.", ok: !!g.analizar || !!String(l.criterio || "").trim(), acc: [["copiar-analisis", "Copiar encargo «Analizar mi borrador»"], ["claude", "Abrir Claude"]], manual: "Ya lo he pegado en Claude" });
    pasos.push({ id: "criterio", t: "Guarda el criterio de tu libro", d: "Copia de la respuesta de Claude el «criterio propio» y pégalo aquí. A partir de ahora irá dentro de todos los encargos, para que lo nuevo suene como tú.", ok: !!String(l.criterio || "").trim(), campo: "criterio" });
    pasos.push({ id: "piezas", t: "Ajusta las piezas al índice", d: "Compara la lista de piezas (más abajo) con el índice que te propuso Claude. Si falta alguna, añádela con «+ Añadir pieza»; si sobra, ábrela y pulsa «Quitar pieza».", ok: !!g.piezas, acc: [["ver-piezas", "Ver la lista de piezas"]], manual: "Las piezas ya están bien" });
  } else {
    pasos.push({ id: "hilo", t: "Abre un hilo de Claude para este libro", d: "Todo lo que escribas de este libro irá a ese hilo, así Claude recuerda lo que vais decidiendo. Ponle el título del libro.", ok: !!g.hilo || p.piezas.some(x => p.de(x) !== "pendiente"), acc: [["guardar-hilo", "🔗 Pegar el enlace del hilo"], ["claude", "Abrir Claude para crearlo"]], manual: "Ya tengo el hilo" });
  }
  pasos.push({ id: "titulo", t: "Elige el título y el lema", d: "Abre la Portada, copia su encargo y pídele a Claude propuestas. Escribe las elegidas en el paso 4 de la Portada: pasan a todo el libro.", ok: (!l.titulo_auto && !!String(l.lema || "").trim()) || p.de("Portada") === "hecho", acc: [["pz:Portada", "Abrir «Portada»"]] });
  if (ideasDe(l).some(i => !i.integrada)) pasos.push({ id: "ideas", t: "Encaja la idea nueva en el libro", d: "Copia el encargo «Reorganizar el libro» y pégalo en el hilo del libro. Cuando lo tengas reorganizado, pulsa «Ya está reorganizado» en la ficha.", ok: false, acc: [["reorg", "Copiar encargo"]] });
  pasos.push({ id: "escribir", t: `Escribe las piezas · ${hechas} de ${textos.length} en el libro`, d: sig ? `Ahora toca «${sig}»: ${sgP.que}` : "Todas las piezas de texto están en el libro.", ok: !sig, acc: sig ? [["pz:" + sig, `${sgP.k === "arreglar" ? "Arreglar" : sgP.k === "leer" ? "Leer" : "Escribir"} «${sig}»`]] : [] });
  pasos.push({ id: "ilustrar", t: "Ilustra el libro con ChatGPT", d: "En «Prompts de imágenes» copia el mensaje para ChatGPT, pégalo allí y escribe «sigue» para cada imagen. Descarga las imágenes (o un zip) y súbelas aquí: la app las coloca solas por su nombre.", ok: !!g.ilustrar || pasado("Ilustrando"), acc: [["imagenes", "Ir a Prompts de imágenes"], ["subir", "Subir imágenes o zip"], ["orden-img", "Revisar qué imagen va en cada sitio"]], manual: "Ya están todas las imágenes" });
  pasos.push({ id: "maquetar", t: "Maqueta el PDF con Claude", d: "Copia el encargo de maquetación y pégalo en el hilo del libro (adjunta el zip con las imágenes originales). Claude te devuelve el enlace de Drive del PDF de lectura: pégalo aquí.", ok: !!driveId(l.pdf) && !maquetaPendiente(l), acc: [["maqueta", "🎨 Elegir maquetación y copiar el encargo"], ["pedir-pdf", "Ya tengo el PDF: pegar el enlace"]], campo: "pdf" });
  pasos.push({ id: "revisar", t: revisadoOk(l) ? "Dalo por terminado" : "Revisión final del PDF", d: revisadoOk(l) ? "La revisión final del PDF ha salido sin fallos. Pulsa «Darlo por terminado» y pasarás a publicarlo." : "Pulsa «🔍 Revisión final»: copias el encargo, lo pegas en el hilo del libro con el PDF adjunto y pegas en la app lo que te diga Claude. Si hay fallos, la app te da el encargo para corregirlos; cuando salga sin fallos, dalo por terminado.", ok: MANUALES.includes(l.estado) && (revisadoOk(l) || (!revisionDe(l).pdf && !l.pdf_fecha)), acc: revisadoOk(l) ? [["estado:Terminado", "✅ Darlo por terminado"], ["revfinal", "Ver la revisión"]] : [["revfinal", "🔍 Revisión final"], ["leer", "Leer el PDF"]] });
  pasos.push({ id: "publicar", t: "Publícalo", d: "Prepara la ficha de venta (descripción, palabras clave, categorías, precio) con «🛒 Ficha de venta», cópiala en KDP y sube allí el PDF de imprenta. Cuando esté publicado, ponlo a la venta.", ok: l.estado === "A la venta", acc: faltaVenta(l).length ? [["venta", "🛒 Ficha de venta"]] : [["venta", "🛒 Ficha de venta ✓"], ["estado:A la venta", "Ya está publicado: poner a la venta"]] });
  return pasos;
}
// EL siguiente paso del libro, el mismo en la ficha, la guía e Inicio
function pasoSiguiente(l) { const { pasos, auto } = guiaActual(l); return auto >= 0 ? pasos[auto] : null; }
function guiaActual(l) {
  const pasos = pasosGuia(l), g = guiaDe(l); let salt = g.saltados || [];
  let auto = pasos.findIndex(x => !x.ok && !salt.includes(x.id));
  if (auto < 0 && pasos.some(x => !x.ok)) { salt = []; auto = pasos.findIndex(x => !x.ok); }
  const k = GUIA_UI.ver != null && pasos[GUIA_UI.ver] ? GUIA_UI.ver : auto;
  return { pasos, salt, auto, k, hechos: pasos.filter(x => x.ok).length };
}
function guiaHTML(l) {
  if (!guiaActiva(l)) {
    const g = guiaDe(l);
    return `<section class="guia-oferta">${ico("guia")}<div><b>Guía paso a paso${g.estado === "pausado" ? " · en pausa" : ""}</b><small>Te lleva por todo el libro en orden y marca cada paso solo cuando está hecho.</small></div><button class="b peq" id="guiaSi">${g.estado === "pausado" ? "Retomar la guía" : "Empezar la guía"}</button></section>`;
  }
  const { pasos, salt, auto, k, hechos } = guiaActual(l);
  if (auto < 0) return `<section class="guia-barra" id="guiaBarra"><div class="guia-cab">🎉 <span>¡Libro completado! ${pasos.length} de ${pasos.length} pasos</span><button class="b peq" id="guiaFin">Cerrar la guía</button></div></section>`;
  const x = pasos[k];
  const acc = (x.acc || []).map(([c, t], j) => `<button class="b${j || x.ok ? " b2" : ""} peq" data-guia="${esc(c)}">${esc(t)}</button>`).join("");
  const campo = x.campo === "criterio" ? `<textarea id="guiaCampo" class="guia-campo" placeholder="Pega aquí el criterio propio que te ha dado Claude">${esc(l.criterio || "")}</textarea><button class="b peq" data-guia="guardar-criterio">Guardar el criterio</button>`
    : x.campo === "pdf" ? `<input id="guiaCampo" class="guia-campo" placeholder="Pega aquí el enlace de Drive del PDF de lectura" value="${esc(l.pdf || "")}"><button class="b peq" data-guia="guardar-pdf">Guardar el enlace</button>` : "";
  return `<section class="guia-barra" id="guiaBarra">
    <div class="guia-cab">🧭 <span>Paso ${k + 1} de ${pasos.length} · ${hechos} hecho${hechos === 1 ? "" : "s"}</span>
      <button class="link" id="guiaLista">${GUIA_UI.lista ? "Ocultar los pasos" : "Ver todos los pasos"}</button><button class="link" id="guiaPausa">Pausar</button></div>
    <div class="guia-prog"><i style="width:${Math.round(hechos * 100 / pasos.length)}%"></i></div>
    <div class="guia-paso"><b>${x.ok ? "✓ " : ""}${esc(x.t)}${x.ok ? ' <span class="guia-ok">hecho</span>' : salt.includes(x.id) && k !== auto ? ' <span class="guia-est">↷ dejado para después</span>' : ""}</b><p>${esc(x.d)}</p></div>
    ${campo ? `<div class="guia-form">${campo}</div>` : ""}
    <div class="guia-acc">${acc}${x.manual && !x.ok ? `<button class="b b2 peq" data-guia="hecho">✓ ${esc(x.manual)}</button>` : ""}
      ${k !== auto ? `<button class="b peq" data-guia="volver">↩ Volver al paso actual</button>` : !x.ok ? `<button class="link" data-guia="despues">Dejar para después →</button>` : ""}</div>
    ${GUIA_UI.lista ? `<ol class="guia-lista">${pasos.map((y, j) => `<li class="${y.ok ? "hecho" : ""}${j === k ? " on" : ""}"><button class="link" data-guia-ver="${j}">${y.ok ? "✓" : salt.includes(y.id) ? "↷" : "○"} ${esc(y.t)}${j === auto && j !== k ? " <small>← paso actual</small>" : ""}</button></li>`).join("")}</ol>` : ""}
  </section>`;
}
function guiaEventos(l) {
  const si = $("#guiaSi"); if (si) si.onclick = async () => { await guardarGuia(l, { estado: "activo" }); GUIA_UI = { ver: null, lista: false }; render(); };
  const fin = $("#guiaFin"); if (fin) fin.onclick = async () => { await guardarGuia(l, { estado: "completado" }); render(); };
  const b = $("#guiaBarra"); if (!b) { const pl = $("#guiaPill"); if (pl) pl.remove(); return; }
  $("#guiaPausa") && ($("#guiaPausa").onclick = async () => { await guardarGuia(l, { estado: "pausado" }); toast("Guía en pausa. La retomas desde la ficha del libro."); render(); });
  $("#guiaLista") && ($("#guiaLista").onclick = () => { GUIA_UI.lista = !GUIA_UI.lista; render(); });
  b.querySelectorAll("[data-guia-ver]").forEach(x => x.onclick = () => { const j = Number(x.dataset.guiaVer); GUIA_UI.ver = j === guiaActual(l).auto ? null : j; render(); });
  b.querySelectorAll("[data-guia]").forEach(x => x.onclick = () => guiaAccion(l, x.dataset.guia));
  let pill = $("#guiaPill");
  if (!pill) { pill = document.createElement("button"); pill.id = "guiaPill"; pill.className = "guia-pill"; pill.hidden = true; document.body.appendChild(pill); pill.onclick = () => scrollTo({ top: 0, behavior: "smooth" }); }
  const { pasos, k } = guiaActual(l); pill.textContent = `🧭 Paso ${k + 1} de ${pasos.length}`;
  new IntersectionObserver(en => { pill.hidden = !document.body.contains(b) || en[0].isIntersecting; }).observe(b);
}
async function guiaAccion(l, c) {
  const la = DB.libros.find(x => x.id === l.id) || l, { pasos, k } = guiaActual(la), paso = pasos[k];
  if (c === "claude") return open(hiloDe(la) || "https://claude.ai/new", "_blank", "noopener");
  if (c === "hilo") { if (hiloDe(la)) return open(hiloDe(la), "_blank"); if (await pedirHilo(la)) render(); return; }
  if (c === "guardar-hilo") { if (await pedirHilo(la)) render(); return; }
  if (c === "copiar-analisis") { return copiarEncargo(la, encargoAnalizarBorrador(la), "Encargo copiado: pégalo en el hilo de este libro en Claude"); }
  if (c === "copiar-maq") { return copiarEncargo(la, encargoMaquetacion(la), "Encargo copiado: pégalo en el hilo de este libro en Claude"); }
  if (c === "ver-piezas") { const el = $(".piezas"); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  if (c === "imagenes") { IMG = { libro: la.id }; return ir("imagenes"); }
  if (c === "subir") return $("#fileImgs").click();
  if (c === "orden-img") return ordenarImagenes(la);
  if (c === "leer") return abrirLectura(la);
  if (c === "venta") return abrirVenta(la);
  if (c === "maqueta") return abrirMaqueta(la);
  if (c === "ver-guia") { if (!guiaActiva(la)) await guardarGuia(la, { estado: "activo" }); GUIA_UI.ver = null; render(); return scrollTo({ top: 0, behavior: "smooth" }); }
  if (c === "pedir-pdf") { const v = (prompt("Pega el enlace de Drive del PDF de lectura") || "").trim(); if (!v) return; if (!driveId(v)) return toast("Ese enlace no parece de Drive. Cópialo desde «Compartir» en Drive."); await guardar("libros", conPdf(la, v)); toast("Enlace del PDF guardado"); return render(); }
  if (c === "reorg") { return copiarEncargo(la, encargoReorganizar(la), "Encargo copiado: pégalo en el hilo de este libro"); }
  if (c === "revfinal") return abrirRevisionFinal(la);
  if (c.startsWith("pz:")) return abrirPieza(la, c.slice(3));
  if (c.startsWith("estado:")) { if (MANUALES.includes(c.slice(7)) && !puedeTerminar(la)) return; if (c.slice(7) === "A la venta" && !puedeVender(la)) return; await guardar("libros", { ...la, estado: c.slice(7) }); GUIA_UI.ver = null; return render(); }
  if (c === "guardar-criterio" || c === "guardar-pdf") {
    const v = $("#guiaCampo").value.trim(); if (!v) return toast("Pega primero el texto");
    if (c === "guardar-pdf" && !driveId(v)) return toast("Ese enlace no parece de Drive. Cópialo desde «Compartir» en Drive.");
    await guardar("libros", c === "guardar-pdf" ? conPdf(la, v) : { ...la, criterio: v }); toast("Guardado. ¡Paso hecho!"); GUIA_UI.ver = null; return render();
  }
  if (c === "hecho") { await guardarGuia(la, { [paso.id]: true }); GUIA_UI.ver = null; return render(); }
  if (c === "despues") { const g = guiaDe(la); await guardarGuia(la, { saltados: [...new Set([...(g.saltados || []), paso.id])] }); GUIA_UI.ver = null; return render(); }
  if (c === "volver") { GUIA_UI.ver = null; return render(); }
}
function queHacerAhora(l, si) {
  const e = ETAPAS.find(x => x.estado === (si.estado === "A la venta" ? "Terminado" : si.estado)) || ETAPAS[0];
  const sig = progreso(l).piezas.find(x => progreso(l).de(x) !== "hecho");
  const botones = {
    Idea: sig ? `<button class="b peq" data-pz="${esc(sig)}">${ico("texto")}Abrir «${esc(sig)}»</button>` : "",
    Escribiendo: sig ? `<button class="b peq" data-pz="${esc(sig)}">${ico("texto")}Abrir «${esc(sig)}»</button>` : "",
    Ilustrando: `<button class="b peq" id="irImagenes">${ico("imagenes")}Ir a Prompts de imágenes</button>`,
    Maquetando: `<button class="b peq" id="encMaq">${ico("copiar")}Copiar encargo de maquetación</button>`,
    Revisión: `<button class="b peq" data-estado="Terminado">Marcar como terminado</button>`,
    Terminado: `<button class="b peq" data-estado="A la venta">Poner a la venta</button><button class="link" data-estado="">Reabrir</button>`,
    "A la venta": `<button class="link" data-estado="Terminado">Retirar de la venta</button>`
  }[si.estado] || "";
  const pasoBorr = l.borrador && ["Idea", "Escribiendo"].includes(si.estado) ? `<div class="reorg">${ico("chispa")}<span><b>Este libro viene de tu borrador.</b> Antes de seguir, ${donde("app")} copia el encargo «Analizar mi borrador» → ${donde("claude")} pégalo en un hilo nuevo para este libro: te dirá qué conservar, qué falta y el índice completo, y te dará un criterio con tu voz.</span><p><button class="b peq" id="copiarAnalisis">${ico("copiar")}Copiar encargo «Analizar mi borrador»</button></p></div>` : "";
  return `<section class="que-ahora">${pasoBorr}<div class="que-cab"><p class="eyebrow">${ico("guia")} Qué hacer ahora · ${esc(si.estado)}</p><p class="que-lead">${esc(si.que)}</p></div>
    ${si.estado === "A la venta" ? "" : pasosHTML(e.pasos)}<p class="que-botones">${botones}<button class="link" data-ir="guia">Ver el camino completo</button></p></section>`;
}

VISTAS.inicio = () => {
  const a = DB.autores[0];
  const nombre = a ? String(a.nombre).split(" ").slice(0, 2).join(" ") : "";
  const enCurso = DB.libros.filter(l => l.estado !== "A la venta" && pasoSiguiente(l) && !(l.estado === "Terminado" && !l.pdf_fecha));
  const recientes = DB.textos.filter(t => !["portada", "imagen", "estado", "estilo"].includes(t.clase)).sort((x, y) => (y.fecha || "").localeCompare(x.fecha || "")).slice(0, 4);
  const frase = FRASES[new Date().getDate() % FRASES.length], u = ultimoLibro();
  const uQue = u ? (u.vista === "pieza" && u.pieza ? "Estabas en «" + u.pieza + "»" : u.vista === "imagenes" ? "Estabas preparando las imágenes" : pasoSiguiente(u.l) ? "Siguiente: " + pasoSiguiente(u.l).t : situacion(u.l).que) : "";
  return `${u ? `<section class="seguir"><div class="seguir-txt"><p class="eyebrow">Seguir donde lo dejaste</p><b>${esc(u.l.titulo)}</b><span>${esc(uQue)}</span></div><button class="b grande" id="seguirBtn">Seguir →</button></section>` : ""}<section class="hero">
    <div><p class="eyebrow">${a && a.foto ? `<img class="avatar-hero" src="${esc(a.foto)}" alt="">` : ""}${saludo()}${nombre ? ", " + esc(nombre) : ""}</p>
    <h1>¿Qué libro vamos a crear hoy?</h1><p class="hero-sub">${frase}</p>
    <p class="hero-botones"><button class="b grande" id="heroIdea">${ico("chispa")}Tengo una idea</button><button class="b b2" id="heroBorr">${ico("catalogo")}Subir un borrador que ya tengo</button></p></div>
    <div class="hero-arte">${ARTE_LIBRO}</div></section>
  ${localStorage.getItem(LS + "-bienvenida") ? "" : `<section class="bienvenida">${ico("guia")}<div><b>Esta es tu mesa de trabajo.</b> La app organiza y guarda; Claude escribe y maqueta; ChatGPT ilustra. Mira en un minuto qué se hace en cada sitio.</div><button class="b peq" data-ir="guia">Ver cómo se trabaja</button><button class="link" id="cerrarBienv">Entendido</button></section>`}
  ${enCurso.length ? `<section class="hoy"><h3>Qué toca hoy</h3>${enCurso.map(l => { const si = situacion(l); return `<button class="hoy-item" data-libro="${l.id}"><span class="estado e-${esc(si.estado.replace(/\s/g, "-"))}">${esc(si.estado)}</span><b>${esc(l.titulo)}</b><small>${pasoSiguiente(l) ? "Siguiente: " + esc(pasoSiguiente(l).t) : esc(si.que)}</small></button>`; }).join("")}</section>` : ""}
  <section class="kpis">${ESTADOS.map(e => { const n = DB.libros.filter(l => (l.estado || "Idea") === e).length; return `<button class="kpi" data-est="${esc(e)}"><b>${n}</b><span>${esc(e)}</span></button>`; }).join("")}</section>
  <div class="dos">
    <section><div class="sec-tit"><h3>En marcha</h3><button class="link" data-ir="catalogo">Ver todos</button></div>
      ${enCurso.length ? `<div class="lista-libros">${enCurso.map(tarjetaLibro).join("")}</div>` : `<div class="vacio">${ico("idea")}<p>No hay libros en marcha. Pulsa <b>Tengo una idea</b> y empieza uno en un minuto.</p></div>`}</section>
    <section><div class="sec-tit"><h3>Crear por tipo</h3></div>
      <div class="tipos-mini">${Object.entries(TIPOS_LIBRO).map(([k, t]) => `<button class="tipo-mini t-${k}" data-tipo="${k}"><b>${esc(t.nombre)}</b><span>${esc(t.destinatario)}</span></button>`).join("")}</div>
      <div class="sec-tit"><h3>Últimos textos</h3><button class="link" data-ir="biblioteca">Biblioteca</button></div>
      ${recientes.length ? recientes.map(r => `<div class="reciente"><b>${esc(r.titulo)}</b><span>${esc((r.fecha || "").slice(0, 10))}</span></div>`).join("") : '<p class="muted">Aún no has guardado textos.</p>'}
    </section></div>`;
};
VISTAS.inicio_on = () => {
  $("#heroIdea").onclick = abrirIdea;
  $("#heroBorr").onclick = abrirBorrador;
  const sb = $("#seguirBtn"); if (sb) sb.onclick = () => seguirCon(ultimoLibro());
  const cb = $("#cerrarBienv"); if (cb) cb.onclick = () => { localStorage.setItem(LS + "-bienvenida", "1"); render(); };
  $("#main").querySelectorAll("[data-libro]").forEach(b => b.onclick = () => { LIBRO = b.dataset.libro; TAB = "catalogo"; render(); scrollTo(0, 0); });
  enlazarTarjetas();
  $("#main").querySelectorAll("[data-ir]").forEach(b => b.onclick = () => ir(b.dataset.ir));
  $("#main").querySelectorAll("[data-est]").forEach(b => b.onclick = () => { FILTRO_EST = b.dataset.est; FILTRO_CAT = ""; ir("catalogo"); });
  $("#main").querySelectorAll("[data-tipo]").forEach(b => b.onclick = () => abrirIdea(b.dataset.tipo));
};

// ---------- «Tengo una idea» ----------
function abrirIdea(tipoIni) {
  let tipo = typeof tipoIni === "string" ? tipoIni : "cuento";
  const m = $("#modal");
  m.innerHTML = `<div class="modal-caja"><button class="cerrar" aria-label="Cerrar">×</button>
    <p class="eyebrow">${ico("chispa")} Nueva idea</p><h2>Cuéntame tu idea</h2>
    <form id="fIdea">
      <textarea name="sinopsis" class="idea-txt" placeholder="Por ejemplo: un manual para monitores de campamento con casos reales de convivencia…" required></textarea>
      <p class="paso">¿Qué tipo de libro será?</p>
      <div class="tipos">${Object.entries(TIPOS_LIBRO).map(([k, t]) => `<button type="button" class="tipo t-${k}${k === tipo ? " on" : ""}" data-t="${k}"><b>${esc(t.nombre)}</b><span>${esc(t.destinatario)}</span><small>${esc(FORMATOS[t.formato])}</small></button>`).join("")}</div>
      <p class="propuesta" id="propuesta" hidden></p>
      <div class="row">${campo("titulo", "Título provisional (opcional)", "")}${campo("destinatario", "¿Para quién?", TIPOS_LIBRO[tipo].destinatario)}${selector("tono", "Tono", Object.entries(TONOS).map(([k, v]) => [k, v.split(":")[0]]), TIPOS_LIBRO[tipo].tono)}</div>
      <button class="b grande">${ico("chispa")}Convertir en libro</button>
    </form></div>`;
  m.classList.add("abierto");
  const cerrar = () => m.classList.remove("abierto");
  m.querySelector(".cerrar").onclick = cerrar;
  m.onclick = e => { if (e.target === m) cerrar(); };
  m.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
    elegidoAMano = true; ponerTipo(b.dataset.t);
  });
  let elegidoAMano = typeof tipoIni === "string";
  function ponerTipo(k) {
    tipo = k; m.querySelectorAll("[data-t]").forEach(x => x.classList.toggle("on", x.dataset.t === k));
    m.querySelector("[name=destinatario]").value = TIPOS_LIBRO[k].destinatario; m.querySelector("[name=tono]").value = TIPOS_LIBRO[k].tono || "cercano"; sugerir();
  }
  const proponer = () => {
    const pr = proponerTipo(m.querySelector("textarea").value), box = $("#propuesta");
    if (!pr) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = `${ico("chispa")}<span>Te propongo <b>${esc(TIPOS_LIBRO[pr.tipo].nombre)}</b>, porque ${esc(pr.motivo)}.</span>${pr.tipo !== tipo ? `<button type="button" class="link" id="usarProp">Usar este tipo</button>` : `<span class="ok">✓ Seleccionado</span>`}`;
    const u = $("#usarProp"); if (u) u.onclick = () => { ponerTipo(pr.tipo); proponer(); };
    if (!elegidoAMano && pr.tipo !== tipo) { ponerTipo(pr.tipo); proponer(); }
  };
  const sugerir = () => { const v = m.querySelector("textarea").value; m.querySelector("[name=titulo]").placeholder = v.trim() ? "Si lo dejas vacío: " + tituloDesdeIdea(v, tipo) : "Si lo dejas vacío, lo saco de la idea"; };
  let tProp; m.querySelector("textarea").addEventListener("input", () => { sugerir(); clearTimeout(tProp); tProp = setTimeout(proponer, 500); }); sugerir();
  setTimeout(() => m.querySelector("textarea").focus(), 50);
  $("#fIdea").onsubmit = async e => {
    e.preventDefault();
    const f = leer(e.target), t = TIPOS_LIBRO[tipo];
    const auto = !f.titulo.trim();
    const titulo = auto ? tituloDesdeIdea(f.sinopsis, tipo) : f.titulo.trim();
    const l = { id: uid("l"), titulo, titulo_auto: auto ? "1" : "", tipo, estado: "Idea", destinatario: f.destinatario, formato: t.formato, estilo: t.estilo, capitulos: t.capitulos, autor: (DB.autores[0] || {}).id || "", sinopsis: f.sinopsis, tono: f.tono, lema: "", normativa: "", edicion: "", saga: "", piezas_estado: "" };
    cerrar(); await guardar("libros", l); abrirLibro(l.id);
  };
}

// ---------- Mis libros (catálogo) ----------
VISTAS.catalogo = () => {
  if (LIBRO) return vistaLibro(DB.libros.find(x => x.id === LIBRO));
  if (editando.libros) return formLibro(editando.libros);
  const lista = DB.libros.filter(x => (!FILTRO_CAT || x.tipo === FILTRO_CAT) && (!FILTRO_EST || (x.estado || "Idea") === FILTRO_EST));
  return `<div class="cabecera"><div><p class="eyebrow">Catálogo</p><h2>Mis libros</h2></div>
    <button class="b" id="nuevo">${ico("mas")}Nuevo libro</button></div>
  <div class="filtros"><div class="chips"><span class="chip${!FILTRO_CAT ? " on" : ""}" data-ft="">Todos</span>${Object.entries(TIPOS_LIBRO).map(([k, x]) => `<span class="chip${FILTRO_CAT === k ? " on" : ""}" data-ft="${k}">${x.nombre} · ${DB.libros.filter(b => b.tipo === k).length}</span>`).join("")}</div>
    <select id="fest"><option value="">Cualquier estado</option>${ESTADOS.map(e => `<option${FILTRO_EST === e ? " selected" : ""}>${e}</option>`).join("")}</select></div>
  ${lista.length ? `<div class="estanteria">${lista.map(tarjetaLibro).join("")}</div>` : `<div class="vacio">${ico("catalogo")}<p>No hay libros con este filtro.</p></div>`}`;
};
VISTAS.catalogo_on = () => {
  if (LIBRO) return libroEventos();
  if (editando.libros) return formLibroEventos();
  $("#nuevo").onclick = abrirIdea;
  $("#fest").onchange = e => { FILTRO_EST = e.target.value; render(); };
  $("#main").querySelectorAll("[data-ft]").forEach(c => c.onclick = () => { FILTRO_CAT = c.dataset.ft; render(); });
  enlazarTarjetas();
};

function formLibro(l) {
  const t = TIPOS_LIBRO[l.tipo || "cuento"];
  return `<button class="link" id="volver">${ico("volver")}Volver al libro</button>
  <div class="cabecera"><div><p class="eyebrow">Editar</p><h2>${esc(l.titulo || "Libro")}</h2></div></div>
  <form id="f" class="panel">
    <div class="row">${campo("titulo", "Título", l.titulo)}${selector("tipo", "Tipo de libro", tipoOpts(), l.tipo || "cuento")}</div>
    <div class="row">${campo("destinatario", "Destinatario", l.destinatario || t.destinatario)}${selector("formato", "Formato de página", Object.entries(FORMATOS), l.formato || t.formato)}${selector("estilo", "Estilo de página", [["infantil", "Infantil ilustrado"], ["lectura", "Lectura"], ["tecnico", "Técnico"]], l.estilo || t.estilo)}${selector("tono", "Tono", Object.entries(TONOS).map(([k, v]) => [k, v.split(":")[0]]), l.tono || t.tono || "cercano")}</div>
    <div class="row">${campo("capitulos", "Capítulos o módulos", l.capitulos || t.capitulos, "number")}${selector("saga", "Saga (cuentos)", [["", "—"], ...sagaOpts()], l.saga)}${selector("autor", "Autor", [["", "—"], ...DB.autores.map(a => [a.id, a.nombre])], l.autor || (DB.autores[0] || {}).id)}</div>
    <div class="row">${campo("lema", "Subtítulo o lema", l.lema)}${campo("edicion", "Edición (familiar, comercial, versión…)", l.edicion)}</div>
    ${campo("sinopsis", "Sinopsis o idea", l.sinopsis, "area")}
    ${campo("criterio", "Criterio propio de este libro (opcional): estructura de cada capítulo, secciones fijas, personajes, lo que lo hace distinto. Se añade a todos los encargos", l.criterio, "area")}
    ${campo("normativa", "Normativa de referencia (manuales): una por línea, con enlace", l.normativa, "area")}
    ${campo("pdf", "Enlace al PDF en Google Drive (para el modo lectura)", l.pdf)}
    ${campo("hilo", "Enlace del hilo de Claude de este libro (https://claude.ai/…): los encargos lo abren solos", l.hilo || "")}
    <p class="nota" id="cierre"><b>Criterio editorial:</b> ${esc(t.cierre)}</p>
    <button class="b">Guardar cambios</button> <button type="button" class="b b2" id="cancel">Cancelar</button>
  </form>`;
}
function formLibroEventos() {
  const l = editando.libros;
  const volver = () => { editando = {}; abrirLibro(l.id); };
  $("#volver").onclick = volver; $("#cancel").onclick = volver;
  $("[name=tipo]").onchange = e => { const t = TIPOS_LIBRO[e.target.value]; const f = $("#f");
    f.destinatario.value = t.destinatario; f.formato.value = t.formato; f.estilo.value = t.estilo; f.capitulos.value = t.capitulos;
    $("#cierre").innerHTML = "<b>Criterio editorial:</b> " + esc(t.cierre); };
  $("#f").onsubmit = async e => { e.preventDefault(); const f = leer(e.target); await guardar("libros", { ...conPdf(l, f.pdf), ...f, capitulos: Number(f.capitulos) || "", titulo_auto: f.titulo === l.titulo ? (l.titulo_auto || "") : "" }); volver(); };
}

// ---------- Ficha del libro ----------
function vistaLibro(l) {
  if (!l) { LIBRO = null; return VISTAS.catalogo(); }
  const t = TIPOS_LIBRO[l.tipo] || TIPOS_LIBRO.cuento, p = progreso(l);
  const autor = DB.autores.find(a => a.id === l.autor);
  const prots = DB.ninos.filter(n => l.saga && n.saga === l.saga);
  const siguientes = p.piezas.filter(x => p.de(x) !== "hecho").slice(0, 3);
  const guiada = guiaActiva(l);
  return `<button class="link" id="volver">${ico("volver")}Mis libros</button>
  <section class="ficha">${portada(l, true)}
    <div class="ficha-datos"><p class="eyebrow">${esc(t.nombre)}${l.edicion ? " · " + esc(l.edicion) : ""}</p>
      <h2>${esc(l.titulo)}</h2>${l.lema ? `<p class="lema">${esc(l.lema)}</p>` : ""}
      ${l.titulo_auto ? `<p class="aviso-titulo">Título provisional sacado de tu idea. <button class="link" id="proponerTit">${ico("chispa")}Proponer títulos con Claude</button></p>` : ""}
      ${(() => { const si = situacion(l), k = ESTADOS.indexOf(si.estado); return `<div class="camino">${ESTADOS.map((e, j) => `<span class="${j < k ? "hecho" : j === k ? "on" : ""}">${j < k ? "✓ " : ""}${esc(e)}</span>`).join("")}</div>
`; })()}
      ${reedicionDe(l) ? `<p class="re-pend">↻ Reedición «${esc(reedicionDe(l).nueva)}» en marcha: pega en el hilo del libro el encargo de maquetación y, cuando tengas el PDF nuevo, guarda su enlace.</p>` : ""}${edicionesDe(l).length ? `<p class="re-hist">Ediciones anteriores: ${edicionesDe(l).map(e => driveId(e.pdf) ? `<a href="https://drive.google.com/file/d/${driveId(e.pdf)}/view" target="_blank" rel="noopener">${esc(e.edicion || "primera")}</a>` : esc(e.edicion || "primera")).join(" · ")}</p>` : ""}
    </div></section>
  ${guiaActiva(l) ? guiaHTML(l) : `<section class="sig-arriba">${tarjetaSiguiente(l)}<p class="sig-guia"><button class="link" id="guiaSi">🧭 Ver la guía paso a paso</button></p></section>`}
  ${avisoReedicion(l)}
  <p class="acciones">
        <button class="b grande" id="leer">${ico("catalogo")}${driveId(l.pdf) ? "Leer" : "Ver el libro"}</button>
        <button class="b b2" data-sig="hilo" title="Enlace del hilo de Claude de este libro: los encargos lo abrirán solos">🔗 ${hiloDe(l) ? "Hilo de Claude ✓" : "Hilo de Claude"}</button>
        <button class="b b2" id="subirImgs">${ico("imagenes")}Imágenes</button>${piezasDeLibro(l).some(p => p !== "Portada" && imagenPieza(l, p)) ? `<button class="b b2" id="ordenImgs">${ico("imagenes")}Revisar imágenes</button>` : ""}<input type="file" id="fileImgs" accept="image/*,.zip,application/zip" multiple hidden>
        <button class="b b2" data-sig="maqueta" title="Elegir el diseño de la maquetación, o volver a un PDF anterior">🎨 Maquetación</button>
        ${driveId(l.pdf) ? `<button class="b b2" id="revFinal" title="Revisión exhaustiva del PDF final con Claude antes de publicar">🔍 Revisión final${revisadoOk(l) ? " ✓" : ""}</button>` : ""}
        <button class="b b2" id="venta" title="Descripción, palabras clave, categorías y precio para Amazon KDP">🛒 Ficha de venta${faltaVenta(l).length ? "" : " ✓"}</button>
        <button class="b b2" id="editar">Editar datos</button>${puedeReeditar(l) ? `<button class="b b2" data-reeditar="1" title="Crear una nueva edición tras cambiar textos o imágenes">↻ Reeditar</button>` : ""}</p>

  <section class="panel estado-libro" id="estadoLibro">${(() => { const r = resumenPiezas(l), sg = siguientePieza(l); return `<div class="sec-tit"><h3>El libro, pieza a pieza</h3><span class="muted">${p.pct}% en el libro</span></div>${barra(p.pct)}
    <div class="el-resumen"><span class="el-chip libro">✅ ${r.libro.length} en el libro</span><span class="el-chip arreglar">🔧 ${r.arreglar.length} hay que arreglar</span><span class="el-chip leer">👀 ${r.leer.length} solo leer</span><span class="el-chip pendiente">⏳ ${r.pendiente.length} pendientes de escribir</span></div>
`; })()}

    ${(() => { const ic = incompletasDe(l); return ic.length ? `<details class="completar"><summary>✍️ Atajo: completar varias piezas de golpe (${ic.length}) <span class="muted">· opcional</span></summary>
      <ul>${ic.slice(0, 12).map(r => `<li><button class="link" data-pz="${esc(r.x)}">${esc(r.x)}</button>: ${esc(r.por)}</li>`).join("")}${ic.length > 12 ? `<li>y ${ic.length - 12} más</li>` : ""}</ul>
      <p class="pe-ayuda">${donde("app")} copia el encargo → ${donde("claude")} pégalo en el hilo del libro (te las da de 2 en 2; escribe «sigue») → ${donde("app")} pega aquí la respuesta y cada texto va solo a su pieza.</p>
      <p><button class="b peq" id="copiarCompletar">${ico("copiar")}Copiar encargo para completarlas</button> <button class="b b2 peq" id="pegarCompletadas">Pegar lo que te dé Claude</button></p></details>` : ""; })()}
    ${(() => { const r = resumenPiezas(l), fila = x => { const e = estadoClaro(l, x), tx = textoPieza(l, x);
        return `<li class="el-fila ${e.k}"><span class="el-ico">${e.ico}</span><button class="link el-nom" data-pz="${esc(x)}">${esc(x)}</button><span class="el-est">${esc(e.txt)}${tx ? ` · ${palabras(tx.contenido)} palabras` : ""}${e.av.length ? `<small class="el-av">⚠️ ${esc(e.av.join(" · "))}</small>` : ""}</span><button class="b ${e.k === "libro" ? "b2 " : ""}peq" data-pz="${esc(x)}">${e.k === "libro" ? "Ver o modificar" : e.k === "arreglar" ? "Arreglar" : e.k === "leer" ? "Leer" : "Escribir"}</button></li>`; };
      const grupo = (k, tit, ayuda, extra = "") => r[k].length ? `<div class="el-grupo ${k}"><p class="paso">${tit} <span class="muted">· ${ayuda}</span></p>${extra}<ul class="el-lista">${r[k].map(fila).join("")}</ul></div>` : "";
      const buenas = r.leer;
      return grupo("arreglar", "🔧 Hay que arreglarlas", "tienen fallos: abre cada una, copia el encargo para arreglarla y pega lo que te dé Claude")
        + grupo("leer", "👀 Escritas y sin fallos: solo leer", "léelas y, si te gustan, pulsa «✅ Al libro»", buenas.length > 1 ? `<p><button class="b b2 peq" id="todasBuenas">✅ Ya las he leído: pasar las ${buenas.length} al libro</button></p>` : "")
        + grupo("pendiente", "⏳ Pendientes de escribir", "abre una, copia el encargo para Claude y pega aquí lo que te dé")
        + `<details class="el-grupo libro"><summary class="paso">✅ En el libro (${r.libro.length}) <span class="muted">· pulsa una para verla o modificarla</span></summary><ul class="el-lista">${r.libro.map(fila).join("")}</ul></details>`; })()}



    <form class="anadir-pieza" id="anadirPieza"><input name="pieza" placeholder="¿Falta alguna pieza? Por ejemplo: Anexo de juegos, Epílogo…"><button class="b b2 peq">+ Añadir pieza</button></form>
  </section>
  ${(() => { const ids = ideasDe(l), pend = ids.filter(i => !i.integrada).length; return `<section class="panel idea-panel"><div class="sec-tit"><h3>La idea</h3>${ids.length ? `<span class="muted">${ids.length} idea${ids.length > 1 ? "s" : ""} añadida${ids.length > 1 ? "s" : ""}</span>` : ""}</div>
    <p>${esc(l.sinopsis || "")}</p>
    ${ids.length ? `<p class="paso">Nuevas ideas para el libro</p><ul class="ideas-nuevas">${ids.map((i, k) => `<li class="${i.integrada ? "ok" : "nueva"}"><span>${esc(i.texto)}</span><small>${esc(i.fecha)}${i.integrada ? " · ya integrada" : " · pendiente de reorganizar"}</small><button class="link" data-quitar-idea="${k}">Quitar</button></li>`).join("")}</ul>` : ""}
    <form id="fNuevaIdea" class="nueva-idea"><textarea name="texto" placeholder="¿Se te ha ocurrido algo más para este libro? Escríbelo aquí: un tema, un capítulo, un enfoque…"></textarea><button class="b b2 peq">+ Añadir idea</button></form>
    ${pend ? `<p class="muted">Pendiente de encajar en el libro: es el <b>siguiente paso</b>, más abajo.</p>` : ""}
  </section>`; })()}
  <details class="panel datos-det"><summary>Datos del libro</summary>
      <div class="datos">
        <div><span>Destinatario</span><b>${esc(l.destinatario)}</b></div>
        <div><span>Formato</span><b>${esc(FORMATOS[l.formato] || l.formato)}</b></div>
        <div><span>Estilo</span><b>${esc(({ infantil: "Infantil ilustrado", lectura: "Lectura", tecnico: "Técnico" })[l.estilo] || l.estilo || "")}</b></div>
        <div><span>Autor</span><b>${esc(autor ? autor.nombre : "Sin asignar")}</b></div>
        ${l.saga ? `<div><span>Saga</span><b>${esc(nombreSaga(l.saga))}</b></div>` : ""}
        ${prots.length ? `<div><span>Protagonistas</span><b>${prots.map(n => esc(n.nombre)).join(", ")}</b></div>` : ""}
      </div>
  </details>
  <section class="panel nota-ed"><b>Criterio editorial del tipo</b><p>${esc(t.cierre)}</p>
    ${l.criterio ? `<b>Criterio propio de este libro</b><p style="white-space:pre-line">${esc(l.criterio)}</p>` : `<p class="muted">¿Este libro tiene su propia estructura (secciones fijas, personajes…)? Añádela en «Editar datos» → «Criterio propio» y entrará en todos los encargos.</p>`}
    ${l.normativa ? `<b>Normativa de referencia</b><ul>${String(l.normativa).split("\n").filter(Boolean).map(n => `<li>${esc(n).replace(/(https?:\/\/\S+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')}</li>`).join("")}</ul>` : ""}</section>
  <p class="zona-borrar"><button class="link del" id="borrarL">Borrar este libro</button></p>
`;
}
// EL siguiente paso, arriba del todo de la ficha (si la guía está activa, lo muestra la propia guía)
function tarjetaSiguiente(l) { return (() => { const ps = pasoSiguiente(l), sg = siguientePieza(l);
      if (ps && ps.id === "ideas") return `<div class="el-siguiente idea"><div><p class="eyebrow">Siguiente paso</p><b>Encajar la idea nueva en el libro</b><span>Antes de seguir escribiendo: ${donde("app")} copia el encargo → ${donde("claude")} pégalo en el hilo del libro → cuando lo tengas reorganizado, pulsa «Ya está reorganizado». Luego la app te lleva pieza a pieza.</span></div><p><button class="b grande" id="copiarReorg">${ico("copiar")}Copiar encargo «Reorganizar el libro»</button><br><button class="link" id="marcarIntegradas">Ya está reorganizado: seguir</button></p></div>`;
      if (ps && ps.id === "escribir" && sg) return `<div class="el-siguiente"><div><p class="eyebrow">Siguiente paso</p><b>${esc(sg.pieza)}</b><span>${esc(sg.que)}</span></div><button class="b grande" data-pz="${esc(sg.pieza)}">${sg.k === "arreglar" ? "Arreglar" : sg.k === "leer" ? "Leer" : "Escribir"} «${esc(sg.pieza)}» →</button></div>`;
      if (!ps) return `<div class="el-siguiente ok"><div><p class="eyebrow">Libro completado</p><b>🎉 ${l.estado === "A la venta" ? "Publicado y a la venta" : "Todos los pasos hechos"}</b><span>${esc(situacion(l).que)}</span></div></div>`;
      const acc = ps.acc || [];
      return `<div class="el-siguiente${sg ? "" : " ok"}"><div><p class="eyebrow">Siguiente paso${sg ? "" : " · todo el texto está en el libro"}</p><b>${esc(ps.t)}</b><span>${esc(ps.d)}</span></div><p class="el-sig-acc">${acc.map(([c, t], k) => `<button class="${k ? "link" : "b grande"}" data-sig="${esc(c)}">${esc(t)}${k ? "" : " →"}</button>`).join("<br>")}${ps.manual ? `<br><button class="link" data-sig="hecho">✓ ${esc(ps.manual)}</button>` : ""}${ps.campo && !acc.length ? `<button class="b grande" data-sig="ver-guia">Rellenarlo en la guía →</button>` : ""}</p></div>`; })(); }
function libroEventos() {
  const l = DB.libros.find(x => x.id === LIBRO);
  if (GUIA_UI.libro !== l.id) GUIA_UI = { ver: null, lista: false, libro: l.id };
  guiaEventos(l);
  $("#volver").onclick = () => { LIBRO = null; render(); };
  $("#leer").onclick = () => abrirLectura(l);
  const pt = $("#proponerTit"); if (pt) pt.onclick = () => abrirPieza(l, "Portada");
  $("#subirImgs").onclick = () => $("#fileImgs").click();
  $("#venta").onclick = () => abrirVenta(l);
  const rvf = $("#revFinal"); if (rvf) rvf.onclick = () => abrirRevisionFinal(l);
  $("#main").querySelectorAll("[data-sig]").forEach(x => x.onclick = () => guiaAccion(l, x.dataset.sig));
  $("#fNuevaIdea").onsubmit = async e => { e.preventDefault(); const v = e.target.texto.value.trim(); if (!v) return;
    const ids = [...ideasDe(l), { texto: v, fecha: new Date().toISOString().slice(0, 10), integrada: false }];
    await guardar("libros", { ...l, ideas: JSON.stringify(ids) }); toast("Idea añadida al libro"); render(); };
  $("#main").querySelectorAll("[data-quitar-idea]").forEach(b => b.onclick = async () => { const ids = ideasDe(l); ids.splice(Number(b.dataset.quitarIdea), 1); await guardar("libros", { ...l, ideas: JSON.stringify(ids) }); render(); });
  const ca = $("#copiarAnalisis"); if (ca) ca.onclick = () => { copiarEncargo(l, encargoAnalizarBorrador(l), "Encargo copiado: pégalo en el hilo de este libro"); };
  const cr = $("#copiarReorg"); if (cr) cr.onclick = () => { copiarEncargo(l, encargoReorganizar(l), "Encargo copiado: pégalo en el hilo de este libro"); };
  const mi = $("#marcarIntegradas"); if (mi) mi.onclick = async () => { await guardar("libros", { ...l, ideas: JSON.stringify(ideasDe(l).map(i => ({ ...i, integrada: true }))) }); render(); };
  const ii = $("#irImagenes"); if (ii) ii.onclick = () => { IMG = { libro: l.id }; ir("imagenes"); };
  $("#main").querySelectorAll(".que-ahora [data-ir]").forEach(b => b.onclick = () => ir(b.dataset.ir));
  const em = $("#encMaq"); if (em) em.onclick = () => { copiarEncargo(l, encargoMaquetacion(l), "Encargo copiado: pégalo en el hilo de este libro"); };
  $("#fileImgs").onchange = e => subirImagenesLibro(l, e.target);
  const oim = $("#ordenImgs"); if (oim) oim.onclick = () => ordenarImagenes(l);
  $("#main").querySelectorAll("[data-reeditar]").forEach(b => b.onclick = () => reeditarLibro(l));
  const tb = $("#todasBuenas"); if (tb) tb.onclick = async () => { const r = resumenPiezas(l), ok = r.leer;
    if (!confirm(`¿Dar por buenas estas ${ok.length} piezas? Pasarán a «En el libro»:\n\n${ok.join("\n")}`)) return;
    const st = leerPiezas(l); ok.forEach(x => st[x] = "hecho"); await guardar("libros", { ...l, piezas_estado: JSON.stringify(st) }); toast(`${ok.length} piezas en el libro`); render(); };
  const cc = $("#copiarCompletar"); if (cc) cc.onclick = () => { copiarEncargo(l, encargoCompletar(l, incompletasDe(l)), "Encargo copiado: pégalo en el hilo de este libro en Claude"); };
  const pc = $("#pegarCompletadas"); if (pc) pc.onclick = () => pegarCompletadas(l);
  $("#editar").onclick = () => { editando.libros = l; LIBRO = null; render(); scrollTo(0, 0); };
  $("#borrarL").onclick = async () => { if (!confirm("¿Borrar este libro?")) return; DB.libros = DB.libros.filter(x => x.id !== l.id); guardarLocal(); LIBRO = null; render(); if (API) try { await api({ action: "delete", tabla: "libros", id: l.id }); } catch (e) { estado("Error al borrar", "err"); } };
  $("#main").querySelectorAll("[data-estado]").forEach(b => b.onclick = async () => { if (MANUALES.includes(b.dataset.estado) && !puedeTerminar(l)) return; if (b.dataset.estado === "A la venta" && !puedeVender(l)) return; const n = { ...l, estado: b.dataset.estado }; if (!n.estado) n.estado = situacion({ ...l, estado: "" }).estado; await guardar("libros", n); render(); });
  sincronizarEstado(l).then(c => { if (c) render(); });
  $("#main").querySelectorAll("[data-pz]").forEach(el => el.onclick = () => abrirPieza(l, el.dataset.pz));
  $("#anadirPieza").onsubmit = async e => { e.preventDefault(); const n = e.target.pieza.value.trim().replace(/\s+/g, " "); if (!n) return;
    if (piezasDeLibro(l).includes(n)) return toast("Esa pieza ya existe");
    const st = leerPiezas(l), oc = st._ocultas || [];
    const nuevo = oc.includes(n) ? { ...st, _ocultas: oc.filter(x => x !== n) } : { ...st, _extra: [...(st._extra || []), n] };
    await guardar("libros", { ...l, piezas_estado: JSON.stringify(nuevo) }); render(); };
}

// Prompt para escribir una pieza concreta del libro con Claude
// Encargo específico de cada pieza. Cada pauta recibe el libro, su plantilla y el autor.
const infantil = t => /cuento|juvenil/i.test(t.nombre) || false;
const PAUTAS_PIEZA = [
  [/^Portada/, (l, t) => l.titulo_auto
    ? "El título actual es provisional. Propón 3 opciones de título (cortos, memorables, adecuados al destinatario), cada una con su lema o subtítulo de una línea, y explica en una frase por qué funciona cada una. Al final, recomienda una."
    : `El título ya está decidido: «${l.titulo}». No propongas otros títulos. Propón 3 opciones de lema o subtítulo de una línea para la portada y una breve indicación de diseño de portada (imagen principal, colores y tipografía) coherente con el estilo de página.`],
  [/^Contraportada/, (l, t, a) => `Escribe el texto completo de la contraportada de «${l.titulo}»${l.lema ? ` (lema: ${l.lema})` : ""}. No propongas títulos. Incluye:
1. Una frase gancho inicial (máximo 20 palabras).
2. La sinopsis o presentación del libro (100-150 palabras), dirigida a ${l.destinatario || "su destinatario"}, que diga qué encontrará el lector y qué se llevará.
3. ${infantil(t) ? "Edad recomendada." : "A quién va dirigido, en una línea."}
4. Una nota breve sobre el autor (30-40 palabras)${a.nombre ? `, ${a.nombre}` : ""}.
Entrega una versión final lista para maquetar y una alternativa más corta (60-80 palabras).`],
  [/^Página de copyright/, (l, t, a) => `Redacta la página de créditos y copyright, lista para imprimir: título, © ${new Date().getFullYear()} ${a.nombre || "del autor"}, edición${l.edicion ? ` (${l.edicion})` : ""} y fecha, aviso de derechos reservados en español de España y crédito de las ilustraciones. Se publica en Amazon KDP: «Independently published» y el ISBN gratuito de KDP. NO dejes huecos entre corchetes ([ISBN], [Depósito legal], [Maquetación], [Contacto]…): un dato que no se conoce no se pone; si falta el ISBN, omite esa línea. Sin depósito legal ni CEDRO.`],
  [/^Prólogo/, () => `Escribe el prólogo dirigido a este destinatario, con un tono adecuado a su edad o perfil: por qué existe el libro y cómo sacarle partido, sin destripar el contenido.
- Máximo unas 500 palabras.
- Una sola sección «Cómo está organizado este libro» (no la repitas ni la dupliques con otro título).
- Si explicas los iconos del libro, hazlo con una lista sencilla («- 🔑 Apunte técnico: …»), nunca con encabezados que empiecen por emoji: en la maqueta se convertirían en recuadros.
- No repitas el título del libro ni pongas otro «Prólogo» como encabezado dentro del texto.`],
  [/^Dedicatoria/, () => "Propón 3 dedicatorias: cariñosas, algo bobitas, que inviten a pensar, más una versión general para la edición comercial, sin nombres reales. Numéralas como «Opción 1», «Opción 2»… El autor elegirá UNA: en la app solo se guarda la elegida."],
  [/^Introducci[oó]n.*\bparte\b/i, (l, t, a, pz) => `Escribe la introducción de ${pz.replace(/^Introducci[oó]n\s*(de la|a la|·|:|-)?\s*/i, "la ").replace(/^la parte/i, "la Parte")}: 150-300 palabras que presentan lo que contiene esta parte, cómo leerla y, si los hay, quién es quién (personajes o perfiles que aparecen). Va justo después de la portadilla de la parte y antes de su primer capítulo: no la metas dentro de ningún capítulo ni le pongas título de capítulo. Empieza con la línea «*PARTE N · Título de la parte*».`],
  [/^Índice/, () => "Propón el índice completo con títulos atractivos y claros para cada capítulo, módulo o unidad, y una línea de qué trata cada uno."],
  [/^Marco normativo/, () => "Redacta un marco normativo básico y accesible: lista corta de normas, leyes, decretos o protocolos aplicables en España (y en la comunidad autónoma si procede), con su nombre oficial, año, enlace oficial (BOE o boletín autonómico) y una frase sencilla de qué regula. Si es un curso reglado, indica los módulos obligatorios que fija la norma. Marca claramente cualquier dato que deba verificarse."],
  [/^Bibliografía/, () => "Propón una bibliografía básica de 8-12 referencias reales y accesibles (libros, guías oficiales, webs institucionales) en formato APA 7. No inventes referencias: si no estás seguro de una, no la incluyas."],
  [/^Solucionario/, () => "Redacta el solucionario del libro: las respuestas de todas las autoevaluaciones (tipo test con la opción correcta y una línea de por qué) y orientaciones de respuesta para las preguntas abiertas y los casos prácticos, ordenado por módulos."],
  [/^Anexo de fichas/, () => "Prepara el anexo de fichas en blanco para fotocopiar: ficha de programación de actividad, ficha de evaluación, ficha de incidencias, autorización de familias y las que pidan los módulos, cada una con sus campos y casillas en formato de tabla."],
  [/^Glosario/, () => "Redacta un glosario de 15-25 términos clave con definiciones breves y claras."],
  [/^Preguntas para pensar/, () => "Escribe 8 «Preguntas para pensar» sobre el libro. Cada una con una nota del personaje sabio, adaptada a la edad, que no da la respuesta sino otra forma de verlo."],
  [/^Actividades en familia/, () => "Propón 8 actividades sencillas para hacer en familia, relacionadas con el deporte, el juego o el tiempo libre, con material, duración y qué se trabaja."],
  [/^Perfil profesional/, () => "Redacta la página «Sobre el autor» (120-180 palabras) a partir de su perfil, en tercera persona, cercana y profesional."],
  [/^(Capítulo|Módulo|Unidad) \d+/, (l, t) => conCierrePractico(l) ? `Escribe esta pieza completa siguiendo el criterio editorial del tipo de libro, con título propio («## Capítulo N. Título»).
ESTRUCTURA OBLIGATORIA DEL CIERRE, siempre y en este orden:
1. «**🛠️ En la práctica**»: una tarea, ficha, juego o pauta para aplicarlo mañana. Nunca falta.
2. «**📌 Para llevar**»: 3-5 ideas clave en lista. Es LO ÚLTIMO del capítulo: después no va nada más.
Formato: subtítulos en una línea sola en negrita; las líneas en negrita con emoji (💡, 🛠️, 📌) abren recuadros en la maqueta, así que úsalas solo para eso. Si este capítulo abre una parte, la presentación de la parte no va aquí: va en la pieza «Introducción · Parte N».` : "Escribe esta pieza completa siguiendo el criterio editorial del tipo de libro, con título propio."],
  [/^Prompts de imágenes/, () => "Prepara una lista de 15 escenas para ilustrar (portada, contraportada, una por capítulo y extras), una línea cada una."]
];
function contextoLibro(l) {
  const t = TIPOS_LIBRO[l.tipo] || TIPOS_LIBRO.cuento, a = DB.autores.find(x => x.id === l.autor) || {};
  const s = DB.sagas.find(x => x.id === l.saga);
  return `Eres un editor y autor de libros educativos en español de España, del ámbito del deporte, el ocio y el tiempo libre.

LIBRO: «${l.titulo}»${l.lema ? ` — ${l.lema}` : ""}${l.titulo_auto ? " (título provisional)" : ""}
Tipo: ${t.nombre}
Destinatario: ${l.destinatario}
Estilo de página: ${ESTILOS_PAGINA[l.estilo] || l.estilo}
Tono de escritura: ${TONOS[l.tono || t.tono] || TONOS.cercano}
Extensión prevista: ${l.capitulos || t.capitulos} capítulos o módulos
Idea o sinopsis: ${l.sinopsis || "(sin sinopsis aún)"}${ideasDe(l).length ? `\nIdeas añadidas después (tenlas en cuenta):\n${ideasDe(l).map(i => "- " + i.texto).join("\n")}` : ""}
${s ? `Saga: ${s.titulo}. Mensaje: ${s.mensaje}. Trama común: ${s.trama}\n` : ""}${l.normativa ? `Normativa de referencia indicada por el autor:\n${l.normativa}\n` : ""}${a.nombre ? `Autor: ${a.nombre}${a.titulacion ? ", " + a.titulacion : ""}${a.experiencia ? ". Experiencia: " + a.experiencia : ""}\n` : ""}
CRITERIO EDITORIAL DE ESTE TIPO DE LIBRO: ${t.cierre}

NUESTRA FORMA DE ESCRIBIR (vale para todos los libros):
${premisasDe(l).map(p => "- " + p).join("\n")}${l.criterio ? `\n\nCRITERIO PROPIO DE ESTE LIBRO (manda sobre el anterior si chocan):\n${l.criterio}` : ""}`;
}
const esTecnico = l => !["cuento", "juvenil"].includes(l.tipo);
// Cierre «🛠️ En la práctica» + «📌 Para llevar»: solo en las guías prácticas para profesionales (los manuales de formación tienen su propia estructura: autoevaluación, etc.)
const conCierrePractico = l => l.tipo === "profesional" || /En la pr[aá]ctica/i.test(l.criterio || "");
// Revisión automática de una pieza: avisos que salen en la ficha y en el editor
function revisarPieza(l, pieza, texto) {
  const t = String(texto || ""), av = [];
  if (!t.trim()) return av;
  if (/^(Capítulo|Módulo|Unidad) \d+$/.test(pieza) && conCierrePractico(l) && palabras(t) > 300) {
    const prac = t.search(/^\s*(\*\*|#+\s*)?🛠/mu), llevar = t.search(/^\s*(\*\*|#+\s*)?📌/mu);
    if (prac < 0) av.push("Falta «🛠️ En la práctica»");
    if (llevar < 0) av.push("Falta «📌 Para llevar»");
    if (prac >= 0 && llevar >= 0 && llevar < prac) av.push("«📌 Para llevar» va antes de «🛠️ En la práctica»: tiene que ir al final");
    else if (llevar >= 0 && /\n\s*(\*\*[^*\n]+\*\*|#{1,4}\s.+)\s*\n/.test(t.slice(llevar + 5))) av.push("Hay contenido después de «📌 Para llevar», que debe ser lo último");
  }
  const inc = incompleta(l, pieza, t); if (inc && inc !== "sin escribir") av.push("Parece incompleta: " + inc);
  if (/^Dedicatoria/.test(pieza) && opcionesDe(t).length > 1) av.push(`Hay ${opcionesDe(t).length} opciones guardadas: elige una`);
  if (/^Página de copyright/.test(pieza) && /\[[^\]]{2,40}\]/.test(t)) av.push("Quedan huecos entre corchetes (" + [...new Set(t.match(/\[[^\]]{2,40}\]/g))].slice(0, 3).join(", ") + "): se imprimirían tal cual");
  if (/^Prólogo/.test(pieza)) {
    if (palabras(t) > 650) av.push(`El prólogo tiene ${palabras(t)} palabras (máximo unas 500)`);
    if (/^\s*(\*\*|#+\s*)(💡|📌|🛠|🔑)/mu.test(t)) av.push("Tiene encabezados con emoji: en la maqueta salen como recuadros. La leyenda de iconos, mejor como lista");
    if ((t.match(/c[oó]mo est[aá] organizado/gi) || []).length > 1) av.push("«Cómo está organizado» aparece repetido");
  }
  return av;
}
// ---------- Piezas incompletas ----------
// Un capítulo está incompleto si no tiene texto, si es mucho más corto que los demás, si deja huecos «por escribir» o si se corta a media frase.
const esCap = x => /^(Capítulo|Módulo|Unidad) \d+$/.test(x);
const HUECO = /\[(?:[^\]]{0,30})?(por escribir|pendiente|por completar|completar|desarrollar|por desarrollar|aqu[ií] va|añadir|a[ñn]adir)[^\]]{0,60}\]|\b(por escribir|por desarrollar|continuar[aá])\b|\(\s*(por escribir|pendiente)\s*\)/i;
function incompleta(l, pieza, texto) {
  if (!esCap(pieza) && !/^(Introducci[oó]n|Ep[ií]logo|Pr[oó]logo|Anexo)/i.test(pieza)) return "";
  const t = String(texto || "").trim();
  if (!t) return esCap(pieza) ? "sin escribir" : "";
  const n = palabras(t), caps = piezasDeLibro(l).filter(esCap).map(x => palabras((textoPieza(l, x) || {}).contenido)).filter(x => x > 0).sort((a, b) => a - b);
  const med = caps.length >= 3 ? caps[Math.floor(caps.length / 2)] : 0;
  const m = t.match(HUECO); if (m) return `deja partes por escribir («${m[0].slice(0, 40)}»)`;
  if (esCap(pieza) && (n < 250 || (med && n < med * .45))) return `muy corto: ${n} palabras${med ? ` (los demás rondan ${med})` : ""}`;
  const fin = t.replace(/\s+$/, "").slice(-1);
  const ult = t.split("\n").filter(x => x.trim()).pop().trim();
  if (!/[.!?…»”")\]*_:|]/.test(fin) && !/^([-•*#|>]|\d+[.)])/.test(ult) && !/\p{Extended_Pictographic}/u.test(fin) && ult.length > 60 && esCap(pieza)) return "se corta a media frase";
  return "";
}
const incompletasDe = l => piezasDeLibro(l).map(x => ({ x, por: incompleta(l, x, (textoPieza(l, x) || {}).contenido) })).filter(r => r.por);
function encargoCompletar(l, lista) {
  return `${contextoLibro(l)}

ENCARGO: COMPLETAR LAS PIEZAS QUE ESTÁN A MEDIAS
Estas piezas del libro están sin escribir o incompletas:
${lista.map(r => `- ${r.x}: ${r.por}`).join("\n")}

Cómo hacerlo:
- Complétalas con la misma voz, estructura y extensión que las piezas ya terminadas del libro (mira el criterio propio y la forma de escribir).
- Conserva lo que ya está escrito; completa lo que falta, sustituye los huecos «por escribir» y termina lo que se corta.
- Lo que no sepas de la experiencia del autor, invéntalo verosímil y márcalo entre [corchetes] para que lo revise.
- Ve de 2 en 2 para que no se corte la respuesta: escribe las dos primeras y, cuando yo diga «sigue», las dos siguientes.
- MUY IMPORTANTE: empieza cada pieza con una línea exacta así, para que la app la coloque sola:
=== PIEZA: Capítulo 10 ===
y debajo la pieza COMPLETA (no solo lo añadido), lista para pegar.

TEXTO ACTUAL DE CADA PIEZA
${lista.length > 2 ? `(Aquí van solo las dos primeras. El texto actual de las demás está en la Sheet «Libros Infantiles · Maestra», pestaña textos, libro = ${l.id}: léelo allí cuando llegues a cada una.)\n` : ""}${lista.slice(0, 2).map(r => { const tx = textoPieza(l, r.x); return `=== ${r.x} (actual) ===\n${tx ? tx.contenido.slice(0, 4000) + (tx.contenido.length > 4000 ? `\n…(sigue en la Sheet: pestaña textos, libro = ${l.id}, pieza «${r.x}»)` : "") : "(sin texto todavía)"}`; }).join("\n\n")}`;
}
// Pegar la respuesta de Claude: se trocea por «=== PIEZA: X ===» y cada trozo va a su pieza
function pegarCompletadas(l) {
  const m = $("#modal"), piezas = piezasDeLibro(l);
  m.innerHTML = `<div class="modal-caja pegar-piezas"><button class="cerrar" aria-label="Cerrar">×</button>
    <p class="eyebrow">${esc(l.titulo)}</p><h2>Pegar lo que te ha dado Claude</h2>
    <p class="muted">Pega aquí la respuesta entera (o varias seguidas). La app busca las líneas «=== PIEZA: Capítulo 10 ===» y guarda cada texto en su pieza. Puedes pegar en varias veces, según te las vaya dando.</p>
    <textarea id="pcTexto" class="pe-texto" placeholder="=== PIEZA: Capítulo 10 ===&#10;## Capítulo 10. …"></textarea>
    <div id="pcVista"></div>
    <p class="reparto-pie"><button class="b grande" id="pcOk" disabled>Guardar en sus piezas</button></p></div>`;
  m.classList.add("abierto");
  const cerrar = () => { m.classList.remove("abierto"); m.onclick = null; render(); };
  m.querySelector(".cerrar").onclick = cerrar; m.onclick = e => { if (e.target === m) cerrar(); };
  let trozos = [];
  const leerTrozos = v => { const cab = [...v.matchAll(/^\s*={2,}\s*PIEZA\s*:\s*(.+?)\s*={2,}\s*$/gim)];
    return cab.map((c, k) => { const nom = c[1].replace(/\(.*?\)/g, "").trim(), pz = piezas.find(p => norm(p) === norm(nom)) || piezas.find(p => norm(nom).startsWith(norm(p)) || norm(p).startsWith(norm(nom))) || "";
      return { nom, pz, texto: v.slice(c.index + c[0].length, k + 1 < cab.length ? cab[k + 1].index : v.length).trim() }; }).filter(x => x.texto); };
  $("#pcTexto").oninput = () => { trozos = leerTrozos($("#pcTexto").value);
    $("#pcVista").innerHTML = trozos.length ? `<ul class="pc-lista">${trozos.map((x, i) => `<li><select data-i="${i}"><option value="">— No guardar —</option>${piezas.map(p => `<option${p === x.pz ? " selected" : ""}>${esc(p)}</option>`).join("")}</select> <span>${palabras(x.texto)} palabras${x.pz && textoPieza(l, x.pz) ? ` · sustituye el texto actual (${palabras(textoPieza(l, x.pz).contenido)})` : ""}</span></li>`).join("")}</ul>`
      : ($("#pcTexto").value.trim() ? `<p class="pe-avisos">No encuentro líneas «=== PIEZA: … ===». Si es una sola pieza, ábrela y pégala en su texto.</p>` : "");
    $("#pcOk").disabled = !trozos.length;
    $("#pcVista").querySelectorAll("select").forEach(sel => sel.onchange = () => trozos[sel.dataset.i].pz = sel.value); };
  $("#pcOk").onclick = async () => {
    const ok = trozos.filter(x => x.pz); if (!ok.length) return toast("Elige la pieza de cada texto");
    const b = $("#pcOk"); b.disabled = true; let n = 0;
    for (const x of ok) { b.textContent = `Guardando ${++n} de ${ok.length}…`;
      const la = DB.libros.find(y => y.id === l.id) || l, tx = textoPieza(la, x.pz);
      await guardar("textos", { ...(tx || { id: uid("t"), libro: la.id, saga: la.saga || "", nino: "", tipo: x.pz, clase: "texto", titulo: `${x.pz} · ${la.titulo}` }), contenido: x.texto.slice(0, 45000), fecha: new Date().toISOString() }, true);
      const st = leerPiezas(la); if ((st[x.pz] || "pendiente") === "pendiente") await guardar("libros", { ...la, piezas_estado: JSON.stringify({ ...st, [x.pz]: "en curso" }) }, true); }
    toast(`${ok.length} piezas guardadas. Revísalas y márcalas como hechas`); cerrar();
  };
}
// Opciones numeradas de una dedicatoria («Opción 1…», «**Opción 2 (comercial)**», «### Opción 3»)
function opcionesDe(texto) {
  const t = String(texto || ""), re = /^\s*(?:#{1,4}\s*|\*\*)?(?:dedicatoria\s*[·:–-]\s*)?(?:Opci[oó]n\s*(\d+)|Versi[oó]n\s+(general|comercial))[^\n]*$/gim, cab = [...t.matchAll(re)];
  return cab.map((m, k) => ({ n: m[1] || m[2], titulo: m[0].replace(/[#*]/g, "").trim(), texto: t.slice(m.index + m[0].length, k + 1 < cab.length ? cab[k + 1].index : t.length).replace(/^\s*-{3,}\s*$/gm, "").trim() }));
}
function promptPieza(l, pieza) {
  const t = TIPOS_LIBRO[l.tipo] || TIPOS_LIBRO.cuento, a = DB.autores.find(x => x.id === l.autor) || {};
  const fallos = textoPieza(l, pieza) ? revisarPieza(l, pieza, textoPieza(l, pieza).contenido) : [];
  const fn = (PAUTAS_PIEZA.find(([re]) => re.test(pieza)) || [, () => "Escribe esta pieza del libro siguiendo el criterio editorial."])[1];
  const ya = textoPieza(l, pieza);
  return `${contextoLibro(l)}

PIEZA A ESCRIBIR: ${pieza}
${fn(l, t, a, pieza)}${ya ? `

YA HAY TEXTO DE ESTA PIEZA (${palabras(ya.contenido)} palabras). Continúalo y mejóralo respetando la voz y el estilo del autor; no lo reescribas desde cero salvo que te lo pida. Devuelve la pieza completa:
«${ya.contenido.slice(0, 8000)}${ya.contenido.length > 8000 ? "…» (sigue en la Sheet, pestaña textos)" : "»"}` : ""}${fallos.length ? `

LA VERSIÓN ACTUAL TIENE ESTOS FALLOS. CORRÍGELOS y devuelve la pieza completa, lista para pegar:
${fallos.map(f => "- " + f).join("\n")}` : ""}`;
}

// Ilustración: libro abierto con estrellas e ideas que salen de él
const ARTE_LIBRO = `<svg viewBox="0 0 320 240" aria-hidden="true">
  <defs><radialGradient id="glow" cx="50%" cy="60%" r="50%"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
  <linearGradient id="pag" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f1e3c4"/></linearGradient></defs>
  <ellipse cx="160" cy="150" rx="150" ry="90" fill="url(#glow)"/>
  <g class="estrellas" fill="#ffe7a8">
    <path d="M160 30l4 11 11 4-11 4-4 11-4-11-11-4 11-4z"/><path d="M110 60l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z"/>
    <path d="M214 52l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><circle cx="88" cy="100" r="2.5"/><circle cx="238" cy="96" r="2.5"/><circle cx="190" cy="80" r="2"/><circle cx="134" cy="88" r="2"/></g>
  <path d="M160 186c-30-14-70-16-118-6v-74c48-10 88-8 118 6z" fill="url(#pag)" stroke="#c9a24a" stroke-width="2"/>
  <path d="M160 186c30-14 70-16 118-6v-74c-48-10-88-8-118 6z" fill="url(#pag)" stroke="#c9a24a" stroke-width="2"/>
  <path d="M160 112v74" stroke="#c9a24a" stroke-width="2"/>
  <g stroke="#d8c7a3" stroke-width="2" stroke-linecap="round" fill="none"><path d="M60 122c30-6 56-5 82 3M60 136c30-6 56-5 82 3M60 150c30-6 56-5 82 3M60 164c30-6 56-5 82 3"/><path d="M178 125c26-8 52-9 82-3M178 139c26-8 52-9 82-3M178 153c26-8 52-9 82-3M178 167c26-8 52-9 82-3"/></g>
  <path d="M42 180c48-10 88-8 118 6 30-14 70-16 118-6v8c-48-10-88-8-118 6-30-14-70-16-118-6z" fill="#2c2550"/>
</svg>`;
// ---------- Perfil profesional del autor ----------
VISTAS.autor = () => {
  const a = editando.autores || DB.autores[0] || {};
  return `<div class="cabecera"><div><p class="eyebrow">Archivo</p><h2>Perfil profesional del autor</h2></div></div>
  ${a.id ? `<section class="perfil-hero">
    <div class="avatar-xl">${a.foto ? `<img src="${esc(a.foto)}" alt="${esc(a.nombre)}">` : ico("autor")}</div>
    <div><p class="eyebrow">Autor</p><h3>${esc(a.nombre)}</h3><p>${esc(a.titulacion || "Añade tu titulación y cargos")}</p>
      <button class="b b2 peq" id="cambiarFoto">${ico("imagenes")}${a.foto ? "Cambiar foto" : "Subir foto"}</button><input type="file" id="fileFoto" accept="image/*" hidden></div>
  </section>` : ""}
  <p class="muted">Se guarda una vez y entra en todos los libros: la versión corta en la contraportada y la larga en la página final.</p>
  <form id="f" class="panel">
    <div class="row">${campo("nombre", "Nombre completo", a.nombre)}${campo("titulacion", "Titulación y cargos", a.titulacion)}${campo("web", "Web o contacto público", a.web)}</div>
    ${campo("experiencia", "Experiencia profesional (deporte, ocio y tiempo libre, educación…)", a.experiencia, "area")}
    ${campo("bio_corta", "Biografía corta (2-3 líneas, para contraportada)", a.bio_corta, "area")}
    ${campo("bio_larga", "Biografía larga (página «Sobre el autor»)", a.bio_larga, "area")}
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
  const cf = $("#cambiarFoto"); if (cf) { cf.onclick = () => $("#fileFoto").click();
    $("#fileFoto").onchange = async e => { const f = e.target.files[0]; if (!f) return; toast("Preparando foto…");
      try { const foto = await reducirImagen(f); const cur = DB.autores.find(x => x.id === editando.autores.id); await guardar("autores", { ...cur, foto }); editando = {}; pintarAutor(); render(); } catch { toast("No he podido leer esa imagen"); } }; }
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
  return `<div class="cabecera"><div><p class="eyebrow">Universo</p><h2>Protagonistas</h2></div></div>
  <p class="ayuda">${ico("guia")}<span>Los protagonistas de una saga. Su aspecto («cómo es») se usa para que las imágenes salgan siempre iguales. Solo para cuentos y novelas.</span></p>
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
  return `<div class="cabecera"><div><p class="eyebrow">Universo</p><h2>Sagas</h2></div></div>
  <p class="ayuda">${ico("guia")}<span>Solo para <b>cuentos y novelas</b> que forman una serie (como «El Rey Gonalmar»). Lo que pongas aquí (mensaje, trama, personaje guía) entra en todos los encargos de los libros de la saga. Los manuales no la necesitan.</span></p>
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
  return `<div class="cabecera"><div><p class="eyebrow">Universo</p><h2>Personajes secundarios</h2></div></div>
  <p class="ayuda">${ico("guia")}<span>Personajes secundarios de una saga (guía, sabio, animales, villano…). Los protagonistas están en «Protagonistas». Su aspecto se añade a los prompts de imágenes. Solo para cuentos y novelas.</span></p>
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

// ---------- Generador de texto (trabaja sobre el libro elegido) ----------
const narrativo = l => ["cuento", "juvenil"].includes(l.tipo);
const TIPOS = { // libros de ficción
  personaje: ["Personaje", "Crea un personaje nuevo para la historia: nombre, cómo es, qué quiere, qué le da miedo, cómo habla, y qué relación tiene con el protagonista. Debe encajar con el mensaje del libro."],
  ambiente: ["Ambiente", "Describe un lugar de la historia con detalle sensorial (qué se ve, se oye, se huele), su peligro o misterio y por qué importa para la trama. Propón 3 opciones distintas."],
  problema: ["Situación problema", "Propón 3 situaciones problema para el capítulo indicado. Cada una debe poner a prueba al protagonista y el valor a trabajar, sin soluciones fáciles."],
  desenlace: ["Desenlace", "Propón 3 desenlaces posibles para la situación indicada. Que el protagonista resuelva gracias a su valor y no por suerte, y que conecte con el mensaje del libro."],
  anecdota: ["Anécdota", "Inventa 3 anécdotas o recuerdos que puedan aparecer en la historia, con un detalle concreto, divertido o tierno."],
  reflexion: ["Reflexión final", "Escribe 3 reflexiones breves (una o dos frases) para cerrar el capítulo indicado. Que inviten a pensar, sin moralina."],
  capitulo: ["Capítulo completo", "Escribe el capítulo indicado completo, con título, y termina con una reflexión breve que invite a pensar."],
  dialogo: ["Escena con diálogo", "Escribe una escena viva con diálogo entre los personajes indicados, que haga avanzar la historia."]
};
const TIPOS_TEC = { // manuales y guías
  desarrollar: ["Desarrollar un apartado", "Desarrolla el apartado indicado con rigor y lenguaje claro: introducción breve, contenido organizado con subtítulos, un recuadro «Recuerda» y, si encaja, una tabla."],
  caso: ["Caso práctico", "Propón 2 casos prácticos realistas para el módulo indicado (situación, preguntas para el alumnado y solución comentada), basados en actividades reales de ocio y tiempo libre."],
  actividad: ["Actividad o dinámica", "Diseña 3 actividades o dinámicas listas para usar: objetivo, edades, número de participantes, material, duración, desarrollo paso a paso, variantes y seguridad."],
  autoevaluacion: ["Autoevaluación", "Escribe una autoevaluación del módulo indicado: 10 preguntas tipo test con 4 opciones, 2 preguntas abiertas y las soluciones al final."],
  ficha: ["Ficha o recuadro", "Crea una ficha resumen de una página del tema indicado: ideas clave, errores frecuentes, consejos para el monitor y una frase para recordar."],
  esquema: ["Esquema del módulo", "Propón el esquema detallado del módulo indicado: objetivos, apartados y subapartados, casos prácticos y actividades previstos, y su relación con la normativa."],
  consejo: ["Consejos prácticos", "Escribe 8 consejos prácticos y cercanos sobre el tema indicado, sin entrar en psicología aplicada, cada uno con un ejemplo concreto."],
  glosario: ["Términos clave", "Define los términos clave del tema indicado con lenguaje claro (15 como máximo)."]
};
const TIPOS_COMUNES = {
  mejorar: ["Revisar y mejorar un texto", "Revisa el texto que pego a continuación: corrige errores, mejora la claridad y el ritmo y adáptalo al destinatario, sin cambiar el contenido. Devuelve el texto final y una lista breve de cambios."],
  resumir: ["Resumir", "Resume el texto que pego a continuación en un máximo de 150 palabras, para el destinatario del libro."],
  libre: ["Encargo libre", "Haz lo que indico en las notas, siguiendo el criterio editorial del libro."]
};
const pautaEdad = e => e <= 7 ? "Frases cortas, vocabulario sencillo, mucha repetición rítmica, humor tierno, nada de miedo real. Unas 900-1.200 palabras por capítulo."
  : e <= 9 ? "Frases variadas, vocabulario rico pero claro, humor y aventura, algo de tensión que se resuelve. Unas 1.400-1.800 palabras por capítulo."
  : "Narración más madura, diálogos con matices, emociones complejas, tensión real y épica. Unas 1.800-2.400 palabras por capítulo.";
const edadDe = l => { const m = String(l.destinatario || "").match(/(\d{1,2})/); return m ? Number(m[1]) : 9; };
const librosOrden = () => [...DB.libros].sort((a, b) => (MANUALES.includes(a.estado) ? 1 : 0) - (MANUALES.includes(b.estado) ? 1 : 0));
const libroSel = id => DB.libros.find(x => x.id === id) || librosOrden()[0];
const tiposDe = l => ({ ...(narrativo(l) ? TIPOS : TIPOS_TEC), ...TIPOS_COMUNES });

let GEN = {};
VISTAS.texto = () => {
  const l = libroSel(GEN.libro);
  if (!l) return `<div class="cabecera"><div><p class="eyebrow">Crear</p><h2>Generador de texto</h2></div></div><p class="muted">Crea primero un libro con «Tengo una idea».</p>`;
  const tipos = tiposDe(l); if (!tipos[GEN.tipo]) GEN.tipo = Object.keys(tipos)[0];
  const piezas = piezasDeLibro(l), nar = narrativo(l);
  return `<div class="cabecera"><div><p class="eyebrow">Crear</p><h2>Generador de texto</h2></div></div>
  <p class="ayuda">${ico("guia")}<span><b>Cuándo usarlo:</b> para piezas sueltas que no son una pieza entera del libro (un caso práctico, una actividad, una autoevaluación, revisar un texto). Para escribir una pieza completa, ábrela desde la ficha del libro. ${donde("app")} copias el encargo → ${donde("claude")} lo pegas en el hilo del libro → ${donde("app")} guardas la respuesta.</span></p>
  <form id="g" class="panel">
    <div class="row">${selector("libro", "Libro", librosOrden().map(x => [x.id, x.titulo + (MANUALES.includes(x.estado) ? " (terminado)" : "")]), l.id)}
      ${selector("pieza", nar ? "Capítulo o pieza" : "Módulo o pieza", [["", "— Todo el libro —"], ...piezas.map(p => [p, p])], GEN.pieza || "")}</div>
    <p class="paso">¿Qué necesitas?</p>
    <div class="chips">${Object.entries(tipos).map(([k, [t]]) => `<span class="chip${GEN.tipo === k ? " on" : ""}" data-tipo="${k}">${t}</span>`).join("")}</div>
    <p class="muted" style="margin-top:6px">${esc(tipos[GEN.tipo][1])}</p>
    ${nar ? `<div class="row">${campo("edad", "Edad del lector", GEN.edad || edadDe(l), "number")}<label>Narración ↔ diálogo: <b id="nd-v">${GEN.dialogo ?? 40}% diálogo</b><input type="range" name="dialogo" min="0" max="100" step="10" value="${GEN.dialogo ?? 40}"></label></div>` : ""}
    ${campo("notas", ["mejorar", "resumir"].includes(GEN.tipo) ? "Pega aquí el texto" : "Tu idea o indicaciones (tema, apartado, enfoque…)", GEN.notas || "", "area")}
    <button class="b">Crear encargo</button></form>
  ${GEN.salida ? `<div class="panel"><h3>Encargo para Claude</h3><textarea class="out" id="out">${esc(GEN.salida)}</textarea>
    <p><button class="b" id="copiar">${ico("copiar")}Copiar encargo</button> <a class="b b2" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir Claude</a></p>
    <h3>Respuesta de Claude</h3><textarea id="res" style="min-height:180px" placeholder="Pega aquí lo que te devuelva Claude"></textarea>
    <p><button class="b" id="guardarR">Guardar en la biblioteca</button>${GEN.pieza ? ` <button class="b b2" id="guardarPz">Añadir al texto de «${esc(GEN.pieza)}»</button>` : ""}</p></div>` : ""}`;
};
VISTAS.texto_on = () => {
  const f = $("#g"); if (!f) return;
  const guardaForm = () => Object.assign(GEN, leer(f));
  $("[name=libro]").onchange = e => { GEN = { libro: e.target.value }; render(); };
  $("[name=pieza]").onchange = () => { guardaForm(); GEN.salida = ""; };
  $("#main").querySelectorAll("[data-tipo]").forEach(c => c.onclick = () => { guardaForm(); GEN.tipo = c.dataset.tipo; GEN.salida = ""; render(); });
  const r = $("[name=dialogo]"); if (r) r.oninput = () => $("#nd-v").textContent = r.value + "% diálogo";
  f.onsubmit = e => { e.preventDefault(); guardaForm(); GEN.salida = promptTexto(); render(); $("#out").scrollIntoView({ behavior: "smooth", block: "center" }); };
  if (GEN.salida) {
    const l = libroSel(GEN.libro), tipo = tiposDe(l)[GEN.tipo][0];
    $("#copiar").onclick = () => { navigator.clipboard.writeText($("#out").value); toast("Encargo copiado: pégalo en Claude"); };
    $("#guardarR").onclick = async () => { const v = $("#res").value.trim(); if (!v) return toast("Pega primero la respuesta");
      await guardar("textos", { id: uid("t"), libro: l.id, saga: l.saga || "", nino: "", tipo, clase: "nota", titulo: `${tipo}${GEN.pieza ? " · " + GEN.pieza : ""} · ${l.titulo}`, contenido: v, fecha: new Date().toISOString() }); };
    const gp = $("#guardarPz"); if (gp) gp.onclick = async () => { const v = $("#res").value.trim(); if (!v) return toast("Pega primero la respuesta");
      const previo = textoPieza(l, GEN.pieza);
      await guardar("textos", previo ? { ...previo, contenido: previo.contenido.trim() + "\n\n" + v, fecha: new Date().toISOString() } : { id: uid("t"), libro: l.id, saga: l.saga || "", nino: "", tipo: GEN.pieza, clase: "texto", titulo: `${GEN.pieza} · ${l.titulo}`, contenido: v, fecha: new Date().toISOString() });
      const la = DB.libros.find(x => x.id === l.id), st = leerPiezas(la); if ((st[GEN.pieza] || "pendiente") === "pendiente") await guardar("libros", { ...la, piezas_estado: JSON.stringify({ ...st, [GEN.pieza]: "en curso" }) }, true);
      toast(`Añadido al final de «${GEN.pieza}»`); };
  }
};
function promptTexto() {
  const l = libroSel(GEN.libro), tipo = tiposDe(l)[GEN.tipo], nar = narrativo(l);
  const ninos = l.saga ? DB.ninos.filter(n => n.saga === l.saga) : [], pers = l.saga ? DB.personajes.filter(p => p.saga === l.saga) : [];
  const previo = GEN.pieza ? textoPieza(l, GEN.pieza) : null;
  const dlg = Number(GEN.dialogo ?? 40);
  return `${contextoLibro(l)}
${ninos.length ? "\nPROTAGONISTAS: " + ninos.map(n => `${n.nombre} (${n.rol || ""}${n.edad ? ", " + n.edad + " años" : ""}${n.objeto ? ", " + n.objeto : ""})`).join("; ") : ""}${pers.length ? "\nPERSONAJES: " + pers.map(p => `${p.nombre} (${p.papel})`).join("; ") : ""}
${nar ? `\nLECTOR: ${GEN.edad || edadDe(l)} años. ${pautaEdad(Number(GEN.edad || edadDe(l)))}\nProporción: aproximadamente ${100 - dlg}% narración y ${dlg}% diálogo.` : ""}
${GEN.pieza ? `\nPARTE DEL LIBRO: ${GEN.pieza}` : ""}${previo && !["mejorar", "resumir"].includes(GEN.tipo) ? `\nLo que ya tengo escrito de esta parte (tenlo en cuenta y no lo repitas):\n«${previo.contenido.slice(0, 2500)}${previo.contenido.length > 2500 ? "…" : ""}»` : ""}

ENCARGO (${tipo[0]}): ${tipo[1]}
${GEN.notas ? `\n${["mejorar", "resumir"].includes(GEN.tipo) ? "TEXTO:" : "INDICACIONES DEL AUTOR:"}\n${GEN.notas}` : ""}`.replace(/\n{3,}/g, "\n\n");
}

// ---------- Prompts de imágenes (por libro) ----------
const ESTILOS_IMG = {
  ...ESTILOS,
  // Versiones sin edad fija de los estilos de la saga (la edad sale del libro); los detalles de personajes, en ESTILO_AFINADO
  "manga": "manga and anime-inspired illustration technique: clean confident ink line art, cel shading with screentone textures, dynamic composition, no text or lettering",
  "cómic": "European clear-line comic-book technique: bold even ink outlines, bright flat colours, clear readable staging, no speech balloons, no text or lettering",
  "acuarela suave": "soft watercolour picture-book technique: gentle transparent washes, soft edges and colour blooms, warm light, tender cosy mood, no text or lettering",
  "lápices de colores": "coloured-pencil picture-book technique: textured pencil strokes on grainy paper, warm soft palette, gentle layering, no text or lettering",
  "3D tipo animación": "modern 3D animated-film rendering: soft global illumination, stylised rounded volumes, cinematic lighting, no text or lettering",
  "ilustración editorial": "modern editorial illustration: clean shapes, limited warm palette, subtle textures, friendly people of diverse ages, clear storytelling composition, no text or lettering",
  "plano técnico / infografía": "flat vector infographic style: simple geometric shapes, clear icons, generous white space, consistent line weight, educational and professional look, no text or lettering",
  "viñeta de humor": "humorous newspaper-cartoon style: loose expressive ink lines, flat colours or light watercolour wash, exaggerated funny poses and faces, lots of white space, warm and kind humour, no speech balloons, no text or lettering",
  "esquema de juego / diagrama de campo": "clean top-down sports diagram of a game or drill: simple court or field seen from above, children as coloured round markers, cones, balls and arrows showing movement, flat colours, clear and minimal like a coaching board, no text or lettering",
  "fotografía realista": "realistic documentary photograph: natural light, authentic outdoor leisure and sports setting in Spain, candid moment, shallow depth of field, no text, no logos, no identifiable minors' faces in close-up",
  // Estilos sacados de las imágenes de referencia de Técnico (15-dic). Solo describen la técnica visual:
  // qué se ve (personajes, lugares, objetos) sale siempre de la escena y del contexto del libro.
  "fantasía luminosa": "painterly digital illustration technique: soft atmospheric haze, glowing golden backlight and light rays, warm luminous palette of amber, ochre and soft greens, gentle depth with blurred background layers, cinematic wide framing, smooth blended brushwork, sense of wonder, no text or lettering",
  "pintura de colores joya": "smooth digital painting technique of a book cover: elegant stylised figures with refined features, rich saturated jewel tones (crimson, emerald, deep teal), dark mottled textured backdrop with a soft central glow and vignette, decorative framing at the edges, dramatic intimate lighting, no text or lettering",
  "realismo pictórico": "semi-realistic polished digital painting technique: carefully rendered textures, fabrics and materials, crisp details, natural daylight, clear bright sky tones, believable proportions and lighting, heroic young-adult cover finish, no text or lettering",
  "lápiz gris": "soft graphite pencil drawing technique: monochrome grey tones only, smooth blended shading, expressive characters with slightly large heads and big eyes, warm pools of light rendered in pencil, gentle classic children's-novel interior look, no colour, no text or lettering",
  "tinta rayada": "black ink pen technique with hatching and cross-hatching: bold high-contrast blacks, dense textured line work, loose expressive drawing, graphic-novel look for young readers, white paper, no grey wash, no colour, no text or lettering",
  "collage de papel": "contemporary picture-book technique: flat bold colours, cut-paper collage shapes with visible paper texture, coloured-pencil and crayon marks, simple charming characters with dot eyes, one strong bright background colour, playful poetic mood, plenty of open space, no text or lettering",
  "lápices con humor": "coloured-pencil illustration technique: fine sketchy pencil strokes with visible grain, fluffy textures drawn with many small lines, warm saturated colours, light shading, characters with simple dot eyes and slightly exaggerated proportions, isolated on a plain white background, whimsical and funny children's-book character design, no text or lettering",
  "garabato de libreta": "hand-drawn doodle technique like a kid's school diary: simple black ink cartoon lines of thin uniform weight, round heads, dot or circle eyes, exaggerated simple features, minimal shading with a few solid black areas, drawn on lined notebook paper with faint blue ruled lines, no colour, funny and expressive, no text or lettering"
};
// Cómo se dibujan los PERSONAJES en cada estilo y qué evitar, para que ChatGPT no ponga siempre su personaje genérico
// (cara redonda brillante, ojos grandes con brillo, piel lisa de plástico) con otro filtro encima.
const ESTILO_AFINADO = {
  "manga": ["Characters drawn as Japanese manga: slim elongated bodies, small pointed chin, large almond eyes with sharp highlights, spiky or strand-separated hair, thin variable-weight black ink outlines, cel shading in 2 tones, speed lines or screentone dots in the background", "soft painterly shading, round chubby Western cartoon faces, 3D look"],
  "cómic": ["Characters drawn as Franco-Belgian comics: clear-line style with uniform black outlines, simple readable faces with dot or small oval eyes and a big nose, flat bright colours with no gradients, solid backgrounds with simple perspective", "painterly textures, soft gradients, glossy highlights, anime eyes"],
  "acuarela suave": ["Characters drawn in loose watercolour: simple rounded shapes, tiny dot eyes and rosy cheeks, minimal pencil outline or none, visible paper grain, colour blooms and soft bleeding edges, lots of white paper left unpainted", "crisp digital outlines, saturated colours, detailed realistic faces, glossy digital finish"],
  "lápices de colores": ["Characters drawn with coloured pencils on textured paper: visible directional strokes and paper tooth everywhere, simple sweet faces with dot eyes, gentle layered colours, slightly uneven hand-drawn outlines", "smooth digital gradients, airbrushed skin, vector lines"],
  "3D tipo animación": ["Characters as a modern 3D animated film: stylised proportions with big heads, large expressive eyes, soft subsurface-scattered skin, rounded volumes, cinematic rim light and depth of field", "flat 2D drawing, ink outlines, paper textures"],
  "ilustración editorial": ["Characters as flat editorial illustration: simplified geometric bodies, faces with minimal or no features, long limbs, limited palette of 4-5 colours, grain texture overlay, strong graphic composition", "detailed realistic faces, big cartoon eyes, 3D shading"],
  "plano técnico / infografía": ["People as simple flat pictogram figures or icons, no facial details, consistent line weight, clean shapes on a light background, layout like an educational infographic", "detailed characters, painterly textures, perspective scenes"],
  "viñeta de humor": ["Characters as a newspaper humour cartoon: loose wobbly black ink lines drawn quickly, exaggerated big noses and feet, dot eyes, rubbery poses, flat colour or light watercolour wash that does not fill the lines exactly, plenty of white", "polished digital rendering, glossy anime eyes, realistic proportions"],
  "esquema de juego / diagrama de campo": ["Strict top-down view; players are small coloured circles or tokens, no faces, with arrows, cones and dashed paths like a coach's tactics board", "perspective view, drawn characters, scenery"],
  "fotografía realista": ["Real photograph: real people with natural skin texture, ordinary clothes, candid unposed moment, natural light, shallow depth of field, slight film grain", "illustration, cartoon, CGI, over-smooth skin"],
  "fantasía luminosa": ["Characters small in the frame and painted, not drawn: soft brush edges, faces only lightly suggested, figures defined by light and silhouette against glowing haze, rich atmospheric depth", "ink outlines, cartoon faces, flat colours"],
  "pintura de colores joya": ["Characters as a painted fantasy-romance cover: elegant adult or teenage proportions, refined narrow faces, half-closed eyes, flowing hair rendered strand by strand, dramatic lighting on skin, textured painterly background with vignette", "cartoon proportions, round childish faces, flat colours"],
  "realismo pictórico": ["Characters semi-realistic: correct human anatomy and proportions, detailed faces with real features, rendered fabrics, leather and metal, painterly but polished finish like a young-adult novel cover", "big heads, cartoon eyes, flat colours, chibi proportions"],
  "lápiz gris": ["Characters drawn in graphite only: slightly large heads, big round eyes with simple pupils, soft blended pencil shading, fine hatching on clothes and backgrounds, detailed environments drawn in pencil, greyscale only", "any colour, ink outlines, digital gloss"],
  "tinta rayada": ["Characters drawn with a pen: black ink only on white, dense hatching and cross-hatching for all shadows, expressive slightly scruffy linework, high contrast, no grey tones", "colour, soft shading, smooth digital lines"],
  "collage de papel": ["Characters made of cut paper shapes: very simple bodies, small round heads, dot eyes and round glasses-like details, no outlines, visible paper and crayon textures, big flat areas of one strong background colour", "detailed faces, gradients, realistic proportions, 3D"],
  "lápices con humor": ["Characters as funny coloured-pencil designs: big heads on small bodies, oversized nose, tiny dot eyes, scruffy fluffy textures made of many pencil strokes, quirky mismatched clothes, white background", "smooth digital colour, anime eyes, realistic anatomy"],
  "garabato de libreta": ["Characters as kid-style doodles: stick-thin limbs, big round heads, circle eyes with dot pupils, a few hair lines, simple black ink lines of one weight on lined notebook paper, no shading", "colour, realistic proportions, detailed drawing"]
};
// Diversidad de personajes y variedad de planos (Técnico, 15-dic: «no generar imágenes prácticamente iguales»)
const DIVERSIDAD = "Cast: every person is a clearly different individual — vary height, build (thin, tall, short, chubby, sturdy), face shape (narrow, round, long), skin tone, hair colour and style, glasses, freckles, braces, clothing and accessories; adults/leaders also differ in age, build and look. Specific gestures and facial expressions that fit the action, no repeated poses, nobody posing for the camera";
const PLANOS = ["wide establishing shot showing the place", "medium shot at eye level", "close-up on hands and faces", "low-angle shot", "over-the-shoulder view", "high-angle view from above", "candid side view in motion", "two-person close shot with background activity"];
const planoDe = (i, titulo, estilo) => /^(Portada|Contraportada)/.test(titulo) || /esquema|infografía/.test(estilo) ? "" : ` Framing: ${PLANOS[i % PLANOS.length]}, composition adapted to the topic of this scene.`;
// Texto de estilo completo para los prompts: técnica + cómo son los personajes + qué evitar
const SIN_TEXTO = "Absolutely no text in the image: no letters, words, titles, chapter names, captions, signs, banners, labels or watermarks";
const estiloPrompt = k => { const a = ESTILO_AFINADO[k]; return `${ESTILOS_IMG[k]}${a ? `. ${a[0]}. Avoid: ${a[1]}, generic glossy cartoon look` : ""}. Keep exactly this rendering style for every character`; };
// Qué es cada estilo, en una línea, para elegir sin leer el prompt en inglés
const ESTILOS_DESC = {
  "manga": "Manga: línea limpia, ojos grandes, expresiones marcadas, para preadolescentes.",
  "cómic": "Cómic europeo: contornos de tinta y colores planos y vivos.",
  "acuarela suave": "Acuarela suave de álbum infantil: manchas de color tiernas y formas redondeadas.",
  "lápices de colores": "Lápices de colores de álbum infantil: trazo con textura y paleta cálida y suave.",
  "3D tipo animación": "3D de película de animación: luz suave y personajes redondeados.",
  "ilustración editorial": "Ilustración editorial moderna: formas limpias, paleta cálida limitada, muy versátil.",
  "plano técnico / infografía": "Infografía plana: iconos y formas simples, aspecto profesional y didáctico.",
  "viñeta de humor": "Viñeta de humor: tinta suelta, color plano, poses exageradas y simpáticas.",
  "esquema de juego / diagrama de campo": "Esquema visto desde arriba: campo, conos, flechas y niños como fichas.",
  "fotografía realista": "Fotografía documental realista con luz natural.",
  "fantasía luminosa": "Pintura digital con bruma y contraluz dorado. Cálida, cinematográfica y mágica.",
  "pintura de colores joya": "Pintura de portada: figuras elegantes, colores joya intensos, fondo oscuro texturizado con halo.",
  "realismo pictórico": "Pintura digital semirrealista y pulida: texturas y detalles cuidados, luz natural.",
  "lápiz gris": "Lápiz de grafito en grises, sombreado suave. Aire de novela infantil clásica.",
  "tinta rayada": "Tinta negra con rayado y trama, alto contraste. Aire de novela gráfica juvenil.",
  "collage de papel": "Álbum ilustrado: colores planos, recortes de papel con textura y lápices de colores.",
  "lápices con humor": "Lápices de colores con trazo visible, colores cálidos, personajes simpáticos sobre fondo blanco.",
  "garabato de libreta": "Garabatos a tinta negra, línea fina, sobre papel de libreta pautado."
};
// Recomienda estilos según el libro: tipo, destinatarios, edad, tono e idea. Devuelve los 3 mejores con el porqué.
function recomendarEstilos(l) {
  const t = norm([l.tipo, (TIPOS_LIBRO[l.tipo] || {}).nombre, l.destinatario, l.titulo, l.lema, l.sinopsis, l.tono, l.estilo, ...ideasDe(l).map(i => i.texto)].join(" "));
  const pts = {}, por = {};
  const da = (estilos, n, motivo) => estilos.forEach(e => { if (!ESTILOS_IMG[e]) return; pts[e] = (pts[e] || 0) + n; (por[e] = por[e] || []).includes(motivo) || por[e].push(motivo); });
  const hay = re => re.test(t), edad = (t.match(/\b(\d{1,2})\s*(?:a|-)\s*(\d{1,2})\s*anos\b/) || t.match(/\b(\d{1,2})\s*anos\b/) || []).slice(1).map(Number).filter(Boolean);
  const peq = l.tipo === "cuento" || hay(/infantil|primeros lectores|preescolar/) || (edad.length && Math.max(...edad) <= 8);
  const mayores = hay(/adolescen|joven(es)? adult|young|bachiller|universit/) || (edad.length && Math.min(...edad) >= 13);
  const medianos = !mayores && (hay(/juvenil|preadolesc|primaria/) || (edad.length && Math.min(...edad) >= 8 && Math.max(...edad) <= 13));
  const tecnico = ["profesional", "formacion", "universitario"].includes(l.tipo) || hay(/manual|guia|curso|formacion|monitor|entrenador|docente|profesional/);
  if (peq) da(["acuarela suave", "collage de papel", "lápices de colores", "lápices con humor"], 5, "es para niños pequeños");
  if (medianos) da(["cómic", "lápiz gris", "tinta rayada", "garabato de libreta", "manga"], 4, "es para lectores de 8 a 12 años");
  if (mayores) da(["realismo pictórico", "manga", "pintura de colores joya", "tinta rayada"], 4, "es para adolescentes o adultos jóvenes");
  if (tecnico) da(["ilustración editorial", "viñeta de humor", "plano técnico / infografía", "fotografía realista"], 4, "es un libro de trabajo para profesionales");
  if (l.tipo === "familias") da(["ilustración editorial", "acuarela suave", "lápices de colores"], 4, "es para familias");
  if (hay(/humor|canalla|divertid|risa|gracios|sin anestesia|no morir/) || l.tono === "humor") da(["viñeta de humor", "garabato de libreta", "lápices con humor", "cómic"], 3, "tiene un tono de humor");
  if (hay(/magia|mago|hada|reino|rey|caballero|dragon|fantas|encantad|leyenda/)) da(["fantasía luminosa", "realismo pictórico", "acuarela suave"], 3, "tiene fantasía o magia");
  if (hay(/amor|romance|enamor|pasion/)) da(["pintura de colores joya"], 4, "tiene romance");
  if (hay(/aventura|batalla|viaje|heroe|epic|mision/)) da(["realismo pictórico", "cómic", "fantasía luminosa"], 2, "es una historia de aventura");
  if (hay(/misterio|secreto|investig|biblioteca|detective|enigma/)) da(["lápiz gris", "tinta rayada"], 3, "tiene misterio");
  if (hay(/diario|cole|colegio|instituto|amigos|clase/)) da(["garabato de libreta", "lápiz gris"], 2, "pasa en el cole o con amigos");
  if (hay(/campamento|naturaleza|monte|sierra|bosque|rio|aire libre|excursion/)) da(["acuarela suave", "fantasía luminosa", "ilustración editorial"], 2, "pasa en la naturaleza");
  if (hay(/emocion|alma|sentimiento|ternura|vinculo/)) da(["acuarela suave", "lápiz gris", "collage de papel"], 2, "tiene un tono emocional");
  if (hay(/deporte|entren|futbol|baloncesto|equipo|partido/)) da(["viñeta de humor", "cómic", "esquema de juego / diagrama de campo"], 2, "va de deporte");
  if (!Object.keys(pts).length) da(["ilustración editorial", "acuarela suave", "lápices de colores"], 1, "es una opción versátil");
  return Object.keys(pts).sort((a, b) => pts[b] - pts[a]).slice(0, 3).map(e => ({ estilo: e, por: por[e].slice(0, 2).join(" y ") }));
}
// Prompt de ejemplo para probar un estilo con una escena real del libro (la primera escena de capítulo, o la idea)
function ejemploEstilo(l, estilo) {
  const lin = String(IMG.escenas || escenasDeLibro(l)).split("\n").find(x => /^(Capítulo|Módulo|Unidad)/.test(x) && /:\s*\S/.test(x));
  const escena = lin ? lin.split(":").slice(1).join(":").trim() : `una escena que resuma el libro «${l.titulo}»: ${String(l.sinopsis || "").slice(0, 160)}`;
  const amb = IMG.ambiente ?? (l.ambiente_img || ambienteDesdeIdea(l));
  return IAS[IMG.ia || "chatgpt"][1](`Scene: ${escena}.${amb ? " Setting: " + amb + "." : ""} ${DIVERSIDAD}. Style: ${estiloPrompt(estilo)}.`, IMG.formato || "3:2");
}
// Viñetas de muestra de cada estilo. Las de los estilos sacados de referencias (y los de la saga) están en la Sheet
// (pestaña textos, clase "estilo", id est_<nombre>); para el resto, un dibujo sencillo hecho aquí que enseña la técnica.
const VINETA_SVG = {
  "lápices de colores": `<rect width="88" height="60" fill="#fdf8ef"/><g stroke-linecap="round" fill="none"><g stroke="#8cc472" stroke-width="1.4"><path d="M2 50l10-8M6 54l14-11M14 56l16-13M24 57l18-14M36 57l18-14M48 57l18-14M60 57l18-14M72 57l14-11M2 58l6-5"/></g><g stroke="#f4b740" stroke-width="1.3"><path d="M61 13l8-6M60 18l12-9M62 22l12-9M66 24l8-6"/></g><circle cx="68" cy="15" r="9" stroke="#e39a2c" stroke-width=".8"/><g stroke="#e8796b" stroke-width="1.3"><path d="M26 47l8-8M28 49l10-10M33 49l7-7M24 44l6-6"/></g><path d="M25 37h14l2 13H23z" stroke="#c4554a" stroke-width=".9"/><circle cx="32" cy="30" r="6.5" stroke="#c98b66" stroke-width=".9"/><g stroke="#f2c9a6" stroke-width="1.2"><path d="M28 31l5-5M29 34l6-6M31 35l4-4"/></g></g>`,
  "manga": `<rect width="88" height="60" fill="#fff"/><g stroke="#ddd" stroke-width=".6"><path d="M60 0 L44 30 M70 0 L46 30 M80 0 L48 30 M88 8 L50 30 M0 6 L40 30 M0 18 L40 32"/></g><path d="M30 60 Q32 40 44 38 Q56 40 58 60Z" fill="#2b3a67"/><path d="M28 24 Q30 8 44 8 Q60 8 60 26 L62 34 L54 28 L52 34 L46 26 L40 34 L38 27 L30 33Z" fill="#222"/><path d="M33 22 Q44 14 55 22 Q56 34 44 38 Q32 34 33 22Z" fill="#fde3cf" stroke="#222" stroke-width=".8"/><path d="M36 25 q3 -2 6 0 v5 q-3 1 -6 0z" fill="#3a6fd8" stroke="#222" stroke-width=".7"/><path d="M47 25 q3 -2 6 0 v5 q-3 1 -6 0z" fill="#3a6fd8" stroke="#222" stroke-width=".7"/><circle cx="38" cy="26.5" r="1" fill="#fff"/><circle cx="49" cy="26.5" r="1" fill="#fff"/><path d="M42 34h4" stroke="#222" stroke-width=".8"/>`,
  "cómic": `<rect width="88" height="60" fill="#fff"/><rect x="2" y="2" width="40" height="56" fill="#ffd23f" stroke="#111" stroke-width="2"/><rect x="46" y="2" width="40" height="27" fill="#4cc3f0" stroke="#111" stroke-width="2"/><rect x="46" y="31" width="40" height="27" fill="#ff6b5a" stroke="#111" stroke-width="2"/><circle cx="22" cy="26" r="10" fill="#ffd9b8" stroke="#111" stroke-width="1.8"/><circle cx="18" cy="24" r="1.6" fill="#111"/><circle cx="26" cy="24" r="1.6" fill="#111"/><path d="M17 30q5 4 10 0" stroke="#111" stroke-width="1.6" fill="none"/><path d="M12 38h20l3 18H9z" fill="#2f80c4" stroke="#111" stroke-width="1.8"/><path d="M52 8h26v12H62l-4 5v-5h-6z" fill="#fff" stroke="#111" stroke-width="1.5"/><path d="M56 44l6-7 3 6 6-6 2 8 6-2-4 7" fill="#fff" stroke="#111" stroke-width="1.5"/>`,
  "acuarela suave": `<defs><filter id="w"><feTurbulence baseFrequency=".05" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/><feGaussianBlur stdDeviation=".6"/></filter></defs><rect width="88" height="60" fill="#fffaf3"/><g filter="url(#w)" opacity=".85"><circle cx="66" cy="16" r="10" fill="#f9c784" opacity=".7"/><path d="M0 40 Q25 28 50 38 T88 34 V60 H0Z" fill="#b5d99c" opacity=".7"/><path d="M0 50 Q40 42 88 52 V60 H0Z" fill="#a7c7e7" opacity=".7"/><circle cx="34" cy="31" r="6.5" fill="#f6cfb6"/><path d="M27 37h14l3 13H24z" fill="#e9a3c3" opacity=".8"/><circle cx="56" cy="36" r="5" fill="#c8b6e2" opacity=".8"/></g>`,
  "3D tipo animación": `<defs><radialGradient id="a" cx=".35" cy=".3"><stop offset="0" stop-color="#ffe0c2"/><stop offset="1" stop-color="#d98c5f"/></radialGradient><radialGradient id="b" cx=".35" cy=".3"><stop offset="0" stop-color="#8fc3ff"/><stop offset="1" stop-color="#2f6fc0"/></radialGradient><linearGradient id="c" x2="0" y2="1"><stop offset="0" stop-color="#bfe6ff"/><stop offset="1" stop-color="#eaf6ff"/></linearGradient></defs><rect width="88" height="60" fill="url(#c)"/><ellipse cx="44" cy="54" rx="30" ry="6" fill="#8cc97a"/><ellipse cx="44" cy="53" rx="12" ry="2.5" fill="#000" opacity=".15"/><rect x="34" y="31" width="20" height="21" rx="9" fill="url(#b)"/><circle cx="44" cy="23" r="11" fill="url(#a)"/><circle cx="40" cy="22" r="1.8" fill="#222"/><circle cx="48" cy="22" r="1.8" fill="#222"/><path d="M40 28q4 3 8 0" stroke="#7a3d22" stroke-width="1.2" fill="none"/>`,
  "ilustración editorial": `<rect width="88" height="60" fill="#f3e6d3"/><circle cx="66" cy="18" r="10" fill="#e9a23b"/><path d="M0 44 L30 30 L52 40 L88 26 V60 H0Z" fill="#2f6f62"/><path d="M0 50 L40 42 L88 50 V60 H0Z" fill="#d36b4a"/><circle cx="28" cy="27" r="5" fill="#f1c7a3"/><path d="M22 33h12l2 14H20z" fill="#24324a"/><path d="M50 30h10v17H48z" fill="#e9a23b"/><circle cx="55" cy="25" r="4.5" fill="#c58b66"/>`,
  "plano técnico / infografía": `<rect width="88" height="60" fill="#f7f9fb"/><rect x="8" y="8" width="30" height="20" rx="3" fill="#dfeefa"/><circle cx="17" cy="18" r="5" fill="#2f80c4"/><rect x="25" y="14" width="10" height="3" rx="1.5" fill="#2f80c4"/><rect x="25" y="20" width="7" height="3" rx="1.5" fill="#9cc3e6"/><g fill="#2fa37a"><rect x="50" y="34" width="6" height="18" rx="1"/><rect x="60" y="26" width="6" height="26" rx="1"/><rect x="70" y="18" width="6" height="34" rx="1"/></g><path d="M8 50 H40" stroke="#c9d6e2" stroke-width="2"/><circle cx="14" cy="42" r="4" fill="#f2a33a"/><circle cx="26" cy="42" r="4" fill="#e05a4f"/><circle cx="38" cy="42" r="4" fill="#2f80c4"/><path d="M44 12 l6 0 m-3 -3 l3 3 l-3 3" stroke="#7c8b99" stroke-width="1.5" fill="none"/>`,
  "viñeta de humor": `<rect width="88" height="60" fill="#fbf4e4"/><ellipse cx="44" cy="55" rx="28" ry="4" fill="#9fd08a" opacity=".7"/><circle cx="40" cy="22" r="12" fill="#ffd9b8" stroke="#222" stroke-width="1.3"/><circle cx="36" cy="20" r="2.6" fill="#fff" stroke="#222"/><circle cx="45" cy="19" r="3" fill="#fff" stroke="#222"/><circle cx="36.5" cy="20.5" r="1" fill="#222"/><circle cx="45.5" cy="19.5" r="1" fill="#222"/><path d="M34 28 q7 6 12 -1" stroke="#222" stroke-width="1.3" fill="#e8796b"/><path d="M32 34 q8 4 16 0 l4 18 h-24z" fill="#f08a2c" stroke="#222" stroke-width="1.2"/><path d="M52 38 l12 -10" stroke="#222" stroke-width="1.3"/><circle cx="68" cy="26" r="5" fill="#fff" stroke="#222" stroke-width="1.2"/><path d="M28 12 l-4 -4 M52 10 l3 -5 M56 16 l5 -2" stroke="#222" stroke-width="1"/>`,
  "esquema de juego / diagrama de campo": `<rect width="88" height="60" fill="#5fae5a"/><rect x="5" y="5" width="78" height="50" fill="none" stroke="#fff" stroke-width="1.2"/><path d="M44 5 V55" stroke="#fff"/><circle cx="44" cy="30" r="8" fill="none" stroke="#fff"/><g fill="#f28c28"><path d="M20 18 l2 4 h-4z"/><path d="M20 40 l2 4 h-4z"/><path d="M66 28 l2 4 h-4z"/></g><circle cx="16" cy="29" r="3" fill="#2f80c4" stroke="#fff"/><circle cx="30" cy="22" r="3" fill="#2f80c4" stroke="#fff"/><circle cx="58" cy="38" r="3" fill="#e0453a" stroke="#fff"/><path d="M19 29 Q30 33 52 36" stroke="#fff" stroke-dasharray="2 2" fill="none"/><path d="M50 34 l3 2 l-3 2" stroke="#fff" fill="none"/>`,
  "fotografía realista": `<defs><linearGradient id="s" x2="0" y2="1"><stop offset="0" stop-color="#7fb2e0"/><stop offset=".6" stop-color="#e9d6b4"/></linearGradient><filter id="f"><feGaussianBlur stdDeviation="1.4"/></filter><radialGradient id="v"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs><rect width="88" height="60" fill="url(#s)"/><g filter="url(#f)"><path d="M0 34 Q20 22 40 30 T88 26 V60 H0Z" fill="#6f8a5a"/><path d="M0 44 Q30 38 88 46 V60 H0Z" fill="#b89a62"/></g><circle cx="30" cy="38" r="3.4" fill="#5a3b2b"/><path d="M27 41h6l1 10h-8z" fill="#c0463c"/><circle cx="56" cy="40" r="3" fill="#3a2a22"/><path d="M53 43h6l1 9h-8z" fill="#2f5f8f"/><rect width="88" height="60" fill="url(#v)"/>`
};
const vinetaEstilo = k => { const t = DB.textos.find(x => x.clase === "estilo" && x.tipo === k); if (t && t.contenido) return t.contenido;
  return VINETA_SVG[k] ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 60" preserveAspectRatio="xMidYMid slice">${VINETA_SVG[k]}</svg>`) : ""; };
// Muestras reales de los estilos: si un estilo solo tiene el boceto, se genera una muestra en ChatGPT (misma escena para
// todos, para que solo cambie la técnica) y se sube aquí con el nombre muestra_<estilo>.png
const slugEstilo = k => norm(k).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const tieneMuestra = k => DB.textos.some(x => x.clase === "estilo" && x.tipo === k && x.contenido);
function loteMuestras(estilos) {
  const escena = "a girl and a boy of about ten looking at a map with their young camp leader next to a tent, pine trees and mountains behind, late afternoon light";
  return `Vas a crear muestras de estilos de ilustración para mi catálogo. Necesito ${estilos.length} imágenes. Todas con LA MISMA ESCENA, para que solo cambie la técnica:
Escena: ${escena}.
Formato horizontal (3:2). Sin ningún texto, letra ni marca de agua dentro de la imagen.

CÓMO TRABAJAMOS
1. Genera SOLO la imagen 1 ahora.
2. Debajo de cada imagen (fuera de ella, como texto del chat) escribe únicamente su nombre de archivo, para que la descargue con ese nombre.
3. Cuando yo escriba «sigue», genera la siguiente de la lista sin preguntarme nada más.

LISTA
${estilos.map((k, i) => `${i + 1}. muestra_${slugEstilo(k)}.png · Estilo: ${k === "esquema de juego / diagrama de campo" ? "top-down view of the same camp scene as a simple diagram. " : ""}${estiloPrompt(k)}`).join("\n")}`;
}
// Al subir muestras se abre un cuadro para revisar a qué estilo va cada imagen. Se reconocen por su nombre
// (muestra_manga.png); si ChatGPT las descargó con otro nombre («ChatGPT Image…»), se proponen en el orden de la lista.
async function subirMuestras(input) {
  let fs = [...input.files]; input.value = ""; if (!fs.length) return;
  const zips = fs.filter(f => /\.zip$/i.test(f.name) || f.type.includes("zip"));
  if (zips.length) { try { for (const z of zips) fs.push(...await imagenesDeZip(z)); } catch { return toast("No he podido abrir el zip"); } }
  fs = fs.filter(f => !/\.zip$/i.test(f.name) && (/^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|avif|heic)$/i.test(f.name)));
  if (!fs.length) return toast("No he encontrado imágenes en lo que has subido");
  const claves = Object.keys(ESTILOS_IMG), usadas = new Set();
  // Lo que va tras «muestra» en el nombre («… muestra animación 3d.png»); también vale una palabra clave del estilo
  const ALIAS = { humor: "viñeta de humor", realista: "fotografía realista", foto: "fotografía realista", editorial: "ilustración editorial", infografia: "plano técnico / infografía", diagrama: "esquema de juego / diagrama de campo", esquema: "esquema de juego / diagrama de campo", "3d": "3D tipo animación", animacion: "3D tipo animación", lapices: "lápices de colores", lapieces: "lápices de colores" };
  const lista = fs.map(f => { const base = norm(f.name.replace(/\.[^.]+$/, "")).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""), nom = (base.match(/muestra_(.+)$/) || [, base])[1];
    const k = claves.find(c => slugEstilo(c) === nom) || claves.filter(c => nom.startsWith(slugEstilo(c))).sort((a, b) => slugEstilo(b).length - slugEstilo(a).length)[0]
      || claves.find(c => slugEstilo(c).startsWith(nom) && nom.length > 3) || ALIAS[Object.keys(ALIAS).find(w => nom.split("_").includes(w))] || "";
    if (k) usadas.add(k); return { f, k }; });
  const libres = claves.filter(k => !tieneMuestra(k) && !usadas.has(k));
  lista.filter(x => !x.k).sort((a, b) => (a.f.lastModified || 0) - (b.f.lastModified || 0) || a.f.name.localeCompare(b.f.name, "es", { numeric: true })).forEach(x => { x.k = libres.shift() || ""; });
  const m = $("#modal"), urls = lista.map(x => URL.createObjectURL(x.f));
  m.innerHTML = `<div class="modal-caja reparto"><button class="cerrar" aria-label="Cerrar">×</button>
    <p class="eyebrow">Muestras de estilos</p><h2>¿De qué estilo es cada imagen?</h2>
    <p class="muted">Las he colocado por su nombre o, si no lo dice, en el orden de la lista que le pasaste a ChatGPT. Revisa y cambia lo que haga falta.</p>
    <div class="reparto-grid">${lista.map((x, i) => `<div class="reparto-item"><img src="${urls[i]}" alt=""><small>${esc(x.f.name)}</small>
      <select data-i="${i}"><option value="">— No usar —</option>${claves.map(k => `<option${k === x.k ? " selected" : ""}>${esc(k)}</option>`).join("")}</select></div>`).join("")}</div>
    <p class="reparto-pie"><button class="b grande" id="mueGuardar">Guardar muestras</button></p></div>`;
  m.classList.add("abierto");
  const cerrar = () => { urls.forEach(u => URL.revokeObjectURL(u)); m.classList.remove("abierto"); m.onclick = null; render(); };
  m.querySelector(".cerrar").onclick = cerrar; m.onclick = e => { if (e.target === m) cerrar(); };
  $("#mueGuardar").onclick = async () => {
    const eleg = [...m.querySelectorAll("select[data-i]")].map(s => ({ f: lista[s.dataset.i].f, k: s.value })).filter(x => x.k);
    const dup = eleg.map(x => x.k).find((k, i, a) => a.indexOf(k) !== i); if (dup) return toast(`Hay dos imágenes en «${dup}»`);
    const b = $("#mueGuardar"); b.disabled = true; let n = 0;
    for (const x of eleg) { b.textContent = `Guardando ${n + 1} de ${eleg.length}…`;
      try { const img = await reducirImagen(x.f, 240, 20000); await guardar("textos", { id: "est_" + slugEstilo(x.k), libro: "", saga: "", nino: "", tipo: x.k, clase: "estilo", titulo: "Viñeta · " + x.k, contenido: img, fecha: new Date().toISOString() }, true); n++; }
      catch { toast("No he podido leer " + x.f.name); } }
    toast(`${n} muestras guardadas`); cerrar();
  };
}
const estiloPorDefecto = l => (l.estilo_img && ESTILOS_IMG[l.estilo_img]) ? l.estilo_img : l.tipo === "profesional" ? "viñeta de humor" : l.estilo === "infantil" ? "acuarela suave" : "ilustración editorial";
const AMBIENTES = {
  formacion: "actividades de ocio y tiempo libre al aire libre: campamentos, juegos, naturaleza, grupos de niños y jóvenes con sus monitores",
  profesional: "entrenamientos y juegos deportivos con niños y niñas, en el patio, la pista, el pabellón o el campo, con su entrenador o entrenadora",
  familias: "familias en su día a día con el deporte y el juego: casa, parque, gradas, viajes a partidos",
  universitario: "contextos educativos y deportivos reales, aulas, instalaciones deportivas y actividades al aire libre"
};
const ideasDe = l => { try { return JSON.parse(l.ideas || "[]"); } catch { return []; } };
// Ambiente de las imágenes sacado de la idea del libro (y de las ideas añadidas)
function ambienteDesdeIdea(l) {
  const t = norm([l.sinopsis, ...ideasDe(l).map(i => i.texto)].join(" "));
  const hay = re => re.test(t);
  const lista = (pares) => pares.filter(([re]) => hay(re)).map(([, v]) => v);
  const deportes = lista([[/futbol/, "fútbol"], [/baloncesto|basket/, "baloncesto"], [/balonmano/, "balonmano"], [/voleibol|voley/, "voleibol"], [/atletismo/, "atletismo"], [/natacion|piscina/, "natación"], [/tenis/, "tenis"], [/padel/, "pádel"], [/gimnasia/, "gimnasia"], [/judo|karate|taekwondo/, "artes marciales"], [/patinaje|patin/, "patinaje"], [/ciclismo|bici/, "ciclismo"], [/rugby/, "rugby"], [/hockey/, "hockey"], [/senderismo|excursion/, "senderismo"]]);
  if (hay(/colectiv|de equipo|equipos/)) deportes.unshift("deportes de equipo");
  if (hay(/individual/)) deportes.push("deportes individuales");
  let edad = hay(/prebenjamin|1º y 2º de primaria|1\.?º y 2\.?º/) ? "niños y niñas de 6 a 8 años" : hay(/benjamin/) ? "niños y niñas de 8 a 10 años" : hay(/alevin/) ? "niños y niñas de 10 a 12 años" : "";
  const m = t.match(/(\d{1,2})\s*(?:a|-)\s*(\d{1,2})\s*anos/); if (!edad && m) edad = `niños y niñas de ${m[1]} a ${m[2]} años`;
  if (!edad) edad = hay(/adolescen|jovenes|juvenil/) ? "jóvenes" : hay(/ninos|ninas|infancia|infantil/) ? "niños y niñas" : hay(/universit|estudiantes|alumnado/) ? "estudiantes" : "";
  const personas = lista([[/entrenador/, "su entrenador o entrenadora"], [/monitor/, "sus monitores"], [/profesor|docente|maestr/, "su profesor o profesora"], [/padres|madres|familia|progenitor/, "las familias cerca"]]);
  const lugares = lista([[/campament|acampada/, "campamentos"], [/pabellon/, "pabellones"], [/pista/, "pistas"], [/campo/, "campos de juego"], [/playa/, "la playa"], [/piscina/, "la piscina"], [/montana/, "la montaña"], [/naturaleza|bosque|rio/, "la naturaleza"], [/parque/, "parques"], [/patio|colegio|escuela/, "el colegio"], [/aula|clase/, "el aula"], [/albergue/, "albergues"]]);
  const sitio = ([l.sinopsis, ...ideasDe(l).map(i => i.texto)].join(" ").match(/\b(?:en|de) ((?:la |el )?(?:Sierra|Andalucía|Sevilla|Córdoba|Granada|Málaga|Cádiz|Huelva|Jaén|Almería|Cazorla|Doñana|Grazalema)[\wáéíóúñ ]{0,30})/) || [])[1];
  const actividad = hay(/entrenador|entrenamiento/) ? "entrenamientos y partidos" : hay(/campament|ocio|tiempo libre/) ? "actividades de ocio y tiempo libre" : hay(/clase|aula|curso/) ? "sesiones y actividades" : "escenas cotidianas";
  if (!deportes.length && !edad && !personas.length && !lugares.length) return AMBIENTES[l.tipo] || "";
  const lugs = hay(/entrenador|deport/) ? [...new Set([...lugares.filter(x => !["pistas", "pabellones", "campos de juego"].includes(x)), "pistas", "campos y pabellones"])] : lugares;
  return `${actividad}${deportes.length ? " de " + deportes.join(", ") : ""}${edad ? " con " + edad : ""}${personas.length ? ", con " + personas.join(" y ") : ""}${lugs.length ? ", en " + lugs.join(", ") : ""}${sitio ? " (" + sitio.trim() + ")" : ""}`;
}
const ambientePorDefecto = l => l.ambiente_img || ambienteDesdeIdea(l);
const IAS = {
  generica: ["Cualquier IA", (t, f) => `${t} Aspect ratio ${f}.`],
  midjourney: ["Midjourney", (t, f) => `${t} --ar ${f} --style raw --no text, letters, watermark`],
  chatgpt: ["ChatGPT / DALL·E", (t, f) => `Create an image. ${t} Format: ${f === "1:1" ? "square" : f === "2:3" ? "portrait" : "landscape"}. Do not include any text.`],
  leonardo: ["Leonardo / Firefly", (t, f) => `${t} Aspect ratio ${f}. Negative prompt: text, letters, watermark, deformed hands, extra fingers.`]
};
let IMG = {};
const archivoDe = t => norm(t).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") + ".png";
// Un solo mensaje para ChatGPT: genera las imágenes una a una, con el mismo estilo, y las nombra para subirlas luego de golpe
function loteChatGPT(l) {
  const fijos = String(IMG.fijos || "").trim();
  return `Vas a ilustrar mi libro «${l.titulo}» (${(TIPOS_LIBRO[l.tipo] || {}).nombre || ""}, para ${l.destinatario}). Necesito ${IMG.salida.length} imágenes.

REGLAS PARA TODAS LAS IMÁGENES
- Estilo (igual en todas): ${estiloPrompt(IMG.estilo)}.
- Si te adjunto una imagen de referencia, úsala SOLO para copiar la técnica: trazo, color, sombreado y cómo están dibujados los personajes (proporciones, ojos, caras). No copies su contenido ni sus personajes.
${IMG.ambiente ? `- Ambiente general: ${IMG.ambiente}.\n` : ""}${fijos ? `- Personajes y elementos que se repiten (mantén exactamente su aspecto en todas):\n${fijos.split("\n").map(x => "  · " + x).join("\n")}\n` : ""}- SIN TEXTO (muy importante): ninguna letra, palabra, título, rótulo, cartel, pancarta ni marca de agua dentro de la imagen. Tampoco el nombre de la pieza: nada de «Epílogo», «Anexos» o «Capítulo 3» escrito en el dibujo. Los títulos los pone la maquetación.
- Mantén coherencia de estilo, colores y luz entre una imagen y otra; los personajes fijos de la lista, siempre iguales.
- DIVERSIDAD (muy importante): en cada imagen, personas claramente distintas entre sí y distintas de las de otras imágenes, salvo los personajes fijos. Varía estatura, complexión (delgados, altos, bajos, gorditos, fuertes), forma de la cara (fina, redonda, alargada), tono de piel, pelo, gafas, pecas, aparatos, ropa y complementos. Los monitores y adultos también distintos (edad, complexión, aspecto). Gestos y expresiones propios de lo que está pasando; nada de poses repetidas ni de todos mirando a cámara.
- VARIEDAD DE COMPOSICIÓN: cambia el plano y el encuadre según la temática de cada escena (general, medio, primer plano, desde arriba, contrapicado, por encima del hombro…). Que no parezcan la misma imagen con otro fondo.

CÓMO TRABAJAMOS
1. Genera SOLO la imagen 1 ahora.
2. Debajo de cada imagen (fuera de ella, como texto del chat) escribe únicamente su nombre de archivo (por ejemplo «modulo_3.png») para que la descargue con ese nombre.
3. Cuando yo escriba «sigue», genera la siguiente de la lista, sin preguntarme nada más. Si escribo «repite», vuelve a hacer la última con el mismo estilo.

LISTA
${IMG.salida.map((p, i) => `${i + 1}. ${p.archivo}${p.estilo !== IMG.estilo ? ` · ESTILO DISTINTO: ${estiloPrompt(p.estilo)}` : ""} · formato ${p.fmt === "2:3" ? "vertical" : p.fmt === "1:1" ? "cuadrado" : "horizontal"} (${p.fmt}) · ${p.escena}`).join("\n")}`;
}
// Un momento concreto del texto de la pieza (primeras frases del primer párrafo narrativo), para que la imagen cuente lo que pasa
// en ese capítulo y no algo genérico. Se saltan títulos, listas, tablas, recuadros 🔑/💡 y líneas solo en cursiva o negrita.
function momentoDe(texto) {
  const pars = String(texto || "").split(/\n\s*\n|\n(?=#)/).map(x => x.replace(/\n/g, " ").trim())
    .filter(x => x && !/^(#|[-*•>|]|\d+[.)]\s|🔑|💡|\*\*[^*]+\*\*$|\*[^*]+\*$|_[^_]+_$)/.test(x) && x.split(/\s+/).length >= 18);
  if (!pars.length) return "";
  const narr = pars.find(x => /\b(yo|me|mi|nos|recuerdo|aquel|aquella|llegó|llegamos|dijo|miró|noche|mañana)\b/i.test(x)) || pars[0];
  const limpio = narr.replace(/\*\*|__|\*|_/g, "").replace(/\s+/g, " ");
  let out = ""; for (const f of limpio.match(/[^.!?…]+[.!?…]+["»”]?|[^.!?…]+$/g) || []) { if ((out + f).length > 260 && out) break; out += f; }
  return out.trim().slice(0, 300);
}
const escenasDeLibro = l => piezasDeLibro(l).filter(p => /^(Portada|Contraportada|Capítulo|Módulo|Unidad)/.test(p)).map(p => {
  const tx = textoPieza(l, p), lin = tx ? tx.contenido.split("\n").filter(x => x.trim()) : [];
  const tit = (lin[0] || "").replace(/^#+\s*/, "").replace(/\*/g, "").slice(0, 90), mom = tx ? momentoDe(tx.contenido) : "";
  return `${p}: ${p === "Portada" ? `imagen principal del libro «${l.titulo}»${l.lema ? " (" + l.lema + ")" : ""}, que transmita su idea: ${String(l.sinopsis || "").slice(0, 140)}` : p === "Contraportada" ? "escena tranquila y cercana, mismo estilo que la portada" : mom ? `${tit ? "«" + tit + "». " : ""}Ilustra este momento concreto del texto: «${mom}»` : tit ? "escena clave de «" + tit + "»" : ""}`;
}).flatMap(x => { const p = x.split(":")[0]; if (!conHistorias(l).includes(p)) return [x];
  return [x, ...historiasDe(l, p).slice(1).map(h => { const mom = momentoDe(h.texto); return `${p} · Historia ${h.n}: «${h.titulo}». ${mom ? `Ilustra este momento concreto de la historia: «${mom}»` : "escena clave de esta historia"}`; })]; }).join("\n");
VISTAS.imagenes = () => {
  const l = libroSel(IMG.libro);
  if (l && IMG._de !== l.id) { const g = estadoDe("ig_" + l.id); IMG = { ...IMG, libro: l.id, _de: l.id, ...(g.escenas ? { escenas: g.escenas } : {}), escenasOk: !!g.escenasOk, copiado: !!g.copiado, ...(g.salida ? { salida: g.salida } : {}) }; }
  if (!l) return `<div class="cabecera"><div><p class="eyebrow">Crear</p><h2>Prompts de imágenes</h2></div></div><p class="muted">Crea primero un libro con «Tengo una idea».</p>`;
  const fijosSaga = l.saga ? [...DB.ninos.filter(n => n.saga === l.saga), ...DB.personajes.filter(p => p.saga === l.saga)].filter(p => p.aspecto).map(p => `${p.nombre}: ${p.aspecto}`).join("\n") : "";
  const gpt = (IMG.ia || "chatgpt") === "chatgpt";
  const pzs = piezasImg(l), conImg = (IMG.salida ? IMG.salida.map(x => x.titulo) : escenasDeLibro(l).split("\n").map(x => x.split(":")[0].trim())).filter(x => pzs.includes(x)), subidas = conImg.filter(pz => imagenPieza(l, pz)).length;
  const hecho = [!!IMG.escenasOk || !!IMG.salida, !!IMG.salida, !!IMG.copiado, conImg.length > 0 && subidas === conImg.length];
  const actual = hecho.findIndex(x => !x) < 0 ? 4 : hecho.findIndex(x => !x);
  const paso = (n, tit, cuerpo, d) => `<section class="ip-paso${hecho[n] ? " hecho" : ""}${n === actual ? " on" : ""}"><div class="ip-num">${hecho[n] ? "✓" : n + 1}</div><div class="ip-cuerpo"><p class="ip-tit">${tit} ${donde(d)}</p>${cuerpo}</div></section>`;
  return `<div class="cabecera"><div><p class="eyebrow">Crear</p><h2>Prompts de imágenes</h2></div></div>
  <section class="guia-barra ip-barra"><div class="guia-cab">🧭 <span>${actual < 4 ? `Paso ${actual + 1} de 4 · ${["Revisa las escenas", "Crea las instrucciones", "Genera las imágenes en ChatGPT", "Sube las imágenes al libro"][actual]}` : "¡Imágenes listas! Todas están en el libro."}</span></div>
    <div class="guia-prog"><i style="width:${hecho.filter(Boolean).length * 25}%"></i></div></section>
  <form id="g">
  ${paso(0, "Revisa las escenas", `<p class="ip-ayuda">Una línea por imagen: «Pieza: qué se ve». Las de abajo son un punto de partida. Para que sean buenas: pulsa <b>«Pedir escenas a Claude»</b>, pégalo en el hilo del libro y <b>sustituye este cuadro</b> por lo que te devuelva.</p>
    <div class="row">${selector("libro", "Libro", librosOrden().map(x => [x.id, x.titulo]), l.id)}</div>
    ${(() => { const rec = recomendarEstilos(l), r0 = rec[0], usa = IMG.estilo || estiloPorDefecto(l), esRec = r0 && usa === r0.estilo;
      const alt = rec.filter(r => r.estilo !== usa).map(r => `<button type="button" class="link est-alt" data-usa-est="${esc(r.estilo)}">${vinetaEstilo(r.estilo) ? `<img src="${esc(vinetaEstilo(r.estilo))}" alt="">` : ""}${esc(r.estilo)}</button>`).join(", ");
      return `<div class="est-rec">${vinetaEstilo(usa) ? `<img class="est-rec-img" src="${esc(vinetaEstilo(usa))}" alt="">` : ""}
      <p class="est-rec-tit">🎨 Estilo de este libro: <b>${esc(usa)}</b> ${esRec ? '<span class="tag">recomendado</span>' : '<span class="tag">elegido por ti</span>'}</p>
      <p class="est-rec-por">${esc(ESTILOS_DESC[usa] || "")} ${r0 ? (esRec ? `Te lo recomiendo porque ${esc(r0.por)}.` : `Mi recomendación era «${esc(r0.estilo)}» (porque ${esc(r0.por)}).`) : ""}${alt ? ` Otras opciones que encajan: ${alt}.` : ""}</p>
      <p class="est-rec-ej-tit">Ejemplo para probar en ChatGPT con una escena de tu libro, en estilo «${esc(usa)}»:</p><pre class="est-rec-ej" id="estEj">${esc(ejemploEstilo(l, usa))}</pre>
      <p class="ip-botones"><button type="button" class="b" id="copEj">Copiar el ejemplo</button>${tieneMuestra(usa) ? `<a class="b b2" href="${esc(vinetaEstilo(usa))}" download="referencia_${slugEstilo(usa)}.jpg" title="Adjúntala en ChatGPT junto al mensaje: copiará la técnica y la forma de dibujar a los personajes">⬇ Imagen de referencia</a>` : ""}<button type="button" class="b b2" id="verEstilos">🎨 ${IMG.verEst ? "Ocultar los estilos" : `Cambiar de estilo (${Object.keys(ESTILOS_IMG).length})`}</button><button type="button" class="b b2" id="pedirEstilo">${ico("chispa")}Pedir recomendación a Claude</button></p>
      ${IMG.verEst ? `${(() => { const faltan = Object.keys(ESTILOS_IMG).filter(k => !tieneMuestra(k)); return `<div class="est-muestras"><span>${faltan.length ? `<b>${faltan.length} estilos</b> solo tienen un boceto. Crea una muestra real de cada uno en ChatGPT (misma escena para todos) y súbelas aquí.` : "Todos los estilos tienen muestra. Puedes cambiar cualquiera subiendo otra con el nombre muestra_<estilo>.png."}</span>
        ${faltan.length ? `<button type="button" class="b peq" id="copMuestras">1 · Copiar mensaje para ChatGPT</button><a class="b b2 peq" href="https://chatgpt.com/" target="_blank" rel="noopener">Abrir ChatGPT</a>` : ""}<button type="button" class="b b2 peq" id="subMuestras">${faltan.length ? "2 · " : ""}Subir muestras</button><input type="file" id="fileMuestras" accept="image/*,.zip,application/zip" multiple hidden></div>`; })()}<div class="est-grid">${Object.keys(ESTILOS_IMG).map(k => `<button type="button" class="est-card${k === usa ? " on" : ""}" data-est-card="${esc(k)}" title="${esc(ESTILOS_DESC[k] || "")}">${k === usa ? '<span class="est-ok">✓ Elegido</span>' : r0 && k === r0.estilo ? '<span class="est-ok est-ok-rec">Recomendado</span>' : ""}${vinetaEstilo(k) ? `<img src="${esc(vinetaEstilo(k))}" alt="" loading="lazy">` : `<span class="est-sin">🎨</span>`}<b>${esc(k)}${tieneMuestra(k) ? "" : ' <span class="est-boceto">boceto</span>'}</b><small>${esc(ESTILOS_DESC[k] || "")}</small></button>`).join("")}</div>` : ""}</div>`; })()}
    ${campo("escenas", "Escenas (una por línea). Para otro estilo en una sola imagen: «Capítulo 3 [esquema]: …»", String(IMG.escenas ?? "").trim() ? IMG.escenas : escenasDeLibro(l), "area")}
    ${(() => { const cand = piezasDeLibro(l).filter(p => historiasDe(l, p).length >= 3); return cand.length ? `<div class="ip-historias">${cand.map(p => `<label class="chk"><input type="checkbox" data-historias="${esc(p)}"${conHistorias(l).includes(p) ? " checked" : ""}> Una imagen por historia en <b>${esc(p)}</b> (${historiasDe(l, p).length} historias: la primera usa la imagen del capítulo)</label>`).join("")}</div>` : ""; })()}
    <p class="ip-botones"><button type="button" class="b b2" id="escenasAuto" title="Vuelve a poner las escenas que la app saca del texto de cada capítulo">↺ Escenas automáticas</button><button type="button" class="b${hecho[0] ? " b2" : ""}" id="pedirEscenas">${ico("chispa")}Pedir escenas a Claude</button><a class="b b2" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir Claude</a>${hecho[0] ? "" : `<button type="button" class="link" id="escenasOk">Estas escenas ya me valen →</button>`}</p>
    <details class="ip-ajustes"><summary>Ajustes de las imágenes: estilo ${esc(IMG.estilo || estiloPorDefecto(l))}, ${esc((IAS[IMG.ia || "chatgpt"] || [""])[0])}, personajes y ambiente</summary>
      <div class="row"><div class="est-col">${selector("estilo", "Estilo", Object.keys(ESTILOS_IMG).map(k => [k, k]), IMG.estilo || estiloPorDefecto(l))}<p class="est-desc" id="estDesc">${esc(ESTILOS_DESC[IMG.estilo || estiloPorDefecto(l)] || "")}</p></div>
        ${selector("ia", "Para qué IA", Object.entries(IAS).map(([k, [n]]) => [k, n]), IMG.ia || "chatgpt")}
        ${selector("formato", "Formato", [["3:2", "Apaisado 3:2"], ["16:9", "Panorámico 16:9"], ["1:1", "Cuadrado"], ["2:3", "Vertical 2:3 (portada)"]], IMG.formato || "3:2")}</div>
      ${campo("fijos", "Personajes o elementos que se repiten (uno por línea: «Nombre: cómo es»)", IMG.fijos ?? (l.fijos_img || fijosSaga), "area")}
      ${campo("ambiente", "Ambiente general del libro", IMG.ambiente ?? ambientePorDefecto(l))}
      <p class="muted peq-nota">${l.ambiente_img ? `Es tu versión. <button type="button" class="link" id="ambIdea">Volver a sacarlo de la idea del libro</button>` : "Sale de la idea del libro (y de las ideas que le añadas). Si lo cambias, se guarda tu versión."}</p></details>`, "claude")}
  ${paso(1, "Crea las instrucciones", `<p class="ip-ayuda">Convierte cada escena en instrucciones para la IA, con el estilo, el ambiente y los personajes. No copia nada todavía. Si cambias las escenas, vuelve a pulsarlo.</p>
    <p class="ip-botones"><button class="b${hecho[1] ? " b2" : ""}">${IMG.salida ? "Volver a crear" : "Crear prompts"}</button>${IMG.salida ? ` <span class="muted">${IMG.salida.length} imágenes preparadas</span>` : ""}</p>`, "app")}
  </form>
  ${paso(2, gpt ? "Genera las imágenes en ChatGPT" : "Genera las imágenes", !IMG.salida ? `<p class="ip-ayuda">Primero crea las instrucciones (paso 2).</p>` : gpt ? `<p class="ip-ayuda">Copia el mensaje, abre ChatGPT y pégalo en un chat nuevo. Hará la primera imagen; para cada siguiente escribe <b>«sigue»</b>. Descarga cada imagen con el nombre que te indica (portada, capitulo_5…).</p>
    ${tieneMuestra(IMG.estilo) ? `<p class="ip-ayuda">💡 <b>Para que copie mejor el estilo</b>, descarga la imagen de referencia y adjúntala en ChatGPT junto al mensaje: tomará de ella la técnica y la forma de dibujar a los personajes, no su contenido.</p>` : ""}
    <p class="ip-botones"><button class="b${hecho[2] ? " b2" : ""} grande" id="copiarLote">${ico("copiar")}Copiar mensaje para ChatGPT</button>${tieneMuestra(IMG.estilo) ? `<a class="b b2" href="${esc(vinetaEstilo(IMG.estilo))}" download="referencia_${slugEstilo(IMG.estilo)}.jpg">⬇ Imagen de referencia</a>` : ""}<a class="b b2" href="https://chatgpt.com/" target="_blank" rel="noopener">Abrir ChatGPT</a></p>
    <details><summary>Ver o copiar las instrucciones una a una</summary><p><button class="b b2 peq" id="copiarT">Copiar todas por separado</button> <button class="b b2 peq" id="guardarT">Guardar en la Biblioteca</button></p>${IMG.salida.map((p, i) => `<div class="prompt"><b>${esc(p.titulo)}</b> <button class="b b2" data-cp="${i}" style="padding:3px 10px;font-size:12px">Copiar</button><pre>${esc(p.texto)}</pre></div>`).join("")}</details>`
    : `<p class="ip-ayuda">Copia cada instrucción en tu IA de imágenes y descarga cada imagen con el nombre de su pieza.</p><p class="ip-botones"><button class="b" id="copiarT">Copiar todas</button> <button class="b b2" id="guardarT">Guardar en la Biblioteca</button></p>${IMG.salida.map((p, i) => `<div class="prompt"><b>${esc(p.titulo)}</b> <button class="b b2" data-cp="${i}" style="padding:3px 10px;font-size:12px">Copiar</button><pre>${esc(p.texto)}</pre></div>`).join("")}`, "gpt")}
  ${paso(3, "Sube las imágenes al libro", `<p class="ip-ayuda">Elige todas las imágenes descargadas a la vez (o un zip). La app pone cada una en su pieza por su nombre y te deja revisarlo antes de guardar.</p>
    <p class="ip-botones"><button class="b${hecho[3] ? " b2" : ""}" id="imgSubir">${ico("imagenes")}Subir imágenes o zip</button><input type="file" id="imgFile" accept="image/*,.zip,application/zip" multiple hidden> <span class="muted">${subidas} de ${conImg.length} ya en el libro</span>${subidas ? ` <button type="button" class="b b2" id="ordenImg">${ico("imagenes")}Revisar qué imagen va en cada sitio</button>` : ""}</p>`, "app")}`;
};
VISTAS.imagenes_on = () => {
  const f = $("#g"); if (!f) return;
  const guardaForm = () => Object.assign(IMG, leer(f));
  $("[name=libro]").onchange = e => { IMG = { libro: e.target.value }; render(); };
  $("[name=escenas]").style.minHeight = "240px";
  const se = $("[name=estilo]"), marcaEst = () => { const d = $("#estDesc"); if (d) d.textContent = ESTILOS_DESC[se.value] || ""; $("#main").querySelectorAll("[data-est-card]").forEach(c => c.classList.toggle("on", c.dataset.estCard === se.value)); };
  if (se) se.addEventListener("change", () => elegirEstilo(se.value));
  // Elegir un estilo lo deja guardado en el libro (columna estilo_img): es el que usan los prompts a partir de ahora
  const elegirEstilo = k => { guardaForm(); IMG.estilo = k; const lb = libroSel(IMG.libro); if (lb && lb.estilo_img !== k) guardar("libros", { ...lb, estilo_img: k }, true); guardarIMG(); render(); toast("Estilo «" + k + "» guardado para este libro"); };
  $("#main").querySelectorAll("[data-est-card]").forEach(c => c.onclick = () => { IMG.verEst = false; elegirEstilo(c.dataset.estCard); });
  $("#main").querySelectorAll("[data-usa-est]").forEach(b => b.onclick = () => elegirEstilo(b.dataset.usaEst));
  const cm = $("#copMuestras"); if (cm) cm.onclick = () => { navigator.clipboard.writeText(loteMuestras(Object.keys(ESTILOS_IMG).filter(k => !tieneMuestra(k)))); toast("Mensaje copiado: pégalo en ChatGPT y escribe «sigue» para cada muestra"); };
  const sm = $("#subMuestras"); if (sm) { sm.onclick = () => $("#fileMuestras").click(); $("#fileMuestras").onchange = e => subirMuestras(e.target); }
  const ve = $("#verEstilos"); if (ve) ve.onclick = () => { guardaForm(); IMG.verEst = !IMG.verEst; render(); };
  const ai = $("#ambIdea"); if (ai) ai.onclick = async () => { const lb = libroSel(IMG.libro); await guardar("libros", { ...lb, ambiente_img: "" }, true); delete IMG.ambiente; render(); };
  const eo = $("#escenasOk"); if (eo) eo.onclick = () => { guardaForm(); IMG.escenasOk = true; guardarIMG(); render(); };
  $("[name=escenas]").addEventListener("change", () => { guardaForm(); IMG.escenasOk = true; guardarIMG(); render(); });

  const ce = $("#copEj"); if (ce) ce.onclick = () => { navigator.clipboard.writeText($("#estEj").textContent); toast("Ejemplo copiado: pégalo en ChatGPT para ver cómo queda"); };
  const pe = $("#pedirEstilo"); if (pe) pe.onclick = () => { guardaForm(); const l = libroSel(IMG.libro);
    navigator.clipboard.writeText(`${contextoLibro(l)}\n\nENCARGO: Recomiéndame el estilo de ilustración más adecuado para este libro, según su idea, sus destinatarios y su tono. Elige entre estos estilos de mi app (nombre: técnica):\n${Object.keys(ESTILOS_IMG).map(k => `- ${k}: ${ESTILOS_DESC[k] || ESTILOS_IMG[k].split(":")[0]}`).join("\n")}\n\nDame: 1) el estilo recomendado y por qué, en dos frases; 2) dos alternativas; 3) un prompt de ejemplo en inglés, listo para ChatGPT, con una escena concreta de este libro en el estilo recomendado (sin texto dentro de la imagen).`);
    toast("Encargo copiado: pégalo en el hilo de este libro en Claude"); };
  $("#main").querySelectorAll("[data-historias]").forEach(c => c.onchange = async () => { guardaForm(); const lb = libroSel(IMG.libro); await activarHistorias(lb, c.dataset.historias, c.checked);
    IMG.escenas = escenasDeLibro(DB.libros.find(x => x.id === lb.id)); IMG.escenasOk = false; delete IMG.salida; IMG.copiado = false; guardarIMG(); render(); toast(c.checked ? "Escenas añadidas: una por historia" : "Quitadas las escenas por historia"); });
  const ea = $("#escenasAuto"); if (ea) ea.onclick = () => { guardaForm(); IMG.escenas = escenasDeLibro(libroSel(IMG.libro)); IMG.escenasOk = false; delete IMG.salida; IMG.copiado = false; guardarIMG(); render(); toast("Escenas generadas de nuevo a partir del texto del libro"); };
  const oi = $("#ordenImg"); if (oi) oi.onclick = () => ordenarImagenes(libroSel(IMG.libro));
  $("#imgSubir").onclick = () => $("#imgFile").click();
  $("#imgFile").onchange = e => subirImagenesLibro(libroSel(IMG.libro), e.target);
  $("#pedirEscenas").onclick = () => { guardaForm(); const l = libroSel(IMG.libro);
    navigator.clipboard.writeText(`${contextoLibro(l)}\n\nENCARGO: Propón las ilustraciones del libro: portada, contraportada, una por cada capítulo o módulo y 3 extras. Una por línea, con el formato «Pieza: descripción visual concreta de la escena» (quién aparece, qué hace, dónde, momento del día), en español y sin texto dentro de la imagen.${IMG.ambiente ? "\nAmbiente general: " + IMG.ambiente : ""}`);
    toast("Encargo copiado: pega en «Escenas» lo que te devuelva Claude"); };
  f.onsubmit = e => {
    e.preventDefault(); guardaForm();
    const lb = libroSel(IMG.libro);
    const ambGuardar = (IMG.ambiente || "") === ambienteDesdeIdea(lb) ? "" : (IMG.ambiente || "");
    IMG.ambiente = IMG.ambiente || "";
    if (lb && (lb.estilo_img !== IMG.estilo || (lb.ambiente_img || "") !== ambGuardar || (lb.fijos_img || "") !== (IMG.fijos || ""))) guardar("libros", { ...lb, estilo_img: IMG.estilo, ambiente_img: ambGuardar, fijos_img: IMG.fijos || "" }, true);
    const fijos = String(IMG.fijos || "").split("\n").map(x => x.split(":")).filter(x => x.length > 1 && x[1].trim()).map(([n, ...d]) => ({ nombre: n.trim(), aspecto: d.join(":").trim() }));
    const lineas = String(IMG.escenas || "").split("\n").map(x => x.trim()).filter(x => /:\s*\S/.test(x));
    IMG.salida = lineas.map((x, i) => {
      let [titulo, ...resto] = x.split(":"), escena = resto.join(":").trim(), estilo = IMG.estilo;
      const mm = titulo.match(/\[([^\]]+)\]/); // «Capítulo 3 [esquema]: …» cambia el estilo solo en esa imagen
      if (mm) { const k = Object.keys(ESTILOS_IMG).find(e => norm(e).startsWith(norm(mm[1]).trim())); if (k) estilo = k; titulo = titulo.replace(mm[0], "").trim(); }
      const usar = fijos.filter(p => escena.toLowerCase().includes(p.nombre.toLowerCase()));
      const base0 = `Scene: ${escena}.${IMG.ambiente ? " Setting: " + IMG.ambiente + "." : ""}${usar.length ? " Characters: " + usar.map(p => `${p.nombre}: ${p.aspecto}`).join(". ") + " (keep these recurring characters exactly as described)." : ""} ${/esquema/.test(estilo) ? "" : DIVERSIDAD + "."}${planoDe(i, titulo, estilo)} Style: ${estiloPrompt(estilo)}.${/esquema|infograf/.test(estilo) ? "" : " " + SIN_TEXTO + "."}`;
      const base = base0, fmt = /^Portada/.test(titulo) ? "2:3" : IMG.formato;
      return { titulo: titulo.trim(), escena, fmt, estilo, archivo: archivoDe(titulo.trim()), texto: IAS[IMG.ia || "chatgpt"][1](base, fmt) };
    });
    guardarIMG(); render();
  };
  if (IMG.salida) {
    const todo = () => IMG.salida.map(p => `## ${p.titulo}\n${p.texto}`).join("\n\n");
    $("#copiarT").onclick = () => { navigator.clipboard.writeText(todo()); toast("Copiados"); if (!IMG.copiado) { IMG.copiado = true; guardarIMG(); render(); } };
    const cl = $("#copiarLote"); if (cl) cl.onclick = () => { navigator.clipboard.writeText(loteChatGPT(libroSel(IMG.libro))); toast("Mensaje copiado: pégalo en ChatGPT y escribe «sigue» para cada imagen"); if (!IMG.copiado) { IMG.copiado = true; guardarIMG(); render(); } };
    $("#main").querySelectorAll("[data-cp]").forEach(b => b.onclick = () => { navigator.clipboard.writeText(IMG.salida[b.dataset.cp].texto); toast("Copiado"); });
    $("#guardarT").onclick = async () => { const l = libroSel(IMG.libro);
      await guardar("textos", { id: uid("t"), libro: l.id, saga: l.saga || "", nino: "", tipo: "Prompts de imágenes", clase: "prompt", titulo: `Imágenes · ${l.titulo} · ${IMG.estilo}`, contenido: todo(), fecha: new Date().toISOString() }); };
  }
};

// ---------- Biblioteca ----------
let FILTRO = "";
VISTAS.biblioteca = () => {
  const lista = DB.textos.filter(t => !["portada", "imagen", "estado", "estilo"].includes(t.clase) && (!FILTRO || JSON.stringify(t).toLowerCase().includes(FILTRO.toLowerCase()))).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  return `<div class="cabecera"><div><p class="eyebrow">Archivo</p><h2>Biblioteca</h2></div></div>
  <p class="ayuda">${ico("guia")}<span>Todo lo que has guardado: textos de piezas, notas del generador y prompts de imágenes. Para trabajar un libro, entra mejor por «Mis libros»; aquí sirve para buscar y copiar.</span></p>
  <div class="panel"><input id="q" placeholder="Buscar por libro, tipo o palabra…" value="${esc(FILTRO)}"></div>
  ${lista.length ? "" : '<p class="muted">Aún no hay textos guardados. Créalos desde los generadores.</p>'}
  ${lista.map(t => `<div class="prompt"><b>${esc(t.titulo)}</b> <span class="tag">${esc(t.clase)}</span><span class="tag">${esc(((DB.libros.find(x => x.id === t.libro) || {}).titulo) || nombreSaga(t.saga))}</span>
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
VISTAS.ajustes = () => `<div class="cabecera"><div><p class="eyebrow">Archivo</p><h2>Ajustes</h2></div></div>
  <div class="panel"><h3>Conexión con la Sheet</h3>
    <label>URL de la aplicación web de Apps Script<input id="api" value="${esc(API)}" placeholder="https://script.google.com/macros/s/…/exec"></label>
    <button class="b" id="conectar">Guardar y sincronizar</button>
    <p class="muted">La contraseña se pide al entrar. Para cambiarla, edita la línea <code>const CLAVE</code> de Code.gs, crea una versión nueva de la implementación y vuelve a entrar.</p>
    <details class="ayuda-hd"><summary>Guardar los originales de las imágenes en alta resolución (Drive)</summary>
      <p class="muted">Desde la versión 52, al subir una imagen la app guarda una copia reducida en la Sheet y el original (hasta 3000 px) en Drive, carpeta «Gestor de Libros · Imágenes HD». Así la maquetación no depende de un zip. Para activarlo, una sola vez: abre la Sheet → Extensiones → Apps Script → pega el Code.gs nuevo (<a href="https://github.com/escuelaydeportesevilla-ui/libros-maestra/blob/main/apps-script/Code.gs" target="_blank" rel="noopener">está aquí</a>) conservando tu línea <code>const CLAVE</code> → Guardar → Implementar → Gestionar implementaciones → lápiz → Versión: nueva → Implementar, y acepta el permiso de Drive. La URL no cambia.</p></details>
  </div>
  <div class="panel"><h3>Instalar la app</h3>
    <p class="muted">En el ordenador (Chrome o Edge): icono de instalar en la barra de direcciones. En Android: menú ⋮ → «Instalar aplicación». En iPhone o iPad (Safari): Compartir → «Añadir a pantalla de inicio».</p>
    <button class="b b2" id="instalar2" ${INSTALAR ? "" : "hidden"}>Instalar ahora</button></div>
  <div class="panel"><h3>Ayuda</h3><p class="muted">¿Dudas sobre qué hacer en la app y qué en Claude?</p>
    <button class="b b2" id="verGuia">${ico("guia")}Ver «Cómo se trabaja»</button> <button class="link" id="verBienv">Volver a mostrar la bienvenida</button></div>
  <div class="panel"><h3>Copia de seguridad</h3>
    <button class="b b2" id="exp">Descargar todo (JSON)</button>
    <label>Importar JSON<input type="file" id="imp" accept=".json"></label></div>`;
VISTAS.ajustes_on = () => {
  $("#verGuia").onclick = () => ir("guia");
  $("#verBienv").onclick = () => { localStorage.removeItem(LS + "-bienvenida"); ir("inicio"); };
  $("#conectar").onclick = async () => { API = $("#api").value.trim(); localStorage.setItem(LS + "-api", API); const r = await cargar(); if (r === "clave") return mostrarLogin("Vuelve a escribir la contraseña."); toast(r === "ok" ? "Conectado" : "Sin conexión"); };
  $("#exp").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(DB, null, 2)], { type: "application/json" })); a.download = "gestor-libros.json"; a.click(); };
  $("#imp").onchange = async e => { const t = await e.target.files[0].text(); DB = JSON.parse(t); guardarLocal(); if (API) await api({ action: "bulk", data: DB }); toast("Importado"); };
  const i2 = $("#instalar2"); if (i2) i2.onclick = instalar;
};

// ---------- instalación como app ----------
let INSTALAR = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); INSTALAR = e; $("#instalar").hidden = false; });
async function instalar() { if (!INSTALAR) return; INSTALAR.prompt(); await INSTALAR.userChoice; INSTALAR = null; $("#instalar").hidden = true; }
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {});

// ---------- actualizaciones: nueva versión de la app y datos frescos de la Sheet ----------
const APP_V = "83"; // súbelo junto con version.json en cada publicación
// El número de versión se ve en la pantalla de entrada y bajo el nombre de la app en el menú
// ---------- «⚠️ Algo no funciona»: copia un informe para pegarlo en el hilo del libro ----------
const ERRORES_APP = [];
addEventListener("error", e => { ERRORES_APP.push(String(e.message || e.error || "error").slice(0, 200)); if (ERRORES_APP.length > 5) ERRORES_APP.shift(); });
addEventListener("unhandledrejection", e => { ERRORES_APP.push(String((e.reason && e.reason.message) || e.reason || "promesa").slice(0, 200)); if (ERRORES_APP.length > 5) ERRORES_APP.shift(); });
function informeFallo(que) {
  const l = LIBRO ? DB.libros.find(x => x.id === LIBRO) : null, m = $("#modal"), abierto = m && m.classList.contains("abierto");
  const modal = abierto ? [(m.querySelector("h2") || {}).textContent, (m.querySelector(".pe-situacion b") || {}).textContent].filter(Boolean).join(" · ") : "";
  return `AVISO DE FALLO EN LA APP (Gestor de Libros)
Qué ha pasado: ${que}

— Datos que añade la app —
Versión: ${APP_V} · ${new Date().toLocaleString("es-ES")}
Pantalla: ${TAB}${l ? ` · libro «${l.titulo}» (${l.id}), estado ${situacion(l).estado}` : ""}${modal ? `\nVentana abierta: ${modal}` : ""}${(document.querySelector("#lector.abierto") ? "\nLector abierto" : "")}
${ERRORES_APP.length ? "Errores técnicos: " + ERRORES_APP.join(" | ") : "Sin errores técnicos registrados."}

(Para el hilo del libro: pásale esto al hilo «Mejorar la app Gestor de Libros» y dile al autor que ya está avisado.)`;
}
document.addEventListener("click", e => { const b = e.target.closest("[data-fallo]"); if (!b) return; e.preventDefault(); e.stopPropagation();
  const que = (prompt("¿Qué ha fallado? Escríbelo en una frase (si no ha fallado nada, pulsa Cancelar):") || "").trim();
  if (!que) return;
  const inf = informeFallo(que);
  navigator.clipboard.writeText(inf).then(() => toast("Aviso copiado: pégalo en el hilo del libro en Claude"), () => prompt("Copia este texto y pégalo en el hilo del libro:", inf)); }, true);
[["#loginVersion", "Versión " + APP_V], ["#appVersion", "v" + APP_V]].forEach(([q, t]) => { const e = document.querySelector(q); if (e) e.textContent = t; });
async function comprobarVersion() {
  try {
    const j = await (await fetch("version.json?t=" + Date.now(), { cache: "no-store" })).json();
    if (String(j.v) === APP_V) return;
    // Sin nada abierto a medias, se actualiza sola; si hay una ventana abierta, aviso bien visible
    const ocupado = $("#modal").classList.contains("abierto") || ($("#lector") && $("#lector").classList.contains("abierto")) || [...document.querySelectorAll("textarea, input[type=text]")].some(x => x === document.activeElement && x.value.trim());
    if (!ocupado && !document.body.classList.contains("bloqueado")) return actualizarApp();
    if (!$("#nuevaVersion")) {
      const b = document.createElement("div"); b.id = "nuevaVersion"; b.className = "nueva-version";
      b.innerHTML = `<span>${ico("chispa")}<b>Hay una versión nueva (${esc(String(j.v))}).</b> Cuando termines lo que estás haciendo, pulsa «Actualizar» (o F5).</span><button class="b peq">Actualizar</button>`;
      b.querySelector("button").onclick = actualizarApp; document.body.appendChild(b);
    }
  } catch {}
}
async function actualizarApp() {
  try { if ("caches" in window) for (const k of await caches.keys()) await caches.delete(k); } catch {}
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r) await r.update(); } catch {}
  location.reload();
}
let ultimoRefresco = Date.now();
async function refrescarDatos() {
  if (Date.now() - ultimoRefresco < 30000) return;
  ultimoRefresco = Date.now();
  if (!CLAVE || !API || $("#modal").classList.contains("abierto") || document.activeElement?.matches("input,textarea,select")) return;
  const r = await cargar(); if (r === "ok") { render(); sincronizarTodos(); }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { comprobarVersion(); refrescarDatos(); } });
setInterval(comprobarVersion, 2 * 60 * 1000);

// ---------- arranque ----------
(async function init() {
  $("#hamb").innerHTML = ico("menu");
  $("#hamb").onclick = () => document.body.classList.toggle("menu-abierto");
  $("#salir").onclick = salir;
  $("#autorMini").onclick = () => ir("autor");
  $("#instalar").onclick = instalar;
  initLogin();
  if (!CLAVE) return mostrarLogin();
  const r = await cargar();
  if (r === "clave") return mostrarLogin("La contraseña ha cambiado. Escríbela de nuevo.");
  entrar();
  comprobarVersion();
})();


// ---------- portada: reducir la imagen para guardarla en la Sheet (máx. ~45.000 caracteres por celda) ----------
function reducirImagen(file, ancho = 300, max = 45000, q0 = .82) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      let w = Math.min(ancho, im.width), q = q0, out = "";
      for (let i = 0; i < 12; i++) {
        const c = document.createElement("canvas"); c.width = w; c.height = Math.round(im.height * w / im.width);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        out = c.toDataURL("image/jpeg", q);
        if (out.length < max) break;
        if (q > .55) q -= .08; else w = Math.round(w * .85);
      }
      URL.revokeObjectURL(url); ok(out);
    };
    im.onerror = mal; im.src = url;
  });
}

// ---------- modo lectura ----------
function driveId(u) { const m = String(u || "").match(/\/d\/([\w-]{20,})|[?&]id=([\w-]{20,})/); return m ? (m[1] || m[2]) : ""; }
// Convierte el texto que devuelve Claude (Markdown sencillo) en páginas legibles: títulos, listas, tablas, recuadros y enlaces.
function enLinea(t) {
  let h = esc(t);
  const enlaces = [];
  const guarda = html => `\u0000${enlaces.push(html) - 1}\u0000`;
  const corto = u => { try { const x = new URL(u.replace(/&amp;/g, "&")); return x.hostname.replace(/^www\./, "") + (x.pathname.length > 1 ? "/…" : ""); } catch { return u; } };
  h = h.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, txt, u) => guarda(`<a href="${u}" target="_blank" rel="noopener">${txt}</a>`));
  h = h.replace(/https?:\/\/[^\s<>()]+[^\s<>().,;:]/g, u => guarda(`<a href="${u}" target="_blank" rel="noopener" class="url">${corto(u)}</a>`));
  h = h.replace(/\[(VERIFICAR[^\]]*)\]/gi, '<mark class="verificar">$1</mark>');
  h = h.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:]|$)/g, "$1<i>$2</i>");
  return h.replace(/\u0000(\d+)\u0000/g, (_, i) => enlaces[i]);
}
const esCabeceraLec = x => { const t = x.trim(); return /^#{1,4}\s/.test(t) || /^(-{3,}|\*{3,})$/.test(t) || /^\*PARTE\b/i.test(t) || (/^\*\*[^*]+\*\*:?$/.test(t) && t.length < 94 && !/[.;]\*\*$/.test(t)); };
function parrafos(texto) {
  const lineas = String(texto || "").replace(/\r/g, "").split("\n"), out = [];
  const esFila = x => /^\s*\|.*\|\s*$/.test(x), esSep = x => /^\s*\|?[\s:|-]+\|?\s*$/.test(x) && x.includes("-");
  const esItem = x => /^\s*([•\-*·]|\d+[.)])\s+/.test(x);
  const esRecuadro = x => /^(RECUERDA|IMPORTANTE|NOTA|OJO|ATENCIÓN|CONSEJO|IDEA CLAVE|CASO PRÁCTICO|ACTIVIDAD|AUTOEVALUACIÓN)\b/.test(x.trim());
  const mayus = x => x.length > 3 && x.length < 90 && /[A-ZÁÉÍÓÚÑ]/.test(x) && x === x.toUpperCase();
  let i = 0;
  const lista = () => {
    const items = []; let num = /^\s*\d/.test(lineas[i]);
    while (i < lineas.length && (esItem(lineas[i]) || (lineas[i].trim() && !esFila(lineas[i]) && items.length && /^\s{2,}|^[^\s•\-*|#]/.test(lineas[i]) && !esRecuadro(lineas[i]) && !mayus(lineas[i].trim()) && lineas[i - 1].trim()))) {
      if (esItem(lineas[i])) items.push(lineas[i].replace(/^\s*([•\-*·]|\d+[.)])\s+/, "")); else items[items.length - 1] += "<br>" + lineas[i].trim();
      i++;
    }
    return `<${num ? "ol" : "ul"}>${items.map(x => `<li>${enLinea(x).replace(/&lt;br&gt;/g, "<br>")}</li>`).join("")}</${num ? "ol" : "ul"}>`;
  };
  while (i < lineas.length) {
    const ln = lineas[i], tr = ln.trim();
    if (!tr) { i++; continue; }
    // «### 💡 Reflexión» o «💡 Reflexión» en una línea suelta: mismo recuadro que «**💡 Reflexión**»
    const caja = (/^#{1,4}\s+(💡|📌|🛠)/u.test(tr) || (/^(💡|📌|🛠)/u.test(tr) && tr.length < 90 && !/[.;]$/.test(tr) && !(lineas[i + 1] || "").trim())) ? tr.replace(/^#+\s*/, "").replace(/\*\*/g, "").replace(/:$/, "").trim() : "";
    if (caja) { i++; const sub = []; while (i < lineas.length && !esCabeceraLec(lineas[i]) && !/^(💡|📌|🛠|🔑)/u.test(lineas[i].trim())) sub.push(lineas[i++]);
      out.push(`<aside class="reflexion${/^📌/u.test(caja) ? " r-llevar" : /^🛠/u.test(caja) ? " r-practica" : ""}"><p class="reflexion-tit">${enLinea(caja)}</p>${parrafos(sub.join("\n"))}</aside>`); continue; }
    if (/^#{1,4}\s/.test(tr)) { const n = tr.match(/^#+/)[0].length; out.push(`<h${n < 3 ? 3 : 4}>${enLinea(tr.replace(/^#+\s*/, ""))}</h${n < 3 ? 3 : 4}>`); i++; continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(tr)) { out.push("<hr>"); i++; continue; }
    if (esFila(ln)) {
      const filas = []; while (i < lineas.length && esFila(lineas[i])) { if (!esSep(lineas[i])) filas.push(lineas[i].trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim())); i++; }
      const [cab, ...cuerpo] = filas;
      out.push(`<div class="tabla"><table><thead><tr>${cab.map(c => `<th>${enLinea(c)}</th>`).join("")}</tr></thead><tbody>${cuerpo.map(f => `<tr>${f.map(c => `<td>${enLinea(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }
    if (esRecuadro(tr)) {
      const m = tr.match(/^([^:]+?)(?::\s*(.*))?$/); const tit = m[1].length < 40 ? m[1] : tr.split(":")[0];
      const resto = tr.length > tit.length ? tr.slice(tit.length).replace(/^:\s*/, "") : "";
      i++; let cuerpo = resto ? `<p>${enLinea(resto)}</p>` : "";
      while (i < lineas.length && lineas[i].trim()) { if (esItem(lineas[i])) cuerpo += lista(); else { cuerpo += `<p>${enLinea(lineas[i].trim())}</p>`; i++; } }
      out.push(`<aside class="recuadro"><p class="recuadro-tit">${enLinea(tit)}</p>${cuerpo}</aside>`);
      continue;
    }
    if (esItem(ln) && !(/^\s*\d+[.)]\s/.test(ln) && (!lineas[i + 1] || !lineas[i + 1].trim()) && tr.length < 90 && !/[.:]$/.test(tr) && !(lineas[i - 1] || "").trim() && !esItem(lineas[i + 2] || ""))) { out.push(lista()); continue; }
    // Línea entera en negrita y corta: subtítulo. «💡 …» abre un recuadro de reflexión hasta el siguiente subtítulo.
    const neg = tr.match(/^\*\*([^*]+?)\*\*:?$/);
    if (neg && neg[1].length < 90 && !/[.;]$/.test(neg[1].trim())) {
      const t = neg[1].trim(); i++;
      // «💡 Reflexión», «📌 Para llevar» y «🛠️ En la práctica» abren un recuadro hasta el siguiente subtítulo
      if (/^(💡|📌|🛠)/u.test(t)) { const sub = []; while (i < lineas.length && !esCabeceraLec(lineas[i])) sub.push(lineas[i++]);
        out.push(`<aside class="reflexion${/^📌/u.test(t) ? " r-llevar" : /^🛠/u.test(t) ? " r-practica" : ""}"><p class="reflexion-tit">${enLinea(t)}</p>${parrafos(sub.join("\n"))}</aside>`); continue; }
      out.push(`<h4${/^🔑/u.test(t) ? ' class="h-clave"' : ""}>${enLinea(t)}</h4>`); continue;
    }
    const cur = tr.match(/^\*([^*]+)\*$/);
    if (cur) { out.push(/^PARTE\b/i.test(cur[1].trim()) ? `<p class="parte-lin">${enLinea(cur[1])}</p>` : `<p class="entradilla">${enLinea(cur[1])}</p>`); i++; continue; }
    // Bloque de una sola línea corta: título (numerado o en mayúsculas)
    const sola = !(lineas[i + 1] || "").trim();
    if (sola && (mayus(tr) || (/^\d+(\.\d+)*[.)]?\s+\S/.test(tr) && tr.length < 90 && !/[.:;]$/.test(tr)))) { out.push(`<h${mayus(tr) ? 3 : 4}>${enLinea(tr)}</h${mayus(tr) ? 3 : 4}>`); i++; continue; }
    const par = []; while (i < lineas.length && lineas[i].trim() && !esFila(lineas[i]) && !(par.length && (esItem(lineas[i]) || esRecuadro(lineas[i])))) { par.push(enLinea(lineas[i].trim()).replace(/^([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ ]{2,30}:)/, '<b class="etiqueta">$1</b>')); i++; }
    out.push(`<p>${par.join("<br>")}</p>`);
  }
  return out.join("");
}
// Cuerpo de una pieza con una imagen antes de cada historia «### » que la tenga (la n.º 1 usa la de la pieza)
function cuerpoConHistorias(t) {
  if (!t.subs || !Object.keys(t.subs).length) return parrafos(t.cuerpo);
  const lin = t.cuerpo.split("\n"), out = []; let k = 0, tramo = [];
  lin.forEach(x => { if (/^###\s+\S/.test(x)) { k++; if (t.subs[k]) { out.push(parrafos(tramo.join("\n")), `<img class="lectura-img img-historia" src="${esc(t.subs[k])}" alt="">`); tramo = []; } } tramo.push(x); });
  out.push(parrafos(tramo.join("\n"))); return out.join("");
}
// El libro (o una sola pieza, «solo») en HTML de lectura
function htmlLectura(l, solo) {
  const id = solo ? "" : driveId(l.pdf);
  let cuerpo;
  if (id) cuerpo = `<iframe src="https://drive.google.com/file/d/${id}/preview" allow="autoplay" title="${esc(l.titulo)}"></iframe>`;
  else {
    const orden = solo ? [solo] : piezasDeLibro(l);
    let txt = orden.filter(pz => pz !== "Portada" || textoPieza(l, pz)).map(pz => ({ tipo: pz, tx: textoPieza(l, pz), img: pz === "Portada" ? "" : imagenPieza(l, pz), subs: Object.fromEntries(subPiezas(l, pz).map(x => [x.match(RE_SUB)[2], imagenPieza(l, x)]).filter(x => x[1])) })).filter(x => x.tx || x.img);
    if (txt.length > 2) txt = txt.filter(x => x.tipo !== "Índice"); // la app monta el índice clicable
    // Apertura de cada pieza: su primer «## Título» pasa a ser el título grande y una línea «*PARTE …*» al principio, la portadilla de la parte.
    txt.forEach(t => { let c = t.tx ? t.tx.contenido : "";
      const m1 = c.match(/^\s*#{1,3}\s+(.+)\n/); if (m1) { t.titulo = m1[1].replace(/\*\*/g, "").trim().replace(/^(Capítulo|Módulo|Unidad)\s+\d+\s*[.:·–-]\s*/i, ""); c = c.slice(m1[0].length); }
      const m2 = c.match(/^\s*\*\s*(PARTE\b[^*]+)\*\s*\n/i); if (m2) { t.parte = m2[1].trim(); c = c.slice(m2[0].length); }
      t.cuerpo = c; });
    // «Introducción · Parte II»: va tras la portadilla de esa parte, antes de su primer capítulo, y se lleva la portadilla
    txt.filter(t => /^Introducci[oó]n.*\bparte\s+([IVXLC\d]+)/i.test(t.tipo)).forEach(t => {
      const n = t.tipo.match(/\bparte\s+([IVXLC\d]+)/i)[1].toUpperCase(), de = txt.find(x => x !== t && x.parte && new RegExp("^PARTE\\s+" + n + "\\b", "i").test(x.parte));
      if (!de) return; txt.splice(txt.indexOf(t), 1); txt.splice(txt.indexOf(de), 0, t); if (!t.parte) t.parte = de.parte; de.parte = "";
    });
    const NUM_TXT = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco"];
    const etiqueta = t => { const m = t.tipo.match(/^(Capítulo|Módulo|Unidad) (\d+)$/); return m && NUM_TXT[+m[2]] ? `${m[1]} ${NUM_TXT[+m[2]]}` : t.tipo; };
    cuerpo = txt.length ? `<article class="lectura" id="top-lectura">${solo ? "" : `${portadaImg(l) ? `<img class="lectura-portada" src="${esc(portadaImg(l))}" alt="">` : ""}<h1>${esc(l.titulo)}</h1>${l.lema ? `<p class="lema">${esc(l.lema)}</p>` : ""}`}
      ${txt.length > 2 ? `<nav class="lectura-indice"><p class="eyebrow">Índice</p><ul>${txt.map((t, i) => `${t.parte ? `<li class="idx-parte">${esc(t.parte)}</li>` : ""}<li><a href="#sec-${i}"><span>${esc(t.tipo)}</span>${t.titulo ? ` ${esc(t.titulo)}` : ""}</a></li>`).join("")}</ul></nav>` : ""}
      ${txt.map((t, i) => `${t.parte ? `<div class="parte-portadilla"><span>${esc(t.parte.split(/\s*[·:–-]\s*/)[0])}</span><b>${esc(t.parte.split(/\s*[·:–-]\s*/).slice(1).join(" · "))}</b></div>` : ""}<section id="sec-${i}" class="${t.titulo ? "con-apertura" : ""}${/^Dedicatoria/.test(t.tipo) ? " dedicatoria" : ""}"><div class="apertura"><p class="eyebrow">${esc(etiqueta(t))}${txt.length > 2 ? ` <a class="al-indice" href="#top-lectura">↑ Índice</a>` : ""}</p>${t.titulo ? `<h2>${enLinea(t.titulo)}</h2><span class="orla"></span>` : ""}</div>${t.img ? `<img class="lectura-img" src="${esc(t.img)}" alt="">` : ""}<div class="cuerpo">${t.cuerpo ? cuerpoConHistorias(t) : ""}</div></section>`).join("")}</article>`
      : `<div class="lectura vacia">${ico("catalogo")}<h2>Aún no hay nada que leer</h2><p>Este libro todavía no tiene PDF ni textos guardados. Usa «Escribir con Claude» en sus piezas y guarda los resultados: aparecerán aquí en orden. Cuando tengas el PDF final, pega su enlace de Drive en «Editar datos».</p></div>`;
  }
  return { id, cuerpo };
}
function abrirLectura(l) {
  const { id, cuerpo } = htmlLectura(l), m = $("#lector");
  m.innerHTML = `<header><button class="link" id="cerrarLector">${ico("volver")}Volver</button><b>${esc(l.titulo)}</b>${l.edicion ? `<span class="tag">${esc(l.edicion)}</span>` : ""}${id ? `<a class="link" href="https://drive.google.com/file/d/${id}/view" target="_blank" rel="noopener">Abrir en Drive</a>` : "<span></span>"}</header><div class="lector-cuerpo">${cuerpo}</div>`;
  m.classList.add("abierto"); document.body.style.overflow = "hidden";
  $("#cerrarLector").onclick = () => { m.classList.remove("abierto"); m.innerHTML = ""; document.body.style.overflow = ""; };
}

// Leer una sola pieza en una ventana aparte (sin mostrar el texto en el editor). alLibro/rehacer: botones al pie.
function leerPiezaAparte(l, pieza, alLibro, rehacer) {
  const { cuerpo } = htmlLectura(l, pieza);
  // Los estilos de la app van dentro de la ventana (una ventana en blanco no siempre carga la hoja de estilos)
  const css = [...document.styleSheets].map(h => { try { return [...h.cssRules].map(r => r.cssText).join("\n"); } catch { return ""; } }).join("\n");
  const pie = `<div class="lectura-pie">${alLibro ? `<button class="b grande" id="lpLibro">✅ Me gusta: al libro</button>` : `<span>✅ Esta parte ya está en el libro</span>`}<button class="b b2" id="lpRehacer">↺ Rehacer esta parte</button><button class="link" id="lpCerrar">Cerrar</button></div>`;
  const doc = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(pieza)} · ${esc(l.titulo)}</title><style>${css}</style></head><body class="ventana-lectura"><p class="lectura-cab"><b>${esc(l.titulo)}</b> · ${esc(pieza)}</p><div class="lector-cuerpo">${cuerpo}</div>${pie}</body></html>`;
  const w = window.open("", "_blank");
  const conectar = (d, cerrarV) => {
    const b1 = d.getElementById("lpLibro"); if (b1) b1.onclick = () => { cerrarV(); alLibro(); };
    d.getElementById("lpRehacer").onclick = () => { cerrarV(); rehacer(); };
    d.getElementById("lpCerrar").onclick = cerrarV;
  };
  if (w) { w.document.open(); w.document.write(doc); w.document.close(); conectar(w.document, () => { w.close(); window.focus(); }); return; }
  // Si el navegador bloquea la ventana, se abre encima de la app
  const m = $("#lector");
  m.innerHTML = `<header><b>${esc(pieza)}</b><span>${esc(l.titulo)}</span><span></span></header><div class="lector-cuerpo">${cuerpo}</div>${pie}`;
  m.classList.add("abierto", "sobre-modal"); document.body.style.overflow = "hidden";
  conectar(document, () => { m.classList.remove("abierto", "sobre-modal"); m.innerHTML = ""; document.body.style.overflow = ""; });
}


// ---------- Revisión final del PDF (antes de publicar) ----------
// libros.revision = JSON {pdf, fecha, ok, fallos[], texto}. Vale solo para el PDF con el que se hizo (si cambia el enlace, hay que repetirla).
const revisionDe = l => { try { return JSON.parse(l.revision || "{}"); } catch { return {}; } };
const revisionVigente = l => { const r = revisionDe(l); return r.pdf && r.pdf === driveId(l.pdf) ? r : null; };
const revisadoOk = l => { const r = revisionVigente(l); return !!(r && r.ok); };
function puedeVender(l) {
  if (!puedeTerminar(l)) return false;
  if (revisadoOk(l)) return true;
  toast(driveId(l.pdf) ? "Antes de ponerlo a la venta, pasa la «🔍 Revisión final» del PDF y que salga sin fallos" : "Antes de ponerlo a la venta hace falta el PDF final y su «🔍 Revisión final»");
  return false;
}
function encargoRevisionFinal(l) {
  return `REVISIÓN FINAL ANTES DE PUBLICAR · «${l.titulo}»${l.edicion ? " · edición " + l.edicion : ""}
Te adjunto el PDF final del libro (${(TIPOS_LIBRO[l.tipo] || {}).nombre || l.tipo}, formato ${l.formato || "?"}, para Amazon KDP). Revísalo ENTERO, página a página, con ojo de corrector profesional y de maquetador. No resumas ni elogies: busca fallos.

REVISA:
1. Ortografía: tildes, mayúsculas, erratas, palabras repetidas o pegadas.
2. Gramática y estilo: concordancias, tiempos verbales, frases cortadas o sin terminar, repeticiones cercanas.
3. Puntuación y espacios: comillas «» coherentes, rayas de diálogo, espacios dobles, espacio antes de signo, puntos suspensivos, guiones de corte mal puestos.
4. Coherencia: nombres de personajes y lugares, cifras, fechas, numeración de capítulos y apartados, referencias cruzadas, índice frente a títulos y páginas reales.
5. Formato: títulos y subtítulos, líneas viudas y huérfanas, títulos solos al pie de página, páginas en blanco o casi vacías, saltos de página, sangrías, alineación, listas, tablas partidas.
6. Estilos y colores: tipografías y tamaños coherentes, colores de títulos y recuadros iguales en todo el libro, contraste suficiente, recuadros 💡/🛠️/📌 bien cerrados.
7. Imágenes: que correspondan a su capítulo y escena, sin texto incrustado, sin recortes raros, sin pixelado visible, bien colocadas.
8. Preliminares y cubierta: portada, portadilla, página de copyright (ISBN, edición, año, sin huecos [ ]), dedicatoria, contraportada.
9. Restos de trabajo: corchetes [ ], [comprobar], «por escribir», notas para el autor, texto de conversación con una IA.
10. Requisitos de KDP: tamaño de página igual al formato, márgenes interiores suficientes, sangrado si hay fondos o imágenes al borde, sin marcas de corte.
11. MAQUETACIÓN COMPLETA: que TODO el texto de la app esté en el PDF. Compara pieza a pieza el PDF con los textos de la app (están en la Sheet; abajo, al final, va cómo encontrarlos y una ficha de cada pieza): piezas que falten, párrafos, líneas o palabras perdidas o cortadas, sobre todo en los cambios de página (lee siempre el final de cada página junto con el principio de la siguiente: la frase tiene que seguir bien), listas o tablas incompletas, recuadros sin su texto. Cada texto que falte o esté cortado es un fallo: di la página y qué falta.

NO SON FALLOS DEL PDF (van aparte, en «PENDIENTES PARA PUBLICAR», y no impiden el «LISTO»): el ISBN que KDP aún no ha asignado, que a KDP se sube el interior de imprenta y no este PDF de lectura, la cubierta envolvente con lomo, la ficha de venta y cualquier otro trámite de la publicación. El veredicto juzga solo este PDF: si su único problema son esos pendientes, el veredicto es LISTO PARA PUBLICAR.

RESPONDE EXACTAMENTE CON ESTE FORMATO (la app lo lee):
VEREDICTO: LISTO PARA PUBLICAR   (o)   VEREDICTO: HAY QUE CORREGIR
=== FALLOS ===
- Pág. N · Tipo de fallo · Dice: «…» → Debe decir: «…»
(un fallo por línea, en orden de página; si no hay ninguno, escribe «- Ninguno»)
=== PENDIENTES PARA PUBLICAR ===
- trámites que no son fallos del PDF (ISBN, interior de imprenta, cubierta envolvente…), o «- Ninguno»
=== RESUMEN ===
Dos o tres líneas con lo más importante.

${textosParaRevision(l)}`;
}
// Textos vigentes de cada pieza (la app es la referencia), para comprobar que la maqueta no ha perdido nada
function textosParaRevision(l) {
  // Sin pegar los textos enteros (un libro grande no cabe en un mensaje de Claude): se leen de la Sheet y aquí va una ficha corta por pieza para comprobarlas
  const ps = piezasDeLibro(l).filter(x => !/^Prompts de imágenes/.test(x)).map(x => [x, textoPieza(l, x)]).filter(([, t]) => t && String(t.contenido || "").trim());
  if (!ps.length) return "TEXTOS DEL LIBRO EN LA APP: no hay textos guardados en la app; revisa la integridad con el índice y la continuidad entre páginas.";
  const lineas = c => String(c).split("\n").map(x => x.replace(/[#*>_|]/g, "").trim()).filter(x => x.length > 3);
  const corta = x => x.length > 90 ? x.slice(0, 90) + "…" : x;
  return `TEXTOS DEL LIBRO EN LA APP (la referencia): léelos COMPLETOS en la Sheet «Libros Infantiles · Maestra», pestaña textos, filas con libro = ${l.id} y clase «texto» (de cada pieza, la de fecha más reciente). Compáralos con el PDF pieza a pieza.
Para comprobar, cada pieza con sus palabras, cómo empieza y cómo acaba:
` + ps.map(([x, t]) => { const ln = lineas(t.contenido); return `- ${x} · ${palabras(t.contenido)} palabras · empieza «${corta(ln[0] || "")}» · acaba «${corta(ln[ln.length - 1] || "")}»`; }).join("\n") + "\n(Recuerda: responde SOLO con el formato VEREDICTO / FALLOS / PENDIENTES / RESUMEN de arriba.)";
}
function encargoCorreccionFinal(l, r) {
  return `CORRECCIONES DEL PDF FINAL · «${l.titulo}»
En la revisión final salieron estos fallos:
${(r.fallos || []).map(x => "- " + x).join("\n")}

1. Corrígelos todos en la maquetación y rehaz el PDF de lectura y el de imprenta. Dame el enlace nuevo del PDF de lectura en Drive.
2. Si algún fallo está en el TEXTO de una pieza (no solo en la maqueta), dame además el texto COMPLETO corregido de esa pieza, con la cabecera «=== PIEZA: nombre exacto de la pieza ===», para pegarlo en la app (la app es la referencia: el texto corregido tiene que quedar guardado allí).
3. Antes de darme el PDF nuevo, comprueba que está TODO el texto de la app: ninguna pieza, párrafo, línea ni palabra perdida o cortada, sobre todo al pasar de página (el final de cada página tiene que enlazar bien con el principio de la siguiente).`;
}
function leerRevisionFinal(t) {
  const txt = String(t || ""), v = (txt.match(/VEREDICTO:\s*([^\n]+)/i) || [])[1] || "";
  const lista = b => b.split("\n").map(x => x.replace(/^\s*[-*•]\s*/, "").trim()).filter(x => x && !/^ninguno\.?$/i.test(x) && !/^\(/.test(x));
  const bloque = (txt.split(/={3,}\s*FALLOS\s*={3,}/i)[1] || "").split(/={3,}\s*(?:PENDIENTES|RESUMEN)/i)[0];
  const pendientes = lista(((txt.split(/={3,}\s*PENDIENTES[^=]*={3,}/i)[1]) || "").split(/={3,}\s*RESUMEN/i)[0]);
  const fallos = lista(bloque);
  const resumen = ((txt.split(/={3,}\s*RESUMEN\s*={3,}/i)[1]) || "").trim();
  if (!v && !fallos.length) return null;
  return { ok: /listo/i.test(v) && !/corregir/i.test(v) && !fallos.length, fallos, pendientes, resumen, veredicto: v.trim() };
}
function abrirRevisionFinal(l0) {
  const m = $("#modal"), l = () => DB.libros.find(x => x.id === l0.id) || l0;
  const pintar = () => {
    const lb = l(), id = driveId(lb.pdf), r = revisionVigente(lb), vieja = !r && revisionDe(lb).pdf;
    const sit = !id ? ["pendiente", "⏳", "Primero hace falta el PDF final", "Pega el enlace de Drive del PDF de lectura en «Editar datos» (o en el paso «Maqueta el PDF» de la guía) y vuelve aquí."]
      : !r ? ["pendiente", "🔍", vieja ? "El PDF ha cambiado: hay que revisarlo otra vez" : "Falta la revisión final", "1) Descarga el PDF → 2) copia el encargo y pégalo en el hilo del libro en Claude, adjuntando el PDF → 3) pega aquí su respuesta."]
      : r.ok ? ["libro", "✅", "Revisado sin fallos: listo para publicar", `Revisión del ${fechaCorta(r.fecha)}. Ya puedes darlo por terminado y publicarlo.`]
      : ["arreglar", "🔧", `La revisión encontró ${r.fallos.length} ${r.fallos.length === 1 ? "fallo" : "fallos"}`, "1) Copia el encargo de corrección y pégalo en el hilo del libro → 2) pega en la app los textos corregidos que te dé → 3) guarda el enlace del PDF nuevo → 4) vuelve a pasar la revisión."];
    m.innerHTML = `<div class="modal-caja revision-final"><button class="cerrar" aria-label="Cerrar">×</button>
      <p class="eyebrow">${esc(lb.titulo)}</p><h2>🔍 Revisión final del PDF</h2>
      <div class="pe-situacion ${sit[0]}"><span class="pe-sit-ico">${sit[1]}</span><div><b>${esc(sit[2])}</b><p>${esc(sit[3])}</p></div></div>
      ${r && !r.ok ? `<section class="vt-paso"><p class="paso"><b>1</b> Arregla los fallos con Claude ${donde("claude")}</p><ol class="rf-fallos">${r.fallos.map(x => `<li>${esc(x)}</li>`).join("")}</ol>${r.resumen ? `<p class="nota">${esc(r.resumen)}</p>` : ""}${(r.pendientes || []).length ? `<p class="muted"><b>📋 Aparte, pendientes para publicar</b> (no cuentan como fallos): ${esc(r.pendientes.join(" · "))}</p>` : ""}
        <p class="pe-botones"><button class="b" id="rfCorregir">${ico("copiar")}Copiar encargo de corrección</button><a class="b b2" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir Claude</a></p>
        <p class="paso"><b>2</b> Pega los textos corregidos y guarda el PDF nuevo ${donde("app")}</p>
        <p class="pe-botones"><button class="b b2" id="rfTextos">Pegar textos corregidos</button><button class="b b2" id="rfPdf">Guardar enlace del PDF nuevo</button></p>
        <p class="paso"><b>3</b> ¿Claude ya te ha dado una revisión nueva? Pégala aquí ${donde("app")}</p>
        <textarea id="rfPegar" class="pe-texto" placeholder="⬇ PEGA AQUÍ la revisión nueva de Claude (empieza por «VEREDICTO: …»)"></textarea>
        <p><button class="b grande" id="rfGuardar">Guardar la revisión nueva</button></p></section>` : ""}
      ${r && r.ok ? `<section class="vt-paso"><ul class="rf-ok"><li>✅ Sin fallos de ortografía, gramática, formato, espacios, colores ni estilos.</li>${r.resumen ? `<li>${esc(r.resumen)}</li>` : ""}</ul>${(r.pendientes || []).length ? `<div class="nota"><b>📋 Pendientes para publicar</b> (no son fallos del PDF; se hacen al subirlo a KDP):<ul>${r.pendientes.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
        <p class="pe-botones">${["Terminado", "A la venta"].includes(lb.estado) ? "" : `<button class="b grande" id="rfTerminar">✅ Darlo por terminado</button>`}<button class="b b2" id="rfVenta">🛒 Ficha de venta</button></p></section>` : ""}
      ${id && !r ? `<section class="vt-paso"><p class="paso"><b>1</b> Descarga el PDF final ${donde("drive")}</p>
        <p class="pe-botones"><a class="b b2" href="https://drive.google.com/file/d/${id}/view" target="_blank" rel="noopener">Abrir el PDF en Drive</a></p>
        <p class="paso"><b>2</b> Copia el encargo y pégalo en el hilo del libro en Claude, con el PDF adjunto ${donde("claude")}</p>
        <p class="pe-botones"><button class="b" id="rfEncargo">${ico("copiar")}Copiar encargo de revisión</button><a class="b b2" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir Claude</a></p>
        <p class="paso"><b>3</b> Pega aquí la respuesta de Claude ${donde("app")}</p>
        <textarea id="rfPegar" class="pe-texto" placeholder="⬇ PEGA AQUÍ la respuesta de Claude (empieza por «VEREDICTO: …»)"></textarea>
        <p><button class="b grande" id="rfGuardar">Guardar la revisión</button></p></section>` : ""}
      ${r ? `<p class="muted"><button class="link" id="rfRepetir">↺ Repetir la revisión</button></p>` : ""}</div>`;
    m.querySelector(".cerrar").onclick = cerrar; m.onclick = e => { if (e.target === m) cerrar(); };
    const on = (sel, fn) => { const b = $(sel); if (b) b.onclick = fn; };
    on("#rfEncargo", () => { $("#rfPegar").classList.add("pega-aqui"); copiarEncargo(l(), encargoRevisionFinal(l()), "Encargo copiado: pégalo en el hilo del libro y adjunta el PDF"); });
    on("#rfGuardar", async () => { const res = leerRevisionFinal($("#rfPegar").value); if (!res) return toast("No encuentro «VEREDICTO:» ni la lista de fallos: pega la respuesta completa de Claude");
      await guardar("libros", { ...l(), revision: JSON.stringify({ ...res, pdf: driveId(l().pdf), fecha: new Date().toISOString() }) }, true);
      toast(res.ok ? "✅ Revisión guardada: sin fallos" : `Revisión guardada: ${res.fallos.length} fallos por corregir`); pintar(); });
    on("#rfCorregir", () => { copiarEncargo(l(), encargoCorreccionFinal(l(), revisionVigente(l())), "Encargo copiado: pégalo en el hilo de este libro en Claude"); });
    on("#rfTextos", () => pegarCompletadas(l()));
    on("#rfPdf", async () => { const v = prompt("Pega el enlace de Drive del PDF nuevo"); if (!v) return; if (!driveId(v)) return toast("Ese enlace no parece de Drive");
      await guardar("libros", conPdf(l(), v.trim()), true); toast("PDF nuevo guardado: ahora pasa la revisión otra vez"); pintar(); });
    on("#rfRepetir", async () => { await guardar("libros", { ...l(), revision: "" }, true); pintar(); });
    on("#rfTerminar", async () => { if (!puedeTerminar(l())) return; await guardar("libros", { ...l(), estado: "Terminado" }, true); toast("✅ Libro terminado"); pintar(); });
    on("#rfVenta", () => abrirVenta(l()));
  };
  const cerrar = () => { m.classList.remove("abierto"); m.onclick = null; render(); };
  pintar(); m.classList.add("abierto");
}

// ---------- Ficha de venta (Amazon KDP) ----------
// libros.venta = JSON con los datos que pide KDP. Procedimiento habitual: encargo → Claude → pegar → revisar campos → copiar a KDP.
const ventaDe = l => { try { return JSON.parse(l.venta || "{}"); } catch { return {}; } };
const INFANTIL = l => ["cuento", "juvenil"].includes(l.tipo);
function camposVenta(l) {
  const v = ventaDe(l), a = DB.autores.find(x => x.id === l.autor) || {};
  const sub = v.subtitulo ?? (l.lema || ""), tit0 = v.titulo || l.titulo || "";
  // KDP: el título va sin el subtítulo («Título. Subtítulo» → «Título»)
  const tit = sub && tit0.toLowerCase().endsWith(sub.toLowerCase()) && tit0.length > sub.length ? tit0.slice(0, -sub.length).replace(/[\s.:·–-]+$/, "") : tit0;
  return { titulo: tit, subtitulo: sub, serie: v.serie ?? nombreSaga(l.saga),
    autor: v.autor || a.nombre || "", descripcion: v.descripcion || "", palabras: (v.palabras || []).concat(Array(7).fill("")).slice(0, 7),
    categorias: (v.categorias || []).concat(Array(3).fill("")).slice(0, 3), edad: v.edad || "", isbn: v.isbn || "", ia: v.ia || "",
    precio_papel: v.precio_papel || "", coste: v.coste || "", precio_ebook: v.precio_ebook || "", recomendado: v.recomendado || "" };
}
function faltaVenta(l) {
  const c = camposVenta(l), f = [];
  if (!c.titulo) f.push("título"); if (!c.descripcion) f.push("descripción"); if (c.palabras.filter(Boolean).length < 5) f.push("palabras clave");
  if (!c.categorias.filter(Boolean).length) f.push("categorías"); if (INFANTIL(l) && !c.edad) f.push("edad de lectura");
  if (!c.ia) f.push("pregunta sobre IA"); if (!c.precio_papel && !c.precio_ebook) f.push("precio");
  return f;
}
const PASOS_VENTA = 7;
function encargoVenta(l) {
  const tx = x => (textoPieza(l, x) || {}).contenido || "";
  const contra = tx("Contraportada"), indice = tx("Índice"), prologo = (piezasDeLibro(l).find(x => /^Pr[oó]logo/.test(x)) || "");
  return `${contextoLibro(l)}

ENCARGO: prepara la FICHA DE VENTA de este libro para Amazon KDP (tienda principal Amazon.es, en español).

${contra ? "TEXTO DE LA CONTRAPORTADA:\n" + contra.slice(0, 2500) + "\n\n" : ""}${indice ? "ÍNDICE:\n" + indice.slice(0, 3000) + "\n\n" : ""}${prologo && tx(prologo) ? "PRÓLOGO (inicio):\n" + tx(prologo).slice(0, 1500) + "\n\n" : ""}QUÉ NECESITO:
- Subtítulo: claro y con las palabras que buscaría el lector (título + subtítulo, menos de 200 caracteres).
- Descripción para la página de Amazon: como máximo 4.000 caracteres (mejor 1.200-2.000). Gancho en la primera frase, qué va a conseguir el lector, para quién es, qué incluye (lista breve) y una frase final que invite a comprar. Sin reseñas, sin datos de contacto, sin precios ni promesas de «el más vendido». Texto plano con párrafos separados por una línea en blanco.
- 7 palabras clave o frases cortas (2-4 palabras, máximo 50 caracteres cada una) que la gente escribiría en el buscador de Amazon. Sin repetir palabras del título, sin nombres de otros autores ni marcas.
- 3 categorías de Amazon.es, escritas como ruta (por ejemplo «Libros › Deportes y aire libre › Entrenamiento»), de la más concreta a la más general.${INFANTIL(l) ? "\n- Edad de lectura recomendada (de X a Y años)." : ""}
- Precio recomendado en euros para tapa blanda y para Kindle, con una línea de por qué (libros parecidos en Amazon.es).

RESPONDE EXACTAMENTE CON ESTE FORMATO (la app reparte cada bloque en su campo):
=== SUBTÍTULO ===
…
=== DESCRIPCIÓN ===
…
=== PALABRAS CLAVE ===
una por línea, 7 líneas
=== CATEGORÍAS ===
una por línea, 3 líneas${INFANTIL(l) ? "\n=== EDAD ===\nDe X a Y años" : ""}
=== PRECIO ===
Tapa blanda: XX,XX € · Kindle: X,XX € · por qué`;
}
function leerRespuestaVenta(t) {
  const r = {}, partes = String(t || "").replace(/^\s*```\w*\s*$/gm, "").split(/^\s*={3,}\s*(.+?)\s*={3,}\s*$/m);
  for (let i = 1; i < partes.length; i += 2) {
    const k = partes[i].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), v = partes[i + 1].trim();
    const lineas = v.split("\n").map(x => x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").replace(/^["«]|["»]$/g, "").trim()).filter(Boolean);
    if (/subtitulo/.test(k)) r.subtitulo = lineas[0] || "";
    else if (/descripcion/.test(k)) r.descripcion = v;
    else if (/palabras/.test(k)) r.palabras = lineas.slice(0, 7);
    else if (/categor/.test(k)) r.categorias = lineas.slice(0, 3);
    else if (/edad/.test(k)) r.edad = lineas[0] || "";
    else if (/precio/.test(k)) { r.recomendado = v; const np = s => { const m = s && s.match(/(\d+(?:[.,]\d{1,2})?)\s*€/); return m ? m[1].replace(",", ".") : ""; };
      const pap = v.match(/(?:tapa blanda|papel)[^\n·]*/i), kin = v.match(/(?:kindle|ebook|digital)[^\n·]*/i); if (pap) r.precio_papel = np(pap[0]); if (kin) r.precio_ebook = np(kin[0]); }
  }
  return r;
}
// Regalías orientativas (KDP, Amazon.es): tapa blanda 60 % desde 9,99 € y 50 % por debajo, menos la impresión; Kindle 70 % entre 2,99 y 9,99 €, si no 35 %. Sin IVA ni costes de entrega: la calculadora de KDP da la cifra exacta.
function regalias(c) {
  const pp = parseFloat(String(c.precio_papel).replace(",", ".")), co = parseFloat(String(c.coste).replace(",", ".")) || 0, pe = parseFloat(String(c.precio_ebook).replace(",", "."));
  const eur = x => x.toFixed(2).replace(".", ",") + " €";
  return { papel: pp ? `${pp >= 9.99 ? 60 : 50} % − impresión${co ? "" : " (pon el coste)"} ≈ ${eur((pp >= 9.99 ? .6 : .5) * pp - co)} por libro` : "",
    ebook: pe ? `${pe >= 2.99 && pe <= 9.99 ? 70 : 35} % ≈ ${eur((pe >= 2.99 && pe <= 9.99 ? .7 : .35) * pe)} por libro` : "" };
}
async function volverAPdf(l, x) {
  const rv = (() => { try { return JSON.parse(x.revision || "{}"); } catch { return {}; } })();
  const mqAnt = (() => { try { return JSON.parse(x.maqueta || "{}"); } catch { return {}; } })();
  const n = { ...l, pdfs: conHistorial(l), pdf: x.pdf, pdf_fecha: new Date().toISOString(), revision: rv.pdf === driveId(x.pdf) ? JSON.stringify(rv) : l.revision || "", maqueta: JSON.stringify({ ...maquetaDe(l), ...mqAnt, pendiente: false }) };
  n.pdfs = JSON.stringify(JSON.parse(n.pdfs).filter(y => driveId(y.pdf) !== driveId(x.pdf)));
  await guardar("libros", n); toast(rv.pdf === driveId(x.pdf) && rv.ok ? "Has vuelto a ese PDF; su revisión final sin fallos sigue valiendo" : "Has vuelto a ese PDF: toca pasarle la revisión final");
}
function abrirMaqueta(l0) {
  const m = $("#modal"), L = () => DB.libros.find(x => x.id === l0.id) || l0;
  let sel = maquetaDe(L()).opcion;
  const pintar = () => {
    const l = L(), mq = maquetaDe(l), conPDF = !!driveId(l.pdf);
    m.innerHTML = `<div class="modal-caja maqueta"><button class="cerrar" aria-label="Cerrar">×</button>
      <p class="eyebrow">🎨 Maquetación</p><h2>¿Cómo quieres que se vea «${esc(l.titulo)}»?</h2>
      ${conPDF ? `<p class="pe-ayuda">Este libro ya tiene PDF. Si eliges otra opción o escribes indicaciones, habrá que hacer un PDF nuevo y repetir la revisión final: la app te lo irá pidiendo.</p>` : ""}
      ${mq.pendiente && conPDF ? `<p class="re-pend">⏳ Pendiente: maquetar de nuevo con «${esc((MAQUETAS[mq.opcion] || MAQUETAS.actual)[0])}». Cuando tengas el PDF nuevo, pega su enlace.</p>` : ""}
      ${pdfsDe(l).length ? `<div class="vt-paso mq-hist"><p class="paso">↩ ¿No te convence? Vuelve a un PDF anterior</p><ul>${pdfsDe(l).map((x, i) => `<li><a href="https://drive.google.com/file/d/${driveId(x.pdf)}/view" target="_blank" rel="noopener">PDF${x.fecha ? " del " + esc(fechaCorta(x.fecha)) : ""}</a>${(() => { try { const q = JSON.parse(x.maqueta || "{}"); return q.opcion ? " · " + esc((MAQUETAS[q.opcion] || MAQUETAS.actual)[0]) : ""; } catch { return ""; } })()}${(() => { try { return JSON.parse(x.revision || "{}").ok ? " · revisado ✓" : ""; } catch { return ""; } })()} <button class="b b2 peq" data-volver="${i}">Volver a este</button></li>`).join("")}</ul></div>` : ""}
      <div class="vt-paso"><p class="paso"><span class="num">1</span> Si quieres verlas antes, pide muestras <span class="muted">· opcional</span></p>
        <p class="pe-ayuda">${donde("app")} copia el encargo → ${donde("claude")} pégalo en el hilo del libro: te devuelve un PDF con las mismas dos páginas en cada opción.</p>
        <p><button class="b b2 peq" id="mqMuestras">${ico("copiar")}Copiar encargo de muestras</button></p></div>
      <div class="vt-paso"><p class="paso"><span class="num">2</span> Elige una opción y añade tus indicaciones</p>
        <div class="mq-opciones">${Object.entries(MAQUETAS).map(([k, [n, d]]) => `<label class="mq-op${sel === k ? " on" : ""}"><input type="radio" name="mq" value="${k}"${sel === k ? " checked" : ""}><b>${esc(n)}${k === "actual" ? (conPDF ? " · la del PDF de ahora" : " · la de su tipo") : ""}</b><small>${esc(d)}</small></label>`).join("")}</div>
        <label class="mq-ind">Tus indicaciones <span class="muted">(opcional: letra, colores, márgenes, qué destacar…)</span><textarea id="mqInd" placeholder="Por ejemplo: letra algo más grande, títulos en verde oscuro, las tablas que no se partan…">${esc(mq.indicaciones || "")}</textarea></label></div>
      <div class="vt-paso"><p class="paso"><span class="num">3</span> Copia el encargo y pégalo en el hilo del libro</p>
        <p class="pe-ayuda">Al copiarlo se guarda tu elección. Cuando Claude te dé el PDF, pega aquí su enlace.</p>
        <p class="pe-botones"><button class="b grande" id="mqCopiar">${ico("copiar")}Guardar y copiar el encargo de maquetación</button> <button class="b b2" id="mqPdf">Ya tengo el PDF: pegar el enlace</button></p></div></div>`;
    m.querySelector(".cerrar").onclick = cerrar;
    m.querySelectorAll("[data-volver]").forEach(b => b.onclick = async () => { const x = pdfsDe(L())[Number(b.dataset.volver)]; if (!x || !confirm("¿Volver a ese PDF? El actual queda guardado en la lista para poder recuperarlo.")) return; await volverAPdf(L(), x); m.classList.remove("abierto"); m.onclick = null; render(); });
    m.querySelectorAll("[name=mq]").forEach(r => r.onchange = () => { sel = r.value; m.querySelectorAll(".mq-op").forEach(x => x.classList.toggle("on", x.querySelector("input").checked)); });
    // Se copia y se abre el hilo en el mismo clic (el navegador solo deja abrir pestañas así); luego se guarda
    $("#mqMuestras").onclick = async () => { const ant = L().maqueta; const tmp = { ...L(), maqueta: JSON.stringify({ ...maquetaDe(L()), opcion: sel, indicaciones: $("#mqInd").value }) }; copiarEncargo(L(), encargoMuestrasMaqueta(tmp), "Encargo de muestras copiado"); if (tmp.maqueta !== ant) await guardarM(false); };
    $("#mqCopiar").onclick = async () => { const l = L(), ind = $("#mqInd").value, pend = !!(driveId(l.pdf) && (sel !== "actual" || ind.trim()));
      const nuevo = { ...l, maqueta: JSON.stringify({ opcion: sel, indicaciones: ind, pendiente: pend, pdfAntes: pend ? driveId(l.pdf) : "", fecha: new Date().toISOString() }) };
      copiarEncargo(l, encargoMaquetacion(nuevo), "Encargo de maquetación copiado"); await guardar("libros", nuevo, true); m.classList.remove("abierto"); m.onclick = null; render(); };
    $("#mqPdf").onclick = async () => { const v = (prompt("Pega el enlace de Drive del PDF nuevo") || "").trim(); if (!v) return; if (!driveId(v)) return toast("Ese enlace no parece de Drive. Cópialo desde «Compartir» en Drive."); await guardar("libros", conPdf(L(), v)); toast("PDF guardado. Siguiente: la revisión final"); m.classList.remove("abierto"); m.onclick = null; render(); };
  };
  // encargar = se va a maquetar: si el libro ya tiene PDF y se cambia el diseño, queda pendiente un PDF nuevo
  const guardarM = async encargar => { const l = L(), ind = ($("#mqInd") || {}).value || "", cambia = sel !== "actual" || ind.trim();
    const pend = encargar ? !!(driveId(l.pdf) && cambia) : !!maquetaDe(l).pendiente;
    await guardar("libros", { ...l, maqueta: JSON.stringify({ opcion: sel, indicaciones: ind, pendiente: pend, pdfAntes: pend ? driveId(l.pdf) : "", fecha: new Date().toISOString() }) }, true); };
  const cerrar = async () => { const mq = maquetaDe(L()); if (sel !== mq.opcion || (($("#mqInd") || {}).value || "") !== (mq.indicaciones || "")) await guardarM(false); m.classList.remove("abierto"); m.onclick = null; render(); };
  pintar(); m.classList.add("abierto");
}
function abrirVenta(l0) {
  const m = $("#modal"); let c = camposVenta(DB.libros.find(x => x.id === l0.id) || l0), sucio = false;
  const l = () => DB.libros.find(x => x.id === l0.id) || l0;
  const leerForm = () => { m.querySelectorAll("[data-v]").forEach(el => { const k = el.dataset.v, i = el.dataset.i; if (i !== undefined) c[k][+i] = el.value.trim(); else c[k] = el.value.trim(); }); };
  const guardarV = async callado => { leerForm(); const v = { ...c, palabras: c.palabras.filter(Boolean), categorias: c.categorias.filter(Boolean) };
    await guardar("libros", { ...l(), venta: JSON.stringify(v) }, true); sucio = false; if (!callado) toast("Ficha de venta guardada"); };
  const copiaBtn = k => `<button class="link vt-copiar" data-copiar="${k}" title="Copiar para pegarlo en KDP">${ico("copiar")}Copiar</button>`;
  const pintar = () => {
    const f = faltaVenta({ ...l(), venta: JSON.stringify(c) }), rg = regalias(c), hecho = PASOS_VENTA - Math.min(PASOS_VENTA, f.length);
    m.innerHTML = `<div class="modal-caja venta"><button class="cerrar" aria-label="Cerrar">×</button>
      <p class="eyebrow">${esc(l().titulo)}</p><h2>🛒 Ficha de venta · Amazon KDP</h2>
      <div class="pe-situacion ${f.length ? "pendiente" : "libro"}"><span class="pe-sit-ico">${f.length ? "⏳" : "✅"}</span><div><b>${f.length ? `Te ${f.length === 1 ? "falta" : "faltan"}: ${esc(f.join(", "))}` : "Ficha completa: ya puedes copiarla en KDP"}</b>
        <p>${c.descripcion ? "Revisa los campos y usa «Copiar» en cada uno para pegarlo en kdp.amazon.com." : "1) Copia el encargo → 2) pégalo en el hilo del libro en Claude → 3) pega aquí su respuesta y pulsa «Repartir en los campos» → 4) revisa y copia cada campo en KDP."}</p></div></div>
      <div class="vt-barra"><span style="width:${Math.round(hecho / PASOS_VENTA * 100)}%"></span></div>
      ${c.descripcion ? `<details class="vt-otra"><summary>↺ Pedir otra propuesta a Claude</summary>` : ""}<section class="vt-paso"><p class="paso"><b>1</b> ${c.descripcion ? "¿Quieres otra propuesta? Copia el encargo de nuevo" : "Copia el encargo y pégalo en el hilo del libro en Claude"} ${donde("claude")}</p>
        <p class="pe-botones"><button class="b${c.descripcion ? " b2" : ""}" id="vtEncargo">${ico("copiar")}Copiar encargo</button><a class="b b2" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir Claude</a></p></section>
      <section class="vt-paso"><p class="paso"><b>2</b> Pega aquí la respuesta de Claude ${donde("app")}</p>
        <textarea id="vtPegar" class="pe-texto" rows="4" placeholder="⬇ PEGA AQUÍ lo que te devuelva Claude (con los bloques === … ===)"></textarea>
        <p><button class="b${c.descripcion ? " b2" : ""}" id="vtRepartir">Repartir en los campos</button></p></section>${c.descripcion ? "</details>" : ""}
      <section class="vt-paso"><p class="paso"><b>${c.descripcion ? 1 : 3}</b> Revisa y copia en KDP: «Detalles» ${donde("app")}</p>
        <div class="vt-campo"><label>Título <input data-v="titulo" value="${esc(c.titulo)}"></label>${copiaBtn("titulo")}</div>
        <div class="vt-campo"><label>Subtítulo <span class="muted" id="vtLargo">${(c.titulo + c.subtitulo).length}/200 con el título</span><input data-v="subtitulo" value="${esc(c.subtitulo)}"></label>${copiaBtn("subtitulo")}</div>
        <div class="vt-campo"><label>Serie <span class="muted">(opcional)</span><input data-v="serie" value="${esc(c.serie)}"></label>${copiaBtn("serie")}</div>
        <div class="vt-campo"><label>Autor <input data-v="autor" value="${esc(c.autor)}"></label>${copiaBtn("autor")}</div>
        <div class="vt-campo"><label>Descripción <span class="muted" id="vtDesc">${c.descripcion.length}/4.000 caracteres</span><textarea data-v="descripcion" rows="8">${esc(c.descripcion)}</textarea></label>${copiaBtn("descripcion")}</div>
        <div class="vt-campo"><label>Palabras clave <span class="muted">(7 casillas en KDP, hasta 50 caracteres cada una)</span></label><div class="vt-lista">${c.palabras.map((x, i) => `<div><input data-v="palabras" data-i="${i}" value="${esc(x)}" maxlength="50" placeholder="Palabra clave ${i + 1}">${copiaBtn("palabras:" + i)}</div>`).join("")}</div></div>
        <div class="vt-campo"><label>Categorías <span class="muted">(hasta 3; búscalas en KDP con estas rutas)</span></label><div class="vt-lista">${c.categorias.map((x, i) => `<div><input data-v="categorias" data-i="${i}" value="${esc(x)}" placeholder="Categoría ${i + 1}"></div>`).join("")}</div></div>
        ${INFANTIL(l()) ? `<div class="vt-campo"><label>Edad de lectura <input data-v="edad" value="${esc(c.edad)}" placeholder="De 6 a 9 años"></label></div>` : ""}
        <div class="vt-campo"><label>Contenido generado con IA <span class="muted">(KDP lo pregunta: hay que declararlo si la IA creó texto o imágenes, aunque luego lo editaras; no si solo ayudó a corregir o dar ideas)</span>
          <select data-v="ia"><option value="">Elige…</option>${["Sí: texto e imágenes", "Sí: solo imágenes", "Sí: solo texto", "No"].map(o => `<option${c.ia === o ? " selected" : ""}>${o}</option>`).join("")}</select></label></div></section>
      <section class="vt-paso"><p class="paso"><b>${c.descripcion ? 2 : 4}</b> Precio y lo que ganas: «Precios» ${donde("app")}</p>
        ${c.recomendado ? `<p class="nota">Claude recomienda: ${esc(c.recomendado)}</p>` : ""}
        <div class="row"><label>Tapa blanda (€)<input data-v="precio_papel" value="${esc(c.precio_papel)}" inputmode="decimal"></label><label>Coste de impresión (€) <span class="muted">lo da KDP al subir el PDF</span><input data-v="coste" value="${esc(c.coste)}" inputmode="decimal"></label><label>Kindle (€)<input data-v="precio_ebook" value="${esc(c.precio_ebook)}" inputmode="decimal"></label></div>
        <p class="muted" id="vtReg">${rg.papel ? "Tapa blanda: " + esc(rg.papel) + ". " : ""}${rg.ebook ? "Kindle: " + esc(rg.ebook) + ". " : ""}Aproximado: KDP descuenta antes el IVA, así que será algo menos. La <a href="https://kdp.amazon.com/es_ES/help/topic/G201834330" target="_blank" rel="noopener">calculadora de KDP</a> da la exacta.</p></section>
      <section class="vt-paso"><p class="paso"><b>${c.descripcion ? 3 : 5}</b> ISBN ${donde("app")}</p>
        <div class="vt-campo"><label>ISBN de la tapa blanda <span class="muted">(KDP te da uno gratis al crearla; cópialo aquí y en la página de copyright)</span><input data-v="isbn" value="${esc(c.isbn)}"></label></div></section>
      <p class="pe-pie"><button class="b grande" id="vtGuardar">Guardar ficha</button> <a class="b b2" href="https://kdp.amazon.com/es_ES/bookshelf" target="_blank" rel="noopener">Abrir KDP</a></p></div>`;
    m.querySelector(".cerrar").onclick = cerrar;
    m.querySelectorAll("[data-v]").forEach(el => { el.oninput = el.onchange = () => { sucio = true; leerForm();
      $("#vtDesc").textContent = c.descripcion.length + "/4.000 caracteres" + (c.descripcion.length > 4000 ? " ⚠️ demasiado larga" : "");
      $("#vtLargo").textContent = (c.titulo + c.subtitulo).length + "/200 con el título";
      const r = regalias(c); $("#vtReg").firstChild.textContent = (r.papel ? "Tapa blanda: " + r.papel + ". " : "") + (r.ebook ? "Kindle: " + r.ebook + ". " : "") + "Aproximado: KDP descuenta antes el IVA, así que será algo menos. La "; }; });
    m.querySelectorAll("[data-copiar]").forEach(b => b.onclick = () => { leerForm(); const [k, i] = b.dataset.copiar.split(":"), v = i !== undefined ? c[k][+i] : c[k];
      if (!v) return toast("Ese campo está vacío"); navigator.clipboard.writeText(v); toast("Copiado: pégalo en KDP"); });
    $("#vtEncargo").onclick = () => { $("#vtPegar").classList.add("pega-aqui"); $("#vtPegar").focus(); copiarEncargo(l(), encargoVenta(l()), "Encargo copiado: pégalo en el hilo de este libro en Claude"); };
    $("#vtRepartir").onclick = async () => { const pegado = $("#vtPegar").value, r = leerRespuestaVenta(pegado);
      if (!Object.keys(r).length) { const pz = (pegado.match(/={3,}\s*PIEZA:\s*([^=\n]+?)\s*={3,}/i) || [])[1];
        const aviso = !pegado.trim() ? "El cuadro está vacío: pega primero la respuesta de Claude."
          : pz ? `Lo que has pegado es el texto de la pieza «${pz}», no la ficha de venta. Ese texto se pega en «🔍 Revisión final» → «Pegar textos corregidos». Aquí va el bloque que empieza por «=== SUBTÍTULO ===» (puedes pegar el mensaje entero de Claude: la app coge solo lo de la ficha).`
          : "No encuentro los bloques «=== SUBTÍTULO ===», «=== DESCRIPCIÓN ===»… Copia el mensaje entero de Claude y pégalo aquí.";
        let e = $("#vtError"); if (!e) { e = document.createElement("p"); e.id = "vtError"; e.className = "vt-error"; $("#vtPegar").after(e); } e.textContent = "⚠️ " + aviso; return; }
      leerForm(); if (r.palabras) r.palabras = r.palabras.concat(Array(7).fill("")).slice(0, 7); if (r.categorias) r.categorias = r.categorias.concat(Array(3).fill("")).slice(0, 3);
      c = { ...c, ...r }; pintar(); await guardarV(true); toast("Repartido en los campos y guardado. Revísalos"); pintar(); };
    $("#vtGuardar").onclick = async () => { await guardarV(); m.classList.remove("abierto"); m.onclick = null; render(); };
  };
  const cerrar = async () => { if (sucio) await guardarV(true); m.classList.remove("abierto"); m.onclick = null; render(); };
  pintar(); m.classList.add("abierto");
}

// ---------- título automático a partir de la idea ----------
const MAY = "A-ZÁÉÍÓÚÑÜ", MIN = "a-záéíóúñü";
function tituloDesdeIdea(idea, tipo) {
  const txt = String(idea || "").replace(/\s+/g, " ").trim();
  if (!txt) return "Nueva idea";
  const frase = txt.split(/(?<=[.!?])\s/)[0];
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  // 1) Nombres propios de varias palabras («Monitor de Tiempo Libre»), sin contar la primera palabra de la frase
  const re = new RegExp(`[${MAY}][${MIN}]+(?:\\s+(?:de|del|la|las|los|y|el|en)?\\s*[${MAY}][${MIN}]+)+`, "g");
  const instituciones = /^(Junta|Gobierno|Ministerio|Consejería|Ayuntamiento|Diputación|Comunidad|Universidad)\b/;
  const propios = [...frase.matchAll(re)].filter(m => m.index > 0).map(m => m[0]
    .replace(/^(?:Junta|Gobierno|Ministerio|Consejería|Ayuntamiento|Diputación|Comunidad|Universidad)(?:\s+(?:de|del)\s+[A-ZÁÉÍÓÚÑ]\S+)?\s+(?:de|del)\s+(?=[A-ZÁÉÍÓÚÑ])/, ""))
    .filter(p => !instituciones.test(p) && p.includes(" "));
  let tema = propios.pop() || "";
  // 2) Si no, lo que va detrás de «sobre», «acerca de» o «de cómo»
  if (!tema) { const m = frase.match(/\b(?:sobre|acerca de|de cómo|para aprender a)\s+(.+)/i); if (m) tema = m[1]; }
  // 3) Si no, la frase sin los arranques típicos («quiero hacer un libro de…»)
  if (!tema) tema = frase.replace(/^(?:(?:vamos a|quiero|queremos|me gustaría|nos gustaría|voy a|hay que)\s+)?(?:(?:hacer|crear|escribir|elaborar|preparar|diseñar)\s+)?(?:(?:un|una|unos|unas|el|la|los|las|nuestro|nuestros|mi|mis)\s+)?(?:(?:propio|propios)\s+)?(?:(?:libro|libros|cuento|cuentos|manual|manuales|guía|guías|novela)\s+)?(?:(?:de|del|sobre|para)\s+)?/i, "");
  const vacias = /^(que|a|al|con|su|sus|de|del|el|la|los|las|un|una|y|e|o|en|para|por|se|incluso|nivel)$/i;
  tema = tema.replace(/[.,;:!?(].*$/, "").replace(/\s+(?:e incluso|incluso|y también|así como|porque|debido|ya que|por la|por el|por lo)\b.*$/i, "");
  let pal = tema.trim().split(" ").slice(0, 8);
  while (pal.length > 1 && vacias.test(pal[pal.length - 1])) pal.pop();
  tema = pal.join(" ");
  const esPropio = /^[A-ZÁÉÍÓÚÑ]/.test(tema) && propios.length >= 0 && tema.split(" ").filter(w => /^[A-ZÁÉÍÓÚÑ]/.test(w)).length > 1;
  let t = esPropio ? tema : tema.toLowerCase();
  if (!esPropio && (tipo === "formacion" || tipo === "universitario")) t = t.replace(/^(el|la|los|las|un|una)\s+/, "");
  let titulo;
  if (tipo === "formacion") titulo = esPropio ? `Manual del curso de ${t}` : `Manual de ${t}`;
  else if (tipo === "universitario") titulo = `Manual de ${t}`;
  else if (tipo === "familias") titulo = `${cap(t)}: guía para familias`;
  else if (tipo === "profesional") titulo = /^(recomendaciones|consejos|guía|claves|manual)\b/i.test(t) ? cap(t) : `${cap(t)}: guía práctica`;
  else titulo = cap(t);
  return titulo.length > 70 ? titulo.slice(0, 70).replace(/\s\S*$/, "") + "…" : titulo;
}


// ---------- editor de una pieza ----------
const palabras = t => String(t || "").trim().split(/\s+/).filter(Boolean).length;
function textoPieza(l, pieza) {
  return DB.textos.filter(t => t.libro === l.id && t.clase === "texto" && t.tipo === pieza).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""))[0] || null;
}
function abrirPieza(l0, pieza) {
  const m = $("#modal"); marcarUltimo(l0.id, { vista: "pieza", pieza });
  const pintar = () => {
    const l = DB.libros.find(x => x.id === l0.id) || l0, p = progreso(l), s = p.de(pieza), tx = textoPieza(l, pieza);
    const idx = p.piezas.indexOf(pieza), ant = p.piezas[idx - 1], sig = p.piezas[idx + 1];
    const esImgP = x => /^Prompts de imágenes/.test(x);
    const proxima = esImgP(pieza) ? "" : ((siguientePieza(l, pieza) || {}).pieza || "");
    const ec = estadoClaro(l, pieza);
    const opc = tx && /^Dedicatoria/.test(pieza) ? opcionesDe(tx.contenido) : [];
    // Modo de la pantalla: escribir (copiar encargo + cuadro en blanco), elegir (varias opciones), leer (se lee en una ventana aparte)
    const modo = pieza === "Portada" ? "portada" : m.dataset.rehacer === "1" || !tx ? "escribir" : opc.length > 1 ? "elegir" : ec.k === "arreglar" ? "escribir" : "leer";
    const rehaciendo = m.dataset.rehacer === "1" && tx;
    const pasosTxt = `1) «${ec.k === "arreglar" && !rehaciendo ? "Copiar encargo para arreglarla" : "Copiar encargo"}» → 2) pégalo en el hilo del libro en Claude → 3) copia su respuesta y pégala en el cuadro en blanco → 4) «✅ Al libro».`;
    const banner = modo === "portada" ? (ec.k === "libro" ? ["libro", "✅", "Portada lista: ya está en el libro", "Título, lema e imagen guardados. Si cambias algo, pulsa «✅ Al libro» otra vez."]
        : ["pendiente", "🎨", "La portada: título, lema e imagen", "1) Si aún no tienes título, copia el encargo y pide propuestas a Claude (opcional) → 2) escribe el título y el lema que elijas → 3) sube la imagen de portada (la haces con «Prompts de imágenes») → 4) «✅ Al libro»."])
      : modo === "elegir" ? ["arreglar", "🔧", "Elige una de las opciones", `Hay ${opc.length} opciones guardadas. Pulsa «Quedarme con esta» en la que prefieras: se guarda solo esa y pasa al libro.`]
      : modo === "escribir" ? (rehaciendo ? ["pendiente", "↺", "Rehaciendo esta parte", "Empiezas de nuevo: " + pasosTxt + " Lo que pegues sustituirá a la versión actual. Si te arrepientes, pulsa «Cancelar»."]
        : ec.k === "arreglar" ? ["arreglar", "🔧", "Hay que arreglarla", `Fallos: ${ec.av.join(" · ")}. ` + pasosTxt + " El encargo ya le dice a Claude qué corregir."]
        : ["pendiente", "⏳", "Pendiente de escribir", pasosTxt])
      : ec.k === "libro" ? ["libro", "✅", "Terminada: ya está en el libro", "No tienes que hacer nada. Puedes leerla con «📖 Leer». Si has cambiado de idea, pulsa el pequeño «↺ Rehacer»."]
      : ["leer", "👀", "Está escrita y sin fallos: solo tienes que leerla", "1) Pulsa «📖 Leer»: se abre en una ventana aparte → 2) si te gusta, pulsa «✅ Al libro». Si no, «↺ Rehacer»."];
    const gp = guiaActiva(l) ? guiaActual(l) : null, pasoG = gp && gp.auto >= 0 ? gp.pasos[gp.auto] : null;
    m.innerHTML = `<div class="modal-caja pieza-editor"><button class="cerrar" aria-label="Cerrar">×</button>
      <p class="eyebrow">${esc(l.titulo)}</p>
      <div class="pe-situacion ${banner[0]}"><span class="pe-sit-ico">${banner[1]}</span><div><b>${esc(banner[2])}</b><p>${esc(banner[3])}${proxima && modo !== "escribir" ? ` Después irás a «${esc(proxima)}».` : ""}</p></div></div>
      <div class="pe-cab"><h2>${esc(pieza)}</h2>
        <div class="pe-estado"><span class="el-chip ${ec.k}">${ec.ico} ${esc(ec.txt)}</span>${tx && !rehaciendo ? ` <button class="link pe-rehacer-btn" id="peRehacer" title="Empezar de nuevo esta parte: encargo para Claude y cuadro en blanco">↺ Rehacer</button>` : rehaciendo ? ` <button class="link" id="peCancelar">Cancelar</button>` : ""}</div></div>
      <div class="pe-pasos solo">
        ${modo === "portada" ? `<section class="pe-escribir"><p class="paso"><b>1</b> ¿Sin título claro? Pide propuestas a Claude <span class="muted">· opcional</span> ${donde("claude")}</p>
          <p class="pe-botones"><button class="b b2" id="peCopiar">${ico("copiar")}Copiar encargo</button><a class="b b2" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir Claude</a></p>
          <details><summary>Ver el encargo completo</summary><pre id="pePrompt"></pre></details><textarea id="peNotas" hidden></textarea>
          ${tx ? `<p class="pe-botones"><button class="b b2" id="peLeer">📖 Leer el texto de la portada</button></p>` : ""}</section>`
        : modo === "escribir" ? `<section class="pe-escribir">
          <p class="paso"><b>1</b> ${ec.k === "arreglar" && !rehaciendo ? "Copia el encargo para arreglarla" : "Copia el encargo"} y pégalo en el hilo del libro en Claude ${donde("claude")}</p>
          <label>Indicaciones tuyas para Claude (opcional)<textarea id="peNotas" rows="2" placeholder="Por ejemplo: que incluya un caso práctico de un campamento de verano">${esc(m.dataset.notas || "")}</textarea></label>
          <p class="pe-botones"><button class="b" id="peCopiar">${ico("copiar")}${ec.k === "arreglar" && !rehaciendo ? "Copiar encargo para arreglarla" : "Copiar encargo"}</button><a class="b b2" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir Claude</a></p>
          <details><summary>Ver el encargo completo</summary><pre id="pePrompt"></pre></details>
          <p class="paso"><b>2</b> Pega aquí la respuesta de Claude ${donde("app")}</p>
          <p class="pe-pega-aqui" id="pePegaAqui" hidden>⬇ Cuando Claude te responda, copia su texto y <b>pégalo aquí</b>. Luego pulsa «✅ Al libro».</p>
          <textarea id="peTexto" class="pe-texto" placeholder="⬇ PEGA AQUÍ el texto que te devuelva Claude"></textarea>
          <p class="muted" id="peCuenta">${tx ? "Lo que pegues sustituirá a la versión actual." : "Aún no hay texto."}${tx ? ` <button class="link" id="peLeer">📖 Ver la versión actual</button>` : ""}</p>
          <div id="peAvisos"></div>
          <p class="paso"><b>3</b> Pulsa «✅ Al libro» abajo</p>
        </section>` : modo === "elegir" ? `<section class="pe-elegir"><div class="pe-opciones">${opc.map((o, k) => `<div class="pe-op"><b>${esc(o.titulo)}</b><p>${esc(o.texto)}</p><button class="b peq" data-elegir="${k}">Quedarme con esta</button></div>`).join("")}</div></section>`
        : `<section class="pe-leer"><button class="b grande" id="peLeer">📖 Leer «${esc(pieza)}»</button><span class="muted">${palabras(tx.contenido)} palabras · guardada el ${esc(fechaCorta(tx.fecha))} · se abre en una ventana aparte</span></section>`}
        <section class="pe-imagen"><p class="paso">Ilustración de la pieza <span class="muted">· opcional</span></p>
          <div class="pe-img-fila">${imagenPieza(l, pieza) ? `<img src="${esc(imagenPieza(l, pieza))}" alt="">` : `<div class="pe-img-vacia">${ico("imagenes")}</div>`}
            <div><p class="muted">${pieza === "Portada" ? "La imagen de la portada del libro." : "Sale al principio de esta pieza en «Ver el libro»."} Se guarda una copia reducida para verla en la app; el original en alta resolución consérvalo para la imprenta.</p>
              <button class="b b2 peq" id="peSubirImg">${ico("imagenes")}${imagenPieza(l, pieza) ? "Cambiar imagen" : "Subir imagen"}</button>${imagenPieza(l, pieza) ? ` <button class="link" id="peQuitarImg">Quitar</button>` : ""}<input type="file" id="peFileImg" accept="image/*" hidden></div></div>
        </section>
        ${pieza === "Portada" ? `<section class="pe-titulo"><p class="paso">Título y lema elegidos</p>
          <p class="muted">Lo que pongas aquí pasa a ser el título del libro y lo usarán todos los demás encargos (contraportada, prólogo…).</p>
          <div class="row"><label>Título<input id="peTitulo" value="${esc(l.titulo || "")}"></label><label>Lema o subtítulo<input id="peLema" value="${esc(l.lema || "")}"></label></div>
        </section>` : ""}
      </div>
      <div class="pe-pie">
        <span>${ant ? `<button class="link" data-ir-pz="${esc(ant)}">${ico("volver")}${esc(ant)}</button>` : ""}</span>
        <span class="pe-acciones">${tx ? "" : `<button class="link" id="peQuitar" title="Quitar esta pieza de este libro">Quitar pieza</button>`}${modo === "portada" ? (proxima ? `<button class="b b2" id="peHecha">✅ Al libro</button><button class="b grande" id="peHechaSig">✅ Al libro y siguiente →</button>` : `<button class="b grande" id="peHecha">✅ Al libro</button>`)
          : modo === "escribir"
          ? `<button class="b b2" id="peGuardar" title="Guarda lo pegado sin pasarlo al libro todavía">Guardar borrador</button>${proxima ? `<button class="b b2" id="peHecha">✅ Al libro</button><button class="b grande" id="peHechaSig">✅ Al libro y siguiente →</button>` : `<button class="b grande" id="peHecha">✅ Al libro</button>`}`
          : modo === "leer" && ec.k !== "libro" ? `${proxima ? `<button class="b b2" id="peHecha">✅ Al libro</button><button class="b grande" id="peHechaSig">✅ Al libro y siguiente →</button>` : `<button class="b grande" id="peHecha">✅ Al libro</button>`}`
          : proxima ? `<button class="b grande" id="peIrSig">Siguiente: «${esc(proxima)}» →</button>` : ""}</span>
        <span>${sig ? `<button class="link" data-ir-pz="${esc(sig)}">${esc(sig)} →</button>` : ""}</span>
      </div></div>`;
    const notas = () => $("#peNotas") ? $("#peNotas").value.trim() : "";
    const prompt = () => (rehaciendo ? promptPieza(l, pieza) + "\n\nEL AUTOR QUIERE REHACER ESTA PIEZA: escribe una versión nueva." : promptPieza(l, pieza)) + (notas() ? "\n\nINDICACIONES DEL AUTOR PARA ESTA PIEZA: " + notas() : "");
    if ($("#pePrompt")) { $("#pePrompt").textContent = prompt(); $("#peNotas").oninput = () => { m.dataset.notas = $("#peNotas").value; $("#pePrompt").textContent = prompt(); }; }
    const otraPieza = x => { m.dataset.notas = ""; m.dataset.rehacer = ""; pieza = x; pintar(); m.querySelector(".modal-caja").scrollTop = 0; };
    const pr = $("#peRehacer"); if (pr) pr.onclick = () => { m.dataset.rehacer = "1"; pintar(); };
    const pc = $("#peCancelar"); if (pc) pc.onclick = () => { m.dataset.rehacer = ""; pintar(); };
    const pl = $("#peLeer"); if (pl) pl.onclick = () => leerPiezaAparte(l, pieza, modo === "leer" && ec.k !== "libro" ? async () => { await ponEstado("hecho"); toast(`✅ «${pieza}» ya está en el libro`); proxima ? otraPieza(proxima) : cerrar(); } : null, () => { m.dataset.rehacer = "1"; pintar(); });
    m.querySelectorAll("[data-elegir]").forEach(b => b.onclick = async () => { const o = opc[b.dataset.elegir];
      await guardar("textos", { ...tx, contenido: o.texto, fecha: new Date().toISOString() }, true); await ponEstado("hecho"); toast(`✅ Guardada «${o.titulo}» en el libro`); proxima ? otraPieza(proxima) : cerrar(); });
    const avisos = () => { if (!$("#peTexto")) return; const v = $("#peTexto").value, av = revisarPieza(l, pieza, v), op = /^Dedicatoria/.test(pieza) ? opcionesDe(v) : [];
      $("#peAvisos").innerHTML = av.length ? `<div class="pe-avisos">⚠️ <b>Revisa antes de maquetar:</b><ul>${av.map(x => `<li>${esc(x)}</li>`).join("")}</ul>${op.length > 1 ? `<div class="pe-opciones">${op.map((o, k) => `<div class="pe-op"><b>${esc(o.titulo)}</b><p>${esc(o.texto.slice(0, 260))}${o.texto.length > 260 ? "…" : ""}</p><button class="b peq" data-op="${k}">Quedarme con esta</button></div>`).join("")}</div>` : ""}</div>` : "";
      $("#peAvisos").querySelectorAll("[data-op]").forEach(b => b.onclick = () => { $("#peTexto").value = op[b.dataset.op].texto; $("#peTexto").oninput(); toast("Opción elegida: pulsa «Guardar» para quedarte solo con ella"); }); };
    if ($("#peTexto")) { $("#peTexto").oninput = () => { const v = $("#peTexto").value; if (v.trim()) $("#peCuenta").textContent = palabras(v) + " palabras pegadas"; avisos(); }; avisos(); }
    $("#peSubirImg").onclick = () => $("#peFileImg").click();
    $("#peFileImg").onchange = async e => { const f = e.target.files[0]; if (!f) return; toast("Preparando imagen…");
      try { await guardarTexto(); await subirImagenPieza(actual(), pieza, f); toast("Imagen guardada"); pintar(); } catch { toast("No he podido leer esa imagen"); } };
    const qi = $("#peQuitarImg"); if (qi) qi.onclick = async () => { await guardarTexto(); await quitarImagenPieza(actual(), pieza); pintar(); };
    if ($("#peCopiar")) $("#peCopiar").onclick = () => { copiarEncargo(l, prompt(), "Encargo copiado. Pégalo en el hilo del libro en Claude y, cuando te responda, pega su texto en el cuadro marcado");
      const ta = $("#peTexto"), aviso = $("#pePegaAqui"); if (!ta) return; ta.classList.add("pega-aqui"); if (aviso) aviso.hidden = false; ta.scrollIntoView({ behavior: "smooth", block: "center" }); };
    const actual = () => DB.libros.find(x => x.id === l.id) || l;
    const ponEstado = async est => { const la = actual(), st = { ...leerPiezas(la), [pieza]: est }; await guardar("libros", { ...la, piezas_estado: JSON.stringify(st) }); };
    const guardarTitulo = async () => {
      const ti = $("#peTitulo"), le = $("#peLema"); if (!ti) return;
      const la = actual(), nt = ti.value.trim() || la.titulo, nl = le.value.trim();
      if (nt !== la.titulo || nl !== (la.lema || "")) await guardar("libros", { ...la, titulo: nt, lema: nl, titulo_auto: "" });
    };
    m.querySelectorAll("[data-st]").forEach(b => b.onclick = async () => { await ponEstado(b.dataset.st); pintar(); });
    // El cuadro está en blanco: solo se guarda si se ha pegado algo (nunca borra la versión actual)
    // Al libro: hace falta texto salvo en la portada o si la pieza ya tenía uno (leer / arreglar sin pegar nada nuevo no pasa: arreglar exige el texto nuevo)
    const faltaTexto = () => modo === "escribir" && !($("#peTexto") ? $("#peTexto").value.trim() : "");
    const guardarTexto = async () => {
      await guardarTitulo();
      const v = $("#peTexto") ? $("#peTexto").value.trim() : "";
      if (v && v !== (tx ? tx.contenido : "")) {
        await guardar("textos", { ...(tx || { id: uid("t"), libro: l.id, saga: l.saga || "", nino: "", tipo: pieza, clase: "texto", titulo: `${pieza} · ${actual().titulo}` }), contenido: v, fecha: new Date().toISOString() });
      }
      return v;
    };
    const pq = $("#peQuitar"); if (pq) pq.onclick = async () => { if (!confirm(`¿Quitar «${pieza}» de este libro? Podrás volver a añadirla con «+ Añadir pieza».`)) return;
      const la = actual(), st = leerPiezas(la); const extra = (st._extra || []).filter(x => x !== pieza);
      const ocultas = extra.length !== (st._extra || []).length ? (st._ocultas || []) : [...(st._ocultas || []), pieza];
      await guardar("libros", { ...la, piezas_estado: JSON.stringify({ ...st, _extra: extra, _ocultas: ocultas }) }); cerrar(); };
    if ($("#peGuardar")) $("#peGuardar").onclick = async () => { const v = await guardarTexto(); if (v && p.de(pieza) === "pendiente") await ponEstado("en curso"); toast("Guardado"); pintar(); };
    const ph = $("#peHecha"); if (ph) ph.onclick = async () => { if (faltaTexto()) return toast("Pega primero en el cuadro el texto que te dé Claude"); await guardarTexto(); await ponEstado("hecho"); toast(`✅ «${pieza}» ya está en el libro`); cerrar(); };
    const pis = $("#peIrSig"); if (pis) pis.onclick = async () => { await guardarTexto(); m.dataset.notas = ""; pieza = proxima; pintar(); m.querySelector(".modal-caja").scrollTop = 0; };
    const hs = $("#peHechaSig"); if (hs) hs.onclick = async () => { if (faltaTexto()) return toast("Pega primero en el cuadro el texto que te dé Claude"); await guardarTexto(); await ponEstado("hecho"); toast(`✅ «${pieza}» en el libro. Seguimos con «${proxima}»`); m.dataset.notas = ""; pieza = proxima; pintar(); m.querySelector(".modal-caja").scrollTop = 0; };
    m.querySelectorAll("[data-ir-pz]").forEach(b => b.onclick = async () => { await guardarTexto(); m.dataset.notas = ""; pieza = b.dataset.irPz; pintar(); m.querySelector(".modal-caja").scrollTop = 0; });
    m.querySelector(".cerrar").onclick = cerrar;
  };
  const cerrar = () => { m.classList.remove("abierto"); m.dataset.notas = ""; m.onclick = null; render(); };
  m.dataset.notas = "";
  pintar();
  m.classList.add("abierto");
  m.onclick = e => { if (e.target === m) cerrar(); };
}
