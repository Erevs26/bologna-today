# Bologna Today – istruzioni per Claude

Questo progetto nasce da una chat su claude.ai (7 dicembre 2026) e prosegue qui in Claude Code.
Rispondi sempre in italiano.

## Obiettivo
Aiutare l'utente a trovare gli eventi a Bologna e dintorni che gli piacciono, imparando dalle sue
risposte, e tenerli in un'app Android semplice (APK) che lui e i suoi amici possono installare.

## I gusti dell'utente
Sono in `data/preferenze.md`. Leggilo prima di cercare eventi e aggiornalo ogni volta che l'utente
dice cosa gli piace o no. In breve:
- Piace molto: antiquariato, usato e vintage, e **le fiere in generale** (tattoo, nerd/cosplay/fumetto,
  elettronica…), da segnalare sempre e con anticipo. L'utente ha chiesto esplicitamente di non dimenticarle.
- Interessa: collezionismo (dischi, libri, fumetti), car boot sale, laboratori pratici dove partecipa lui.
- Solo se eccezionali: mostre d'arte molto importanti, sagre, rievocazioni storiche.
- Mai: concerti, mercatini di Natale, mercatini di sola vendita di artigianato creativo.

## Com'è fatto il progetto
- `android/`: app Android in Java senza dipendenze esterne. È una WebView che mostra
  `android/app/src/main/assets/index.html` (tutta l'interfaccia: categorie, link "Vai al sito",
  "♡ Mi piace", sezione "Le mie preferenze").
- `data/events.json`: elenco eventi. L'app lo scarica da
  `https://raw.githubusercontent.com/<utente>/bologna-today/main/data/events.json` a ogni apertura,
  quindi **il repository deve essere pubblico**. Formato descritto nel README.
- `.github/workflows/build-apk.yml`: a ogni modifica di `android/` compila l'APK su GitHub Actions
  (inserisce il nome del repository e i dati iniziali nella pagina) e lo pubblica nella release `latest`.
- `android/app/debug.keystore`: chiave di firma fissa, così gli aggiornamenti si installano sopra la versione precedente.
- Pulsante "Invia le novità a Claude" nell'app: apre una issue GitHub precompilata con etichetta `preferenza`.

## Primi passi da fare (non ancora fatti)
1. `git init -b main`, primo commit.
2. Creare il repository **pubblico** e fare il push:
   `gh repo create bologna-today --public --source=. --push`
3. Creare l'etichetta per le preferenze: `gh label create preferenza --color B9853A`
4. Controllare che il workflow "Build APK" vada a buon fine (`gh run watch`). L'APK non è mai stato
   compilato finora: se fallisce, leggi il log (`gh run view --log-failed`) e correggi.
5. Dire all'utente dove scaricare l'APK: pagina Releases del repository → `BolognaToday.apk`.

## Aggiornamento settimanale degli eventi
Comando pronto: `/aggiorna-eventi` (file `.claude/commands/aggiorna-eventi.md`). L'ideale è farlo
il giovedì sera, in vista del weekend.
