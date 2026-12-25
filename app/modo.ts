/** Lo que eligió la visita con el botón «Ver sin animación»: "si" o "no". */
export const CLAVE_MODO = "marfil-animacion";

/**
 * Corre antes de pintar la página. El HTML llega en su versión fija, que funciona sin
 * JavaScript, y pasa a la animada solo si el equipo puede y la persona no pidió lo contrario.
 */
export const ELEGIR_MODO = `(function(){
  var elegido=null;
  try{elegido=localStorage.getItem("${CLAVE_MODO}")}catch(e){}
  var conexion=navigator.connection;
  var pideCalma=matchMedia("(prefers-reduced-motion: reduce)").matches||!!(conexion&&conexion.saveData);
  if(window.WebGL2RenderingContext&&(elegido==="si"||(elegido!=="no"&&!pideCalma)))
    document.documentElement.classList.add("animada");
})()`;
