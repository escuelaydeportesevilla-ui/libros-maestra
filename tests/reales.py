import json
from playwright.sync_api import sync_playwright
H=["id","titulo","tipo","estado","destinatario","formato","estilo","capitulos","saga","autor","lema","sinopsis","normativa","edicion","piezas_estado","pdf","titulo_auto","tono","criterio","estilo_img","ambiente_img","fijos_img","borrador","guia","pdf_fecha","ediciones","reedicion","revision","venta"]
rows=json.load(open("/tmp/libros.json"))
libros=[dict(zip(H,r)) for r in rows]
IMG="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome"); pg=br.new_page(); errs=[]; pg.on("pageerror",lambda e: errs.append(str(e)))
    body=json.dumps({"ok":True,"data":{"libros":[],"autores":[{"id":"a_autor","nombre":"A"}],"sagas":[],"ninos":[],"personajes":[],"textos":[]}})
    pg.route("https://script.google.com/**",lambda r: r.fulfill(body=body))
    pg.goto("http://localhost:8767/"); pg.fill("#login-clave","secreta"); pg.click("#login-btn"); pg.wait_for_timeout(1200)
    out=pg.evaluate("""([libros, img]) => { DB.libros = libros; DB.textos = [];
      guardar = async (h, o) => { const i = DB[h].findIndex(x => x.id === o.id); if (i >= 0) DB[h][i] = o; else DB[h].push(o); };
      for (const l of libros) { DB.textos.push({ id: "pt_" + l.id, libro: l.id, clase: "portada", tipo: "Portada", contenido: img });
        if (l.id === "l_mxlz0dg5hnpo") piezasTexto(l).forEach((x, i) => DB.textos.push({ id: "t" + i + l.id, libro: l.id, tipo: x, clase: "texto", fecha: "2026-12-22", contenido: "## " + x + "\\n\\n" + "Frase completa con sentido. ".repeat(80) + (/^M[oó]dulo/.test(x) ? "\\n\\n**🛠️ En la práctica**\\n- a\\n\\n**📌 Para llevar**\\n- b" : "") })); }
      return libros.map(l => { const ps = pasoSiguiente(l), si = situacion(l); return l.titulo.slice(0, 40) + " | BD " + l.estado + " → barra " + si.estado + " | guía " + (guiaActiva(l) ? "sí" : "no") + " | siguiente: " + (ps ? ps.t + " [" + (ps.acc || []).map(a => a[1]).join(" / ") + "]" : "(completado)"); }); }""", [libros, IMG])
    print("\n".join(out)); print(errs)
