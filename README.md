# Gestor de Libros · versión maestra

Web estática (GitHub Pages) con una Google Sheet como base de datos a través de Apps Script.
Dominio: https://libros.escuelaydeporte.com

## Conectar la Sheet (una vez)
1. Abre la Sheet «Libros Infantiles · Maestra» → Extensiones → Apps Script.
2. Borra lo que haya y pega el contenido de `apps-script/Code.gs`. En la línea `const CLAVE = "cambia-esta-clave";` pon tu contraseña. Guarda.
3. Implementar → Nueva implementación → tipo «Aplicación web».
   - Ejecutar como: Yo. Quién tiene acceso: Cualquier usuario.
4. Autoriza y copia la URL que acaba en `/exec`.
5. En la app, pestaña «Ajustes», pega la URL y la contraseña y pulsa «Guardar y sincronizar».

Si cambias Code.gs más adelante: Implementar → Gestionar implementaciones → editar → Versión nueva (la URL no cambia).

La URL es la llave de tus datos: no la compartas. El código del repositorio no contiene datos personales; todo vive en la Sheet.

## Dominio
- En el DNS de escuelaydeporte.com: registro CNAME `libros` → `<usuario>.github.io`.
- El archivo `CNAME` del repositorio ya contiene `libros.escuelaydeporte.com`.
- En GitHub → Settings → Pages: rama `main`, carpeta raíz, y «Enforce HTTPS» cuando aparezca.

## Forma de escribir

Las premisas comunes de escritura (gancho, ritmo, conexión, claridad, diseño y el método de trabajo con borradores) están en `PREMISAS` de `plantillas.js`. Entran en todos los encargos para Claude y se ven en «Cómo se trabaja».

## Editor de piezas (v58)
Si la pieza ya tiene texto, el editor lo muestra primero con los pasos que tocan (elegir o leer y «✅ Al libro y siguiente»); el encargo para Claude queda plegado como opción para rehacerla.
