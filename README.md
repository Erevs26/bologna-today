# Bologna Today

App Android semplice con gli eventi vicino a casa, scelti in base ai gusti di ognuno.
È pensata per quattro persone: Alessandro, Ezio, Gabriella e Alessia.

## Installare l'app
Apri dal telefono https://github.com/Erevs26/bologna-today/releases/download/latest/BolognaToday.apk e installa il file.
La prima volta Android chiede di consentire l'installazione da questa fonte.
Le nuove versioni si installano sopra la precedente.

## Come funziona
- Al primo avvio un benvenuto a passi: chi sei, dove abiti, quanto lontano, cosa ti piace, riepilogo.
- Tutto si cambia da «Le mie scelte». I cambiamenti si vedono dal lunedì o giovedì sera successivo, quando arrivano i nuovi eventi.
- «Ti potrebbe piacere?» propone eventi diversi dal solito: con Sì e No l'app impara i gusti.
- Le scelte arrivano a Claude come issue GitHub con etichetta `preferenza`: da sole se l'APK ha la chiave
  `ISSUE_TOKEN`, altrimenti con il pulsante «Manda le mie scelte» (WhatsApp verso Alessandro).
- Ogni lunedì e giovedì sera Claude legge le scelte, aggiorna `data/profili*` e riscrive `data/eventi/<persona>.json`.
  L'app scarica i dati a ogni apertura: non serve reinstallarla.
- Ogni modifica a `android/` ricompila l'APK con GitHub Actions e lo pubblica nella release `latest`.

## File dei dati
- `data/profili.json`: profili (nome, città, coordinate, km) e città proposte nel benvenuto.
- `data/categorie.json`: 13 temi e 114 sottocategorie.
- `data/eventi/<id>.json`: eventi di ogni persona. Campi: `id, titolo, categoria, sottocategoria, tipo, inizio, fine,
  quando, orario, prezzo, gratis, luogo, zona, lat, lon, descrizione, link, da_verificare, esplora, perche, al_chiuso,
  locandina, immagine, immagine_fonte, immagine_cerca`. Le foto sono solo indirizzi, prima la locandina dell'evento (`node scripts/trova-immagini.js`): il telefono
  le scarica, le rimpicciolisce e le tiene finché l'evento non è finito.
- `data/profili/<id>.md`: gusti di ogni persona, usati da Claude quando cerca gli eventi.
