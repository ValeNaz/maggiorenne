/**
 * Contenuti reali del gioco: importa i JSON di src/content e li valida all'avvio con
 * buildContent (un contenuto errato fa fallire subito il caricamento con un messaggio chiaro).
 * Le missioni sono ordinate per nome di file (01-…, 02-…).
 */
import { buildContent } from "../engine/content";
import type { Content } from "../engine/schema";
import documents from "./documents.json";
import config from "./game.json";
import messages from "./messages.json";
import phoneApps from "./phoneApps.json";
import places from "./places.json";
import quiz from "./quiz.json";
import cards from "./vademecum.json";

const missionFiles = import.meta.glob<unknown>("./missions/*.json", {
  eager: true,
  import: "default",
});
const dialogueFiles = import.meta.glob<unknown>("./dialogues/*.json", {
  eager: true,
  import: "default",
});

function sortedByFileName(files: Record<string, unknown>): unknown[] {
  return Object.keys(files)
    .sort()
    .map((path) => files[path]);
}

export const content: Content = buildContent({
  config,
  missions: sortedByFileName(missionFiles),
  dialogues: sortedByFileName(dialogueFiles),
  documents,
  places,
  cards,
  messages,
  phoneApps,
  quiz,
});
