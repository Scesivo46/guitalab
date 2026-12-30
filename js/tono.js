/* ============================================================
   TONO: subir o bajar una canción para que encaje con tu voz.
   Las doce notas forman una rueda. Cambiar de tono es avanzar
   todos los acordes el mismo número de pasos (semitonos).
   ============================================================ */
const RUEDA = ["C","C#","D","Eb","E","F","F#","G","G#","A","Bb","B"];
const RUEDA_ES = ["Do","Do sostenido","Re","Mi bemol","Mi","Fa","Fa sostenido","Sol","Sol sostenido","La","Si bemol","Si"];
const IGUALES = {Db:"C#", "D#":"Eb", Gb:"F#", Ab:"G#", "A#":"Bb", Cb:"B", "E#":"F", Fb:"E", "B#":"C"};   // misma nota, dos nombres
const vuelta12 = n => ((n % 12) + 12) % 12;            // para no salirnos de la rueda
const lugar = nota => RUEDA.indexOf(IGUALES[nota] || nota);
const parteAcorde = a => { const m = a.match(/^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/); return m && {raiz:m[1], tipo:m[2], bajo:m[3]}; };

/* ---------- Posturas con cejilla para los acordes que no están en datos/acordes.js ---------- */
const MOLDES = {   // trastes contados desde la cejilla: con la raíz en la 6ª cuerda (forma de E) y en la 5ª (forma de A)
  "":     [["022100","134211"], ["x02220","012341"], "mayor"],
  "m":    [["022000","134111"], ["x02210","013421"], "menor"],
  "7":    [["020100","131211"], ["x02020","013141"], "séptima"],
  "m7":   [["020000","131111"], ["x02010","013121"], "menor séptima"],
  "maj7": [["0x110x","103420"], ["x02120","013241"], "séptima mayor"]
};
const inventadas = {};
function formaDe(n) {
  if (Object.hasOwn(ACORDES, n)) return ACORDES[n]; if (Object.hasOwn(inventadas, n)) return inventadas[n];
  const p = parteAcorde(n), M = p && !p.bajo && Object.hasOwn(MOLDES, p.tipo) ? MOLDES[p.tipo] : null; if (!M) return undefined;
  const en6 = vuelta12(lugar(p.raiz) - 4) || 12, en5 = vuelta12(lugar(p.raiz) - 9) || 12;     // en qué traste cae la raíz
  const traste = Math.min(en6, en5), [t, dedos] = en6 < en5 ? M[0] : M[1];
  return inventadas[n] = {trastes:[...t].map(x => x === "x" ? x : Number(x) + traste).join(""), dedos, nombre:RUEDA_ES[lugar(p.raiz)] + " " + M[2] + " con cejilla"};
}

/* ---------- Cambiar los acordes ---------- */
function mueve(a, d) {
  if (!d || !Letra.esAcorde(a)) return a;
  const p = parteAcorde(a), r = RUEDA[vuelta12(lugar(p.raiz) + d)], n = r + p.tipo + (p.bajo ? "/" + RUEDA[vuelta12(lugar(p.bajo) + d)] : "");
  if (formaDe(n)) return n;
  return p.tipo === "add9" || p.bajo ? r + p.tipo.replace("add9", "") : n;    // sin el adorno sigue sonando bien y es más fácil
}
// Mueve los acordes que haya dentro de un texto, como "Am G C, C G Am"
const mueveTexto = (t, d) => t.replace(/[^\s,]+/g, w => mueve(w, d));
const acordesDeTexto = t => t.split(/[\s,]+/).filter(Letra.esAcorde);

// Cuánto cuesta cada postura: 0 si es abierta y conocida, más si lleva cejilla
const COSTE = {F:1.5, Bm:1.5, B7:1, Bm7:1, "F#m":2, Bb:2, Gm:3, Gm7:3, Bbm:3};
const costeDe = a => COSTE[a] !== undefined ? COSTE[a] : Object.hasOwn(ACORDES, a) ? 0 : 3.5;
const baseDe = c => [...new Set([...(c.ac || []).map(verAc), ...acordesEn(S.letras[c.id] || "")])];
// Todas las maneras de tocar la canción s semitonos más arriba (o abajo), de la más fácil a la más difícil
function maneras(c, s) {
  const base = baseDe(c), l = [];
  for (let traste = 0; traste <= 7; traste++) {
    const d = s + (c.cejilla || 0) - traste, ac = [...new Set(base.map(a => mueve(a, d)))];
    l.push({traste, d, ac, coste:ac.reduce((t, a) => t + costeDe(a), 0) + traste * .12 - (d === 0 ? 1 : 0)});   // premio si las posturas no cambian
  }
  return l.sort((a, b) => a.coste - b.coste);
}
// En qué tono tienes puesta una canción. d es lo que se mueven las posturas
function tonoDe(c) {
  const t = S.tonos[c.id], c0 = c.cejilla || 0;
  return t ? {s:t.s, traste:t.c, d:t.s + c0 - t.c} : {s:0, traste:c0, d:0};
}
function ponTono(c, s, traste) {
  s = Math.max(-6, Math.min(6, s));
  if (traste === undefined) traste = s ? maneras(c, s)[0].traste : c.cejilla || 0;
  if (!s && traste === (c.cejilla || 0)) delete S.tonos[c.id]; else S.tonos[c.id] = {s, c:traste};
  guarda();
}
const distancia = s => !s ? "Tono original" : Math.abs(s) + (Math.abs(s) === 1 ? " semitono" : " semitonos") + (s < 0 ? " más grave" : " más aguda");

/* ============================================================
   VOZ: medir hasta dónde llegas y por dónde se mueve una canción.
   Solo cuentan las notas que mantienes, así un ruido no estropea la medida.
   ============================================================ */
const notaMidi = f => 69 + 12 * Math.log2(f / 440);        // de frecuencia a número de nota
const nombreNota = m => RUEDA_ES[vuelta12(Math.round(m))] + " " + (Math.floor(Math.round(m) / 12) - 1);
const Voz = {
  veces:{}, ultimas:[], firmes:0,
  limpia() { this.veces = {}; this.ultimas = []; this.firmes = 0; },
  // largo: cuántas medidas seguidas (una cada 90 ms) hacen falta para dar una nota por buena
  oye(f, largo) {
    if (!f) { this.ultimas = []; return null; }
    const m = notaMidi(f), u = this.ultimas; u.push(m); if (u.length > largo) u.shift();
    if (u.length === largo && Math.max(...u) - Math.min(...u) < 1) { const n = Math.round([...u].sort((a, b) => a - b)[largo >> 1]); this.veces[n] = (this.veces[n] || 0) + 1; this.firmes++; }
    return m;
  },
  // La más grave y la más aguda de las que han sonado un número mínimo de veces
  extremos(min) { const l = Object.keys(this.veces).map(Number).filter(n => this.veces[n] >= min).sort((a, b) => a - b); return l.length ? {lo:l[0], hi:l.at(-1)} : null; }
};
// Qué cambio de tono mete la canción en tu zona. Dejamos aire arriba, porque cantar siempre en el límite cansa
function propone(voz, can) {
  let alto = voz.hi - 2 - can.hi, bajo = voz.lo + 1 - can.lo;      // cuánto se puede subir como mucho y como poco
  if (bajo > alto) { alto += 2; bajo -= 1; }                       // si va muy justa, renunciamos a ese aire
  const cabe = bajo <= alto; let s = cabe ? Math.min(alto, Math.max(bajo, 0)) : Math.round((alto + bajo) / 2);
  let octava = 0; while (s > 6) { s -= 12; octava++; } while (s < -6) { s += 12; octava--; }
  return {s, cabe, octava};
}
