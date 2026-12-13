// Los datos (sagas, niños, personajes, textos) viven en la Google Sheet; aquí no va nada personal.
window.SEED = { libros: [], autores: [], sagas: [], ninos: [], personajes: [], textos: [] };

// Estilos de ilustración por edad (texto para el generador de imágenes)
window.ESTILOS = {
  "manga": "manga and anime-inspired style for an 11-year-old preteen: clean confident line art, large expressive manga eyes with bright highlights, slightly taller and slimmer proportions, cel shading with screentone textures, epic but heartfelt mood, nothing gory, no text or lettering",
  "cómic": "European comic-book style for a 9-year-old: bold ink outlines, bright flat colours with soft shading, dynamic poses and expressive faces, playful energy, adventurous and funny mood, no speech balloons, no text or lettering",
  "acuarela suave": "soft watercolour picture-book style for a 7-year-old: gentle washes of colour, rounded friendly shapes, big kind eyes, warm light, tender and cosy mood, nothing scary, no text or lettering",
  "lápices de colores": "coloured-pencil picture-book style: textured pencil strokes, warm soft palette, simple charming shapes, cosy mood, no text or lettering",
  "3D tipo animación": "3D animated-film style: soft global lighting, rounded stylised characters, rich colours, cinematic composition, no text or lettering"
};
