# Bologna Today – istruzioni per Claude

Questo progetto nasce da una chat su claude.ai (7 dicembre 2026) e prosegue qui in Claude Code.
Rispondi sempre in italiano.

## Obiettivo
Aiutare l'utente (Alessandro), i suoi genitori (Ezio e Gabriella) e Alessia (aggiunta il 10 dicembre 2026) a trovare eventi vicino a casa che
gli piacciono, imparando dalle loro risposte, in un'app Android semplice (APK). L'app è solo per loro quattro.
I genitori non sono pratici di tecnologia: interfaccia e testi devono restare molto semplici, con una breve
spiegazione per ogni cosa.

## Profili
Ognuno ha città, distanza e gusti propri, scelti nell'app (`data/profili.json`, `data/profili/<id>.md`).
L'8 dicembre 2026 Alessandro ha chiesto di azzerare i suoi gusti: tutti e tre partono senza gusti noti.
Non dare per scontato cosa piace a qualcuno: usa solo quello che c'è nei file dei profili.
Il 10 dicembre 2026 Alessandro ha chiesto di non cercare eventi per chi non ha ancora scelto i suoi gusti (Ezio si è
registrato il 12 dicembre; Alessia il 10; Gabriella ancora no): i loro file eventi restano vuoti finché non mandano le scelte dall'app.
L'utente vuole che l'app non resti chiusa sulle categorie note: ogni aggiornamento include anche proposte
nuove (`esplora: true` con `perche`).

## Com'è fatto il progetto
- `android/`: app Android in Java senza dipendenze esterne. È una WebView che mostra
  `android/app/src/main/assets/index.html`: benvenuto a passi (chi sei → città → distanza → cosa ti piace →
  riepilogo), eventi con barra in basso (Proposte, Weekend, Prossimamente), menu ☰ in alto a destra (Le mie scelte, I miei Mi piace, testo più grande, aspetto, cambia persona, nuova versione, come funziona). Le scelte restano sul telefono e vengono
  mandate a Claude; i cambiamenti si vedono dal giovedì sera successivo.
- `data/`: profili, categorie, un file di eventi per persona. L'app li scarica da raw.githubusercontent.com,
  quindi **il repository deve restare pubblico**. Formato nel README.
- `.github/workflows/build-apk.yml`: a ogni modifica di `android/` compila l'APK (inserisce nome del repository,
  la chiave `ISSUE_TOKEN` se c'è e i dati iniziali) e lo pubblica nella release `latest`.
- `ISSUE_TOKEN` (secret del repository, facoltativo): token GitHub a grana fine con solo "Issues: read and write"
  su questo repository. Con il token l'app manda le scelte da sola come issue (autore Erevs26, etichetta
  `preferenza`); senza, per Ezio e Gabriella si apre la condivisione (WhatsApp verso Alessandro) e per
  Alessandro una issue precompilata su GitHub.
- `android/app/debug.keystore`: chiave di firma fissa, così gli aggiornamenti si installano sopra la versione precedente.

## Stato
Repository pubblico: https://github.com/Erevs26/bologna-today (creato il 7 dicembre 2026).
APK nella release `latest`: https://github.com/Erevs26/bologna-today/releases/download/latest/BolognaToday.apk
Versione 3 (8 dicembre 2026): benvenuto a passi semplice, un file eventi per persona, città scelta nell'app.
Versione 4 (9 dicembre 2026): pollice su/giù sugli eventi, "📅 Calendario", avvisi sul telefono (eventi nuovi e
promemoria il giorno prima degli eventi con 👍, `AvvisiJob`), "Altro che ti piace" scritto liberamente.
Versione 7 (10 dicembre 2026): eventi divisi per città (campo `zona`), pulsanti compatti, «Ci sei andato?» (`ci_sono_stato`).
La ricerca nel cloud usa Opus.
Versione 8 (10 dicembre 2026): foto degli eventi (solo indirizzi nei dati, `scripts/trova-immagini.js`; il telefono le
rimpicciolisce e le tiene in `files/foto` fino alla fine dell'evento, `Foto.java`), schermata di avvio «Fatti un giro
questo weekend, non restare a casa!», nuovo logo (tramonto e due torri), modalità scura (automatica, chiara o scura),
animazioni. L'utente tiene molto alle proporzioni: controlla spazi e allineamenti in anteprima prima di pubblicare.
Versione 9 (10 dicembre 2026): prima le locandine (`trova-immagini.js` cerca nella pagina dell'evento; campo `locandina`
scritto dalla ricerca), mostrate intere su sfondo sfocato; pulsanti «Tutti / Pochi giorni / Durano a lungo» (dura a lungo = 21 giorni o più);
pulsanti dell'evento staccati.
Versione 10 (10 dicembre 2026): pulsanti «Brevi / Lunghi»; Weekend e Prossimamente come pulsanti in alto (niente barra in
basso); «Le mie scelte» si apre dall'icona del profilo accanto al nome.
Versione 11 (10 dicembre 2026): menu ☰ al posto dell'icona del profilo; si aggiorna da sola all'apertura e quando si torna
nell'app (`alRitorno`, `onResume`) o tirando giù la pagina; meteo del weekend (Open-Meteo, senza chiave); se piove prima gli eventi al chiuso (campo `al_chiuso`, altrimenti indovinato dal tema);
«Oggi!» e «Domani» sulle foto; testo più grande (`setTextZoom`); vista «I miei Mi piace»; «Come funziona».
Versione 12 (10 dicembre 2026): tolta la divisione per giorni (all'utente non piaceva), resta quella per città; il meteo è
sul pulsante Weekend (media delle massime di sabato e domenica, cielo del giorno peggiore).
Versione 13 (12 dicembre 2026): barra fissa in basso con Proposte, Weekend e Prossimamente; Tutti / Brevi / Lunghi sempre visibili
sotto il saluto; le proposte (`esplora: true`) hanno una scheda tutta loro con «Ti interessa?» Sì / No / «Sì, ma non questo
evento» (il tipo piace, quell’evento no: `proposte_si_tipo_non_questo`); distanza 75 km.
Versione 14 (12 dicembre 2026): barra in basso solo con icona e scritta, numeri come notifiche sull’icona, sul Weekend
l’icona del meteo con la temperatura; saluto e Tutti / Brevi / Lunghi in un unico blocco colorato fisso in alto.
Versione 5 (9 dicembre 2026): orario e prezzo (campi `orario`, `prezzo`, `gratis`), «Manda a qualcuno», scheda
«Prossimamente» separata, avviso di nuova versione (`data/versione.json`: alzarlo insieme a versionCode).
L'attività cloud può pubblicare solo se la Claude GitHub App è installata sul repository.

## Aggiornamento settimanale degli eventi
Comando: `/aggiorna-eventi` (file `.claude/commands/aggiorna-eventi.md`), ogni lunedì e giovedì sera,
anche come attività programmata nel cloud. Controllo dei dati: `node scripts/controlla-eventi.js`.
