import json
from playwright.sync_api import sync_playwright
exec(open("reales.py").read().split("with sync_playwright")[0])
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome"); ctx=br.new_context(viewport={"width":1300,"height":900}); ctx.grant_permissions(["clipboard-read","clipboard-write"]); pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e: errs.append(str(e)))
    body=json.dumps({"ok":True,"data":{"libros":[],"autores":[{"id":"a_autor","nombre":"A"}],"sagas":[],"ninos":[],"personajes":[],"textos":[]}})
    pg.route("https://script.google.com/**",lambda r: r.fulfill(body=body))
    pg.on("dialog", lambda d: d.accept("https://drive.google.com/file/d/1NUEVOpdfNUEVOpdfNUEVOpdf12345/view"))
    pg.goto("http://localhost:8767/"); pg.fill("#login-clave","secreta"); pg.click("#login-btn"); pg.wait_for_timeout(1200)
    pg.evaluate("""([libros, img]) => { DB.libros = libros.filter(l => l.id === "l_mxlz0dg5hnpo"); DB.textos = [];
      guardar = async (h, o) => { const i = DB[h].findIndex(x => x.id === o.id); if (i >= 0) DB[h][i] = o; else DB[h].push(o); };
      const l = DB.libros[0]; DB.textos.push({ id: "pt_" + l.id, libro: l.id, clase: "portada", tipo: "Portada", contenido: img });
      piezasTexto(l).forEach((x, i) => DB.textos.push({ id: "t" + i, libro: l.id, tipo: x, clase: "texto", fecha: "2026-12-22", contenido: "## " + x + "\\n\\n" + "Frase completa con sentido. ".repeat(80) + (/^M[oó]dulo/.test(x) ? "\\n\\n**🛠️ En la práctica**\\n- a\\n\\n**📌 Para llevar**\\n- b" : "") })); }""", [libros, IMG])
    S=lambda: pg.evaluate("(() => { const l = DB.libros[0]; return [l.estado, situacion(l).estado, (pasoSiguiente(l)||{}).t]; })()")
    pg.evaluate("abrirLibro('l_mxlz0dg5hnpo')"); pg.wait_for_timeout(500); print("inicio:", S())
    pg.click(".acciones [data-sig=maqueta]"); pg.wait_for_timeout(300)
    print("opciones:", pg.locator(".mq-op b").all_inner_texts())
    pg.click("#mqMuestras"); print("muestras:", pg.evaluate("navigator.clipboard.readText()")[:120].replace("\n"," "))
    pg.click("input[value=clasica]"); pg.fill("#mqInd","Títulos en verde oscuro"); pg.screenshot(path="/tmp/maqueta.png")
    pg.click("#mqCopiar"); pg.wait_for_timeout(500)
    enc=pg.evaluate("navigator.clipboard.readText()"); i=enc.find("DISEÑO DE MAQUETACIÓN"); print("encargo:", enc[i:i+330].replace("\n"," | "))
    print("tras elegir:", S(), "| tarjeta:", pg.locator(".el-siguiente b").first.inner_text())
    pg.click(".el-siguiente [data-sig=pedir-pdf]"); pg.wait_for_timeout(500)
    print("tras PDF nuevo:", S(), pg.evaluate("DB.libros[0].maqueta"))
    print(errs)
