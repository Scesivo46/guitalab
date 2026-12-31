/* ============================================================
   PANTALLAS: lo que se ve.
   Cada pantalla es una función que devuelve HTML en texto.
   Lo que pasa al tocar un botón está en app.js.
   ============================================================ */
const $ = s => document.querySelector(s);
// Convierte caracteres especiales para que un texto pegado nunca se ejecute como código
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const EN_CLAUDE = !!window.claude;
let descargas = null;
// Lo que solo importa mientras la app está abierta (no se guarda)
let vista = { semana:null, sesion:null, tab:"letra", editando:false, colocar:null, lista:"plan", filtro:{q:"", e:"", n:""}, vuelta:null, voz:null };

const cancionDe = id => PLAN.find(c => c.id === id) || CANCIONERO.find(c => c.id === id);
const semActual = () => Math.min(52, Math.max(1, semanaDeHoy()));
const sesionPendiente = sem => [1,2,3].find(n => !S.ses[sem + "-" + n]) || 3;
const pasosDe = ses => BLOQUES.filter(b => b.min[ses - 1] > 0);
const NOMBRE_SESION = ["Aprender","Afianzar","Tocar"];

/* ---------- Piezas que se repiten ---------- */
const TRAZOS = {
  hoy:'<path d="M12 3c5 0 8.500 1.200 8.500 4C20.500 11 15.500 21 12 21S3.500 11 3.500 7C3.500 4.200 7 3 12 3z"/>',
  canciones:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  herramientas:'<path d="M8 3v7a4 4 0 0 0 8 0V3M12 14v7"/>',
  ano:'<path d="M4 5h16v15H4zM4 10h16M9 3v4M15 3v4"/>',
  izq:'<path d="M15 5l-7 7 7 7"/>', der:'<path d="M9 5l7 7-7 7"/>', cerrar:'<path d="M6 6l12 12M18 6L6 18"/>',
  ok:'<path d="M5 13l4.500 4.500L19 7"/>', play:'<path fill="currentColor" d="M8 5l11 7-11 7z"/>', pausa:'<path stroke-width="4" d="M8 6v12M16 6v12"/>',
  estrella:'<path d="M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6L3.400 9.800l6-.8z"/>',
  micro:'<path d="M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3"/>', pegar:'<path d="M8 5H5v16h14V5h-3M8 3h8v4H8z"/>', fuera:'<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'
};
const icono = n => `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;
const pua = t => `<svg class="pua" viewBox="0 0 34 36" aria-hidden="true"><path d="M17 2c9 0 14.500 2 14.500 7C31.500 16 23 34 17 34S2.500 16 2.500 9C2.500 4 8 2 17 2z"/><text x="17" y="19">${t}</text></svg>`;
const LOGO = '<svg viewBox="80 76 352 356" aria-hidden="true"><path fill="#ffc861" d="M256 88c84 0 152 20 160 62 12 66-84 270-160 270S84 216 96 150c8-42 76-62 160-62z"/><circle cx="256" cy="206" r="62" fill="#0d3640"/><path stroke="#fff" stroke-width="9" d="M232 91v322M256 88v332M280 91v322"/></svg>';
const MENU = [["hoy","Hoy"],["canciones","Canciones"],["herramientas","Herramientas"],["ano","Mi año"]];
const menu = activa => `<div class="marca">${LOGO}<span>GuitaLab</span></div>` + MENU.map(([h, t]) => `<a href="#${h}" ${h === activa ? 'aria-current="page"' : ""}>${icono(h)}${t}</a>`).join("");
const cabecera = (t, sub, volver) => `<header class="cab oscura"><div>${volver || ""}<h1>${t}</h1>${sub ? `<p>${sub}</p>` : ""}</div></header>`;

function diagrama(nombre) {
  const a = formaDe(nombre); if (!a) return "";
  const tr = [...a.trastes], de = [...a.dedos], x = i => 16 + i * 14, y = f => 26 + (f - 0.5) * 19;
  let s = '<svg viewBox="0 0 102 112" aria-hidden="true"><path stroke="currentColor" stroke-width="5" d="M14.5 25h73"/><g stroke="currentColor" opacity=".45">';
  for (let f = 1; f <= 4; f++) s += `<path d="M16 ${26 + f * 19}h70"/>`;
  for (let i = 0; i < 6; i++) s += `<path stroke-width="${2.4 - i * 0.3}" d="M${x(i)} 26v76"/>`;
  // Si hay trastes por encima del 4, el diagrama empieza más arriba
  const pisados = tr.filter(t => t > 0).map(Number), base = Math.max(...pisados) > 4 ? Math.min(...pisados) - 1 : 0;
  s += "</g>";
  if (base) s += `<text x="100" y="${y(1) + 5}" font-size="13" text-anchor="end" fill="currentColor">${base + 1}</text>`;
  const grupos = {};
  tr.forEach((t, i) => {
    if (t === "x" || t === "0") { s += `<text x="${x(i)}" y="16" font-size="13" text-anchor="middle" fill="currentColor">${t === "x" ? "×" : "○"}</text>`; return; }
    (grupos[de[i] + t] = grupos[de[i] + t] || []).push(i);
  });
  for (const k in grupos) { const g = grupos[k]; if (g.length > 1) s += `<path stroke="var(--turquesa)" stroke-width="13" stroke-linecap="round" d="M${x(g[0])} ${y(k[1] - base)}H${x(g[g.length - 1])}"/>`; }
  tr.forEach((t, i) => { if (t > 0) s += `<circle cx="${x(i)}" cy="${y(t - base)}" r="7.5" fill="var(--turquesa)"/><text x="${x(i)}" y="${y(t - base) + 4.2}" font-size="12" font-weight="700" text-anchor="middle" fill="#fff">${de[i]}</text>`; });
  return s + "</svg>";
}
const verAc = a => (ACORDES[a] && ACORDES[a].ver) || a;
const botonAcorde = (n, nombre, mas) => formaDe(n) ? `<button class="ac" data-acorde="${esc(n)}" data-mas="${mas || 0}" aria-label="Escuchar ${esc(formaDe(n).nombre)}">${esc(nombre ? n : verAc(n))}${diagrama(n)}${nombre ? `<small>${esc(ACORDES[n].nombre)}</small>` : ""}</button>` : `<span class="chip">${esc(n)}</span>`;
const acordesDe = (l, mas) => `<div class="acordes">${l.map(n => botonAcorde(n, false, mas)).join("")}</div>`;
const tablaPartes = C => `<table class="tabla">${C.partes.map(([n, r]) => `<tr><td>${esc(n)}</td><td><b>${esc(mueveTexto(r, tonoDe(C).d))}</b></td></tr>`).join("")}</table>`;

// La tapa de la guitarra de la portada: boca, roseta y seis cuerdas
const TAPA = `<svg viewBox="0 0 400 260" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
  <path stroke="#eeb24a" stroke-width="2" d="M0 22h400M0 58h400M0 96h400M0 141h400M0 170h400M0 214h400M0 243h400"/>
  <circle cx="290" cy="130" r="104" fill="#0a7378"/><circle cx="290" cy="130" r="97" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="3 9"/>
  <circle cx="290" cy="130" r="89" fill="#ffe3a8"/><circle cx="290" cy="130" r="81" fill="#0d3640"/><path fill="#0a2a32" d="M209 130a81 81 0 0 1 162 0 88 70 0 0 0-162 0z"/>
  <g class="cuerdas-tapa">${[5,4.2,3.500,2.800,2.200,1.700].map((g, i) => `<path stroke="#7a5320" stroke-opacity=".35" stroke-width="${g}" d="M0 ${88 + i * 18}h400"/><path stroke="${i < 4 ? "#f6e3bd" : "#fff"}" stroke-width="${g}" d="M0 ${84 + i * 18}h400"/>`).join("")}</g></svg>`;

/* ---------- Recordar: lo que hace que no se olvide ---------- */
const DIA = 864e5, ESPERA = [1, 3, 7, 16, 35, 80];   // días hasta volver a preguntar según las veces que aciertas
const acordeBase = a => a.replace(/ (fácil|cejilla)$/, "").replace("G4", "G");
function tarjetasDeHoy() {     // preguntas de lecciones ya dadas a las que les toca volver
  return LECCIONES.map((l, i) => i + 1).filter(s => S.ses[s + "-1"] && !(S.tarj[s] && S.tarj[s].f > Date.now())).sort((a, b) => (S.tarj[a] ? S.tarj[a].f : 0) - (S.tarj[b] ? S.tarj[b].f : 0));
}
const cancionARepasar = mes => PLAN.slice(0, mes).sort((a, b) => (S.rep[a.id] || 0) - (S.rep[b.id] || 0))[0];
function acordesSabidos() {    // los que han salido en el curso hasta la semana actual
  const s = semActual(), l = [...LECCIONES.slice(0, s).flatMap(x => x.metro.acordes), ...PLAN.slice(0, LECCIONES[s - 1].mes + 1).flatMap(c => c.ac)];
  return new Set(l.map(acordeBase));
}
function recordar(L) {
  const l = tarjetasDeHoy(), van = vista.preguntas || 0, C = cancionARepasar(L.mes);
  if (!Object.keys(S.ses).length) return `<p>Como todavía no hay nada que repasar, vamos a guardar una foto de cómo estás hoy, porque dentro de unos meses te encantará tenerla.</p>
    <ol><li>Mide cuántos cambios limpios de Em a G haces en un minuto.<br><a class="boton" style="margin-top:8px" href="#herramientas-retos">Medir mis cambios</a></li><li>Grábate con el móvil medio minuto tocando lo que recuerdes, salga como salga, y guarda la grabación.</li></ol>`;
  let h = "";
  if (l.length && van < 3) { const s = l[0], q = LECCIONES[s - 1];
    h = `<p>Intenta responder en voz alta antes de mirar, porque el esfuerzo de recordar es lo que hace que se quede.</p><div class="tarjeta"><span class="nota">De la semana ${s}, ${esc(q.t)}</span><h2>${esc(q.pregunta)}</h2>
      <details><summary class="boton">Ver la respuesta</summary><p style="margin:14px 0">${esc(q.respuesta)}</p><div class="fila junta"><button class="crece" data-tarj="${s}" data-ok="0">No me salía</button><button class="crece principal" data-tarj="${s}" data-ok="1">La sabía</button></div></details></div>`; }
  else h = `<p>${van ? "Ya has contestado a las preguntas de hoy. Volverán a aparecer justo cuando empieces a olvidarlas." : "Hoy no te toca ninguna pregunta, así que puedes dedicar estos minutos a tocar algo que ya sepas."}</p>`;
  if (C) h += `<h3 style="margin-top:24px">Una canción que no quieres perder</h3>${Date.now() - (S.rep[C.id] || 0) < DIA / 2 ? "<p>La de hoy ya la has tocado.</p>" : `<p>Toca una vez <a href="#cancion-${C.id}"><b>${esc(C.t)}</b></a>, que es la que lleva más tiempo sin sonar, y sigue adelante aunque falles en algún sitio.</p><button data-rep="${C.id}">${icono("ok")}Ya la he tocado</button>`}`;
  return h;
}

/* ---------- Tablatura: se dibuja y se puede oír ---------- */
const notasTab = n => n.split(" ").map(x => x === "|" ? "|" : x === "-" ? [] : x.split("+").map(y => y.split(":").map(Number)));
function tablatura(t, sem) {
  const N = notasTab(t.n), filas = [1,2,3,4,5,6].map(c => "e B G D A E".split(" ")[c - 1] + "|" + N.map(x => x === "|" ? "|" : ("-" + ((x.find(y => y[0] === c) || [])[1] ?? "-")).padEnd(4, "-")).join("") + "|");
  return `<div class="tab"><b>${esc(t.t)}</b><pre tabindex="0" aria-label="Tablatura">${filas.join("\n")}</pre><button data-oir="${sem}">${icono("play")}Oír el ejemplo</button></div>`;
}
// Si la sesión anterior de la semana te costó, el metrónomo se abre más lento; si te sobraba, algo más rápido
const ajuste = (sem, ses) => { const d = S.diario[sem + "-" + (ses - 1)]; return !d ? 0 : d.n === 1 ? -10 : d.n === 3 ? 5 : 0; };

/* ---------- HOY ---------- */
function pantallaHoy() {
  const real = semanaDeHoy(), sem = vista.semana || semActual(), L = LECCIONES[sem - 1], C = PLAN[L.mes];
  const ses = vista.sesion || sesionPendiente(sem), k = sem + "-" + ses, fin = lunesDe(sem); fin.setDate(fin.getDate() + 6);
  const hechos = S.bloques[k] || {}, pasos = pasosDe(ses), hecha = S.ses[k], sig = pasos.find(b => !hechos[b.id]) || pasos[0], amedias = pasos.some(b => hechos[b.id]);
  const estado = sem === real ? "Esta semana" : real < 1 && sem === 1 ? "Empieza el lunes, puedes adelantarla" : sem < real ? (completa(sem) ? "Terminada" : "Pendiente") : "Adelantada";
  const pend = []; for (let s = 1; s < Math.min(real, 53); s++) if (!completa(s)) pend.push(s);
  const acorde = C.ac.find(a => ACORDES[a]);
  return `<section class="portada oscura">
    <button class="tapa" data-acorde="${esc(acorde)}" aria-label="Rasguear ${esc(ACORDES[acorde].nombre)}">${TAPA}<span class="marca">GuitaLab</span></button>
    <div class="texto">
      <div class="semana"><button data-ir-semana="${sem - 1}" aria-label="Semana anterior" ${sem === 1 ? "disabled" : ""}>${icono("izq")}</button>
        <span><b>Semana ${sem}: ${fecha(lunesDe(sem))} a ${fecha(fin)}</b>${estado}</span>
        <button data-ir-semana="${sem + 1}" aria-label="Semana siguiente" ${sem === 52 ? "disabled" : ""}>${icono("der")}</button></div>
      <h1>${esc(L.t)}</h1>
      <a class="cancion" href="#cancion-${C.id}">${icono("canciones")}<span><b>${esc(C.t)}</b><small>${esc(C.a)}. Canción de ${MESES[L.mes].toLowerCase()}</small></span></a>
      ${hecha && ses < 3 ? `<button class="miel ancho" data-sesion="${ses + 1}">Pasar a la sesión ${ses + 1}</button>`
        : hecha ? (sem < 52 ? `<button class="miel ancho" data-ir-semana="${sem + 1}">Ver la semana ${sem + 1}</button>` : "")
        : `<a class="boton miel ancho" href="#practica-${k}-${sig.id}">${icono("play")}${amedias ? "Continuar" : "Empezar"} la sesión ${ses}</a>`}
      ${sem !== semActual() ? `<button class="plano" style="background:none" data-ir-semana="${semActual()}">Volver a la semana actual</button>` : ""}
    </div></section>
  <section class="zona">
    ${GUARDA_BIEN ? "" : "<p><b>Este navegador no deja guardar datos.</b> Lo que hagas se perderá al cerrar la página.</p>"}
    <h2>Tus tres sesiones</h2>
    <div class="pestanas">${[1,2,3].map(n => `<button data-sesion="${n}" aria-pressed="${n === ses}">${S.ses[sem + "-" + n] ? icono("ok") : n + "."} ${NOMBRE_SESION[n - 1]}</button>`).join("")}</div>
    <div><ol class="pasos-ses">${pasos.map((b, i) => `<li class="${hecha || hechos[b.id] ? "si" : b === sig && amedias ? "toca" : ""}"><a href="#practica-${k}-${b.id}">${pua(hecha || hechos[b.id] ? "✓" : i + 1)}<span>${b.t}</span><small>${b.min[ses - 1]} min</small></a></li>`).join("")}</ol>
    <div class="fila" style="margin-top:14px">${hecha ? `<span class="nota crece">Hecha el ${fecha(new Date(hecha))}</span><button class="plano" data-deshacer="${k}">Desmarcar</button>` : `<span class="nota crece">40 minutos en total</span><button class="plano" data-hecha="${k}">Ya la he hecho</button>`}</div></div>
    ${avisosHoy()}
    ${pend.length ? `<p class="nota" style="margin-top:18px">Te quedan sin terminar: ${pend.slice(0, 8).map(s => `<a href="#semana-${s}">semana ${s}</a>`).join(", ")}${pend.length > 8 ? " y más" : ""}. Recupéralas en la próxima semana de repaso.</p>` : ""}
  </section>`;
}

function avisosHoy() {
  const ult = Object.entries(S.diario).sort((a, b) => b[1].f - a[1].f)[0], datos = Object.keys(S.letras).length || Object.keys(S.ses).length > 2;
  return (ult && ult[1].t ? `<div class="repaso" style="padding:14px 16px;margin-top:20px"><span class="nota">Lo que apuntaste el último día</span><p style="margin:0">${esc(ult[1].t)}</p></div>` : "")
    + (datos && Date.now() - S.copia > 30 * DIA ? `<p class="nota" style="margin-top:18px">Hace tiempo que no guardas una copia de tus letras y tu progreso. <a href="#copia">Hacerla ahora</a></p>` : "")
    + (!EN_CLAUDE && !instalada() ? `<p class="nota" style="margin-top:18px">Puedes tener GuitaLab en la pantalla de inicio, como cualquier otra app. <a href="#movil">Ver cómo</a></p>` : "");
}

/* ---------- PRÁCTICA: un paso cada vez ---------- */
function pantallaPractica(arg) {
  const [sem, ses, id] = arg.split("-"), n = Number(sem), s = Number(ses);
  const L = LECCIONES[n - 1], pasos = pasosDe(s), i = pasos.findIndex(b => b.id === id);
  const b = pasos[i], hechos = S.bloques[n + "-" + s] || {}, ult = i === pasos.length - 1;
  return `<div class="practica">
    <div class="tope"><button class="plano" data-salir="${n}" aria-label="Salir de la sesión">${icono("cerrar")}</button><div class="avance" role="img" aria-label="Paso ${i + 1} de ${pasos.length}">${pasos.map((p, j) => `<i class="${j === i ? "toca" : hechos[p.id] ? "si" : ""}"></i>`).join("")}</div><button class="plano" ${i ? `data-paso-ir="${pasos[i - 1].id}"` : "disabled"} aria-label="Paso anterior">${icono("izq")}</button></div>
    <ol class="pasos-ses lateral">${pasos.map((p, j) => `<li class="${hechos[p.id] ? "si" : ""}"><a href="#practica-${n}-${s}-${p.id}" ${j === i ? 'aria-current="step"' : ""}>${pua(hechos[p.id] ? "✓" : j + 1)}<span>${p.t}</span><small>${p.min[s - 1]} min</small></a></li>`).join("")}</ol>
    <div class="dentro"><p class="nota" style="margin:0">Paso ${i + 1} de ${pasos.length}</p><h1>${b.t}</h1>${contenido(id, n, s, L, PLAN[L.mes])}</div></div>
  <div class="mandos oscura"><div data-crono="${id}" data-min="${b.min[s - 1]}"><button class="redondo" data-crono-ir="${id}" aria-label="Empezar el tiempo">${icono("play")}</button><span class="num" role="timer">${b.min[s - 1]}:00</span><button class="miel crece" data-bloque-hecho="${id}">${ult ? "Terminar" : "Siguiente"}${icono(ult ? "ok" : "der")}</button></div></div>`;
}

function contenido(id, sem, ses, L, C) {
  const n4 = LECCIONES.slice(0, sem).filter(l => l.mes === L.mes).length;   // qué lección del mes es
  const pasoSem = L.repaso ? [5] : [[1,2],[3],[4],[5]][Math.min(n4, 4) - 1];
  const plegable = (t, c) => `<details class="repaso"><summary>${t}${icono("der")}</summary>${c}</details>`;
  if (id === "calentar") return `<ol><li>Afina las seis cuerdas.<br><a class="boton" style="margin-top:8px" href="#herramientas-afinador">Abrir el afinador</a></li><li>${[
      "Haz la araña: pisa los trastes 1, 2, 3 y 4 con un dedo para cada uno y ve pasando de la 6ª cuerda a la 1ª, muy despacio.",
      "Coloca un acorde de la canción, suelta la mano por completo y vuelve a ponerlo, unas diez veces con cada uno.",
      "Tararea la melodía de la canción sin guitarra mientras marcas el pulso con el pie."][ses - 1]}</li></ol><p class="nota">Que te molesten las yemas de los dedos es normal al principio, pero si te duele la muñeca o el antebrazo, para y descansa.</p>`;
  if (id === "repaso") return recordar(L);
  if (id === "teoria") return L.explica.map(p => `<p>${esc(p)}</p>`).join("") + '<h3 style="margin-top:22px">Comprueba si se ha quedado</h3>' + plegable(esc(L.pregunta), `<p>${esc(L.respuesta)}</p>`);
  if (id === "ejercicio") {
    const m = L.metro, aj = ajuste(sem, ses), bpm = Math.max(35, m.bpm + aj);
    return (ses === 3 ? "<p>Hoy basta con que trabajes el paso que peor te haya salido en las sesiones anteriores.</p>" : "") + `<ol>${L.pasos.map(p => `<li>${esc(p)}</li>`).join("")}</ol>`
      + `<div class="tarjeta"><span class="nota">Sabrás que lo tienes cuando</span><p style="margin:0"><b>${esc(L.meta)}</b></p></div>` + (L.tab ? tablatura(L.tab, sem) : "")
      + `<div class="fila" style="margin:18px 0"><button data-metro="${sem}" data-a="${bpm}">Abrir el metrónomo a ${bpm}</button><a class="boton" href="https://www.youtube.com/results?search_query=${encodeURIComponent(L.ver)}" target="_blank" rel="noopener">Verlo en YouTube${icono("fuera")}</a>${L.voz ? `<a class="boton" href="#voz-${C.id}">${icono("micro")}Buscar mi tono</a>` : ""}</div>`
      + (aj ? `<p class="nota">${aj < 0 ? "Como el último día te costó, hoy empezamos un poco más despacio." : "Como el último día te salió bien, hoy vamos un poco más rápido."}</p>` : "")
      + `<p class="nota">Toca un acorde para oír cómo suena.</p>${acordesDe([...new Set(m.acordes)])}` + (ses > 1 ? plegable("Volver a leer la teoría", L.explica.map(p => `<p>${esc(p)}</p>`).join("")) : "");
  }
  if (id === "cancion") return `<p>${esc(L.cancion)}</p><p><a class="boton" href="#cancion-${C.id}">${icono("canciones")}Abrir ${esc(C.t)}</a></p>${C.partes && !L.repaso ? "<h3>Acordes por partes</h3>" + avisoTono(C) + tablaPartes(C) : ""}`;
  return `<ol style="--desde:${pasoSem[0] - 1}">${pasoSem.map(p => `<li><b>${PASOS_CANTAR[p - 1].t}.</b> ${PASOS_CANTAR[p - 1].d}</li>`).join("")}</ol>
    <p>Quédate en este punto hasta que te salga tres veces seguidas, aunque te lleve varios días. ${ses === 3 ? "Hoy te animo a grabarte con el móvil. A casi nadie le gusta oírse, pero es la mejor manera de darte cuenta de lo que has mejorado." : ""}</p><p><a class="boton" href="#cancion-${C.id}">${icono("canciones")}Abrir la letra</a></p>`;
}

/* ---------- CIERRE: un minuto para pensar en cómo ha ido ---------- */
function pantallaCierre(arg) {
  const [sem, ses] = arg.split("-").map(Number), k = sem + "-" + ses, d = S.diario[k] || {}, L = LECCIONES[sem - 1];
  return `<div class="practica" style="display:block;max-width:640px"><p class="nota" style="margin:20px 0 0">Semana ${sem}, sesión ${ses}</p><h1>Sesión terminada</h1>
    <div class="tarjeta"><span class="nota">El objetivo de esta semana</span><p style="margin:0"><b>${esc(L.meta)}</b></p></div><h3 style="margin-top:24px">¿Cómo lo llevas?</h3>
    <div class="valora" role="group" aria-label="Cómo lo llevas">${[[1,"Me está costando"],[2,"Voy avanzando"],[3,"Ya me sale"]].map(([n, t]) => `<button data-valora="${n}" aria-pressed="${d.n === n}">${t}</button>`).join("")}</div>
    <p class="nota">Lo tendré en cuenta para abrir el metrónomo más lento o más rápido la próxima vez.</p>
    <label for="c-nota"><b>¿Hay algo que quieras recordar para el próximo día?</b></label><textarea id="c-nota" style="min-height:100px;font-family:inherit;margin:8px 0 14px" maxlength="400" placeholder="Por ejemplo, que el cambio de Am a C me sigue costando">${esc(d.t || "")}</textarea>
    <button class="principal ancho" data-cierra="${k}">Guardar y terminar</button></div>`;
}

/* ---------- CANCIONES ---------- */
function filaCancion(c, sub, mes) {
  const L = S.letras[c.id];
  return `<li class="${mes === LECCIONES[semActual() - 1].mes ? "ahora-toca" : ""}"><a href="#cancion-${c.id}">${mes >= 0 ? `<span class="mesito">${MESES[mes].slice(0, 3)}</span>` : ""}<span><b>${esc(c.t)}</b><span class="nota">${sub}${L ? ' · <span class="falta">con letra</span>' : ""}</span></span></a><button data-fav="${c.id}" aria-pressed="${!!S.fav[c.id]}" aria-label="Favorita: ${esc(c.t)}">${icono("estrella")}</button></li>`;
}
function listaCancionero() {
  const sabe = acordesSabidos(), f = vista.filtro, llano = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const r = [...PLAN, ...CANCIONERO].filter(c => (!f.q || llano(c.t + " " + c.a).includes(llano(f.q))) && (!f.e || c.e === f.e) && (!f.n || (f.n === "fav" ? S.fav[c.id] : f.n === "letra" ? S.letras[c.id] : f.n === "puedo" ? c.ac && c.ac.every(a => sabe.has(acordeBase(a))) : String(c.n) === f.n)));
  if (!r.length) return `<p style="margin-top:14px">${f.n === "fav" ? "Aún no hay favoritas aquí. Toca la estrella de una canción para guardarla." : f.n === "letra" ? "Ninguna de estas canciones tiene letra todavía. Abre una y te guío para añadirla." : f.n === "puedo" ? "Con los acordes que has visto hasta ahora no sale ninguna de este estilo. Irán apareciendo según avance el curso." : "No encuentro ninguna canción así. Prueba con otro nombre o quita algún filtro."}</p>`;
  return `<p class="nota" style="margin:0">${r.length} ${r.length === 1 ? "canción" : "canciones"}${f.n === "puedo" ? " con acordes que ya han salido en el curso. Solo cuento las que tienen los acordes preparados." : ""}</p><ul class="lista doble">${r.map(c => filaCancion(c, esc(c.a) + (c.n ? " · nivel " + c.n : PLAN.includes(c) ? " · del plan" : ""))).join("")}</ul>`;
}
function pantallaCanciones() {
  const f = vista.filtro, estilos = [...new Set(CANCIONERO.map(c => c.e))], plan = vista.lista === "plan";
  return cabecera("Canciones") + `<section class="zona">
    <div class="pestanas"><button data-lista="plan" aria-pressed="${plan}">Las 12 del año</button><button data-lista="todas" aria-pressed="${!plan}">Cancionero</button></div>
    ${plan ? `<ul class="lista doble">${PLAN.map((c, i) => filaCancion(c, esc(c.a), i)).join("")}</ul>` : `<div>
      <input id="f-q" type="search" style="width:100%" placeholder="Buscar título o artista" aria-label="Buscar por título o artista" value="${esc(f.q)}">
      <div class="fichas" role="group" aria-label="Filtros">${[["","Todas"],["puedo","Ya puedo tocarla"],["fav","Favoritas"],["letra","Con letra"],["1","Fáciles"],["2","Con Fa"],["3","Con cejillas"]].map(([v, t]) => `<button data-nivel="${v}" aria-pressed="${f.n === v}">${t}</button>`).join("")}</div>
      <select id="f-e" aria-label="Estilo" style="width:100%;margin-bottom:14px"><option value="">Todos los estilos</option>${estilos.map(e => `<option ${f.e === e ? "selected" : ""}>${e}</option>`).join("")}</select>
      <div id="cancionero">${listaCancionero()}</div></div>`}</section>`;
}

function pantallaCancion(id) {
  const c = cancionDe(id); if (!c) return cabecera("No encuentro esa canción") + '<section class="zona"><a class="boton" href="#canciones">Volver a Canciones</a></section>';
  const mes = PLAN.indexOf(c), paso = S.paso[id] || 0, T = tonoDe(c), datos = [T.traste ? `Cejilla en el traste ${T.traste}` : c.cejilla === 0 || T.s ? "Sin cejilla" : "", T.s ? distancia(T.s) : "", c.bpm ? `${c.bpm} pulsos por minuto` : "", c.bpm ? (c.comp === 6 ? "6/8" : "4/4") : ""].filter(Boolean).join(" · ");
  const ac = T.d ? [...new Set((c.ac || []).map(a => mueve(verAc(a), T.d)))] : c.ac || [];
  return `<div class="ficha" data-tab="${vista.tab}">${cabecera(esc(c.t), esc(c.a) + (datos ? `<br><span class="nota">${datos}</span>` : ""), `<a class="volver" href="#canciones">${icono("izq")}Canciones</a>`)}
  <section class="zona">
    <div class="pestanas">${[["letra","Letra"],["acordes","Acordes"],["cantar","Cantar"]].map(([v, t]) => `<button data-tab="${v}" aria-pressed="${vista.tab === v}">${t}</button>`).join("")}</div>
    <div class="panel p-letra">${zonaLetra(c)}</div>
    <div class="panel p-acordes">${tarjetaTono(c)}<h2>Acordes</h2>${c.ac ? `<p class="nota">Toca un acorde para oírlo.${ac.includes("F") || ac.includes("Bm") ? " Hay versiones fáciles de F y Bm en Herramientas." : ""}</p>${acordesDe(ac, T.traste)}<p><button class="principal" data-metro-cancion="${id}">${icono("play")}Practicar con el metrónomo</button></p>` : "<p>Todavía no he preparado los acordes de esta canción, pero si pegas una letra que los lleve, la app los reconocerá.</p>"}
      ${c.partes ? `<h3 style="margin-top:22px">Por partes</h3>${tablaPartes(c)}<p>${esc(c.nota)}</p>` : ""}
      <p><a class="boton" href="https://open.spotify.com/search/${encodeURIComponent(c.t + " " + c.a)}" target="_blank" rel="noopener">Escuchar en Spotify${icono("fuera")}</a></p>
      ${c.fuente ? `<p class="nota">${c.contrastada ? "Los acordes coinciden en dos fuentes." : "Acordes de una sola transcripción, sin contrastar."} <a href="${c.fuente}" target="_blank" rel="noopener">Ver la fuente</a></p>` : c.ac ? '<p class="nota">Acordes de una sola transcripción, sin contrastar con la grabación.</p>' : ""}</div>
    <div class="panel p-cantar"><h2>Cantar y tocar</h2><p>Ve de uno en uno y marca cada paso cuando te haya salido tres veces seguidas.</p><ol class="pasos">${PASOS_CANTAR.map((p, i) => `<li><label><input type="checkbox" id="paso-${i + 1}" data-paso="${i + 1}" data-id="${id}" ${paso > i ? "checked" : ""}><span><b>${i + 1}. ${p.t}</b><br>${p.d}</span></label></li>`).join("")}</ol></div>
  </section></div>`;
}

/* La letra tiene cuatro estados: falta, se está editando, se colocan acordes o se lee */
const acordesEn = t => [...t.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]).filter(Letra.esAcorde);
function resumenLetra(texto) {
  const t = Letra.convierte(texto); if (!t) return "";
  const n = t.split("\n").filter(l => l.trim()).length, a = acordesEn(t).length;
  return `${n} ${n === 1 ? "línea" : "líneas"}. ` + (a ? `${a} ${a === 1 ? "acorde reconocido" : "acordes reconocidos"}: quedarán encima de su palabra.` : "No veo acordes. Podrás ponerlos después tocando cada palabra.");
}
function versos(texto, poner, d) {
  return texto.split("\n").map((l, i) => {
    const t = Letra.titulo(l); if (t) return `<h3>${esc(t)}</h3>`;
    if (!l.trim()) return '<div class="v"></div>';
    const z = Letra.trozos(l), hay = poner || z.some(x => x.c);
    return `<div class="l ${hay ? "" : "sin"}">${z.map((x, k) => x.s ? " " : `<${poner ? `button data-trozo="${i},${k}"` : "span"} class="p"><b>${esc(mueve(x.c, d))}</b>${esc(x.w) || "&nbsp;"}</${poner ? "button" : "span"}>`).join("")}</div>`;
  }).join("");
}
// La chuleta: el dibujo de cada acorde de la letra, tal y como lo tocas en tu tono.
// Se queda arriba mientras la letra avanza, y se puede plegar.
function chuleta(c, texto) {
  const T = tonoDe(c), suyos = acordesEn(texto), l = suyos.length ? suyos : (c.ac || []); if (!l.length) return "";
  const ac = [...new Set(l.map(a => T.d ? mueve(verAc(a), T.d) : a === "G" && (c.ac || []).includes("G4") ? "G4" : a))];
  return `<details class="chuleta" ${vista.chuleta === false ? "" : "open"}><summary>Acordes${T.traste ? ` con la cejilla en el traste ${T.traste}` : ""}${icono("der")}</summary><div>${ac.map(a => botonAcorde(a, false, T.traste)).join("")}</div></details>`;
}
function zonaLetra(c) {
  const id = c.id, d = tonoDe(c).d, texto = S.letras[id], borr = S.borrador[id] !== undefined ? S.borrador[id] : texto || "";
  const caja = `<textarea id="texto-letra" data-id="${id}" spellcheck="false" placeholder="Pega aquí la letra">${esc(borr)}</textarea><p class="nota" id="resumen" role="status" style="margin:8px 0 12px">${resumenLetra(borr)}</p>`;
  if (!texto) return `<div class="guia"><h2>Falta la letra</h2>
    <p>Las letras tienen derechos de autor y por eso la app no las trae de serie. Solo tienes que añadirla una vez y se quedará guardada en este dispositivo.</p>
    <ol><li><b>Búscala con acordes.</b> Se abrirá otra pestaña y podrás elegir cualquier página que muestre los acordes encima de la letra.<br><a class="boton" href="https://www.google.com/search?q=${encodeURIComponent(c.t + " " + c.a + " letra y acordes")}" target="_blank" rel="noopener">Buscar en Google${icono("fuera")}</a></li>
    <li><b>Copia todo el texto,</b> desde el primer verso hasta el último, y vuelve aquí.</li>
    <li class="caja"><label for="texto-letra"><b>Pégalo aquí.</b> Mantén pulsado el recuadro y elige Pegar.</label>${EN_CLAUDE ? "" : `<button id="pega" class="ancho" style="margin:0 0 10px">${icono("pegar")}Pegar lo copiado</button>`}${caja}<button class="principal ancho" style="margin:0" data-guardar-letra="${id}">Guardar la letra</button></li></ol>
    <div class="muestra"><span class="nota">Así quedará (frase de ejemplo)</span><div class="letra" style="padding:0">${versos("[G]Esta frase es [C]solo un ejemplo", false)}</div></div></div>`;
  if (vista.editando) return `<h2>Editar la letra</h2><label for="texto-letra" class="nota">Los acordes van entre corchetes, pegados a su palabra: [G]Hola.${S.tonos[id] ? " Aquí los ves en el tono original, y al guardar la app los vuelve a pasar al tuyo." : ""}</label>${caja}
    <div class="fila"><button class="principal" data-guardar-letra="${id}">Guardar</button><button data-cancelar="${id}">Cancelar</button><button class="plano" data-borrar-letra="${id}">Borrar la letra</button></div>`;
  if (vista.colocar !== null) {
    const op = [...new Set([...(c.ac || []).map(verAc), ...acordesEn(texto), ...(c.ac ? [] : ["C","D","Em","G","Am","A","E","F","Bm","Dm"])])];
    return `<div class="eligeac"><div class="fila junta"><span class="crece"><b>Elige un acorde</b> y toca la palabra donde entra.</span><button class="principal" data-colocar="${id}">Listo</button></div>
      <div class="fichas">${op.map(a => `<button data-elige="${esc(a)}" aria-pressed="${vista.colocar === a}">${esc(mueve(a, d))}</button>`).join("")}<button data-elige="" aria-pressed="${vista.colocar === ""}">Quitar</button></div></div>
      <div class="letra colocar" id="letra" style="--tam:${vista.tam || 19}px">${versos(texto, true, d)}</div>`;
  }
  return `${acordesEn(texto).length ? "" : `<div class="guia" style="margin-bottom:18px"><h3>Esta letra no tiene acordes</h3><p>Puedes ponerlos tú eligiendo el acorde y tocando la palabra en la que cambia. Solo hay que hacerlo una vez.</p><button class="principal" data-colocar="${id}">Colocar los acordes</button></div>`}
    <div class="letra" id="letra" style="--tam:${vista.tam || 19}px"><div class="fila" style="font-size:16px;margin-bottom:14px">${acordesEn(texto).length ? `<button class="solo-movil" data-tab="acordes">Cambiar el tono</button><button data-colocar="${id}">Cambiar acordes</button>` : ""}<button data-editar="${id}">Editar texto</button></div>${chuleta(c, texto)}${versos(texto, false, d)}</div>
    <div class="atril"><div><button class="redondo miel" id="desliza" aria-label="Avanzar sola">${icono("play")}</button><label>Velocidad de avance<input id="vel" type="range" min="1" max="20" value="${vista.vel || 6}"></label><button data-tam="-2" aria-label="Letra más pequeña">A−</button><button data-tam="2" aria-label="Letra más grande">A+</button></div></div>`;
}

/* ---------- TONO Y VOZ ---------- */
const comoSeToca = (traste, ac) => `${traste ? `Pon la cejilla en el traste ${traste}` : "Toca sin cejilla"} y usa ${ac.length > 1 ? "las posturas" : "la postura"} ${ac.map(esc).join(", ")}.`;
const avisoTono = c => { const T = tonoDe(c); return T.s || T.d ? `<p class="nota">Están en el tono que elegiste, con ${T.traste ? "la cejilla en el traste " + T.traste : "la guitarra sin cejilla"}.${T.d ? " El ejercicio y las explicaciones de la semana siguen usando los acordes originales." : ""}</p>` : ""; };
function tarjetaTono(c) {
  if (!baseDe(c).length) return "";
  const T = tonoDe(c), l = maneras(c, T.s), esta = l.find(m => m.traste === T.traste), otras = l.filter(m => m.traste !== T.traste).slice(0, 3);
  return `<div class="tarjeta tono-cancion" style="margin-top:0"><h2>Tono</h2>
    <div class="fila junta"><button data-tono="-1" ${T.s <= -6 ? "disabled" : ""} aria-label="Bajar un semitono">−</button><b class="crece" role="status">${distancia(T.s)}</b><button data-tono="1" ${T.s >= 6 ? "disabled" : ""} aria-label="Subir un semitono">+</button></div>
    <p>${comoSeToca(T.traste, esta.ac)}${T.s && !T.d ? " Son las mismas posturas de siempre." : ""}</p>
    <div class="fila"><a class="boton principal" href="#voz-${c.id}">${icono("micro")}Buscar mi tono</a>${S.tonos[c.id] ? '<button data-tono="0">Volver al original</button>' : ""}</div>
    <details class="maneras"><summary>Otras posturas en este tono${icono("der")}</summary>${otras.map(m => `<button class="ancho" data-traste="${m.traste}"><span>${m.traste ? "Cejilla en el " + m.traste : "Sin cejilla"}</span><span>${m.ac.map(esc).join(" ")}</span></button>`).join("")}</details>
    ${c.cejilla === undefined ? '<p class="nota" style="margin:10px 0 0">La fuente de los acordes no aclara si la grabación lleva cejilla. Toca encima de ella para comprobar que coinciden antes de cambiar el tono.</p>' : ""}</div>`;
}
// La franja que enseña las notas de grave a aguda: tu zona, la de la canción y lo que cantas ahora
const enFranja = m => Math.max(0, Math.min(100, (m - 36) / 48 * 100));
const franja = (r, clase, t) => `<div class="franja ${clase}"><i style="left:${enFranja(r.lo)}%;width:${Math.max(2, enFranja(r.hi) - enFranja(r.lo))}%"></i>${t ? `<span>${t}</span>` : ""}</div>`;
const FASES = {
  lo:{t:"Tu nota más grave", d:"Canta una «a» cómoda y ve bajando poco a poco, como si bajaras una escalera. Quédate un segundo en cada nota y para cuando la voz empiece a perderse.", va:"La más grave hasta ahora", sigue:"Seguir con la aguda"},
  hi:{t:"Tu nota más aguda", d:"Vuelve a tu «a» cómoda y ahora ve subiendo. Detente en la última nota que te salga sin apretar la garganta, aunque sepas que gritando llegarías más arriba.", va:"La más aguda hasta ahora", sigue:"Guardar mi voz"},
  can:{t:"Por dónde se mueve la canción", d:"Pon la canción con auriculares, mejor si suena en otro aparato, y canta encima el estribillo y un trozo de la estrofa. Deja la guitarra para luego, porque el micrófono la confundiría con tu voz. Si no llegas, cántala una octava más abajo.", va:"De momento va de", sigue:"Ver qué tono me va bien"}
};
function pantallaVoz(id) {
  const c = id ? cancionDe(id) : null, v = vista.voz, volver = c ? `<a class="volver" href="#cancion-${c.id}">${icono("izq")}${esc(c.t)}</a>` : `<a class="volver" href="#herramientas-afinador">${icono("izq")}Herramientas</a>`;
  let h;
  if (v && v.fase) { const F = FASES[v.fase];
    h = `<div class="afina"><h2>${F.t}</h2><p>${F.d}</p><div class="lectura"><span class="num" id="v-nota">…</span><b id="v-que" role="status">Te escucho</b></div>
      <div class="franja ahora-suena"><b id="v-aguja" hidden></b></div><div class="extremos"><span>Grave</span><span>Aguda</span></div>
      <button class="principal ancho" id="v-sigue" disabled>${F.sigue}</button><button class="plano" id="v-otra">Empezar esta parte de nuevo</button></div>`; }
  else if (!S.voz) h = `<div class="afina"><p>${c ? "Para saber en qué tono te conviene cantarla, primero tengo que conocer tu voz." : "Vamos a buscar la zona en la que cantas a gusto."} Se tarda un par de minutos y solo hay que hacerlo una vez. Busca un sitio tranquilo y tararea un poco antes para no empezar en frío.</p><button class="principal ancho" data-voz="lo">${icono("micro")}Medir mi voz</button>${PRIVADO_VOZ}</div>`;
  else {
    const r = c && S.rangos[c.id];
    h = `<div class="afina"><h2>Tu zona cómoda</h2><p>Va de <b>${nombreNota(S.voz.lo)}</b> a <b>${nombreNota(S.voz.hi)}</b>, y el número indica la octava. Irá creciendo según cantes, así que merece la pena repetir la medida cada dos o tres meses.</p>${franja(S.voz, "", "Tú")}${r ? franja(r, "can", "La canción") : ""}<div class="extremos"><span>Grave</span><span>Aguda</span></div>
      ${r ? resultadoVoz(c, r) : c ? `<p>Ahora falta saber por qué notas se mueve ${esc(c.t)}.</p><button class="principal ancho" data-voz="can">${icono("micro")}Cantar la canción</button><p class="nota" style="margin-top:14px">Si prefieres hacerlo de oído, vuelve a la canción y sube o baja el tono hasta que el estribillo te salga cómodo.</p>` : '<a class="boton principal ancho" href="#canciones">Elegir una canción</a><p class="nota" style="margin-top:14px">En la pestaña Acordes de cada canción encontrarás el botón «Buscar mi tono».</p>'}
      <button class="plano" data-voz="lo">Volver a medir mi voz</button></div>`;
  }
  return cabecera(c ? "Buscar mi tono" : "Tu voz", c ? esc(c.t) : "", volver) + `<section class="zona">${h}</section>`;
}
const PRIVADO_VOZ = '<p class="nota" style="margin:14px auto 0">Tu voz se analiza en tu propio dispositivo, sin grabarla ni enviarla a ningún sitio.</p>';
function resultadoVoz(c, r) {
  const p = propone(S.voz, r), hay = baseDe(c).length, m = hay ? (p.s ? maneras(c, p.s)[0] : {traste:c.cejilla || 0, ac:baseDe(c)}) : null;
  return `<div class="tarjeta" style="text-align:left"><h2>${p.s ? "Te conviene " + (p.s < 0 ? "bajarla" : "subirla") + " " + Math.abs(p.s) + (Math.abs(p.s) === 1 ? " semitono" : " semitonos") : p.cabe ? "El tono original te va bien" : "Déjala en el tono original"}</h2>
    <p>La has cantado entre ${nombreNota(r.lo)} y ${nombreNota(r.hi)}. ${p.cabe ? (p.s ? "Con el cambio queda dentro de tu zona cómoda." : "Cabe en tu zona sin tocar nada.") : "Abarca más notas de las que ahora te salen cómodas, y este es el punto medio, así que es normal que algún verso te cueste."}${p.octava ? ` Tendrás que cantarla una octava más ${p.octava < 0 ? "abajo" : "arriba"} de como lo has hecho.` : ""}</p>
    ${m ? `<p>${comoSeToca(m.traste, m.ac)}</p><button class="principal ancho" data-usa-tono="${p.s}">Usar este tono</button>` : "<p>Todavía no tengo los acordes de esta canción. Cuando pegues la letra con ellos podrás aplicar el cambio.</p>"}
    <p class="nota" style="margin:12px 0 0">Tómalo como un punto de partida. Canta el estribillo y, si aún te cuesta o te quedas corto, muévelo un semitono.</p></div><button data-voz="can" class="ancho">Volver a cantar la canción</button>`;
}

/* ---------- HERRAMIENTAS: una cada vez ---------- */
const UTILES = {afinador:"Afinador", metronomo:"Metrónomo", acordes:"Acordes", retos:"Retos"};
function pantallaHerramientas(cual) {
  if (cual === "cambios") cual = "retos"; if (!UTILES[cual]) cual = "afinador";
  return cabecera("Herramientas") + `<section class="zona"><nav class="pestanas" aria-label="Herramientas">${Object.entries(UTILES).map(([k, t]) => `<a href="#herramientas-${k}" ${k === cual ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav>${{afinador:utilAfinador, metronomo:utilMetronomo, acordes:utilAcordes, retos:utilRetos}[cual]()}</section>`;
}
const utilAfinador = () => `<div class="afina">
  <div class="lectura"><span class="num" id="af-nota">Afina</span><b id="af-que">Activa el micrófono y toca una cuerda</b></div>
  <div class="aguja" id="af-aguja"><b></b></div><div class="extremos"><span>Grave: tensa</span><span>Aguda: afloja</span></div>
  <button class="principal ancho" id="af-micro">${icono("micro")}<span>Activar el micrófono</span></button>
  <h3 style="margin-top:26px">¿Prefieres de oído?</h3><p class="nota" style="margin-inline:auto">Toca una cuerda para oír su nota e iguálala con la guitarra. Si tienes el micrófono encendido, al tocarla le dices a la app cuál estás afinando.</p>
  <div class="cuerda6">${Audio_.CUERDAS.map((n, i) => `<button data-cuerda="${i}" aria-pressed="${Afinador.cuerda === i}" aria-label="Cuerda ${6 - i}, ${NOMBRES_CUERDA[i]}">${NOMBRES_CUERDA[i].split(" ")[0]}<small>${6 - i}ª</small></button>`).join("")}</div>
  <button id="af-auto" ${Afinador.cuerda === null ? "hidden" : ""}>Volver a detectar la cuerda sola</button>
  <p class="nota" style="margin:14px auto 0">El sonido se analiza en tu propio dispositivo, sin grabarlo ni enviarlo a ningún sitio.</p>
  <div class="tarjeta" style="text-align:left;margin-top:28px"><h2>¿Conoces tu voz?</h2><p>La app puede escuchar hasta dónde llegas cantando y buscar el tono que mejor te va en cada canción.</p><a class="boton" href="#voz">${icono("micro")}${S.voz ? "Ver mi voz" : "Medir mi voz"}</a></div></div>`;
function utilMetronomo() {
  const m = Metronomo;
  return `<div class="metro oscura">
    <div class="ahora"><span class="num" id="m-ahora">${esc(verAc(m.acordes[0]))}</span><span class="luego" id="m-luego">${m.acordes.length > 1 ? "luego " + esc(verAc(m.acordes[1])) : ""}</span></div>
    <p class="nota" id="m-cejilla" ${m.cejilla ? "" : "hidden"}>Suena con la cejilla en el traste ${m.cejilla}</p>
    <div class="golpes" id="m-golpes">${golpes()}</div>
    <div class="pulsos"><button data-bpm="-5" aria-label="Bajar 5">−5</button><div><span class="num" id="m-num">${m.bpm}</span>pulsos por minuto</div><button data-bpm="5" aria-label="Subir 5">+5</button></div>
    <input id="m-bpm" type="range" min="35" max="180" value="${m.bpm}" aria-label="Pulsos por minuto">
    <div class="fila junta" style="margin:8px 0 6px"><button class="miel crece" id="m-ir">${icono("play")}<span>Empezar</span></button><button id="m-tap">Marcar el pulso</button></div>
    <details><summary>Acordes y ritmo${icono("der")}</summary><div class="campos">
      <label style="grid-column:1/-1"><span>Acordes, uno por compás, separados por espacios</span><input id="m-ac" autocapitalize="off" spellcheck="false" value="${esc(m.acordes.map(a => a.replace(" fácil", "*").replace(" cejilla", "+")).join(" "))}"></label>
      <label style="grid-column:1/-1"><span>Cejilla</span><select id="m-cej">${[0,1,2,3,4,5,6,7].map(n => `<option value="${n}" ${m.cejilla === n ? "selected" : ""}>${n ? "En el traste " + n : "Sin cejilla"}</option>`).join("")}</select></label>
      <p class="nota" id="m-mal" role="status" style="grid-column:1/-1;margin:0">Añade * para la versión fácil, como F*, y + para la de cejilla, como G+.</p>
      <label><span>Compás</span><select id="m-comp"><option value="4" ${m.comp === 4 ? "selected" : ""}>4/4</option><option value="6" ${m.comp === 6 ? "selected" : ""}>6/8</option></select></label>
      <label><span>Rasgueo</span><select id="m-pat">${Object.entries(PATRONES).map(([k, p]) => `<option value="${k}" ${m.patron === k ? "selected" : ""}>${p.t}</option>`).join("")}</select></label></div>
      <label class="fila junta"><input type="checkbox" id="m-sonar" ${m.sonar ? "checked" : ""}>Tocar los acordes</label><label class="fila junta"><input type="checkbox" id="m-clic" ${m.clic ? "checked" : ""}>Marcar el pulso con un clic</label></details></div>`;
}
const utilAcordes = () => `<div><p>El número indica el dedo: 1 es el índice, 2 el corazón, 3 el anular, 4 el meñique y T el pulgar. Las cuerdas con × no se tocan y las que llevan ○ suenan al aire. Si tocas un acorde, lo oirás.</p><div class="acordes">${Object.keys(ACORDES).map(n => botonAcorde(n, true)).join("")}</div></div>`;
const utilRetos = () => `<div class="dos"><div><h2>Cambios en un minuto</h2><p>Elige dos acordes y ve cambiando de uno a otro durante un minuto, contando solo las veces que suenen limpios.</p>
  <div class="fila junta"><select class="crece" id="c-a" aria-label="Primer acorde">${opcAc("Em")}</select><select class="crece" id="c-b" aria-label="Segundo acorde">${opcAc("G")}</select></div>
  <p style="text-align:center;margin:14px 0"><span class="num" id="c-t" style="font-size:80px">60</span></p><button class="principal ancho" id="c-ir">Empezar</button>
  <div id="c-res" style="margin-top:18px" hidden><label for="c-n"><b>¿Cuántos cambios limpios has hecho?</b></label><div class="fila junta" style="margin-top:8px"><input class="crece" id="c-n" type="number" inputmode="numeric" min="0" max="200"><button class="principal" id="c-guarda">Guardar</button></div></div></div>
  <div id="oido" style="margin-top:36px">${oido()}</div></div>`;
// Entrenar el oído: suena un acorde y dices cuál es
const OIDO = {mm:{t:"¿Mayor o menor?", pide:"Los mayores suenan más abiertos y los menores, más melancólicos.", ac:["E","Em","A","Am","D","Dm"], op:["Mayor","Menor"], r:a => /m$/.test(a) ? "Menor" : "Mayor"},
  ac:{t:"¿Qué acorde es?", pide:"Puedes tocarlos antes en tu guitarra para tenerlos frescos.", ac:["G","C","D","Em","Am"], op:["G","C","D","Em","Am"], r:a => a}};
function oido() {
  const o = vista.oido, m = OIDO[o ? o.m : "mm"], p = S.oido[o ? o.m : "mm"] || [0, 0];
  return `<h2>Entrena el oído</h2><div class="pestanas">${Object.entries(OIDO).map(([k, x]) => `<button data-oido="${k}" aria-pressed="${o ? o.m === k : k === "mm"}">${x.t.replace(/[¿?]/g, "")}</button>`).join("")}</div><p>${m.pide}</p>
    <button class="principal ancho" id="oido-suena">${icono("play")}${!o || !o.ac ? "Empezar" : o.dicho ? "Siguiente" : "Volver a oírlo"}</button>
    ${o && o.ac ? `<div class="opciones">${m.op.map(x => `<button data-dice="${x}" ${o.dicho ? "disabled" : ""} class="${o.dicho && x === m.r(o.ac) ? "acierto" : ""}">${x}</button>`).join("")}</div><p role="status"><b>${o.dicho ? (o.dicho === m.r(o.ac) ? "Eso es, era " + o.ac + "." : "Esta vez era " + o.ac + ". Vuelve a escucharlo tocándolo en tu guitarra.") : ""}</b></p>` : ""}
    <p class="nota">${p[1] ? `Llevas ${p[0]} aciertos de ${p[1]}.` : ""}</p>`;
}
const opcAc = s => Object.keys(ACORDES).map(a => `<option ${a === s ? "selected" : ""}>${esc(a)}</option>`).join("");
const golpes = () => [...PATRONES[Metronomo.patron][Metronomo.comp]].map((g, i) => `<span class="${i % Metronomo.porPulso() === 0 ? "fuerte" : ""}">${g === "D" ? "↓" : g === "U" ? "↑" : ""}</span>`).join("");

/* ---------- MI AÑO: plan, progreso y copia ---------- */
// El mástil: doce trastes, doce meses
const mastil = aqui => `<div class="mastil" role="navigation" aria-label="Los doce meses del plan">${MESES.map((m, i) => {
  const sems = LECCIONES.map((l, k) => l.mes === i ? k + 1 : 0).filter(Boolean), pct = sems.reduce((t, s) => t + hechas(s), 0) / (sems.length * 3) * 100;
  return `<a href="#mes-${i + 1}" class="${i === aqui ? "aqui" : ""}" aria-label="${m}: ${esc(PLAN[i].t)}">${[2,4,6,8].includes(i) ? "<i></i>" : i === 11 ? '<i class="b"></i><i class="c"></i>' : ""}<span>${m.slice(0, 3)}</span><div><b style="width:${pct}%"></b></div></a>`; }).join("")}</div>`;
function pantallaAno(abierto) {
  const real = semanaDeHoy(), aqui = LECCIONES[semActual() - 1].mes, ver = abierto >= 0 ? abierto : aqui;
  const ses = Object.keys(S.ses).length, lec = LECCIONES.filter((_, i) => completa(i + 1)).length, can = PLAN.filter(c => (S.paso[c.id] || 0) === 5).length, pares = [...new Set(S.cambios.map(c => c.par))];
  return `<header class="cab oscura"><div><h1>Mi año</h1><p>Cada traste es un mes y en cada mes hay una canción</p></div>${mastil(aqui)}</header>
  <section class="zona"><div class="datos" id="ancla-progreso"><div><span class="num">${ses}</span>de 156 sesiones</div><div><span class="num">${lec}</span>de 52 lecciones</div><div><span class="num">${can}</span>de 12 canciones cantadas</div><div><span class="num">${String(Math.round(ses * 40 / 6) / 10).replace(".", ",")}</span>horas de guitarra</div></div></section>
  <section class="zona" style="padding-top:0"><h2>Mes a mes</h2><div>${MESES.map((m, i) => `<details class="mes" id="ancla-mes-${i + 1}" ${i === ver ? "open" : ""}><summary><span><b>${m}</b><span class="nota">${esc(PLAN[i].t)}, ${esc(PLAN[i].a)}</span></span>${icono("der")}</summary><div class="cuerpo">
    ${LECCIONES.map((l, k) => l.mes !== i ? "" : `<a class="sem ${k + 1 === real ? "actual" : ""}" href="#semana-${k + 1}"><span><b>${esc(l.t)}</b><span class="nota">Semana del ${fecha(lunesDe(k + 1))}. ${esc(l.teo)}</span></span><span class="tres" role="img" aria-label="${hechas(k + 1)} de 3 sesiones">${[1,2,3].map(n => `<i class="${S.ses[(k + 1) + "-" + n] ? "si" : ""}"></i>`).join("")}</span></a>`).join("")}</div></details>`).join("")}</div></section>
  <section class="zona tono"><div class="dos"><div style="margin-bottom:32px"><h2>Cambios en un minuto</h2>${pares.length ? pares.map(p => { const l = S.cambios.filter(c => c.par === p).slice(-6), max = Math.max(...l.map(c => c.n), 1); return `<h3>${esc(p)}</h3><div class="barras" style="margin-bottom:18px">${l.map(c => `<div><span>${fecha(new Date(c.f))}</span><i style="width:${c.n / max * 100}%"></i><b>${c.n}</b></div>`).join("")}</div>`; }).join("") : '<p>Mide hoy cuántos cambios de acorde haces en un minuto y dentro de un mes podrás comparar.</p>'}<a class="boton" href="#herramientas-retos">Medir ahora</a></div>
  <div><h2 id="ancla-copia">Copia de seguridad</h2><p>Tus letras y tu progreso solo se guardan en este dispositivo, así que conviene hacer una copia de vez en cuando. También te servirá para llevártelos a otro móvil.</p>
    <div class="fila"><button class="principal" id="copia-archivo" ${EN_CLAUDE && !descargas ? "hidden" : ""}>Guardar archivo</button><button id="copia-texto">Copiar como texto</button></div>
    <details style="margin-top:12px"><summary style="min-height:48px;display:flex;align-items:center;font-weight:800;cursor:pointer">Recuperar una copia${icono("der")}</summary><p>Sustituye lo que hay ahora en este dispositivo.</p>
    <label class="nota" for="r-archivo">Desde un archivo</label><input id="r-archivo" type="file" accept=".json,application/json" style="width:100%">
    <label class="nota" for="r-texto" style="display:block;margin-top:12px">O pega aquí el texto</label><textarea id="r-texto" style="min-height:90px"></textarea><button id="r-ir" style="margin-top:10px">Recuperar</button></details></div></div></section>
  <section class="zona" id="ancla-movil"><div><h2>GuitaLab en tu móvil</h2>${enMovil()}</div></section>`;
}

/* ---------- Acceso directo en el móvil ---------- */
let instalar = null;   // Chrome nos avisa aquí cuando deja instalar la app con un botón
const instalada = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const esApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function enMovil() {
  if (instalada()) return "<p>Ya la tienes instalada y la estás usando desde tu pantalla de inicio.</p>";
  if (EN_CLAUDE) return "<p>Desde esta página de Claude todavía no se puede instalar. Cuando GuitaLab esté en su propia web, aquí tendrás el botón para ponerla en la pantalla de inicio con su icono, y podrás abrirla sin conexión.</p>";
  return `<p>Ponla en la pantalla de inicio y se abrirá a pantalla completa, con su icono y también sin conexión.</p><button class="principal" id="instala">Crear acceso directo</button>
    <div id="instala-pasos" hidden style="margin-top:18px"><div class="dentro"><ol>${(esApple() ? ["Abre esta página en Safari y toca el botón de compartir, que es un cuadrado con una flecha hacia arriba.","Baja por la lista hasta «Añadir a pantalla de inicio». Si te pregunta si quieres abrirla como app, déjalo activado.","Toca «Añadir» y la tendrás junto al resto de tus apps."]
      : ["Abre el menú del navegador, que son los tres puntos de la esquina.","Elige «Instalar aplicación» o «Añadir a pantalla de inicio», según cómo lo llame tu navegador.","Confirma y la tendrás junto al resto de tus apps."]).map(p => `<li>${p}</li>`).join("")}</ol></div>
    ${esApple() ? "<p class=\"nota\">En iPhone y iPad la app instalada guarda sus datos aparte de Safari. Si ya has añadido letras aquí, haz antes una copia de seguridad y recupérala después desde la app.</p>" : ""}</div>`;
}
