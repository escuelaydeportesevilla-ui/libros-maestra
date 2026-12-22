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

// Tono de escritura (se elige al crear el libro; cada tipo trae uno por defecto)
window.TONOS = {
  humor: "Coloquial y con humor: cercano, con anécdotas y guiños, sin perder el rigor",
  cercano: "Cercano y divulgativo: claro, práctico, con ejemplos cotidianos",
  tecnico: "Técnico y riguroso: preciso, ordenado, con referencias",
  infantil: "Infantil y tierno: frases sencillas, ritmo, humor suave",
  aventura: "Juvenil y aventurero: ágil, con tensión y emoción"
};

window.ESTADOS = ["Idea", "Escribiendo", "Ilustrando", "Maquetando", "Revisión", "Terminado", "A la venta"];

window.TIPOS_LIBRO = {
  cuento: {
    nombre: "Cuento ilustrado", tono: "infantil",
    destinatario: "Niños y niñas de 5 a 8 años",
    formato: "A5", estilo: "infantil", capitulos: 12,
    cierre: "Cada capítulo termina con una reflexión breve del personaje guía que invita a pensar, sin moralina ni dar la respuesta. Al final del libro, «Preguntas para pensar», cada una con una nota del personaje sabio que ofrece otra forma de verlo.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Dedicatoria", "Prólogo para quien lee con el niño",
      { nombre: "Capítulos con ilustración y reflexión final", capitulos: true },
      "Preguntas para pensar", "Perfil profesional del autor", "Prompts de imágenes"]
  },
  juvenil: {
    nombre: "Novela juvenil", tono: "aventura",
    destinatario: "Chicos y chicas de 9 a 16 años",
    formato: "A5", estilo: "lectura", capitulos: 12,
    cierre: "Cada capítulo termina con una reflexión del personaje guía que incita a pensar. Al final, «Preguntas para pensar» con notas del personaje sabio adaptadas a la edad.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Dedicatoria", "Prólogo adaptado a la edad", "Índice",
      { nombre: "Capítulos con reflexión final", capitulos: true },
      "Preguntas para pensar", "Perfil profesional del autor", "Prompts de imágenes"]
  },
  familias: {
    nombre: "Guía para familias", tono: "cercano",
    destinatario: "Padres y madres",
    formato: "170x240", estilo: "lectura", capitulos: 8,
    cierre: "Cada capítulo termina con un consejo práctico para casa, cercano y concreto. Sin entrar en psicología aplicada ni en diagnósticos.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Prólogo para familias", "Índice",
      { nombre: "Capítulos con consejo práctico", capitulos: true },
      "Actividades en familia", "Marco normativo básico", "Bibliografía básica", "Perfil profesional del autor"]
  },
  universitario: {
    nombre: "Manual universitario", tono: "tecnico",
    destinatario: "Estudiantes universitarios",
    formato: "170x240", estilo: "tecnico", capitulos: 10,
    cierre: "Cada unidad incluye objetivos al principio, un resumen al final y casos prácticos cuando encajen con el contenido.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Prólogo para estudiantes", "Índice", "Marco normativo básico",
      { nombre: "Unidades con objetivos, resumen y casos prácticos", capitulos: true },
      "Glosario", "Bibliografía básica", "Perfil profesional del autor"]
  },
  formacion: {
    nombre: "Manual de curso de formación", tono: "tecnico",
    destinatario: "Alumnado de cursos de formación (monitor, coordinador de tiempo libre…)",
    formato: "A4", estilo: "tecnico", capitulos: 8,
    cierre: "El índice parte de los módulos obligatorios que marque la normativa aplicable. Cada módulo incluye casos prácticos cuando encajen, actividades y una autoevaluación: libro de contenidos y, a la vez, manual de uso.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Prólogo para el alumnado", "Índice",
      "Marco normativo y módulos obligatorios",
      { nombre: "Módulos con casos prácticos, actividades y autoevaluación", capitulos: true },
      "Glosario", "Bibliografía básica", "Solucionario", "Anexo de fichas en blanco", "Perfil profesional del autor"]
  },
  profesional: {
    nombre: "Guía práctica para profesionales", tono: "humor",
    destinatario: "Entrenadores, monitores y docentes",
    formato: "170x240", estilo: "lectura", capitulos: 10,
    cierre: "Libro de recomendaciones para quien trabaja con niños y jóvenes. Cada capítulo combina situaciones reales (con humor cuando encaje), recomendaciones prácticas bien marcadas y un apartado «En la práctica» con ejercicios, juegos o pautas listas para usar. Termina con «Para llevar»: 3-5 ideas clave. Rigor sin tecnicismos; sin entrar en psicología aplicada ni diagnósticos.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Prólogo para el lector", "Índice",
      { nombre: "Capítulos con situaciones, recomendaciones y «Para llevar»", capitulos: true },
      "Recursos prácticos (fichas, juegos y sesiones tipo)", "Bibliografía básica", "Perfil profesional del autor"]
  },
  abierto: {
    nombre: "Libro a medida", tono: "cercano",
    destinatario: "El que tú indiques",
    formato: "170x240", estilo: "lectura", capitulos: 8,
    cierre: "Libro con estructura libre: sigue la idea, el destinatario y el tono que marca el autor. Cada capítulo cierra con una idea o reflexión que se quede en el lector.",
    piezas: ["Portada", "Contraportada", "Página de copyright", "Prólogo", "Índice",
      { nombre: "Capítulos", capitulos: true },
      "Epílogo", "Perfil profesional del autor"]
  }
};

// Propone el tipo de libro a partir del texto de la idea
window.proponerTipo = function (idea) {
  const t = String(idea || "").toLowerCase();
  if (t.trim().length < 15) return null;
  const pts = { cuento: 0, juvenil: 0, familias: 0, universitario: 0, formacion: 0, profesional: 0 }, por = {};
  const suma = (k, n, re, motivo) => { const m = t.match(re); if (m) { pts[k] += n * m.length; por[k] = por[k] || motivo; } };
  suma("profesional", 6, /para (los |las )?(entrenador|monitor|docente|profesor|maestr|educador|técnic|coordinador)\w*/g, "va dirigido a entrenadores, monitores o docentes");
  suma("profesional", 2, /\b(entrenador|entrenadora|entrenadores|monitores|docentes|profesorado|club|equipo|recomendaciones|consejos)\b/g, "habla de recomendaciones para profesionales");
  suma("familias", 4, /para (los |las )?(padres|madres|familias|progenitores)/g, "va dirigido a las familias");
  suma("familias", 1, /\b(padres|madres|familias|hijos|hijas|progenitores)\b/g, "habla de familias");
  suma("formacion", 4, /\b(curso|cursos|módulos?|certificado|titulación|oficial|oficiales|formación reglada|junta de)\b/g, "habla de un curso oficial o de formación");
  suma("universitario", 5, /\b(universidad|universitari\w*|grado|asignatura|máster)\b/g, "habla de estudios universitarios");
  suma("cuento", 4, /\b(cuento|cuentos|ilustrado|álbum)\b/g, "es un cuento");
  suma("juvenil", 4, /\b(novela|aventura|aventuras|adolescentes|saga)\b/g, "es una historia para jóvenes");
  const [k, n] = Object.entries(pts).sort((a, b) => b[1] - a[1])[0];
  return n >= 4 ? { tipo: k, motivo: por[k] } : { tipo: "abierto", motivo: "no encaja claramente en ningún tipo: estructura libre" };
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
  let ocultas = [];
  try { ocultas = (typeof libro.piezas_estado === "string" ? JSON.parse(libro.piezas_estado || "{}") : (libro.piezas_estado || {}))._ocultas || []; } catch {}
  // Cada pieza añadida va a su sitio natural: dedicatoria tras el copyright; epílogo, anexos y glosario tras el último
  // capítulo; el resto, antes del perfil del autor
  const ultimoCap = () => { let i = -1; out.forEach((x, j) => { if (/^(Capítulo|Módulo|Unidad) \d+$/.test(x)) i = j; }); return i; };
  const rango = x => [/^Epílogo|^Conclusi/i, /^Anexo/i, /^Glosario/i, /^Solucionario/i].findIndex(r => r.test(x)), puestos = [];
  extra.filter(x => !out.includes(x)).forEach(x => {
    let k;
    if (/^Introducci[oó]n.*\bparte\b/i.test(x)) { k = out.findIndex(y => /^(Capítulo|Módulo|Unidad) \d+$/.test(y)); if (k < 0) k = out.length; }
    else if (/^(Dedicatoria|Agradecimientos|Cita)/i.test(x)) { k = out.indexOf("Página de copyright") + 1 || out.findIndex(y => /^Prólogo|^Índice/.test(y)); if (k < 0) k = 0; }
    else if (/^(Epílogo|Conclusi|Anexo|Glosario|Solucionario)/i.test(x) && ultimoCap() >= 0) { k = ultimoCap() + 1 + puestos.filter(r => r <= rango(x)).length; puestos.push(rango(x)); }
    else { k = out.findIndex(y => /^Perfil profesional/.test(y)); if (k < 0) k = out.length; }
    out.splice(k, 0, x);
  });
  return out.filter(x => !ocultas.includes(x));
};

// ---------- Forma de escribir común a todos los libros (Técnico, 15-dic) ----------
// Sale del método usado en «Campamentos con alma». Entra en todos los encargos (contextoLibro) y se ve en «Cómo se trabaja».
window.PREMISAS = {
  // Las cinco premisas de Técnico (gancho, ritmo, conexión, claridad, diseño) más el método de «Campamentos con alma»
  todos: [
    "Gancho y promesa: el lector decide en las primeras páginas, a veces en el primer párrafo. Desde la primera línea, algo que dé ganas de seguir.",
    "Ritmo y avance: capítulos ágiles, cortos o divididos en secciones con subtítulo, para que haya sensación de progreso («un capítulo más y lo dejo»).",
    "Cero relleno: fuera explicaciones redundantes y escenas que no aportan ni a la historia ni al aprendizaje. Cada idea se cuenta una vez, en su capítulo; en los demás se remite a él («como vimos en el capítulo 3»).",
    "Claridad: la escritura es un cristal limpio. Palabras precisas, frases directas, nada enrevesado salvo que el estilo lo pida a propósito. Español de España.",
    "Equilibrio visual: nada de bloques densos de texto; párrafos breves y alternancia de recursos (ver abajo según el tipo de libro).",
    "Voz del autor: si ya hay texto suyo, consérvalo y mejóralo; corrige, ordena y completa, pero no lo reescribas desde cero.",
    "Anécdotas reales: cada capítulo abre con una escena o anécdota concreta (momento, lugar, personas) antes de explicar nada.",
    "Lo que no sepas, invéntalo verosímil pero márcalo entre [corchetes] para que el autor lo corrija o lo cambie por algo vivido.",
    "Continuidad: los personajes, lugares y objetos vuelven a cruzarse entre capítulos, con los mismos nombres y rasgos.",
    "Apoyo visual: propón dónde van ilustraciones, esquemas, mapas o cabeceras que rompan la monotonía y ayuden a ver las ideas."
  ],
  ficcion: [
    "Gancho: empieza con un conflicto inmediato, una pregunta intrigante o una voz narrativa con mucha personalidad.",
    "Empatía: personajes tridimensionales, con motivaciones claras, defectos creíbles y evolución. Al lector le importa lo que pasa porque le importa a quién le pasa.",
    "Alterna narración y diálogo; termina los capítulos con algo que empuje a leer el siguiente.",
    "Cierre de capítulo: reflexión breve del personaje guía y, al final del libro, «Preguntas para pensar» que inviten a pensar sin dar la respuesta.",
    "Adapta a la edad del lector la longitud de las frases, el vocabulario y la cantidad de texto por capítulo."
  ],
  tecnico: [
    "Promesa clara: al principio del libro y de cada capítulo, qué problema resuelve y qué podrá hacer el lector al terminarlo.",
    "Utilidad real: ejemplos reales, casos prácticos, ejercicios y metáforas sencillas para entender lo complejo y aplicarlo de inmediato.",
    "Alterna párrafos breves con listas, tablas, esquemas y resúmenes.",
    "Cierre de capítulo: «🛠️ En la práctica» (una tarea, ficha o pauta para aplicarlo mañana) y «📌 Para llevar» (3 a 5 ideas clave en lista).",
    "Normativa al día y citada con su nombre y año (ley, decreto u orden); si no estás seguro de que sigue vigente, márcalo con [comprobar].",
    "Rigor sin tecnicismos y con algo de humor cuando encaje; sin diagnósticos ni psicología aplicada."
  ],
  // Para la maquetación: el placer de leer también depende de cómo se presenta el texto
  diseno: [
    "Letra legible, interlineado cómodo y márgenes generosos: la lectura tiene que ser descansada.",
    "Cabeceras y aperturas de capítulo cuidadas, ilustraciones, diagramas o mapas que rompan la monotonía.",
    "Listas, recuadros y resúmenes bien distinguidos del texto corrido; nada de páginas que sean un bloque gris."
  ]
};
window.premisasDe = function (libro) {
  const fic = ["cuento", "juvenil"].includes(libro.tipo);
  // El cierre «En la práctica» + «Para llevar» es de las guías para profesionales, o de un libro que lo pida en su criterio propio
  const cierre = libro.tipo === "profesional" || /En la pr[aá]ctica/i.test(libro.criterio || "");
  return [...PREMISAS.todos, ...(fic ? PREMISAS.ficcion : PREMISAS.tecnico.filter(x => cierre || !/^Cierre de capítulo/.test(x)))];
};
