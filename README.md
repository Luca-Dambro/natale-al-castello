# Natale al castello

Web app per l’Avvento 2026, in italiano. Il primo avvio richiede una connessione. Dopo il caricamento completo, il service worker conserva sul dispositivo anche gli interni e il castello 3D. Le caselle aperte si salvano nel browser utilizzato.

## Anteprima sul computer

Dalla cartella del progetto eseguire `python3 -m http.server 8786` e aprire `http://localhost:8786/`. I moduli JavaScript e il service worker richiedono un server web.

## GitHub Pages

Caricare **il contenuto di questa cartella** alla radice di un repository dedicato. In Settings → Pages, scegliere “Deploy from a branch”, il branch del progetto e la cartella “/ (root)”. Usare il link HTTPS fornito da Pages. L’app supporta gli indirizzi sotto il nome del repository. Aprire il pulsante informativo sulla copertina per le indicazioni di installazione su iPhone e Android.

## Scelte del prototipo

- L’illuminazione usa una stima della posizione del sole su Roma. Le coordinate e il calendario sono in `time.js`. Gli sblocchi seguono il fuso Europe/Rome e l’orologio del dispositivo, anche dopo il ritorno nell’app.
- Le posizioni delle caselle sono provvisorie in `app.js`. Nel paesaggio in prospettiva si cammina tenendo premuto sul sentiero o spostando la leva virtuale. Su computer si usano WASD o le frecce. La posizione viene salvata quando ci si ferma. Il menu Tappe permette anche di raggiungere direttamente un oggetto. Le 25 tappe sono esplorabili e le due case si possono visitare quando si raggiunge il borgo. Nelle case si può camminare e ruotare la visuale per cercare il cuore blu o il mattone inciso. La tappa 14 permette di lasciare il sentiero e raggiungere lo scrigno sul pontile del lago ghiacciato. Ogni sorpresa si apre dalla propria data. Il 24 apre il castello. La casella del 25 nella galleria sblocca il percorso verso la biblioteca.
- Il sito statico distribuisce a chi lo visita i file inclusi. Per foto o messaggi da tenere riservati o rilasciare rigorosamente a mezzanotte, conservare i contenuti su un servizio che controlli accesso e data prima di inviarli.
- Dopo una modifica ai file da distribuire, aggiornare la versione della cache in `sw.js`.

## Come pubblicare una sorpresa

Le 25 cartelle numerate in `sorprese/` corrispondono agli oggetti del percorso. All’inizio i loro file sono vuoti. Per il 1° dicembre modifica `sorprese/01/index.html`, per il 2 modifica `sorprese/02/index.html`, e così via fino a `25`. Su GitHub puoi aprire il file, usare la matita, salvare sul ramo pubblicato e aspettare il completamento del deploy di Pages.

Il file è una piccola pagina HTML indipendente. Può contenere testo, stili CSS, illustrazioni e interazioni JavaScript. Le immagini accanto al file si richiamano con un percorso relativo come `./foto.jpg`. Per una foto sostituita, pubblica il nuovo file con un nome diverso e aggiorna il riferimento nella pagina. Per una canzone esterna usa un link con `target="_blank" rel="noopener"`. La pagina viene mostrata dentro la casella, con il pulsante di chiusura del calendario sempre accessibile.

Quando lei tocca un oggetto sbloccato, l’app cerca la versione appena pubblicata. Il link e l’icona sono sempre gli stessi. Per i soli contenuti delle cartelle giornaliere basta pubblicare le modifiche: la versione di `sw.js` riguarda gli aggiornamenti dell’app. Se la pagina è vuota il giorno resta da scoprire. Quando manca la rete l’app può riaprire l’ultima pagina salvata su quel dispositivo. Per rendere una sorpresa interamente disponibile offline, includi nel file anche gli stili, gli script e le immagini (ad esempio SVG inline). I servizi esterni, come un video o una playlist, richiedono la connessione.

Lo sblocco nell’app segue la mezzanotte italiana. I file già pubblicati su GitHub Pages sono accessibili a chi ne conosce l’indirizzo diretto.
