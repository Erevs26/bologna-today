# Bologna Today

App Android semplice con gli eventi di Bologna e dintorni scelti in base ai miei gusti:
antiquariato, usato e vintage, fiere (tattoo, nerd e cosplay, elettronica) e collezionismo.

## Installare l'app
Apri la pagina **Releases** del repository dal telefono, scarica `BolognaToday.apk` e aprilo.
La prima volta Android chiede di consentire l'installazione da questa fonte.
Le nuove versioni si installano sopra la precedente senza perdere le preferenze.

## Come funziona
- `data/events.json`: elenco eventi. L'app lo scarica ogni volta che si apre (serve che il repository sia pubblico).
- `data/preferenze.md`: i miei gusti, usati da Claude quando cerca gli eventi.
- Un'attività programmata di Claude aggiorna ogni settimana `events.json`, legge le issue con etichetta
  `preferenza` (create dal pulsante "Invia le novità a Claude" nell'app), aggiorna `preferenze.md` e chiude le issue.
- Ogni modifica alla cartella `android/` ricompila l'APK con GitHub Actions e lo pubblica nella release `latest`.
  Gli aggiornamenti degli eventi non richiedono di reinstallare l'app.

## Struttura di `events.json`
Ogni evento ha: `id`, `titolo`, `categoria` (antiquariato, usato, fiere, collezionismo, laboratori), `tipo`,
`inizio` e `fine` (AAAA-MM-GG, oppure `null` se la data non è ancora annunciata), `quando`, `luogo`, `zona`,
`descrizione`, `link`, `da_verificare`.
