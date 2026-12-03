# Maggiorenne!

Videogioco educativo 2D sulla burocrazia italiana per ragazzi di 18–20 anni (MVP).
Piano completo: [PIANO_SVILUPPO.md](PIANO_SVILUPPO.md).

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run dev` | Avvia il gioco in locale |
| `npm run test` | Test unitari (motore, contenuti, mappe, UI) |
| `npm run test:e2e` | Smoke test nel browser (richiede Google Chrome) |
| `npm run build` | Controllo dei tipi + build statica in `dist/` (PWA) |
| `npm run lint` / `npm run format` | Biome |

## Struttura

- `src/engine/` — motore puro e testato: condizioni, effetti, dialoghi, missioni, orologio, validazione dei contenuti.
- `src/content/` — tutti i contenuti in JSON, validati all'avvio (`schema.ts` è il contratto).
- `src/store/` — store Zustand con salvataggio automatico (`localStorage`, chiave `maggiorenne-save`).
- `src/game/` — mondo Phaser: città, interni, grafica generata via codice (nessun asset esterno).
- `src/ui/` — interfaccia React: HUD, dialoghi, telefono, cartellina, Vademecum, quiz, riepilogo.

## Aggiungere contenuti

Un errore nei contenuti (id inesistente, nodo irraggiungibile, flag mai impostato…) blocca l'avvio
e i test con un messaggio che indica file e nodo.

**Nuova missione** — senza toccare il codice:
1. Crea `src/content/missions/NN-nome.json` (passi, `requires`, eventuale `deadline`).
2. Avviala da un contenuto esistente con l'effetto `startMission` (di solito nell'`onComplete` della missione precedente).
3. Nei dialoghi usa `completeStep` per segnare i passi, `recordError` + `cardId` per gli errori.
4. Aggiungi le schede in `vademecum.json` (con fonte ufficiale e data di verifica) e i messaggi in `messages.json`.

**Nuovo dialogo** — `src/content/dialogues/<id>.json`: nodi con `text`, `choices` oppure `next`;
`branches` per i controlli allo sportello (valutati prima di mostrare il nodo); `showIf` per
nascondere le scelte.

**Nuova app del telefono** — una voce in `phoneApps.json` che punta a un dialogo.

**Nuovo luogo** — una voce in `places.json` (orari, personaggi), una mappa in
`src/game/maps/interiors/<id>.ts` e un edificio in `src/game/maps/city.ts`.

**Nuovo tipo di condizione o effetto** — si aggiunge in `src/engine/schema.ts` e nel relativo
interprete (`conditions.ts` / `effects.ts`).

## Accuratezza dei contenuti

Le schede del Vademecum riportano fonte e data di verifica. Borgo Timbro è una città inventata:
costi, orari e procedure reali variano per Comune e Regione. Prima della pubblicazione i testi
vanno riletti da una persona competente.
