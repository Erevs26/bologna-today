#!/usr/bin/env node
// Aggiunge il campo "immagine" (solo l'indirizzo, nessun file nel repository) agli eventi che non ce l'hanno.
// 1. la foto del sito dell'evento (og:image), se quella pagina è proprio dell'evento;
// 2. altrimenti una foto libera da Wikimedia Commons (l'archivio di Wikipedia): prima le parole di "immagine_cerca"
//    (scritte da chi aggiorna gli eventi, meglio in inglese), poi titolo, tipo di evento e città;
// 3. altrimenti niente: l'app mostra un disegno al posto della foto.
// Uso: node scripts/trova-immagini.js            (tutti i file in data/eventi)
//      node scripts/trova-immagini.js --rifai     (ricalcola anche le immagini già trovate da questo script)
// Non costa token: fa tutto da solo con richieste web.

const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "data", "eventi");
const CAT = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "categorie.json"), "utf8"));
const UA = "BolognaTodayApp/1.0 (app di famiglia per eventi locali)";
const RIFAI = process.argv.includes("--rifai");
const TIMEOUT = 12000;

const subNome = {};
CAT.macro.forEach((m) => m.sotto.forEach((s) => (subNome[s.id] = s.nome)));

async function get(url, opts = {}) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), TIMEOUT);
  try {
    return await fetch(url, { redirect: "follow", signal: c.signal, ...opts, headers: { "User-Agent": UA, ...(opts.headers || {}) } });
  } finally {
    clearTimeout(t);
  }
}

// L'immagine risponde davvero ed è una foto (non un'iconcina)?
async function immagineValida(url) {
  try {
    let r = await get(url, { method: "HEAD" });
    if (!r.ok || !r.headers.get("content-type")) r = await get(url, { headers: { Range: "bytes=0-2047" } });
    const tipo = r.headers.get("content-type") || "";
    const len = +(r.headers.get("content-length") || 0);
    const range = r.headers.get("content-range");
    const tot = range ? +range.split("/")[1] : len;
    if (!/^image\/(jpeg|jpg|png|webp)/i.test(tipo)) return false;
    return !tot || tot > 12000;   // sotto i 12 KB di solito è un logo
  } catch (e) {
    return false;
  }
}

async function ogImage(link) {
  try {
    const r = await get(link, { headers: { Accept: "text/html" } });
    if (!r.ok) return null;
    const html = (await r.text()).slice(0, 400000);
    const pats = [
      /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]*content=["']([^"']+)/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:image/i,
      /<meta[^>]+name=["']twitter:image["'][^>]*content=["']([^"']+)/i,
    ];
    for (const p of pats) {
      const m = html.match(p);
      if (m) {
        const u = new URL(m[1].replace(/&amp;/g, "&"), r.url).href;
        if (/logo|favicon|placeholder|default/i.test(u)) return null;
        return u;
      }
    }
  } catch (e) {}
  return null;
}

// foto d'archivio in bianco e nero, disegni, stemmi e mappe non vanno bene come foto di un evento
const SCARTA = /Paolo_Monti|BEIC|illustrat|drawing|disegno|stemma|coat_of_arms|map|mappa|logo|poster|manifesto|(1[89]dd)/i;
const usate = new Set();   // la stessa foto non va su due eventi diversi
async function commons(q) {
  const api = "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8" +
    "&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=900&gsrsearch=" + encodeURIComponent(q);
  if (!(q in giaCercate)) giaCercate[q] = await cercaCommons(api);
  return (giaCercate[q] || []).find((u) => !usate.has(u)) || null;
}
async function cercaCommons(api) {
  const trovate = [];
  try {
    let r;
    for (let tentativo = 0; tentativo < 4; tentativo++) {   // Wikimedia chiede di andare piano
      await pausa(1500);
      r = await get(api);
      if (r.status !== 429) break;
      await pausa(15000 * (tentativo + 1));
    }
    if (!r.ok) return trovate;
    const j = await r.json();
    const pages = Object.values((j.query && j.query.pages) || {}).sort((a, b) => a.index - b.index);
    for (const p of pages) {
      const ii = p.imageinfo && p.imageinfo[0];
      if (!ii || !/jpeg|png/.test(ii.mime) || ii.width < 600 || ii.height > ii.width * 1.4) continue;   // niente foto troppo verticali
      if (SCARTA.test(p.title)) continue;
      trovate.push(ii.thumburl || ii.url);
    }
  } catch (e) {}
  return trovate;
}
const giaCercate = {};
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));

// le prime parole del titolo, senza virgolette: le ricerche lunghe non trovano niente
const corto = (t) => String(t || "").replace(/[«»"“”:]/g, " ").split(/\s+/).filter(Boolean).slice(0, 4).join(" ");
const citta = (e) => (e.zona || "").replace(/\s*\([A-Z]{2}\)\s*$/, "").trim();

async function main() {
  let trovate = 0, mancano = 0;
  const giaFatti = {};
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith(".json"))) {
    const file = path.join(DIR, f);
    const j = JSON.parse(fs.readFileSync(file, "utf8"));
    const ev = j.eventi || [];
    // un link usato da più eventi è una pagina generica (calendario, elenco): la sua foto non è dell'evento
    const usi = {};
    ev.forEach((e) => e.link && (usi[e.link] = (usi[e.link] || 0) + 1));
    ev.forEach((e) => { if (e.immagine && !(RIFAI && e.immagine_fonte !== "ricerca")) usate.add(e.immagine); });
    for (const e of ev) {
      if (e.immagine && !(RIFAI && e.immagine_fonte !== "ricerca")) continue;
      let img = null, fonte = null;
      if (giaFatti[e.id]) {   // stesso evento già visto nel file di un'altra persona
        Object.assign(e, giaFatti[e.id]);
        console.log("✓ uguale    " + f.replace(".json", "") + " · " + e.titolo);
        trovate++;
        continue;
      }
      if (e.link && usi[e.link] === 1) {
        const og = await ogImage(e.link);
        if (og && (await immagineValida(og))) { img = og; fonte = "sito"; }
      }
      if (!img) {
        const tipo = subNome[e.sottocategoria] || e.tipo || "";
        for (const q of [e.immagine_cerca, corto(e.titolo) + " " + citta(e), tipo + " " + citta(e), tipo, citta(e)]) {
          if (!q || !q.trim()) continue;
          img = await commons(q.trim());
          if (img) { fonte = "wikimedia"; break; }
        }
      }
      if (img) { e.immagine = img; e.immagine_fonte = fonte; giaFatti[e.id] = { immagine: img, immagine_fonte: fonte }; usate.add(img); trovate++; }
      else mancano++;
      console.log((img ? "✓ " + fonte.padEnd(9) : "– nessuna  ") + " " + f.replace(".json", "") + " · " + e.titolo);
    }
    fs.writeFileSync(file, JSON.stringify(j, null, 2) + "\n");
  }
  console.log(`\nImmagini trovate: ${trovate}, senza immagine: ${mancano}`);
}

main();
