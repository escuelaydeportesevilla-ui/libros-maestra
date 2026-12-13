# Taller de Libros · versión maestra

Web estática (GitHub Pages) con una Google Sheet como base de datos a través de Apps Script.
Dominio: https://libros.escuelaydeporte.com

## Conectar la Sheet (una vez)
1. Abre la Sheet «Libros Infantiles · Maestra» → Extensiones → Apps Script.
2. Borra lo que haya y pega el contenido de `apps-script/Code.gs`. Guarda.
3. Implementar → Nueva implementación → tipo «Aplicación web».
   - Ejecutar como: Yo. Quién tiene acceso: Cualquier usuario.
4. Autoriza y copia la URL que acaba en `/exec`.
5. En la app, pestaña «Ajustes», pega la URL y pulsa «Guardar y sincronizar».

La URL es la llave de tus datos: no la compartas. El código del repositorio no contiene datos personales; todo vive en la Sheet.

## Dominio
- En el DNS de escuelaydeporte.com: registro CNAME `libros` → `<usuario>.github.io`.
- El archivo `CNAME` del repositorio ya contiene `libros.escuelaydeporte.com`.
- En GitHub → Settings → Pages: rama `main`, carpeta raíz, y «Enforce HTTPS» cuando aparezca.
