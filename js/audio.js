/* ============================================================
   AUDIO: el sonido de la app. No hay archivos de sonido:
   todo se calcula aquí con la Web Audio API del navegador.
   ============================================================ */
const Audio_ = (() => {
  let ctx = null;            // el "motor" de sonido; se crea al primer toque
  const guardadas = {};      // cuerdas ya calculadas, para no repetir trabajo
  const CUERDAS = [40,45,50,55,59,64]; // Mi La Re Sol Si Mi en números MIDI

  function motor() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  // Cada semitono multiplica la frecuencia por la raíz 12 de 2. El La de 440 Hz es el MIDI 69.
  const frecuencia = midi => 440 * Math.pow(2, (midi - 69) / 12);

  // Cuerda pulsada (método Karplus-Strong): ruido que se repite y se va suavizando
  function cuerda(midi) {
    if (guardadas[midi]) return guardadas[midi];
    const c = motor(), sr = c.sampleRate, f = frecuencia(midi);
    const largo = Math.floor(sr * 2.4), buf = c.createBuffer(1, largo, sr), d = buf.getChannelData(0);
    const periodo = sr / f - 0.5, N = Math.floor(periodo), frac = periodo - N;
    let previo = 0;
    for (let i = 0; i <= N; i++) { const r = Math.random() * 2 - 1; previo = previo * 0.5 + r * 0.5; d[i] = previo; }
    const lee = i => i < 0 ? 0 : d[i];
    for (let i = N + 1; i < largo; i++) {
      const a = lee(i - N) * (1 - frac) + lee(i - N - 1) * frac;
      const b = lee(i - N - 1) * (1 - frac) + lee(i - N - 2) * frac;
      d[i] = 0.9975 * 0.5 * (a + b);
    }
    for (let i = 0; i < 2000; i++) d[largo - 1 - i] *= i / 2000; // final sin chasquido
    return guardadas[midi] = buf;
  }
  function suena(midi, cuando, volumen, corte) {
    const c = motor(), s = c.createBufferSource(), g = c.createGain();
    s.buffer = cuerda(midi); g.gain.value = volumen;
    if (corte) g.gain.setTargetAtTime(0, corte, 0.03);
    s.connect(g).connect(c.destination); s.start(cuando);
    if (corte) s.stop(corte + 0.25);
  }
  function rasguea(nombre, cuando, haciaArriba, volumen, corte, cejilla) {
    const a = formaDe(nombre); if (!a) return;
    const c = motor(); cuando = cuando || c.currentTime + 0.02;
    let notas = [...a.trastes].map((t, i) => t === "x" ? null : CUERDAS[i] + Number(t) + (cejilla || 0)).filter(n => n !== null);
    if (haciaArriba) notas = notas.slice(-4).reverse();
    notas.forEach((n, i) => suena(n, cuando + i * (haciaArriba ? 0.008 : 0.014), volumen || 0.22, corte));
  }
  function clic(cuando, fuerte) {
    const c = motor(), o = c.createOscillator(), g = c.createGain();
    o.frequency.value = fuerte ? 1500 : 950;
    g.gain.setValueAtTime(fuerte ? 0.3 : 0.17, cuando);
    g.gain.exponentialRampToValueAtTime(0.001, cuando + 0.05);
    o.connect(g).connect(c.destination); o.start(cuando); o.stop(cuando + 0.06);
  }
  return { motor, frecuencia, suena, rasguea, clic, CUERDAS };
})();

/* ============================================================
   METRÓNOMO con rueda de acordes.
   Un temporizador normal se retrasa. Por eso miramos cada 25 ms
   qué golpes caen en la próxima décima de segundo y los programamos
   en el reloj de audio, que es exacto.
   ============================================================ */
const PATRONES = {
  // 4/4: ocho corcheas. 6/8: seis. D = abajo, U = arriba, - = la mano pasa sin tocar
  pulso:    {t:"Un rasgueo por pulso", 4:"D-D-D-D-", 6:"D--D--"},
  corcheas: {t:"Abajo y arriba",       4:"DUDUDUDU", 6:"DUDUDU"},
  base:     {t:"Abajo, abajo-arriba, arriba-abajo-arriba", 4:"D-DU-UDU", 6:"D-DDUD"},
  sincopa:  {t:"Sincopado",             4:"D--U-UD-", 6:"D-D-UD"}
};
const Metronomo = (() => {
  let reloj = null, sig = 0, paso = 0, compas = 0, cola = [];
  const m = { bpm:70, comp:4, patron:"pulso", acordes:["G","D","Em","C"], cejilla:0, sonar:true, clic:true, alPaso:null };
  const porPulso = () => m.comp === 6 ? 3 : 2;       // en 6/8 cada pulso tiene tres corcheas
  const pasos = () => m.comp === 6 ? 6 : 8;
  function programa() {
    const c = Audio_.motor();
    while (sig < c.currentTime + 0.12) {
      const dur = 60 / m.bpm / porPulso(), golpe = PATRONES[m.patron][m.comp][paso];
      const acorde = m.acordes[compas % m.acordes.length];
      if (m.clic && paso % porPulso() === 0) Audio_.clic(sig, paso === 0);
      if (m.sonar && golpe !== "-") {
        const quedan = pasos() - paso;
        Audio_.rasguea(acorde, sig, golpe === "U", golpe === "U" ? 0.1 : (paso === 0 ? 0.2 : 0.15), sig + dur * Math.min(quedan, porPulso()), m.cejilla);
      }
      cola.push({cuando:sig, paso, compas});
      sig += dur; paso++;
      if (paso >= pasos()) { paso = 0; compas++; }
    }
  }
  function pinta() {
    if (!reloj) return;
    const t = Audio_.motor().currentTime; let ult = null;
    while (cola.length && cola[0].cuando <= t) ult = cola.shift();
    if (ult && m.alPaso) m.alPaso(ult.paso, ult.compas);
    requestAnimationFrame(pinta);
  }
  m.pasos = pasos; m.porPulso = porPulso;
  m.activo = () => !!reloj;
  m.empieza = () => { if (reloj) return; const c = Audio_.motor(); sig = c.currentTime + 0.1; paso = 0; compas = 0; cola = []; reloj = setInterval(programa, 25); pinta(); };
  m.para = () => { clearInterval(reloj); reloj = null; cola = []; };
  return m;
})();
