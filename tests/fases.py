import json, sys
from playwright.sync_api import sync_playwright
PDF="https://drive.google.com/file/d/1I_WM3LiL-1e-301L8YgNyqDd2eK0spWW/view"
IMG="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="
JS = r'''
(fase) => {
  const base = { id: "lx", titulo: "Libro X", tipo: "profesional", estado: "Idea", capitulos: "1", autor: "a1", destinatario: "Entrenadores" };
  DB.libros = [base]; DB.textos = [];
  const todas = piezasDeLibro(base);
  const texto = todas.filter(x => !/^Prompts de imágenes/.test(x) && x !== "Portada");
  const hecho = xs => JSON.stringify(Object.fromEntries(xs.map(x => [x, "hecho"])));
  const conTextos = () => texto.forEach((x, i) => DB.textos.push({ id: "t" + i, libro: "lx", tipo: x, clase: "texto", contenido: "Texto completo de " + x + ". " + "palabra ".repeat(400) + "fin." + (/^Cap/.test(x) ? "\n\n**🛠️ En la práctica**\nHaz esto.\n\n**📌 Para llevar**\nY esto." : ""), fecha: "2026-12-20" }));
  const portada = () => DB.textos.push({ id: "pt_lx", libro: "lx", tipo: "Portada", clase: "portada", contenido: "IMG", fecha: "2026-12-20" });
  const rev = (ok, pdf = "1I_WM3LiL-1e-301L8YgNyqDd2eK0spWW") => JSON.stringify({ pdf, ok, fallos: ok ? [] : ["Pág. 3 · errata"], pendientes: [], resumen: "", fecha: "2026-12-23" });
  const venta = JSON.stringify({ subtitulo: "S", descripcion: "D", palabras: ["a","b","c","d","e","f","g"], categorias: ["c1","c2"], edad: "", precio_papel: "19.95", precio_ebook: "7.99", ia: "Sí" });
  const L = DB.libros[0];
  const set = o => Object.assign(L, o);
  if (fase >= 1) { conTextos(); set({ estado: "Escribiendo", piezas_estado: hecho(texto.slice(0, 2)) }); }
  if (fase >= 2) set({ piezas_estado: hecho([...texto, "Portada"]), titulo_auto: "", lema: "Lema" });
  if (fase >= 3) { portada(); set({ piezas_estado: hecho(todas) }); }
  if (fase >= 4) set({ pdf: "%PDF%", pdf_fecha: "2026-12-23" });
  if (fase == 5) set({ revision: rev(false) });
  if (fase >= 6) set({ revision: rev(true) });
  if (fase >= 7) set({ estado: "Terminado" });
  if (fase >= 8) set({ venta });
  if (fase >= 9) set({ estado: "A la venta" });
  if (fase == 10) set({ estado: "Terminado", revision: rev(true, "18cyYEcvCdtEUxju8rmqBmMqCslPO8iN8") });
  if (fase == 11) set({ estado: "Terminado", revision: "" });
  return todas;
}
'''.replace("%PDF%", PDF)
NOMBRES=["0 Idea","1 Escribiendo","2 Textos hechos sin portada","3 Todo ilustrado sin PDF","4 Con PDF sin revisión","5 Revisión con fallos","6 Revisión OK (sin marcar)","7 Terminado","8 Terminado + ficha venta","9 A la venta","10 Terminado con PDF nuevo","11 Terminado antiguo sin revisión"]
LEER = r'''() => { const t = s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, " ").trim().slice(0, 230) : "-"; };
  return { barra: t(".camino .on"), estadoDB: DB.libros[0].estado, situacion: situacion(DB.libros[0]).estado + " · " + situacion(DB.libros[0]).que,
    siguiente: t(".el-siguiente"), guia: t("#guiaBarra .guia-paso h3, #guiaBarra"), queAhora: t(".que-ahora .que-cab"), queBotones: t(".que-ahora .que-botones"),
    botones: [...document.querySelectorAll(".acciones button")].map(b => b.innerText.trim()).join(" | ") }; }'''
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for guia in ["activo","pausado"]:
        print("\n######## GUÍA", guia)
        for f,n in enumerate(NOMBRES):
            pg=br.new_page(); errs=[]; pg.on("pageerror",(lambda L: (lambda e: L.append(str(e))))(errs))
            body=json.dumps({"ok":True,"data":{"libros":[],"autores":[{"id":"a1","nombre":"A"}],"sagas":[],"ninos":[],"personajes":[],"textos":[]}})
            pg.route("https://script.google.com/**",(lambda b: (lambda r: r.fulfill(body=b)))(body))
            pg.goto("http://localhost:8767/"); pg.fill("#login-clave","secreta"); pg.click("#login-btn"); pg.wait_for_timeout(1200)
            pg.evaluate(JS, f)
            pg.evaluate("g => { DB.textos.forEach(t => { if (t.contenido === 'IMG') t.contenido = '%s'; }); DB.libros[0].guia = JSON.stringify({estado: g, hilo: 1}); guardar = async (h, o) => { const i = DB[h].findIndex(x => x.id === o.id); if (i >= 0) DB[h][i] = o; else DB[h].push(o); }; }" % IMG, guia)
            pg.evaluate("abrirLibro('lx')"); pg.wait_for_timeout(500)
            r=pg.evaluate(LEER)
            pg.evaluate("TAB='inicio'; LIBRO=null; render()"); pg.wait_for_timeout(300)
            r["inicio"]=pg.evaluate("(document.querySelector('.hoy')||{innerText:'-'}).innerText.replace(/\\s+/g,' ').slice(0,200)")
            print(f"\n== {n}"); [print(f"   {k:10}: {v}") for k,v in r.items()]
            if errs: print("   ERRORES:", errs)
            pg.close()
