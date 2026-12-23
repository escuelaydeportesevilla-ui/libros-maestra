import json, sys
from playwright.sync_api import sync_playwright
exec(open("reales.py").read().split("with sync_playwright")[0])
man=[l for l in libros if l["id"]=="l_mxlz0dg5hnpo"][0]
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome")
    ctx=br.new_context(**p.devices["Pixel 7"]); pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e: errs.append(str(e)))
    pg.route("https://script.google.com/**",lambda r: r.fulfill(body=json.dumps({"ok":True,"data":{"libros":[],"autores":[{"id":"a_autor","nombre":"Autor"}],"sagas":[],"ninos":[],"personajes":[],"textos":[]}})))
    pg.goto("http://localhost:8767/"); pg.fill("#login-clave","secreta"); pg.click("#login-btn"); pg.wait_for_timeout(1200)
    pg.evaluate("""([l, img]) => { DB.libros=[l]; DB.textos=[{id:"pt",libro:l.id,clase:"portada",tipo:"Portada",contenido:img}];
      guardar = async (h, o) => { const i = DB[h].findIndex(x => x.id === o.id); if (i >= 0) DB[h][i] = o; else DB[h].push(o); };
      piezasTexto(l).forEach((x,i)=>DB.textos.push({id:"t"+i,libro:l.id,tipo:x,clase:"texto",fecha:"2026-12-22",contenido:"## "+x+"\\n\\n"+"Frase completa con sentido. ".repeat(80)+(/^M[oó]dulo/.test(x)?"\\n\\n**🛠️ En la práctica**\\n- a\\n\\n**📌 Para llevar**\\n- b":"")})); }""",[man,IMG])
    for vista in sys.argv[1:] or ["inicio","libro"]:
        if vista=="libro": pg.evaluate("abrirLibro('l_mxlz0dg5hnpo')")
        else: pg.evaluate(f"TAB='{vista}'; LIBRO=null; render()")
        pg.wait_for_timeout(500)
        w=pg.evaluate("[innerWidth, document.documentElement.scrollWidth, [...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>414 && ![...e.children].some(c=>c.getBoundingClientRect().right>414)).slice(0,15).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right))]")
        print(vista, w)
        pg.screenshot(path=f"/tmp/m_{vista}.png", full_page=True)
    print(errs)
