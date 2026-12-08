# Bologna Today – istruzioni per Claude

Questo progetto nasce da una chat su claude.ai (7 dicembre 2026) e prosegue qui in Claude Code.
Rispondi sempre in italiano.

## Obiettivo
Aiutare l'utente (Alessandro) e i suoi genitori a trovare eventi vicino a casa che gli piacciono, imparando
dalle loro risposte, e tenerli in un'app Android semplice (APK). L'app è solo per loro tre.

## Profili
Tre persone, ognuna con città, distanza in km e gusti propri (`data/profili.json`, `data/profili/<id>.md`):
- **Alessandro** (l'utente), Bologna. Piace molto: antiquariato, usato e vintage, **fiere in generale**
  (tattoo, nerd/cosplay/fumetto, elettronica…), da segnalare sempre e con anticipo. Interessa: collezionismo,
  car boot sale, laboratori pratici. Solo se eccezionali: grandi mostre, sagre, rievocazioni.
  Mai: concerti, mercatini di Natale, mercatini di sola vendita di artigianato creativo.
- **Ezio** e **Gabriella** (genitori dell'utente), Mareno di Piave (TV). Gusti da scoprire: proporre eventi vari,
  senza indirizzarli; i loro gusti si applicano dagli aggiornamenti settimanali.

L'utente vuole che l'app non resti chiusa sulle categorie note: ogni aggiornamento include anche proposte
nuove (`esplora: true` con `perche`) per scoprire cosa potrebbe piacere.

## Com'è fatto il progetto
- `android/`: app Android in Java senza dipendenze esterne. È una WebView che mostra
  `android/app/src/main/assets/index.html` (tutta l'interfaccia: scelta profilo, scelta categorie, distanza,
  "Ti potrebbe piacere?", "♡ Mi piace", invio dei gusti). I dati di ogni profilo restano sul telefono.
- `data/`: profili, categorie, eventi per area. L'app li scarica da raw.githubusercontent.com a ogni apertura,
  quindi **il repository deve restare pubblico**. Formato nel README.
- `.github/workflows/build-apk.yml`: a ogni modifica di `android/` compila l'APK (inserisce nome del repository,
  la chiave `ISSUE_TOKEN` se c'è e i dati iniziali) e lo pubblica nella release `latest`.
- `ISSUE_TOKEN` (secret del repository, facoltativo): token GitHub a grana fine con solo "Issues: read and write"
  su questo repository. Con il token l'app invia i gusti da sola come issue (autore Erevs26, etichetta `preferenza`);
  senza, il pulsante apre la condivisione del telefono (es. WhatsApp verso Alessandro).
- `android/app/debug.keystore`: chiave di firma fissa, così gli aggiornamenti si installano sopra la versione precedente.

## Stato
Repository pubblico: https://github.com/Erevs26/bologna-today (creato il 7 dicembre 2026).
Etichetta `preferenza` creata. APK nella release `latest`:
https://github.com/Erevs26/bologna-today/releases/download/latest/BolognaToday.apk
Versione 2 (8 dicembre 2026): profili, categorie, km, proposte nuove.

## Aggiornamento settimanale degli eventi
Comando: `/aggiorna-eventi` (file `.claude/commands/aggiorna-eventi.md`), ogni giovedì sera
in vista del weekend, anche come attività programmata nel cloud.
