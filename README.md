# Bologna Today

App Android semplice con gli eventi vicino a casa, scelti in base ai gusti di ognuno.
Profili: Alessandro (Bologna), Ezio e Gabriella (Mareno di Piave).

## Installare l'app
Apri dal telefono https://github.com/Erevs26/bologna-today/releases/download/latest/BolognaToday.apk e installa il file.
La prima volta Android chiede di consentire l'installazione da questa fonte.
Le nuove versioni si installano sopra la precedente senza perdere le preferenze.

## Come funziona
- Al primo avvio si sceglie il profilo ("Chi sei?") e le categorie che piacciono (114 sottocategorie in 13 temi).
- Nelle preferenze si regola la distanza massima in km.
- "Ti potrebbe piacere?" propone eventi fuori dai gusti noti: le risposte Sì/No allargano o restringono i gusti.
- Per Alessandro i gusti cambiano subito l'ordine e i filtri; per Ezio e Gabriella vengono usati dal
  prossimo aggiornamento settimanale (campo `per` degli eventi), senza indirizzarli subito.
- I gusti vengono inviati a Claude come issue GitHub con etichetta `preferenza`: in automatico se l'APK è stato
  compilato con la chiave `ISSUE_TOKEN`, altrimenti con il pulsante "Invia le novità a Claude" (condivisione, es. WhatsApp).
- Ogni giovedì sera un'attività programmata di Claude legge le issue, aggiorna `data/profili/*.md` e
  riscrive `data/eventi/*.json`. L'app scarica i dati a ogni apertura: non serve reinstallarla.
- Ogni modifica a `android/` ricompila l'APK con GitHub Actions e lo pubblica nella release `latest`.

## File dei dati
- `data/profili.json`: profili (nome, città, area, coordinate, km iniziali, gusti preimpostati).
- `data/categorie.json`: temi e sottocategorie.
- `data/eventi/<area>.json`: eventi per area. Campi: `id, titolo, categoria, sottocategoria, tipo, inizio, fine,
  quando, luogo, zona, lat, lon, descrizione, link, da_verificare, esplora, perche, per`.
- `data/profili/<id>.md`: gusti di ogni persona, usati da Claude quando cerca gli eventi.
