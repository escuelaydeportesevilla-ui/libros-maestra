// Plantillas por tipo de libro: destinatario, formato y estilo por defecto, piezas del libro y criterio editorial.
// «capitulos: true» marca la pieza que se repite por capítulo o unidad.

window.FORMATOS = {
  "A5": "148 × 210 mm (A5)",
  "170x240": "170 × 240 mm",
  "A4": "210 × 297 mm (A4)",
  "200x200": "200 × 200 mm (cuadrado)"
};

window.ESTILOS_PAGINA = {
  "infantil": "Infantil ilustrado: letra grande, una ilustración por capítulo, ribetes con motivo del personaje",
  "lectura": "Lectura: texto corrido cómodo, ilustraciones puntuales, ribetes discretos",
  "tecnico": "Técnico: índice numerado, títulos jerarquizados, tablas, recuadros y fichas"
};

window.ESTADOS = ["Idea", "Escribiendo", "Ilustrando", "Maquetando", "Revisión", "Terminado", "A la venta"];

window.TIPOS_LIBRO = {
  cuento: {
    nombre: "Cuento ilustrado",
    destinatario: "Niños y niñas de 5 a 8 años",
    formato: "A5", estilo: "infantil", capitulos: 12,
    cierre: "Cada capítulo termina con una reflexión breve del personaje guía que invita a pensar, sin moralina ni dar la respuesta. Al final del libro, «Preguntas para pensar», cada una con una nota del personaje sabio que ofrece otra forma de verlo.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Dedicatoria", "Prólogo para quien lee con el niño",
      { nombre: "Capítulos con ilustración y reflexión final", capitulos: true },
      "Preguntas para pensar", "Perfil profesional del autor", "Prompts de imágenes"]
  },
  juvenil: {
    nombre: "Novela juvenil",
    destinatario: "Chicos y chicas de 9 a 16 años",
    formato: "A5", estilo: "lectura", capitulos: 12,
    cierre: "Cada capítulo termina con una reflexión del personaje guía que incita a pensar. Al final, «Preguntas para pensar» con notas del personaje sabio adaptadas a la edad.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Dedicatoria", "Prólogo adaptado a la edad", "Índice",
      { nombre: "Capítulos con reflexión final", capitulos: true },
      "Preguntas para pensar", "Perfil profesional del autor", "Prompts de imágenes"]
  },
  familias: {
    nombre: "Guía para familias",
    destinatario: "Padres y madres",
    formato: "170x240", estilo: "lectura", capitulos: 8,
    cierre: "Cada capítulo termina con un consejo práctico para casa, cercano y concreto. Sin entrar en psicología aplicada ni en diagnósticos.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Prólogo para familias", "Índice",
      { nombre: "Capítulos con consejo práctico", capitulos: true },
      "Actividades en familia", "Marco normativo básico", "Bibliografía básica", "Perfil profesional del autor"]
  },
  universitario: {
    nombre: "Manual universitario",
    destinatario: "Estudiantes universitarios",
    formato: "170x240", estilo: "tecnico", capitulos: 10,
    cierre: "Cada unidad incluye objetivos al principio, un resumen al final y casos prácticos cuando encajen con el contenido.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Prólogo para estudiantes", "Índice", "Marco normativo básico",
      { nombre: "Unidades con objetivos, resumen y casos prácticos", capitulos: true },
      "Glosario", "Bibliografía básica", "Perfil profesional del autor"]
  },
  formacion: {
    nombre: "Manual de curso de formación",
    destinatario: "Alumnado de cursos de formación (monitor, coordinador de tiempo libre…)",
    formato: "A4", estilo: "tecnico", capitulos: 8,
    cierre: "El índice parte de los módulos obligatorios que marque la normativa aplicable. Cada módulo incluye casos prácticos cuando encajen, actividades y una autoevaluación: libro de contenidos y, a la vez, manual de uso.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Prólogo para el alumnado", "Índice",
      "Marco normativo y módulos obligatorios",
      { nombre: "Módulos con casos prácticos, actividades y autoevaluación", capitulos: true },
      "Glosario", "Bibliografía básica", "Solucionario", "Anexo de fichas en blanco", "Perfil profesional del autor"]
  }
};

// Devuelve la lista de piezas de un libro: las de su plantilla, con los capítulos desplegados.
window.piezasDeLibro = function (libro) {
  const t = TIPOS_LIBRO[libro.tipo] || TIPOS_LIBRO.cuento;
  const n = Number(libro.capitulos) || t.capitulos;
  const out = [];
  t.piezas.forEach(p => {
    if (typeof p === "string") out.push(p);
    else for (let i = 1; i <= n; i++) out.push(`${libro.tipo === "formacion" ? "Módulo" : libro.tipo === "universitario" ? "Unidad" : "Capítulo"} ${i}`);
  });
  // Piezas añadidas por el autor a este libro (se guardan en piezas_estado._extra), antes del perfil del autor
  let extra = [];
  try { extra = (typeof libro.piezas_estado === "string" ? JSON.parse(libro.piezas_estado || "{}") : (libro.piezas_estado || {}))._extra || []; } catch {}
  const k = out.findIndex(x => /^Perfil profesional/.test(x));
  out.splice(k < 0 ? out.length : k, 0, ...extra.filter(x => !out.includes(x)));
  return out;
};
