/* ============================================================
   ESTADO: todo lo tuyo (progreso, letras, favoritas).
   Se guarda en localStorage, la memoria del navegador.
   No sale de tu dispositivo.
   ============================================================ */
const CLAVE = "guitalab-v1";
const VACIO = () => ({
  ses: {},        // sesiones hechas: "semana-sesión" -> fecha
  bloques: {},    // bloques hechos de sesiones a medias
  paso: {},       // paso de cantar alcanzado en cada canción (0 a 5)
  letras: {},     // letra con acordes de cada canción
  fav: {},        // canciones favoritas
  cambios: [],    // mediciones de cambios de acorde
  borrador: {},   // letra que estabas escribiendo sin guardar
  tarj: {},       // preguntas de repaso: veces acertadas y cuándo vuelve cada una
  rep: {},        // última vez que repasaste cada canción
  diario: {},     // cómo fue cada sesión y lo que apuntaste
  oido: {},       // aciertos entrenando el oído
  copia: 0,       // cuándo hiciste la última copia
  crono: null     // bloque en marcha
});
let S = VACIO(), GUARDA_BIEN = true;
function limpia(o) {
  const v = VACIO(), ok = x => x && typeof x === "object" && !Array.isArray(x);
  if (!ok(o)) throw new Error("formato");
  for (const k of ["ses","bloques","paso","letras","fav","borrador","tarj","rep","diario","oido"]) if (ok(o[k])) v[k] = o[k];
  if (Array.isArray(o.cambios)) v.cambios = o.cambios.filter(c => c && typeof c.par === "string" && isFinite(c.n) && isFinite(c.f)).map(c => ({par:c.par, n:Number(c.n), f:Number(c.f)}));
  for (const k in v.diario) if (!ok(v.diario[k])) delete v.diario[k]; else v.diario[k] = {n:Number(v.diario[k].n) || 2, t:String(v.diario[k].t || ""), f:Number(v.diario[k].f) || 0};
  for (const k in v.oido) if (!Array.isArray(v.oido[k])) delete v.oido[k]; else v.oido[k] = v.oido[k].slice(0, 2).map(Number);
  v.copia = Number(o.copia) || 0;
  if (ok(o.crono)) v.crono = o.crono;
  return v;
}
try { const g = localStorage.getItem(CLAVE); if (g) S = limpia(JSON.parse(g)); } catch (e) { GUARDA_BIEN = false; }
function guarda() { try { localStorage.setItem(CLAVE, JSON.stringify(S)); GUARDA_BIEN = true; } catch (e) { GUARDA_BIEN = false; } }

/* ---------- Calendario ---------- */
const lunesDe = sem => { const [a, m, d] = INICIO.split("-").map(Number); return new Date(a, m - 1, d + (sem - 1) * 7); };
function semanaDeHoy() {
  const h = new Date(), hoy = Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()), [a, m, d] = INICIO.split("-").map(Number);
  return Math.floor((hoy - Date.UTC(a, m - 1, d)) / 864e5 / 7) + 1;   // puede ser 0 o menos antes de empezar
}
const fecha = d => d.getDate() + " " + MESES[d.getMonth()].slice(0, 3).toLowerCase();
const hechas = sem => [1,2,3].filter(n => S.ses[sem + "-" + n]).length;
const completa = sem => hechas(sem) === 3;
