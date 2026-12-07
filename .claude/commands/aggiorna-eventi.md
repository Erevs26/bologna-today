Aggiorna gli eventi dell'app Bologna Today. Rispondi in italiano.

1. `git pull`, poi leggi `data/preferenze.md` e `data/events.json`.
2. Leggi le issue aperte con etichetta `preferenza` (`gh issue list --label preferenza --state open`
   e `gh issue view <n>`): sono preferenze inviate dall'app. Aggiungile a `data/preferenze.md`
   nella sezione giusta, poi chiudi ogni issue con un commento breve (`gh issue close <n> -c "Aggiunto alle preferenze"`).
3. Cerca sul web gli eventi delle prossime settimane a Bologna e dintorni (provincia di Bologna,
   Modena, Ferrara, Imola, Romagna vicina) che corrispondono ai gusti. Priorità:
   - antiquariato e usato del prossimo weekend e delle 3-4 settimane seguenti;
   - **fiere** (tattoo, nerd/cosplay/fumetto, elettronica, collezionismo, e fiere di altro genere
     interessanti) dei prossimi 3-4 mesi, anche se le date non sono ancora certe;
   - car boot sale, collezionismo, laboratori pratici.
   Escludi sempre concerti, mercatini di Natale e mercatini di sola vendita di artigianato.
4. Riscrivi `data/events.json` mantenendo lo stesso formato:
   - togli gli eventi finiti, aggiorna le date dei ricorrenti (es. 2° weekend del mese) alla prossima occorrenza;
   - usa solo link reali trovati nella ricerca, mai inventati; preferisci il sito ufficiale;
   - `da_verificare: true` se la data viene da una sola fonte o da un calendario generico;
   - `inizio`/`fine` a `null` se la data non è annunciata; aggiorna `aggiornato` con la data di oggi.
5. Controlla che il JSON sia valido (`python -c "import json;json.load(open('data/events.json',encoding='utf-8'))"`),
   poi commit e push. Non serve ricompilare l'APK: l'app scarica i dati da sola.
6. Alla fine scrivi all'utente le 2-3 cose migliori del weekend e le fiere nuove trovate.
