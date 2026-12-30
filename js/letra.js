/* ============================================================
   LETRAS CON ACORDES
   Guardamos la letra como texto, con cada acorde entre corchetes
   justo antes de su sílaba:   [G]Hola [C]mundo
   ============================================================ */
const Letra = (() => {
  const ES_ACORDE = /^[A-G][#b]?(m|maj|min|dim|aug|sus|add|M|\d|\(|\)|[#b]\d)*(\/[A-G][#b]?)?$/;
  const esAcorde = s => ES_ACORDE.test(s);
  function lineaDeAcordes(l) { const p = l.trim().split(/[\s|]+/).filter(Boolean); return p.length > 0 && p.every(w => esAcorde(w) || /^(N\.?C\.?|x\d+|-+)$/i.test(w)) && p.some(esAcorde); }

  // Convierte "acordes encima de la letra" en acordes entre corchetes
  function convierte(texto) {
    const L = texto.replace(/\r/g, "").replace(/\t/g, "    ").split("\n"), sal = [];
    for (let i = 0; i < L.length; i++) {
      if (!lineaDeAcordes(L[i])) { sal.push(L[i].trimEnd()); continue; }
      const ac = [...L[i].matchAll(/[^\s|]+/g)].filter(m => esAcorde(m[0])).map(m => [m.index, m[0]]);
      const sigue = L[i + 1];
      if (sigue !== undefined && sigue.trim() && !lineaDeAcordes(sigue) && !titulo(sigue)) {
        let s = sigue.padEnd(ac[ac.length - 1][0]), desde = 0, r = "";
        for (let [p, a] of ac) {
          const resto = s.slice(p).match(/^\s+(?=\S)/); if (resto) p += resto[0].length; // si cae en un espacio, pasa a la palabra siguiente
          r += s.slice(desde, p) + "[" + a + "]"; desde = p; }
        sal.push((r + s.slice(desde)).trimEnd()); i++;
      } else sal.push(ac.map(x => "[" + x[1] + "]").join(" "));
    }
    return sal.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  // [Chorus], [Estribillo]... son títulos de parte, no acordes
  function titulo(l) { const m = l.trim().match(/^\[([^\]]+)\]$/); return m && !esAcorde(m[1]) ? m[1] : null; }

  // Parte una línea en trozos {c: acorde, w: texto, s: es espacio}
  function trozos(l) {
    const t = []; let c = "";
    for (const m of l.matchAll(/\[([^\]]*)\]|(\s+)|([^\s\[]+|\[)/g)) {
      if (m[1] !== undefined) { if (c) t.push({c, w:""}); c = m[1]; }
      else if (m[2]) { if (c) { t.push({c, w:""}); c = ""; } t.push({c:"", w:m[2], s:true}); }
      else { t.push({c, w:m[3]}); c = ""; }
    }
    if (c) t.push({c, w:""});
    return t;
  }
  const une = t => t.map(x => (x.c ? "[" + x.c + "]" : "") + x.w).join("");
  // Pone (o quita, si acorde es "") un acorde en un trozo concreto
  function coloca(texto, linea, trozo, acorde) {
    const L = texto.split("\n"), t = trozos(L[linea]);
    t[trozo].c = acorde; L[linea] = une(t); return L.join("\n");
  }
  return { convierte, titulo, trozos, coloca, esAcorde };
})();
