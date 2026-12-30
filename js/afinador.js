/* ============================================================
   AFINADOR
   Una nota es una onda que se repite. Si comparamos la onda consigo
   misma desplazada, encaja cuando el desplazamiento es justo un ciclo.
   Ese ciclo nos da la frecuencia. (Método de McLeod.)
   ============================================================ */
function detectarTono(x, sr, agudo) {
  const W = 1400, min = Math.floor(sr / (agudo || 420)), max = Math.min(Math.ceil(sr / 65), x.length - W - 1);
  let energia = 0; for (let i = 0; i < W; i++) energia += x[i] * x[i];
  if (Math.sqrt(energia / W) < 0.004) return null;      // demasiado silencio
  const n = new Float32Array(max + 1);
  for (let lag = min; lag <= max; lag++) {
    let ac = 0, e = 0;
    for (let i = 0; i < W; i++) { const a = x[i], b = x[i + lag]; ac += a * b; e += a * a + b * b; }
    n[lag] = e ? 2 * ac / e : 0;                        // 1 = encaja perfecto
  }
  let techo = 0; const picos = [];
  for (let l = min + 1; l < max; l++) if (n[l] > 0.5 && n[l] >= n[l-1] && n[l] > n[l+1]) { picos.push(l); if (n[l] > techo) techo = n[l]; }
  if (techo < 0.8) return null;                         // ruido, no una nota
  const l = picos.find(p => n[p] >= techo * 0.93);      // el primer pico bueno, no el doble
  const a = n[l-1], b = n[l], c = n[l+1], d = (a - c) / (2 * (a - 2*b + c) || 1);
  return sr / (l + d);
}
const NOMBRES_CUERDA = ["Mi grave","La","Re","Sol","Si","Mi agudo"];
// Cents: la centésima parte de un semitono. Por debajo de 5 el oído no lo nota.
const cents = (f, ref) => 1200 * Math.log2(f / ref);

// El micrófono, que comparten el afinador y la medida de la voz.
// Cada 90 ms avisa con la frecuencia que oye, o con null si no hay una nota clara.
const Micro = (() => {
  let flujo = null, reloj = null, fuente = null, turno = 0, avisar = null, limite = 0;
  const m = {};
  m.activo = () => !!flujo;
  m.abre = async (alOir, agudo) => {
    avisar = alOir; limite = agudo;
    if (flujo) return true;                               // ya estaba abierto: no hace falta pedir permiso otra vez
    m.cierra(); const mio = turno;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("sin-micro");
    const c = Audio_.motor(), f = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false, noiseSuppression:false, autoGainControl:false}});
    if (mio !== turno) { f.getTracks().forEach(t => t.stop()); return false; }      // te has ido de la pantalla mientras pedía permiso
    flujo = f; fuente = c.createMediaStreamSource(flujo);
    const an = c.createAnalyser(); an.fftSize = 4096; fuente.connect(an);
    const x = new Float32Array(an.fftSize);
    reloj = setInterval(() => { an.getFloatTimeDomainData(x); avisar(detectarTono(x, c.sampleRate, limite)); }, 90);
    return true;
  };
  m.cierra = () => { turno++; clearInterval(reloj); reloj = null; if (fuente) fuente.disconnect(); fuente = null; if (flujo) flujo.getTracks().forEach(t => t.stop()); flujo = null; };
  return m;
})();

const Afinador = (() => {
  let ultimas = [];
  const a = { cuerda:null, alMedir:null };             // cuerda null = la detecta sola
  a.activo = Micro.activo; a.para = Micro.cierra;
  a.empieza = () => { ultimas = []; return Micro.abre(f => {
    if (!f) { if (a.alMedir) a.alMedir(null); return; }
    ultimas.push(f); if (ultimas.length > 5) ultimas.shift();
    const media = [...ultimas].sort((p, q) => p - q)[Math.floor(ultimas.length / 2)];
    let i = a.cuerda;
    if (i === null) i = Audio_.CUERDAS.map((n, k) => [Math.abs(cents(media, Audio_.frecuencia(n))), k]).sort((p, q) => p[0] - q[0])[0][1];
    if (a.alMedir) a.alMedir({f:media, i, c:cents(media, Audio_.frecuencia(Audio_.CUERDAS[i]))});
  }); };
  return a;
})();
