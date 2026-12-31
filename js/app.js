/* ============================================================
   APP: lo que pasa cuando tocas algo.
   La dirección (#hoy, #canciones...) decide qué pantalla se ve.
   ============================================================ */
function avisa(t) { const a = $("#aviso"); a.textContent = t; clearTimeout(avisa.t); avisa.t = setTimeout(() => a.textContent = "", 3500); }

/* ---------- Navegación ---------- */
let rutaAntes = null;
const esPaso = r => { const [, sem, ses, id] = r.split("-"); return !!LECCIONES[sem - 1] && [1,2,3].includes(Number(ses)) && pasosDe(Number(ses)).some(b => b.id === id); };
function dibuja() {
  let r = location.hash.slice(1) || "hoy";
  if (/^practica/.test(r) && !esPaso(r)) r = "hoy";              // dirección mal escrita
  if (/^cierre/.test(r) && !esPaso(r.replace("cierre", "practica") + "-calentar")) r = "hoy";
  const y = scrollY, [zona, ...resto] = r.split("-"), arg = resto.join("-"), nueva = r !== rutaAntes;
  if (nueva) {
    paraTodo(); vista.oido = null; vista.voz = null; vista.editando = false; vista.colocar = null;
    if (zona === "cancion") { vista.tab = vista.abrir || "letra"; vista.abrir = null; }
    if (zona === "practica") { vista.vuelta = r; vista.sesion = Number(resto[1]); vista.semana = Number(resto[0]); if (resto[2] !== "repaso") vista.preguntas = 0; }
    else if (!["herramientas","cancion","voz"].includes(zona)) vista.vuelta = null;
  }
  if (zona === "semana") { const s = Math.min(52, Math.max(1, Number(arg) || 1)); if (nueva && s !== vista.semana) vista.sesion = null; vista.semana = s; }
  if (zona === "hoy" && nueva && vista.semana !== null && vista.semana !== semActual()) vista.semana = vista.sesion = null;
  const P = {hoy:pantallaHoy, semana:pantallaHoy, practica:() => pantallaPractica(arg), canciones:pantallaCanciones, cancion:() => pantallaCancion(arg), herramientas:() => pantallaHerramientas(arg),
    ano:() => pantallaAno(-1), voz:() => pantallaVoz(cancionDe(arg) ? arg : ""), cierre:() => pantallaCierre(arg), copia:() => pantallaAno(-1), movil:() => pantallaAno(-1), plan:() => pantallaAno(-1), progreso:() => pantallaAno(-1), mes:() => pantallaAno(Number(arg) - 1)};
  document.body.classList.toggle("enfocada", zona === "practica" || zona === "cierre");
  // Si vienes de una sesión, un botón te devuelve a ella
  $("#pantalla").innerHTML = (P[zona] || pantallaHoy)() + (vista.vuelta && zona !== "practica" ? `<a class="boton regreso" href="#${vista.vuelta}">${icono("izq")}Volver a la sesión</a>` : "");
  document.body.classList.toggle("con-regreso", !!vista.vuelta && zona !== "practica");
  $("#menu").innerHTML = menu({semana:"hoy", plan:"ano", progreso:"ano", mes:"ano", copia:"ano", movil:"ano", cancion:"canciones", voz:arg ? "canciones" : "herramientas"}[zona] || (P[zona] ? zona : "hoy"));
  if (nueva) { scrollTo(0, 0); const e = $("#ancla-" + (zona === "mes" ? "mes-" + arg : zona)); if (e) e.scrollIntoView(); } else scrollTo(0, y);
  rutaAntes = r; pintaCrono();
}
function paraTodo() { Metronomo.para(); Afinador.para(); clearInterval(cuenta.r); deslizar(false); }
addEventListener("hashchange", dibuja);

/* ---------- Cronómetro de los bloques ---------- */
// Guardamos la hora de fin, no los segundos: así no se atrasa aunque la pantalla se apague
const quedan = c => c.pausa !== undefined ? c.pausa : Math.max(0, Math.ceil((c.fin - Date.now()) / 1000));
const claveSesion = () => vista.semana + "-" + vista.sesion;
function pintaCrono() {
  document.querySelectorAll("[data-crono]").forEach(e => {
    const c = S.crono && S.crono.clave === claveSesion() && S.crono.id === e.dataset.crono ? S.crono : null, s = c ? quedan(c) : e.dataset.min * 60;
    e.querySelector(".num").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    const b = e.querySelector("[data-crono-ir]"), va = c && s > 0 && c.pausa === undefined;
    b.innerHTML = icono(va ? "pausa" : "play"); b.setAttribute("aria-label", va ? "Pausar el tiempo" : c && s > 0 ? "Seguir" : "Empezar el tiempo");
  });
}
setInterval(() => {
  const c = S.crono; if (!c || c.pausa !== undefined) return;
  if (!c.avisado && quedan(c) === 0) { c.avisado = true; guarda(); avisa("Tiempo. Pasa al siguiente paso cuando quieras."); try { const t = Audio_.motor().currentTime; [0, .25, .5].forEach(d => Audio_.suena(76, t + d, .3)); } catch (e) {} }
  pintaCrono();
}, 500);
let despierta = null; // evita que la pantalla se apague mientras practicas
async function sinDormir() { try { if (!despierta || despierta.released) despierta = await navigator.wakeLock.request("screen"); } catch (e) {} }

/* ---------- Letra que avanza sola ---------- */
let desl = null;
function deslizar(si) {
  if (desl) { cancelAnimationFrame(desl.id); desl = null; }
  const b = $("#desliza"), L = $("#letra"); if (b) { b.innerHTML = icono(si ? "pausa" : "play"); b.setAttribute("aria-label", si ? "Parar" : "Avanzar sola"); }
  if (!si || !L) return;
  const arriba = (L.querySelector(".chuleta") || L).getBoundingClientRect().top; if (arriba > 0) scrollBy(0, arriba);   // empieza con los acordes y la letra arriba
  desl = {antes: performance.now(), pos: scrollY}; sinDormir();
  const paso = t => {
    if (!desl) return;
    const mov = (t - desl.antes) / 1000 * (vista.vel || 6) * 3; desl.antes = t;
    if (Math.abs(scrollY - desl.pos) > 3) desl.pos = scrollY;    // si la mueves con el dedo, sigue desde ahí
    desl.pos += Math.max(0, mov); scrollTo(0, desl.pos);
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 1) return deslizar(false);
    desl.id = requestAnimationFrame(paso);
  };
  desl.id = requestAnimationFrame(paso);
}

/* ---------- Metrónomo y afinador en pantalla ---------- */
function abreMetro(o) {
  Metronomo.para(); Object.assign(Metronomo, {cejilla:o.cejilla || 0, bpm:o.bpm || 70, comp:o.comp || 4, patron:o.patron || "pulso", acordes:o.acordes.filter(formaDe)});
  if (location.hash === "#herramientas-metronomo") dibuja(); else location.hash = "herramientas-metronomo";
}
Metronomo.alPaso = (p, c) => {
  const g = $("#m-golpes"); if (!g) return; const a = Metronomo.acordes;
  [...g.children].forEach((e, i) => e.classList.toggle("on", i === p));
  $("#m-ahora").textContent = verAc(a[c % a.length]); $("#m-luego").textContent = a.length > 1 ? "luego " + verAc(a[(c + 1) % a.length]) : "";
};
const ponBpm = n => { Metronomo.bpm = Math.min(180, Math.max(35, Math.round(n))); $("#m-bpm").value = Metronomo.bpm; $("#m-num").textContent = Metronomo.bpm; };
Afinador.alMedir = d => {
  const n = $("#af-nota"); if (!n) return; const q = $("#af-que"), g = $("#af-aguja");
  if (!d) { q.textContent = "Toca una cuerda"; g.classList.remove("bien"); return; }
  const bien = Math.abs(d.c) <= 5;
  n.textContent = NOMBRES_CUERDA[d.i]; q.textContent = bien ? "Afinada" : d.c < 0 ? "Está grave: tensa" : "Está aguda: afloja";
  g.classList.toggle("bien", bien); g.querySelector("b").style.left = 50 + Math.max(-48, Math.min(48, d.c)) + "%";
};

/* ---------- Oír una tablatura ---------- */
function oirTab(t) {
  const paso = 30 / t.bpm; let c = Audio_.motor().currentTime + .1;   // cada columna es media parte de un pulso
  if (c < (oirTab.fin || 0)) return;                                  // si ya está sonando, no se pisa
  for (const x of notasTab(t.n)) { if (x === "|") continue; x.forEach(([cu, tr]) => Audio_.suena(Audio_.CUERDAS[6 - cu] + tr, c, .45)); c += paso; }
  oirTab.fin = c;
}

/* ---------- Escuchar la voz ---------- */
async function escuchaVoz(fase) {
  const larga = fase !== "can", ruta = rutaAntes;                    // tu voz: notas mantenidas. La canción: notas más breves
  Voz.limpia(); vista.voz = {...vista.voz, fase, r:null};
  dibuja(); scrollTo(0, 0); sinDormir();
  try {
    await Micro.abre(f => {
      const n = $("#v-nota"); if (!n) return Micro.cierra();
      const m = Voz.oye(f, larga ? 6 : 3), a = $("#v-aguja"); a.hidden = m === null;
      if (m !== null) { n.textContent = nombreNota(m); a.style.left = enFranja(m) + "%"; }
      const r = Voz.extremos(larga ? 1 : 3), F = FASES[fase]; if (!r) return;
      vista.voz.r = r; $("#v-que").textContent = F.va + (larga ? ": " + nombreNota(r[fase]) : " " + nombreNota(r.lo) + " a " + nombreNota(r.hi));
      $("#v-sigue").disabled = !larga && Voz.firmes < 40;            // unos segundos de canto como mínimo
    }, 900);
  } catch (e) { if (rutaAntes !== ruta) return; vista.voz = null; dibuja(); avisa("No hay acceso al micrófono. También puedes subir o bajar el tono de oído en la canción."); }
}
function sigueVoz() {
  const v = vista.voz, r = v.r; if (!r) return;
  if (v.fase === "lo") { v.lo = r.lo; return escuchaVoz("hi"); }
  if (v.fase === "hi" && r.hi - v.lo < 5) return avisa("Entre las dos notas hay muy poca distancia. Prueba a subir un poco más.");
  Micro.cierra();
  if (v.fase === "hi") S.voz = {lo:v.lo, hi:r.hi}; else S.rangos[rutaAntes.slice(4)] = r;
  vista.voz = null; guarda(); dibuja(); scrollTo(0, 0);
}

/* ---------- Contador de cambios ---------- */
const cuenta = {r:null};
function cuentaAtras() {
  clearInterval(cuenta.r); const fin = Date.now() + 60000; $("#c-res").hidden = true; $("#c-ir").textContent = "Reiniciar"; sinDormir(); Audio_.clic(Audio_.motor().currentTime + .02, true);
  cuenta.r = setInterval(() => { const s = Math.max(0, Math.ceil((fin - Date.now()) / 1000)), e = $("#c-t"); if (!e) return clearInterval(cuenta.r); e.textContent = s;
    if (!s) { clearInterval(cuenta.r); $("#c-res").hidden = false; $("#c-n").focus(); Audio_.suena(76, Audio_.motor().currentTime, .3); } }, 200);
}

/* ---------- Copias de seguridad ---------- */
const copia = () => JSON.stringify(S);
function recupera(texto) { try { const n = limpia(JSON.parse(texto)); S = n; guarda(); dibuja(); avisa("Copia recuperada."); } catch (e) { avisa("Ese texto no es una copia de GuitaLab. No se ha cambiado nada."); } }

/* ============================================================
   TOQUES: un solo oyente para toda la página.
   Cada botón lleva un data-... que dice qué hace.
   ============================================================ */
document.addEventListener("click", async ev => {
  const b = ev.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.tab) { vista.tab = d.tab; deslizar(false); $(".ficha").dataset.tab = d.tab; document.querySelectorAll(".pestanas [data-tab]").forEach(x => x.setAttribute("aria-pressed", x.dataset.tab === d.tab)); if (!b.closest(".pestanas")) scrollTo(0, 0); return; }
  if (d.lista) { vista.lista = d.lista; return dibuja(); }
  if (d.nivel !== undefined) { vista.filtro.n = d.nivel; document.querySelectorAll("[data-nivel]").forEach(x => x.setAttribute("aria-pressed", x === b)); $("#cancionero").innerHTML = listaCancionero(); return; }
  if (d.salir) return irSemana(Number(d.salir), true);
  if (d.pasoIr) { location.hash = "practica-" + claveSesion() + "-" + d.pasoIr; return; }
  if (d.acorde) return Audio_.rasguea(d.acorde, 0, false, 0, 0, Number(d.mas));
  if (d.irSemana) return irSemana(Number(d.irSemana));
  if (d.sesion) { vista.sesion = Number(d.sesion); return dibuja(); }
  if (d.hecha) { S.ses[d.hecha] = Date.now(); delete S.bloques[d.hecha]; if (S.crono && S.crono.clave === d.hecha) S.crono = null; vista.sesion = Number(d.hecha.split("-")[1]); guarda(); dibuja(); return avisa("Sesión guardada."); }
  if (d.deshacer) { delete S.ses[d.deshacer]; vista.sesion = Number(d.deshacer.split("-")[1]); guarda(); return dibuja(); }
  if (d.cronoIr) {
    const clave = claveSesion(), c = S.crono && S.crono.clave === clave && S.crono.id === d.cronoIr ? S.crono : null;
    Audio_.motor(); sinDormir();
    if (!c || quedan(c) === 0) S.crono = {clave, id:d.cronoIr, fin:Date.now() + b.parentNode.dataset.min * 60000};
    else if (c.pausa !== undefined) { c.fin = Date.now() + c.pausa * 1000; delete c.pausa; } else c.pausa = quedan(c);
    vista.sesion = Number(clave.split("-")[1]); guarda(); return pintaCrono();
  }
  if (d.bloqueHecho) {
    const k = claveSesion(), l = pasosDe(vista.sesion), h = S.bloques[k] = S.bloques[k] || {}; h[d.bloqueHecho] = 1; S.crono = null;
    const sig = S.ses[k] ? l[l.findIndex(x => x.id === d.bloqueHecho) + 1]             // ya estaba hecha: solo repasas
      : l.slice(l.findIndex(x => x.id === d.bloqueHecho) + 1).find(x => !h[x.id]) || l.find(x => !h[x.id]);
    if (!sig) { S.ses[k] = S.ses[k] || Date.now(); delete S.bloques[k]; }
    guarda(); if (!sig) { location.hash = "cierre-" + k; return; }
    location.hash = "practica-" + k + "-" + sig.id; return;
  }
  if (d.tarj) {   // acertar aleja la próxima vez; fallar la trae a mañana
    const t = S.tarj[d.tarj] || {c:-1}, n = d.ok === "1" ? Math.min(t.c + 1, ESPERA.length - 1) : 0;
    S.tarj[d.tarj] = {c:n, f:Date.now() + ESPERA[n] * DIA}; vista.preguntas = (vista.preguntas || 0) + 1; guarda(); return dibuja();
  }
  if (d.rep) { S.rep[d.rep] = Date.now(); guarda(); return dibuja(); }
  if (d.oir) return oirTab(LECCIONES[d.oir - 1].tab);
  if (d.valora) { document.querySelectorAll("[data-valora]").forEach(x => x.setAttribute("aria-pressed", x === b)); return; }
  if (d.cierra) {
    const v = $("[data-valora][aria-pressed=true]"), t = $("#c-nota").value.trim();
    if (v || t) { S.diario[d.cierra] = {n:v ? Number(v.dataset.valora) : 2, t, f:Date.now()}; guarda(); }
    irSemana(Number(d.cierra.split("-")[0]), true); return avisa("Guardado. Hasta la próxima sesión.");
  }
  if (d.oido) { vista.oido = {m:d.oido}; $("#oido").innerHTML = oido(); return; }
  if (d.dice) { const o = vista.oido, p = S.oido[o.m] = S.oido[o.m] || [0, 0]; o.dicho = d.dice; p[1]++; if (OIDO[o.m].r(o.ac) === d.dice) p[0]++; guarda(); $("#oido").innerHTML = oido(); return; }
  if (d.metro) return abreMetro({...LECCIONES[d.metro - 1].metro, bpm:Number(d.a)});
  if (d.metroCancion) {
    const c = cancionDe(d.metroCancion), T = tonoDe(c), r = c.partes ? acordesDeTexto(c.partes[0][1]) : c.ac;
    return abreMetro({bpm:Math.round((c.bpm || 80) * .75), comp:c.comp, patron:"pulso", cejilla:T.traste, acordes:r.map(a => T.d ? mueve(verAc(a), T.d) : a === "G" && c.ac.includes("G4") ? "G4" : a)});
  }
  if (d.fav) { if (S.fav[d.fav]) delete S.fav[d.fav]; else S.fav[d.fav] = 1; guarda(); const si = !!S.fav[d.fav]; b.setAttribute("aria-pressed", si); return; }
  // Tono y voz
  if (d.tono) { const c = cancionDe(rutaAntes.slice(8)), s = Number(d.tono); ponTono(c, s ? tonoDe(c).s + s : 0); dibuja(); const e = $(`[data-tono="${d.tono}"]`); if (e) e.focus({preventScroll:true}); return; }
  if (d.traste) { const c = cancionDe(rutaAntes.slice(8)); ponTono(c, tonoDe(c).s, Number(d.traste)); return dibuja(); }
  if (d.usaTono) { const c = cancionDe(rutaAntes.slice(4)); ponTono(c, Number(d.usaTono)); vista.abrir = "acordes"; location.hash = "cancion-" + c.id; return avisa("Listo, la letra y los acordes ya están en tu tono."); }
  if (d.voz) return escuchaVoz(d.voz);
  // Letra
  if (d.guardarLetra) { const t = Letra.convierte($("#texto-letra").value); if (!t) return avisa("Pega primero la letra."); S.letras[d.guardarLetra] = t; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); delete S.borrador[d.guardarLetra]; vista.editando = false; guarda(); dibuja(); scrollTo(0, 0); return avisa(GUARDA_BIEN ? "Letra guardada en este navegador." : "No se ha podido guardar en este navegador."); }
  if (b.id === "pega") { const t = $("#texto-letra"); try { t.value = await navigator.clipboard.readText(); t.dispatchEvent(new Event("input", {bubbles:true})); } catch (e) { t.focus(); avisa("Mantén pulsado el recuadro y elige Pegar."); } return; }
  if (d.editar) { vista.editando = true; vista.colocar = null; deslizar(false); return dibuja(); }
  if (d.cancelar) { delete S.borrador[d.cancelar]; vista.editando = false; guarda(); return dibuja(); }
  if (d.borrarLetra) { if (d.seguro) { delete S.letras[d.borrarLetra]; delete S.borrador[d.borrarLetra]; vista.editando = false; guarda(); dibuja(); return avisa("Letra borrada."); } d.seguro = 1; b.textContent = "Pulsa otra vez para borrar"; return; }
  if (d.colocar) { deslizar(false); const c = cancionDe(d.colocar); vista.colocar = vista.colocar !== null ? null : verAc((c.ac || ["G"])[0]); return dibuja(); }
  if (d.elige !== undefined) { vista.colocar = d.elige; document.querySelectorAll("[data-elige]").forEach(x => x.setAttribute("aria-pressed", x === b)); return; }
  if (d.trozo) { const id = rutaAntes.slice(8), [l, k] = d.trozo.split(",").map(Number); S.letras[id] = Letra.coloca(S.letras[id], l, k, vista.colocar); guarda(); b.querySelector("b").textContent = mueve(vista.colocar, tonoDe(cancionDe(id)).d); return; }
  if (d.tam) { vista.tam = Math.min(34, Math.max(14, (vista.tam || 19) + Number(d.tam))); $("#letra").style.setProperty("--tam", vista.tam + "px"); return; }
  // Afinador
  if (d.cuerda) { const i = Number(d.cuerda); Afinador.cuerda = i; marcaCuerda(); if (!Afinador.activo()) { Audio_.suena(Audio_.CUERDAS[i], Audio_.motor().currentTime + .02, .6); $("#af-nota").textContent = NOMBRES_CUERDA[i]; $("#af-que").textContent = "Iguala esta nota"; } return; }
  if (d.bpm) return ponBpm(Metronomo.bpm + Number(d.bpm));
  switch (b.id) {
    case "oido-suena": {
      const o = vista.oido = vista.oido || {m:"mm"}, l = OIDO[o.m].ac;
      if (!o.ac || o.dicho) { let n; do n = l[Math.floor(Math.random() * l.length)]; while (n === o.ac); o.ac = n; o.dicho = null; $("#oido").innerHTML = oido(); }
      return Audio_.rasguea(o.ac);
    }
    case "v-otra": return escuchaVoz(vista.voz.fase);
    case "v-sigue": return sigueVoz();
    case "instala": if (instalar) { instalar.prompt(); instalar = null; } else $("#instala-pasos").hidden = false; return;
    case "af-auto": Afinador.cuerda = null; return marcaCuerda();
    case "af-micro":
      if (Afinador.activo()) { Afinador.para(); b.lastChild.textContent = "Activar el micrófono"; $("#af-que").textContent = "Micrófono apagado"; return; }
      b.disabled = true;
      try { await Afinador.empieza(); if (!$("#af-micro")) return Afinador.para(); b.lastChild.textContent = "Apagar el micrófono"; $("#af-que").textContent = "Toca una cuerda"; }
      catch (e) { $("#af-que").textContent = "Sin acceso al micrófono"; avisa("No hay acceso al micrófono. Puedes afinar de oído tocando las cuerdas de la pantalla."); }
      b.disabled = false; return;
    case "m-ir": if (Metronomo.activo()) Metronomo.para(); else { Metronomo.empieza(); sinDormir(); } b.innerHTML = Metronomo.activo() ? icono("pausa") + "<span>Parar</span>" : icono("play") + "<span>Empezar</span>"; return;
    case "m-tap": { const t = performance.now(), l = vista.tap = (vista.tap || []).filter(x => t - x < 6000 && t - (vista.tap.at(-1)) < 2200); l.push(t); if (l.length > 2) ponBpm(60000 / ((l.at(-1) - l[0]) / (l.length - 1))); return; }
    case "c-ir": if ($("#c-a").value === $("#c-b").value) return avisa("Elige dos acordes distintos."); return cuentaAtras();
    case "c-guarda": { const n = parseInt($("#c-n").value, 10); if (!(n >= 0 && n <= 200)) return avisa("Escribe cuántos cambios has hecho."); S.cambios.push({par:$("#c-a").value + " y " + $("#c-b").value, n, f:Date.now()}); guarda(); $("#c-n").value = ""; $("#c-res").hidden = true; $("#c-t").textContent = 60; return avisa("Guardado. Lo verás en Mi año."); }
    case "desliza": return deslizar(!desl);
    case "copia-texto": S.copia = Date.now(); guarda(); try { await navigator.clipboard.writeText(copia()); avisa("Copia en el portapapeles. Pégala en un lugar seguro."); } catch (e) { $("#r-texto").value = copia(); $("#r-texto").select(); avisa("Copia el texto que aparece en el recuadro."); } return;
    case "copia-archivo": {
      S.copia = Date.now(); guarda();
      const h = new Date(), nombre = `guitalab-${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}.json`;
      if (descargas) { try { await descargas.save({filename:nombre, data:copia()}); } catch (e) { avisa("No se ha guardado el archivo. Usa «Copiar como texto»."); } return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([copia()], {type:"application/json"})); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); return; }
    case "r-ir": return $("#r-texto").value.trim() ? recupera($("#r-texto").value) : avisa("Pega primero el texto de la copia.");
  }
});
// Lleva a Hoy si es la semana actual o a la ficha de otra semana
function irSemana(s, sigue) { if (!sigue) vista.sesion = null; vista.semana = s; const h = s === semActual() ? "hoy" : "semana-" + s; if (location.hash.slice(1) === h) dibuja(); else location.hash = h; }
const marcaCuerda = () => { document.querySelectorAll("[data-cuerda]").forEach(x => x.setAttribute("aria-pressed", Number(x.dataset.cuerda) === Afinador.cuerda)); $("#af-auto").hidden = Afinador.cuerda === null; };

document.addEventListener("input", ev => {
  const e = ev.target;
  if (e.id === "texto-letra") { S.borrador[e.dataset.id] = e.value; guarda(); $("#resumen").textContent = resumenLetra(e.value); }
  else if (e.id === "f-q" || e.id === "f-e") { vista.filtro[e.id.slice(2)] = e.value; $("#cancionero").innerHTML = listaCancionero(); }
  else if (e.id === "vel") vista.vel = Number(e.value);
  else if (e.id === "m-bpm") ponBpm(Number(e.value));
  else if (e.id === "m-sonar") Metronomo.sonar = e.checked;
  else if (e.id === "m-cej") { Metronomo.cejilla = Number(e.value); const n = $("#m-cejilla"); n.hidden = !Metronomo.cejilla; n.textContent = "Suena con la cejilla en el traste " + Metronomo.cejilla; }
  else if (e.id === "m-clic") Metronomo.clic = e.checked;
  else if (e.id === "m-comp" || e.id === "m-pat") { const va = Metronomo.activo(); Metronomo.para(); if (e.id === "m-comp") Metronomo.comp = Number(e.value); else Metronomo.patron = e.value; $("#m-golpes").innerHTML = golpes(); if (va) Metronomo.empieza(); }
  else if (e.id === "m-ac") {
    const l = e.value.trim().split(/\s+/).filter(Boolean).map(a => a.replace("*", " fácil").replace("+", " cejilla")), mal = l.filter(a => !formaDe(a));
    if (l.length && !mal.length) { Metronomo.acordes = l; if (!Metronomo.activo()) Metronomo.alPaso(-1, 0); }
    $("#m-mal").textContent = mal.length ? "No conozco: " + mal.join(", ") + ". Mira la lista en Acordes." : "Añade * para la versión fácil, como F*, y + para la de cejilla, como G+.";
  }
  else if (e.dataset.paso) { const p = Number(e.dataset.paso); S.paso[e.dataset.id] = e.checked ? p : p - 1; guarda(); document.querySelectorAll("[data-paso]").forEach(x => x.checked = Number(x.dataset.paso) <= S.paso[e.dataset.id]); }
});
// Recuerda si has plegado los dibujos de los acordes (toggle no sube por la página, por eso el true)
document.addEventListener("toggle", ev => { if (ev.target.className === "chuleta") vista.chuleta = ev.target.open; }, true);
document.addEventListener("change", ev => { if (ev.target.id === "r-archivo" && ev.target.files[0]) ev.target.files[0].text().then(recupera); });

/* ---------- Arranque ---------- */
if (EN_CLAUDE && window.claude.use) window.claude.use("downloads").then(d => { descargas = d; const b = $("#copia-archivo"); if (d && b) b.hidden = false; }).catch(() => {});
if (!EN_CLAUDE && location.protocol === "https:" && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {}); // permite usarla sin conexión
addEventListener("beforeinstallprompt", e => { e.preventDefault(); instalar = e; });
addEventListener("appinstalled", () => { avisa("GuitaLab ya está en tu pantalla de inicio."); dibuja(); });
dibuja();
