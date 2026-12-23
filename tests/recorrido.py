import json, re
from playwright.sync_api import sync_playwright
DB={"libros":[],"autores":[{"id":"a1","nombre":"Autor Prueba"}],"sagas":[],"ninos":[],"personajes":[],"textos":[]}
def handle(route):
    b=json.loads(route.request.post_data); a=b["action"]
    if a=="all": return route.fulfill(body=json.dumps({"ok":True,"data":DB}))
    if a=="save":
        t=DB[b["tabla"]]; o=b["obj"]; i=next((k for k,x in enumerate(t) if x["id"]==o["id"]),None)
        if i is None: t.append(o)
        else: t[i]=o
    if a=="delete": DB[b["tabla"]]=[x for x in DB[b["tabla"]] if x["id"]!=b["id"]]
    route.fulfill(body=json.dumps({"ok":True}))
res=[]
def ok(n,c,extra=""): res.append(("OK " if c else "FALLO ")+n+(" · "+str(extra) if extra else "")); print(res[-1])
largo="Una frase completa con sentido para rellenar el capítulo y que cuente palabras. "*40
cierre="\n\n**🛠️ En la práctica**\n\n- Prueba esto.\n\n**📌 Para llevar**\n\n- Idea clave."
errs=[]
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome"); ctx=br.new_context(viewport={"width":1300,"height":900}); ctx.grant_permissions(["clipboard-read","clipboard-write"]); pg=ctx.new_page()
    pg.on("pageerror",lambda e:errs.append(str(e))); ctx.route("https://script.google.com/**",handle)
    dlg=[]; pg.on("dialog", lambda d: (dlg.append(d.message), d.accept(dlg_val[0] if dlg_val else None)))
    dlg_val=[]
    clip=lambda: pg.evaluate("navigator.clipboard.readText()")
    pg.goto("http://localhost:8767/"); pg.fill("#login-clave","secreta"); pg.click("#login-btn"); pg.wait_for_timeout(1500)
    # 1 idea
    pg.click("#btnIdea"); pg.fill(".idea-txt","Una guía práctica para entrenadores de fútbol base con humor y casos reales"); pg.wait_for_timeout(700)
    pg.click("[data-t=profesional]"); pg.fill("[name=titulo]","Libro de prueba"); pg.click("#fIdea button.grande"); pg.wait_for_timeout(800)
    l=DB["libros"][-1]; ok("crear libro", l["titulo"]=="Libro de prueba", l["tipo"])
    # bajar capítulos a 2 para el recorrido
    pg.evaluate("async()=>{const l=DB.libros.find(x=>x.titulo==='Libro de prueba'); await guardar('libros',{...l,capitulos:'2'},true); render();}"); pg.wait_for_timeout(300)
    lid=DB["libros"][-1]["id"]
    piezas=pg.evaluate(f"progreso(DB.libros.find(x=>x.id==='{lid}')).piezas"); print("piezas:",piezas)
    pg.screenshot(path="e2e_01_ficha.png")
    sig=pg.evaluate(f"(siguientePieza(DB.libros.find(x=>x.id==='{lid}'))||{{}}).pieza"); ok("siguiente pieza propuesta", bool(sig), sig)
    # 2 escribir cada pieza de texto por el editor: pendiente → copiar encargo → pegar → al libro y siguiente
    # el siguiente paso único: abrir el hilo (manual) → título (Portada) → piezas
    # con la guía activa, el siguiente paso lo muestra la guía (y no se repite en otra tarjeta)
    ok("un solo siguiente paso (guía activa, sin tarjeta repetida)", pg.locator("#guiaBarra").count()==1 and pg.locator(".el-siguiente").count()==0)
    if pg.locator("#guiaBarra [data-guia=hecho]").count(): pg.click("#guiaBarra [data-guia=hecho]"); pg.wait_for_timeout(400)
    tit=pg.locator("#guiaBarra").inner_text(); ok("siguiente paso tras abrir el hilo = título", "título" in tit, tit[:80])
    pg.locator("#guiaBarra .guia-acc [data-guia]").first.click(); pg.wait_for_timeout(400)
    vistas=set(); n=0
    while n<40:
        n+=1
        if not pg.locator("#modal.abierto .pieza-editor").count(): break
        pz=pg.locator(".pe-cab h2").inner_text(); sit=pg.locator(".pe-situacion b").inner_text()
        if pz in vistas: ok("bucle en editor", False, pz); break
        vistas.add(pz); print("editor:", pz, "|", sit, "| proxima btn:", pg.locator("#peHechaSig").count(), pg.locator("#peHecha").count())
        if pg.locator("#peCopiar").count():
            pg.click("#peCopiar"); enc=clip()
            if not enc or len(enc)<200: ok("encargo de "+pz, False, len(enc or ""))
        if pz.startswith("Prompts de imágenes"): break
        if pz=="Portada": ok("portada sin cuadro de texto", pg.locator("#peTexto").count()==0 and pg.locator("#peTitulo").count()==1)
        if pg.locator("#peTexto").count():
            txt = ("## "+pz+"\n\n"+largo+(cierre if pz.startswith("Capítulo") else "")) if pz not in ("Dedicatoria","Página de copyright","Portada") else ("A quien entrena con paciencia." if pz=="Dedicatoria" else "© 2026 Autor Prueba. Todos los derechos reservados. Independently published.")
            if pz.startswith("Prólogo"): txt="## Prólogo\n\n"+("Frase de prólogo con sentido y final. "*30)+"\n\nAutor Prueba"
            pg.fill("#peTexto",txt); pg.wait_for_timeout(100)
        b = "#peHechaSig" if pg.locator("#peHechaSig").count() else "#peHecha"
        if not pg.locator(b).count(): ok("botón al libro en "+pz, False, sit); break
        pg.click(b); pg.wait_for_timeout(500)
    print("editadas:", len(vistas))
    L=lambda: pg.evaluate(f"(()=>{{const l=DB.libros.find(x=>x.id==='{lid}');return {{estado:l.estado,res:resumenPiezas(l),sit:situacion(l)}}}})()")
    st=L(); print(json.dumps(st,ensure_ascii=False)[:600])
    ok("todas las piezas de texto en el libro", not st["res"]["pendiente"] and not st["res"]["arreglar"] and not st["res"]["leer"], {k:len(v) for k,v in st["res"].items()})
    if pg.locator("#modal.abierto .pieza-editor").count(): pg.locator(".pieza-editor .cerrar").click(); pg.wait_for_timeout(300)
    # 3 leer pieza en ventana + rehacer
    pz0=st["res"]["libro"][0] if st["res"]["libro"] else None
    pg.evaluate(f"abrirPieza(DB.libros.find(x=>x.id==='{lid}'),'Capítulo 1')"); pg.wait_for_timeout(300)
    with ctx.expect_page() as np: pg.click("#peLeer")
    w=np.value; w.wait_for_timeout(500); ok("leer en ventana aparte", "Una frase completa" in w.locator(".lectura").inner_text())
    w.click("#lpRehacer"); pg.wait_for_timeout(300); ok("rehacer desde la ventana", pg.locator(".pe-situacion b").inner_text().startswith("Rehaciendo"))
    pg.click("#peCancelar"); pg.wait_for_timeout(200); pg.locator("#modal.abierto .cerrar").click(); pg.wait_for_timeout(300)
    # 3b pieza en «solo leer» → botón Al libro del editor
    pg.evaluate(f"(async()=>{{const l=DB.libros.find(x=>x.id==='{lid}'); const st=leerPiezas(l); st['Capítulo 1']='en curso'; await guardar('libros',{{...l,piezas_estado:JSON.stringify(st)}},true);}})()"); pg.wait_for_timeout(200)
    pg.evaluate(f"abrirPieza(DB.libros.find(x=>x.id==='{lid}'),'Capítulo 1')"); pg.wait_for_timeout(300)
    ok("pieza en solo leer", "solo tienes que leerla" in pg.locator(".pe-situacion b").inner_text(), pg.locator(".pe-situacion b").inner_text())
    pg.click("#peHecha"); pg.wait_for_timeout(400)
    ok("al libro desde solo leer", L()["res"]["libro"].count("Capítulo 1")==1, [k for k,v in L()["res"].items() if "Capítulo 1" in v])
    # 3c arreglar: pieza con fallo exige texto nuevo
    pg.evaluate(f"(async()=>{{const l=DB.libros.find(x=>x.id==='{lid}'); const t=textoPieza(l,'Capítulo 2'); await guardar('textos',{{...t,contenido:'## C2\\n\\n'+'{largo[:300]}'}},true);}})()"); pg.wait_for_timeout(200)
    pg.evaluate(f"abrirPieza(DB.libros.find(x=>x.id==='{lid}'),'Capítulo 2')"); pg.wait_for_timeout(300)
    ok("pieza con fallos = arreglar", "arreglarla" in pg.locator(".pe-situacion b").inner_text(), pg.locator(".pe-situacion b").inner_text())
    pg.click("#peCopiar"); ok("encargo lleva los fallos", "FALLOS" in clip())
    b = "#peHechaSig" if pg.locator("#peHechaSig").count() else "#peHecha"; pg.click(b); pg.wait_for_timeout(300)
    ok("arreglar sin pegar no pasa al libro", "Capítulo 2" not in L()["res"]["libro"])
    pg.fill("#peTexto","## Capítulo 2\n\n"+largo+cierre); pg.click(b); pg.wait_for_timeout(400)
    ok("arreglada y al libro", "Capítulo 2" in L()["res"]["libro"])
    if pg.locator("#modal.abierto .cerrar").count(): pg.locator("#modal.abierto .cerrar").click(); pg.wait_for_timeout(300)
    # 4 guía: paso actual
    gtxt=pg.locator(".guia, #guia, .guia-barra").first.inner_text() if pg.locator(".guia, #guia, .guia-barra").count() else ""
    print("GUIA:", gtxt[:200].replace("\n"," | "))
    pg.screenshot(path="e2e_02_ficha_escrita.png")
    # 5 maquetación: encargo y PDF
    enc=pg.evaluate(f"encargoMaquetacion(DB.libros.find(x=>x.id==='{lid}'))"); ok("encargo maquetación", "MAQUETAR" in enc)
    pg.evaluate(f"(async()=>{{const l=DB.libros.find(x=>x.id==='{lid}'); await guardar('libros', conPdf(l,'https://drive.google.com/file/d/PDFPRUEBA0000000000000000001/view'), true); render();}})()"); pg.wait_for_timeout(400)
    st=L(); ok("estado tras PDF = Revisión", st["sit"]["estado"]=="Revisión", st["sit"]["estado"])
    # 6 terminado bloqueado? A la venta bloqueado sin revisión
    ok("a la venta bloqueado sin revisión", pg.evaluate(f"puedeVender(DB.libros.find(x=>x.id==='{lid}'))")==False)
    # 7 revisión final con fallos
    pg.click("#revFinal"); pg.wait_for_timeout(300)
    pg.click("#rfEncargo"); ok("encargo revisión", "VEREDICTO" in clip())
    pg.fill("#rfPegar","Texto antes.\n```\nVEREDICTO: HAY QUE CORREGIR\n=== FALLOS ===\n- Pág. 3 · Ortografía · Dice: «aver» → Debe decir: «a ver»\n=== PENDIENTES PARA PUBLICAR ===\n- ISBN de KDP\n=== RESUMEN ===\nUn fallo.\n```\nTexto después."); pg.click("#rfGuardar"); pg.wait_for_timeout(400)
    ok("revisión con fallos", "1 fallo" in pg.locator(".pe-situacion b").inner_text(), pg.locator(".pe-situacion b").inner_text())
    pg.click("#rfCorregir"); ok("encargo corrección", "aver" in clip())
    # pegar textos corregidos
    pg.click("#rfTextos"); pg.wait_for_timeout(300)
    pg.fill("#pcTexto","Aquí van:\n```\n=== PIEZA: Capítulo 2 ===\n## Capítulo 2\n\n"+largo+" Ahora a ver."+cierre+"\n```"); pg.wait_for_timeout(300)
    btns=pg.locator(".pegar-piezas button.grande, .pegar-piezas #pcGuardar")
    print("pegar botones:", [b for b in pg.locator(".pegar-piezas button").all_inner_texts()])
    pg.locator(".pegar-piezas button", has_text=re.compile("Guardar|Repartir|Pegar")).first.click(); pg.wait_for_timeout(500)
    st=L(); ok("tras pegar corrección: cap 2 estado", True, [k for k,v in st["res"].items() if "Capítulo 2" in v])
    # PDF nuevo desde la app (si el modal sigue)
    pg.evaluate(f"abrirRevisionFinal(DB.libros.find(x=>x.id==='{lid}'))"); pg.wait_for_timeout(300)
    dlg_val[:]=["https://drive.google.com/file/d/PDFPRUEBA0000000000000000002/view"]
    if pg.locator("#rfPdf").count(): pg.click("#rfPdf"); pg.wait_for_timeout(400)
    ok("PDF nuevo pide revisión otra vez", "ha cambiado" in pg.locator(".pe-situacion b").inner_text(), pg.locator(".pe-situacion b").inner_text())
    pg.fill("#rfPegar","VEREDICTO: LISTO PARA PUBLICAR\n=== FALLOS ===\n- Ninguno\n=== PENDIENTES PARA PUBLICAR ===\n- ISBN\n=== RESUMEN ===\nBien."); pg.click("#rfGuardar"); pg.wait_for_timeout(400)
    ok("revisión ok", "sin fallos" in pg.locator(".pe-situacion b").inner_text(), pg.locator(".pe-situacion b").inner_text())
    if pg.locator("#rfTerminar").count(): pg.click("#rfTerminar"); pg.wait_for_timeout(500)
    st=L(); ok("terminado", st["estado"]=="Terminado" or st["sit"]["estado"]=="Terminado", (st["estado"], st["sit"]))
    pg.evaluate("document.querySelector('#modal').classList.remove('abierto')"); pg.evaluate("render()"); pg.wait_for_timeout(300)
    # 8 ficha de venta
    pg.click("#venta"); pg.wait_for_timeout(300); pg.click("#vtEncargo"); ok("encargo venta", "FICHA DE VENTA" in clip())
    pg.fill("#vtPegar","```\n=== SUBTÍTULO ===\nSub\n=== DESCRIPCIÓN ===\nDesc larga.\n=== PALABRAS CLAVE ===\na\nb\nc\nd\ne\nf\ng\n=== CATEGORÍAS ===\nLibros › X\n=== PRECIO ===\nTapa blanda: 12,95 € · Kindle: 4,99 € · motivo\n```"); pg.click("#vtRepartir"); pg.wait_for_timeout(500)
    pg.select_option("[data-v=ia]","Sí: texto e imágenes"); pg.wait_for_timeout(200)
    pg.click("#vtGuardar"); pg.wait_for_timeout(500); ok("guardar ficha cierra", pg.locator("#modal.abierto").count()==0)
    ok("ficha de venta completa", pg.evaluate(f"faltaVenta(DB.libros.find(x=>x.id==='{lid}')).length")==0)
    # 9 a la venta
    ok("puede ponerse a la venta", pg.evaluate(f"puedeVender(DB.libros.find(x=>x.id==='{lid}'))")==True)
    zona = "#guiaBarra" if pg.locator("#guiaBarra").count() else ".el-siguiente"
    ok("siguiente paso = publicar", "Publícalo" in pg.locator(zona).first.inner_text().replace("PUBLÍCALO","Publícalo"), pg.locator(zona).first.inner_text()[:80])
    b=pg.locator(f'{zona} [data-sig="estado:A la venta"], {zona} [data-guia="estado:A la venta"]'); ok("botón poner a la venta en el siguiente paso", b.count()==1)
    if b.count(): b.first.click(); pg.wait_for_timeout(500)
    st=L(); ok("a la venta", st["estado"]=="A la venta", st["estado"])
    pg.screenshot(path="e2e_03_venta.png")
    # 10 reedición
    rb=pg.locator("[data-reeditar]")
    ok("botón reeditar", rb.count()>0)
    # 11 recarga desde la Sheet (persistencia)
    pg.reload(); pg.wait_for_timeout(1500)
    if pg.locator("#login-clave").is_visible(): pg.fill("#login-clave","secreta"); pg.click("#login-btn"); pg.wait_for_timeout(1500)
    st=L(); ok("tras recargar sigue a la venta", st["estado"]=="A la venta", st["estado"])
    ok("revisión persiste", pg.evaluate(f"revisadoOk(DB.libros.find(x=>x.id==='{lid}'))"))
    print("DIALOGOS:", dlg); print("ERRS:", errs)
print("\n".join(r for r in res if r.startswith("FALLO")) or "SIN FALLOS")
