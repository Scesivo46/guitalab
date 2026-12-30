/* ============================================================
   ACORDES
   trastes: de la 6ª cuerda (gruesa) a la 1ª (fina).
            x = no se toca, 0 = al aire, número = traste
   dedos:   1 índice, 2 corazón, 3 anular, 4 meñique, T pulgar
   Si un mismo dedo pisa varias cuerdas del mismo traste, es cejilla.
   ============================================================ */
const ACORDES = {
  "G":    {trastes:"320003", dedos:"210003", nombre:"Sol mayor"},
  "G4":   {trastes:"320033", dedos:"210034", nombre:"Sol con cuatro dedos", ver:"G"},
  "Em":   {trastes:"022000", dedos:"023000", nombre:"Mi menor"},
  "C":    {trastes:"x32010", dedos:"032010", nombre:"Do mayor"},
  "Cadd9":{trastes:"x32033", dedos:"021034", nombre:"Do con novena"},
  "Am":   {trastes:"x02210", dedos:"002310", nombre:"La menor"},
  "D":    {trastes:"xx0232", dedos:"000132", nombre:"Re mayor"},
  "D/F#": {trastes:"2x0232", dedos:"T00132", nombre:"Re con bajo en Fa sostenido"},
  "G/B":  {trastes:"x20033", dedos:"020034", nombre:"Sol con bajo en Si"},
  "E":    {trastes:"022100", dedos:"023100", nombre:"Mi mayor"},
  "A":    {trastes:"x02220", dedos:"001230", nombre:"La mayor"},
  "Dm":   {trastes:"xx0231", dedos:"000231", nombre:"Re menor"},
  "F fácil":{trastes:"xx3211", dedos:"003211", nombre:"Fa de cuatro cuerdas", ver:"F"},
  "F":    {trastes:"133211", dedos:"134211", nombre:"Fa mayor con cejilla"},
  "Bm fácil":{trastes:"xx4432", dedos:"003421", nombre:"Si menor de cuatro cuerdas", ver:"Bm"},
  "Bm":   {trastes:"x24432", dedos:"013421", nombre:"Si menor con cejilla"},
  "F#m fácil":{trastes:"xx4222", dedos:"003111", nombre:"Fa sostenido menor de cuatro cuerdas", ver:"F#m"},
  "Bb fácil":{trastes:"xx3331", dedos:"002341", nombre:"Si bemol de cuatro cuerdas", ver:"Bb"},
  "G cejilla":{trastes:"355433", dedos:"134211", nombre:"Sol mayor con cejilla", ver:"G"},
  "A cejilla":{trastes:"577655", dedos:"134211", nombre:"La mayor con cejilla", ver:"A"},
  "F#m":  {trastes:"244222", dedos:"134111", nombre:"Fa sostenido menor"},
  "Bb":   {trastes:"x13331", dedos:"012341", nombre:"Si bemol mayor"},
  "Bbm":  {trastes:"x13321", dedos:"013421", nombre:"Si bemol menor"},
  "Gm":   {trastes:"355333", dedos:"134111", nombre:"Sol menor"},
  "Gm7":  {trastes:"353333", dedos:"131111", nombre:"Sol menor séptima"},
  "Am7":  {trastes:"x02010", dedos:"002010", nombre:"La menor séptima"},
  "Em7":  {trastes:"022033", dedos:"012034", nombre:"Mi menor séptima"},
  "Bm7":  {trastes:"x20202", dedos:"010203", nombre:"Si menor séptima"},
  "Cmaj7":{trastes:"x32000", dedos:"032000", nombre:"Do séptima mayor"},
  "Gmaj7":{trastes:"320002", dedos:"320001", nombre:"Sol séptima mayor"},
  "D7":   {trastes:"xx0212", dedos:"000213", nombre:"Re séptima"},
  "A7":   {trastes:"x02020", dedos:"001020", nombre:"La séptima"},
  "E7":   {trastes:"020100", dedos:"020100", nombre:"Mi séptima"},
  "B7":   {trastes:"x21202", dedos:"021304", nombre:"Si séptima"}
};
