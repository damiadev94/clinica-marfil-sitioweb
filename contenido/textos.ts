/** Todos los textos del sitio. Lo que va en `resalta` usa la letra caligráfica. */
export const sitio = {
  nombre: "Marfil",
  rubro: "Odontología estética",
  titulo: "Marfil, odontología estética en Buenos Aires",
  descripcion:
    "Carillas y blanqueamiento. Antes de empezar sabés qué se hace, cuánto se lima y cuánto sale. Sitio de demostración de una clínica ficticia.",
};

export const barra = { accion: "Pedir turno" };

export const animacion = { quitar: "Ver sin animación", poner: "Ver con animación" };

export const portada = {
  imagen: "Un bloque de mármol blanco, pulido y brillante",
  ayuda: "Arrastrá para girar",
  titulo: { texto: "Mejorá tu sonrisa", resalta: "sin sorpresas" },
  bajada: "Carillas y blanqueamiento. Antes de empezar sabés qué se hace, cuánto se lima y cuánto sale.",
  accion: "Pedir turno de evaluación",
};

export const sonrisa = {
  imagen: "Primer plano de una sonrisa que muestra los dientes de arriba",
  frase: { texto: "Partimos de tus", resalta: "dientes" },
};

/** Las tres dudas del paciente: ordenan el sitio. Cada una va sobre un fondo oscuro. */
export const dudas = {
  limar: {
    pregunta: { antes: "¿Me van a", resalta: "limar", despues: "los dientes?" },
    respuesta: ["Depende del", "tratamiento."],
  },
  notar: { antes: "¿Se va a", resalta: "notar?" },
  precio: { antes: "¿Cuánto me", despues: "va a", resalta: "salir?" },
};

export const tratamientos = {
  guia: "¿Cuánto se lima? Miralo en violeta",
  lista: [
    {
      imagen: "/img/blanqueamiento.webp",
      nombre: "Blanqueamiento",
      respuesta: "Nada",
      detalle:
        "Aclara el color de tus dientes con un gel. Puede dar sensibilidad por unos días, y el tono baja con el tiempo.",
    },
    {
      imagen: "/img/resina.webp",
      nombre: "Carillas de resina",
      respuesta: "Poco o nada",
      detalle:
        "Para bordes gastados, roturas chicas o espacios. Se modela sobre el diente, se puede retocar y pide mantenimiento.",
    },
    {
      imagen: "/img/porcelana.webp",
      nombre: "Carillas de porcelana",
      respuesta: "Una capa fina",
      detalle:
        "Para cambiar forma, tamaño y color con una lámina a medida. El esmalte no vuelve a crecer: es una decisión permanente.",
    },
  ],
};

export const natural = {
  titulo: { texto: "Natural", resalta: "no es parejo" },
  detalle:
    "Cada diente tiene su tono, su ancho y su borde. Cuidamos esas diferencias para que no parezca hecha en serie.",
};

export const consulta = [
  {
    imagen: "/img/miramos.webp",
    video: "/video/miramos.mp4",
    titulo: "Miramos",
    detalle: "Revisamos dientes y encías, y nos contás qué te gustaría cambiar.",
  },
  {
    imagen: "/img/probamos.webp",
    video: "/video/probamos.mp4",
    titulo: "Probamos",
    detalle:
      "Si pensás en carillas y tu caso lo permite, te ponemos una prueba para que veas la forma antes de limar nada.",
  },
];

/** La hoja que se lleva el paciente. Los datos son un ejemplo: los tiene que validar un odontólogo. */
export const escrito = {
  titulo: { texto: "Te lo llevás", resalta: "por escrito" },
  renglones: [
    { dato: "Qué se hace", valor: "Carilla de resina" },
    { dato: "Cuánto se lima", valor: "Poco o nada" },
    { dato: "Cuántas visitas", valor: "Dos" },
    { dato: "Cuánto sale", valor: "$ 240.000" },
  ],
  nota: "Datos de ejemplo. Los tuyos salen de la evaluación.",
};

export const turno = {
  titulo: { texto: "Empezá por una", resalta: "evaluación" },
  motivo: {
    etiqueta: "¿Qué te gustaría mejorar?",
    opciones: ["Todavía no sé", "El color", "La forma o el tamaño", "Un diente roto o gastado"],
  },
  dia: { etiqueta: "Día", opciones: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"] },
  horario: { etiqueta: "Horario", opciones: ["Mañana", "Tarde"] },
  accion: "Pedir turno de evaluación",
  nota: "Es una demostración: no se guarda ningún dato.",
  confirmacion: (dia: string, horario: string) =>
    `Así se vería la confirmación: evaluación el ${dia.toLowerCase()} a la ${horario.toLowerCase()}. Es una demostración, no se guardó ningún dato.`,
};

export const pie = {
  aviso:
    "Marfil es una clínica ficticia de odontología estética en Buenos Aires. Este sitio es una demostración.",
  video: {
    texto: "Videos: Pexels, de",
    autores: [
      { nombre: "Sound On", enlace: "https://www.pexels.com/video/extreme-close-up-of-a-smiling-woman-3761533/" },
      { nombre: "Cedric Fauntleroy", enlace: "https://www.pexels.com/@cedric-fauntleroy/" },
      { nombre: "Gustavo Fring", enlace: "https://www.pexels.com/video/cosmetic-dentistry-5889028/" },
    ],
  },
};
