#!/usr/bin/env node
// Aggiunge il campo "immagine" (solo l'indirizzo, nessun file nel repository) agli eventi che non ce l'hanno.
// 1. dalla pagina dell'evento: prima la locandina (immagini verticali o con "locandina", "poster", "flyer"… nel nome),
//    poi le immagini che nominano l'evento, poi la foto di anteprima del sito (og:image). Su una pagina con tanti
//    eventi (calendario, programma) vale solo un'immagine che nomina proprio questo evento;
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

// Le immagini nella pagina dell'evento, con un punteggio: prima le locandine, poi le foto che parlano dell'evento.
const PAROLE_LOCANDINA = /locandin|poster|manifest|flyer|volantin|copertin|cover|programm|brochure/i;
const PAROLE_GRANDI = /slide|hero|banner|header|testata|evidenza|featured|copertina/i;
const NO = /logo|icon|favicon|sprite|avatar|social|facebook|instagram|tiktok|twitter|whatsapp|youtube|placeholder|loading|pixel|badge|sponsor|partner|cookie|emoji|gravatar|qr/i;
const VUOTE = new Set("della delle degli dello nella nelle alla alle dalla con per tra fra the and una uno del dei mostra festa evento eventi mercato mercatino fiera natale bologna".split(" "));
function paroleTitolo(e) {
  return [...new Set(String(e.titolo || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !VUOTE.has(w)))];
}
async function immaginiPagina(link, e, generica) {
  const out = [];
  try {
    const r = await get(link, { headers: { Accept: "text/html" } });
    if (!r.ok) return out;
    const html = (await r.text()).slice(0, 800000);
    const parole = paroleTitolo(e);
    const visti = new Set();
    const add = (src, testo, base) => {
      if (!src || /^data:/.test(src)) return;
      let u; try { u = new URL(src.replace(/&amp;/g, "&").trim(), r.url).href; } catch (x) { return; }
      if (!/^https?:/.test(u) || visti.has(u) || NO.test(u) || /\.(svg|gif)(\?|$)/i.test(u)) return;
      visti.add(u);
      const t = (decodeURIComponent(u.split("/").pop()) + " " + testo).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      if (NO.test(testo)) return;
      const titolo = parole.filter((w) => t.includes(w)).length;
      let punti = base + titolo * 3;
      if (PAROLE_LOCANDINA.test(t)) punti += 6;
      if (PAROLE_GRANDI.test(t)) punti += 2;
      const w = +((testo.match(/width=["']?(\d+)/i) || [])[1] || 0);
      if (w && w < 300) punti -= 6;
      // su una pagina con tanti eventi (calendario, programma) vale solo un'immagine che nomina proprio questo evento
      if (generica && titolo < Math.min(2, parole.length)) return;
      out.push({ u, punti });
    };
    const meta = [
      /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]*content=["']([^"']+)/gi,
      /<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:image/gi,
      /<meta[^>]+name=["']twitter:image["'][^>]*content=["']([^"']+)/gi,
    ];
    if (!generica) for (const p of meta) for (const m of html.matchAll(p)) add(m[1], "", 2);
    for (const m of html.matchAll(/"image"\s*:\s*(?:\[\s*)?(?:\{[^}]*?"url"\s*:\s*)?"([^"]+\.(?:jpe?g|png|webp)[^"]*)"/gi)) add(m[1].split("\\/").join("/"), "", generica ? 0 : 3);
    for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
      const tag = m[0];
      const src = (tag.match(/\b(?:data-src|data-lazy-src|data-original|src)=["']([^"']+)["']/i) || [])[1];
      add(src, tag.replace(/\bsrc=["'][^"']*["']/gi, ""), 0);
    }
    for (const m of html.matchAll(/<a\b[^>]+href=["']([^"']+\.(?:jpe?g|png|webp))["'][^>]*>/gi)) add(m[1], m[0], 1);   // locandina "ingrandisci"
  } catch (x) { if (process.env.DEBUG) console.error(x); }
  return out.sort((a, b) => b.punti - a.punti);
}

// Larghezza e altezza leggendo solo l'inizio del file
async function misure(url) {
  try {
    const r = await get(url, { headers: { Range: "bytes=0-131071" } });
    if (!r.ok) return null;
    const tipo = r.headers.get("content-type") || "";
    if (!/^image\/(jpeg|jpg|png|webp)/i.test(tipo)) return null;
    const reader = r.body.getReader();
    const parti = []; let n = 0;
    while (n < 131072) { const { done, value } = await reader.read(); if (done) break; parti.push(value); n += value.length; }
    reader.cancel().catch(() => {});
    const b = Buffer.concat(parti);
    if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), png: true };
    if (b.slice(0, 4).toString() === "RIFF") {
      const k = b.slice(12, 16).toString();
      if (k === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
      if (k === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      if (k === "VP8L") { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
    }
    let i = 2;
    while (i < b.length - 9) {
      if (b[i] !== 0xff) { i++; continue; }
      const mk = b[i + 1];
      if (mk >= 0xc0 && mk <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mk)) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  } catch (x) {}
  return null;
}

async function dalSito(e, generica) {
  const cand = (await immaginiPagina(e.link, e, generica)).filter((c) => c.punti >= (generica ? 6 : 0)).slice(0, 6);
  for (const c of cand) {
    if (usate.has(c.u)) continue;
    const m = await misure(c.u);
    if (!m || m.w < 400 || m.h < 250) continue;            // iconcine e scritte piccole
    if (m.w > m.h * 3.2) continue;                         // strisce sottili
    return { u: c.u, locandina: m.h > m.w * 1.15 || PAROLE_LOCANDINA.test(c.u) };
  }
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
      if (e.locandina) {   // indirizzo della locandina trovato da chi ha cercato l'evento
        const m = await misure(e.locandina);
        if (m && m.w >= 300) { img = e.locandina; fonte = "locandina"; }
      }
      if (!img && e.link) {
        const s = await dalSito(e, usi[e.link] > 1);
        if (s) { img = s.u; fonte = s.locandina ? "locandina" : "sito"; }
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
