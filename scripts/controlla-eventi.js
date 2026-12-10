// Controlla i file degli eventi: node scripts/controlla-eventi.js
// Esce con errore se trova problemi gravi; stampa anche gli avvisi.
const fs = require("fs");
const cat = JSON.parse(fs.readFileSync("data/categorie.json", "utf8"));
const prof = JSON.parse(fs.readFileSync("data/profili.json", "utf8")).profili;
const macro = new Set(cat.macro.map(m => m.id));
const sub = new Set(cat.macro.flatMap(m => m.sotto.map(s => s.id)));
const oggi = new Date().toISOString().slice(0, 10);
const R = 6371, rad = x => x * Math.PI / 180;
const km = (a, b, c, d) => 2 * R * Math.asin(Math.sqrt(Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2));
let errori = 0;
for (const f of fs.readdirSync("data/eventi")) {
  const id = f.replace(/\.json$/, ""), p = prof.find(x => x.id === id);
  let d;
  try { d = JSON.parse(fs.readFileSync("data/eventi/" + f, "utf8")); } catch (e) { console.log("ERRORE " + f + ": JSON non valido"); errori++; continue; }
  const ids = new Set(); let nEsplora = 0;
  for (const e of d.eventi || []) {
    const w = m => console.log("  avviso " + e.id + ": " + m), err = m => { console.log("  ERRORE " + e.id + ": " + m); errori++; };
    if (ids.has(e.id)) err("id ripetuto"); ids.add(e.id);
    if (!macro.has(e.categoria)) err("categoria sconosciuta " + e.categoria);
    if (!sub.has(e.sottocategoria)) err("sottocategoria sconosciuta " + e.sottocategoria);
    if (!e.titolo || !e.quando) err("manca titolo o quando");
    if (!/^https?:\/\//.test(e.link || "")) w("manca il link");
    if ((e.fine || e.inizio) && (e.fine || e.inizio) < oggi) err("evento già finito");
    if (e.lat == null || e.lon == null) w("mancano le coordinate");
    else if (p && km(p.lat, p.lon, e.lat, e.lon) > p.km) w("oltre " + p.km + " km (" + Math.round(km(p.lat, p.lon, e.lat, e.lon)) + ")");
    if (!e.orario) w("manca l'orario");
    if (!e.prezzo && e.gratis == null) w("manca il prezzo (o gratis)");
    if (!e.immagine) w("manca la foto (esegui node scripts/trova-immagini.js)");
    if (e.esplora) { nEsplora++; if (!e.perche) err("proposta nuova senza perche"); }
  }
  const ev = d.eventi || [], pc = n => ev.length ? Math.round(100 * n / ev.length) + "%" : "-";
  console.log(f + ": " + ev.length + " eventi, " + nEsplora + " proposte nuove, orario " + pc(ev.filter(e => e.orario).length) +
    ", prezzo " + pc(ev.filter(e => e.prezzo || e.gratis != null).length) + ", verificati " + pc(ev.filter(e => !e.da_verificare).length));
}
if (errori) { console.log(errori + " errori da correggere"); process.exit(1); }
console.log("Tutto a posto");
