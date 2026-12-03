# Piano di sviluppo — "Maggiorenne!" (titolo provvisorio)

Videogioco educativo 2D sulla burocrazia italiana per ragazzi 18–20 anni — MVP.

## Contesto

Il cliente chiede un prototipo funzionante (MVP) di un gioco 2D che insegni ai neodiplomati ad affrontare le procedure burocratiche italiane (identità digitale, lavoro, sanità, documenti, PA) imparando dalle proprie scelte ed errori. Requisiti: semplice, divertente, realistico, facilmente ampliabile. Stack, meccaniche, stile e ambientazione sono a nostra scelta. Obiettivo dell'MVP: permettere al cliente di valutare l'efficacia dell'idea.

Cartella di progetto `/Users/vale/Desktop/gioco_burocrazia` vuota: progetto greenfield. Node 24 / npm 11 già disponibili.

## Proposta di gioco

**Concept.** Il giocatore ha appena compiuto 18 anni e si trasferisce in una piccola città. Ha una lista di "cose da adulto" da sbrigare. Gira per la città (vista dall'alto), entra negli uffici, parla con gli impiegati, usa lo smartphone di gioco e gestisce la propria cartellina dei documenti.

**Loop di gioco.**
1. Ricevi una missione (messaggio sullo smartphone).
2. Scopri cosa serve: chiedi in giro, consulta il Vademecum, oppure vai allo sportello alla cieca.
3. Raccogli documenti e prerequisiti (inventario "Cartellina").
4. Vai all'ufficio giusto e affronta il dialogo a scelte.
5. Esito: successo, oppure errore con conseguenza e spiegazione.

**Risorse (rendono gli errori significativi, senza game over).**
- **Tempo**: ogni azione consuma ore; gli uffici hanno orari; le missioni hanno scadenze.
- **Soldi**: marche da bollo, costo CIE, sanzioni per ritardi.
- **Pazienza**: cala con code e viaggi a vuoto; a zero la giornata finisce.

**Imparare dagli errori.** Documento mancante → "torni domani" (giorno perso). Ufficio sbagliato → ti reindirizzano. Scadenza saltata → mora. Ogni errore sblocca una scheda nel **Vademecum** (glossario in-game con la regola reale spiegata in parole semplici).

**Contenuti MVP — 3 missioni concatenate (~20–30 min di gioco).**

| # | Missione | Area | Cosa si impara |
|---|----------|------|----------------|
| 1 | "Chi sei, online?" | Identità digitale | CIE in Comune (foto, costo, prenotazione), attivazione SPID, a cosa servono, app IO |
| 2 | "Il medico non è per sempre" | Sanità | Tessera sanitaria, scelta del medico di base dopo cambio domicilio, Fascicolo Sanitario Elettronico (richiede SPID/CIE della missione 1) |
| 3 | "Il primo contratto" | Lavoro | Codice fiscale e IBAN per l'assunzione, lettura del contratto (tipo, RAL vs netto, periodo di prova), prima busta paga, ISEE al CAF come bonus |

**Luoghi.** Casa, Comune, ASL, CAF/Patronato, Tabaccheria, Azienda, più lo smartphone (SPID, IO, email, banca).

**Stile grafico.** Flat/pixel art top-down, palette calda, tono ironico (impiegati-personaggio, code infinite, timbri). Per l'MVP: asset CC0 (Kenney) + UI su misura; grafica originale in fase successiva.

**Misura dell'efficacia (richiesta implicita del cliente).** Mini-quiz di 6 domande prima e dopo la partita + schermata di riepilogo finale (errori fatti, schede sbloccate, differenza pre/post). Dati salvati in locale ed esportabili in JSON; nessun backend.

## Stack tecnico

| Ambito | Scelta | Motivo |
|--------|--------|--------|
| Linguaggio | TypeScript (strict) | Standard di mercato, sicurezza sui tipi dei contenuti |
| Motore 2D | Phaser (ultima versione stabile su npm) | Motore web 2D più diffuso; mappe, sprite, input, scene |
| Build | Vite | Dev server istantaneo, build statica |
| UI (smartphone, dialoghi, cartellina, menu) | React 19 + Tailwind CSS 4, overlay sopra il canvas | UI ricche di testo molto più rapide in DOM che in canvas; accessibili |
| Stato | Zustand (+ middleware persist su localStorage) | Ponte semplice Phaser ↔ React, salvataggi gratis |
| Contenuti | File JSON validati con Zod | Estendibilità: nuove missioni senza toccare il codice |
| Mappe | Tiled (.tmj) | Editor standard, supporto nativo Phaser |
| Test | Vitest (motore missioni) + Playwright (smoke test E2E) | |
| Qualità | Biome (lint + format) | |
| Distribuzione | Web app statica + PWA (vite-plugin-pwa), deploy su Vercel/Netlify | Il cliente la prova da un link, anche da mobile; nessuna installazione |

Niente backend nell'MVP. Controlli: tastiera + click/tap (joystick virtuale su mobile).

## Architettura

Principio chiave: **motore generico + contenuti dichiarativi**. Aggiungere una missione = aggiungere un file JSON (+ eventuale mappa), zero modifiche al codice.

```
gioco_burocrazia/
├─ PIANO_SVILUPPO.md            # copia di questo piano (primo passo dell'implementazione)
├─ public/assets/               # tileset, sprite, audio, mappe Tiled
├─ src/
│  ├─ main.tsx                  # bootstrap React + Phaser
│  ├─ game/                     # Phaser
│  │  ├─ scenes/                # Boot, Preload, City, Interior
│  │  ├─ entities/              # Player, Npc, Door
│  │  └─ bridge.ts              # eventi Phaser ↔ store
│  ├─ engine/                   # logica pura, senza dipendenze da Phaser/React (testabile)
│  │  ├─ missions.ts            # macchina a stati delle missioni, prerequisiti
│  │  ├─ dialogue.ts            # interprete dialoghi: nodi, scelte, condizioni, effetti
│  │  ├─ effects.ts             # give/remove documento, tempo, soldi, pazienza, sblocca scheda
│  │  ├─ clock.ts               # giorni, ore, orari uffici, scadenze
│  │  └─ schema.ts              # schemi Zod dei contenuti
│  ├─ store/gameStore.ts        # Zustand: inventario, risorse, progressi, salvataggio
│  ├─ ui/                       # React: DialogueBox, Phone, Folder, Vademecum, Hud, Quiz, Recap
│  └─ content/
│     ├─ missions/*.json        # 01-identita-digitale, 02-sanita, 03-lavoro
│     ├─ dialogues/*.json
│     ├─ documents.json         # catalogo documenti (CIE, SPID, tessera sanitaria, ...)
│     ├─ places.json            # uffici, orari, servizi
│     ├─ vademecum.json         # schede educative
│     └─ quiz.json
└─ tests/                       # unit (engine) + e2e
```

Formato dialogo (esempio): nodi con `text`, `choices[]`, ogni scelta con `requires` (documenti/flag) ed `effects` (tempo, soldi, documenti, schede, salto di nodo). Le condizioni e gli effetti sono un insieme chiuso e tipizzato, validato all'avvio: un contenuto errato fallisce subito con messaggio chiaro.

## Fasi di sviluppo

| Fase | Contenuto | Risultato verificabile |
|------|-----------|------------------------|
| 0. Setup | Copia piano in `PIANO_SVILUPPO.md`, git init, scaffold Vite + TS + Phaser + React + Tailwind, Biome, Vitest | `npm run dev` mostra canvas + overlay |
| 1. Motore | `engine/` completo (schemi, dialoghi, missioni, orologio, effetti) + store con salvataggio + test unitari | Test verdi; una missione finta giocabile da test |
| 2. Mondo | Mappa città, movimento, collisioni, porte, interni, NPC interagibili, HUD (ora, soldi, pazienza) | Si gira per la città e si entra negli uffici |
| 3. UI | Dialoghi a scelte, Smartphone (messaggi, SPID, IO), Cartellina, Vademecum | Dialogo completo con effetti visibili |
| 4. Contenuti | Le 3 missioni, schede Vademecum, quiz pre/post, riepilogo finale | Partita completa dall'inizio alla fine |
| 5. Rifinitura | Tutorial iniziale, audio, animazioni, controlli touch, PWA, bilanciamento | Giocabile su desktop e mobile |
| 6. Consegna | Smoke test E2E, build, deploy, README con guida "come aggiungere una missione" | Link pubblico per il cliente |

## Rischi e attenzioni

- **Accuratezza dei contenuti**: procedure, costi e requisiti vanno verificati sulle fonti ufficiali (Comune/ANPR, AgID, Ministero della Salute, INPS, Agenzia delle Entrate) durante la fase 4; ogni scheda del Vademecum riporta fonte e data di verifica. Le regole variano per Regione/Comune: il gioco usa una città fittizia e lo segnala. Consigliata revisione finale da parte del cliente.
- **Noia didattica**: testi brevi, umorismo, conseguenze immediate; nessun muro di testo.
- **Ambito**: 3 missioni e una sola città; tutto il resto (nuove aree, account, classifica, backend analytics) è fuori dall'MVP.

## Verifica

- `npm run test` — unit test del motore (prerequisiti, effetti, scadenze, validazione contenuti).
- `npm run dev` + prova in Chrome: partita completa delle 3 missioni, sia seguendo il percorso corretto sia sbagliando di proposito (documento mancante, ufficio sbagliato, scadenza saltata) per controllare conseguenze e schede sbloccate.
- Ricarica della pagina a metà partita → il salvataggio riprende.
- `npm run test:e2e` — smoke test Playwright: avvio, primo dialogo, completamento missione 1.
- `npm run build` + anteprima; controllo su viewport mobile.
