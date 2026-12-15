// Backend de la app «Taller de Libros» sobre una Google Sheet.
// Una pestaña por tabla. La fila 1 son las columnas.
// CAMBIA ESTA CONTRASEÑA y escribe la misma en la pestaña «Ajustes» de la app.
const CLAVE = "cambia-esta-clave";
const TABLAS = ["libros", "autores", "sagas", "ninos", "personajes", "textos"];

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    if (req.clave !== CLAVE) throw new Error("Clave incorrecta");
    let out = { ok: true };
    if (req.action === "all") out.data = leerTodo();
    else if (req.action === "save") guardarFila(req.tabla, req.obj);
    else if (req.action === "delete") borrarFila(req.tabla, req.id);
    else if (req.action === "hd") out.id = guardarHD(req);
    else if (req.action === "bulk") TABLAS.forEach(t => reemplazar(t, req.data[t] || []));
    else throw new Error("Acción desconocida");
    return json(out);
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}
function doGet() { return json({ ok: false, error: "Usa la app" }); }

function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function hoja(t) {
  if (TABLAS.indexOf(t) < 0) throw new Error("Tabla no válida: " + t);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(t);
  if (!sh) { sh = ss.insertSheet(t); sh.getRange(1, 1).setValue("id"); sh.setFrozenRows(1); }
  return sh;
}
function cabecera(sh) { return sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].filter(String); }
function asegurarColumnas(sh, claves) {
  const cab = cabecera(sh);
  claves.filter(k => cab.indexOf(k) < 0).forEach(k => { cab.push(k); sh.getRange(1, cab.length).setValue(k).setFontWeight("bold"); });
  return cab;
}
function leerTabla(t) {
  const sh = hoja(t), n = sh.getLastRow();
  if (n < 2) return [];
  const cab = cabecera(sh);
  return sh.getRange(2, 1, n - 1, cab.length).getValues()
    .filter(r => r[0] !== "")
    .map(r => Object.fromEntries(cab.map((k, i) => [k, r[i]])));
}
function leerTodo() { const d = {}; TABLAS.forEach(t => d[t] = leerTabla(t)); return d; }

function guardarFila(t, obj) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = hoja(t), cab = asegurarColumnas(sh, Object.keys(obj));
    const fila = cab.map(k => obj[k] ?? "");
    const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => r[0]) : [];
    const i = ids.indexOf(obj.id);
    if (i >= 0) sh.getRange(i + 2, 1, 1, cab.length).setValues([fila]);
    else sh.appendRow(fila);
  } finally { lock.releaseLock(); }
}
function borrarFila(t, id) {
  const sh = hoja(t);
  if (sh.getLastRow() < 2) return;
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => r[0]);
  const i = ids.indexOf(id);
  if (i >= 0) sh.deleteRow(i + 2);
}
function reemplazar(t, filas) {
  const sh = hoja(t);
  const claves = ["id"]; filas.forEach(o => Object.keys(o).forEach(k => { if (claves.indexOf(k) < 0) claves.push(k); }));
  sh.clearContents();
  sh.getRange(1, 1, 1, claves.length).setValues([claves]).setFontWeight("bold");
  if (filas.length) sh.getRange(2, 1, filas.length, claves.length).setValues(filas.map(o => claves.map(k => o[k] ?? "")));
}

// Originales de las imágenes en alta resolución: Drive › «Gestor de Libros · Imágenes HD» › título del libro.
// Si ya hay un archivo con ese nombre (se cambió la imagen de una pieza), el anterior va a la papelera.
function carpetaHD(nombre, padre) {
  const it = padre ? padre.getFoldersByName(nombre) : DriveApp.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : (padre ? padre.createFolder(nombre) : DriveApp.createFolder(nombre));
}
function guardarHD(req) {
  const dir = carpetaHD(req.carpeta || "Sin libro", carpetaHD("Gestor de Libros · Imágenes HD"));
  const viejos = dir.getFilesByName(req.nombre);
  while (viejos.hasNext()) viejos.next().setTrashed(true);
  const blob = Utilities.newBlob(Utilities.base64Decode(req.datos), req.tipo || "image/jpeg", req.nombre);
  return dir.createFile(blob).getId();
}
