/**
 * Interprete dei dialoghi: nodi, rami condizionali, scelte filtrate, effetti.
 * Funzioni pure: (state, content, ...) => nuovo state.
 */
import { evalConditions } from "./conditions";
import { getDialogue, getPhoneApp, own } from "./content";
import { applyEffects } from "./effects";
import type { Choice, Content, DialogueNode } from "./schema";
import type { DialogueView, GameState } from "./state";

/** Massimo numero di reindirizzamenti `branches` consecutivi prima di dichiarare un ciclo. */
const MAX_BRANCH_HOPS = 50;

function getNode(content: Content, dialogueId: string, nodeId: string): DialogueNode {
  const node = own(getDialogue(content, dialogueId).nodes, nodeId);
  if (!node) throw new Error(`Nodo "${nodeId}" inesistente nel dialogo "${dialogueId}"`);
  return node;
}

/**
 * Segue i `branches` a partire da nodeId: il primo ramo con condizioni tutte vere reindirizza al
 * suo `next`, e si ripete sul nodo di arrivo. Restituisce l'id del nodo da mostrare.
 */
function resolveBranches(
  state: GameState,
  content: Content,
  dialogueId: string,
  nodeId: string,
): string {
  let current = nodeId;
  for (let hops = 0; hops < MAX_BRANCH_HOPS; hops++) {
    const node = getNode(content, dialogueId, current);
    const branch = node.branches?.find((b) => evalConditions(state, b.if));
    if (!branch) return current;
    current = branch.next;
  }
  throw new Error(
    `Dialogo "${dialogueId}": più di ${MAX_BRANCH_HOPS} reindirizzamenti consecutivi partendo dal nodo "${nodeId}" (ciclo nei branches?)`,
  );
}

/**
 * Ingresso in un nodo: risolve i branches (testo ed effetti dei nodi saltati NON vengono
 * applicati), imposta `dialogue` sul nodo di arrivo e POI ne applica gli effetti.
 *
 * Caso limite voluto: se gli effetti del nodo fanno finire la giornata (endDay, orologio oltre
 * le 22:00, pazienza a 0) il dialogo resta comunque aperto su questo nodo, così il giocatore
 * può leggerlo; il cambio di giornata (giorno+1, ore 8:00, location "casa") è già applicato.
 * Il dialogo si chiude normalmente con advance()/choose().
 */
function enterNode(
  state: GameState,
  content: Content,
  dialogueId: string,
  nodeId: string,
): GameState {
  const target = resolveBranches(state, content, dialogueId, nodeId);
  const node = getNode(content, dialogueId, target);
  return applyEffects(
    { ...state, dialogue: { dialogueId, nodeId: target } },
    content,
    node.effects ?? [],
  );
}

/** Va al nodo `next`, oppure chiude il dialogo se next è null/assente. */
function goTo(
  state: GameState,
  content: Content,
  dialogueId: string,
  next: string | null | undefined,
): GameState {
  if (next === null || next === undefined) return { ...state, dialogue: null };
  return enterNode(state, content, dialogueId, next);
}

function currentNode(
  state: GameState,
  content: Content,
): { dialogueId: string; nodeId: string; node: DialogueNode } {
  if (!state.dialogue) throw new Error("Nessun dialogo in corso");
  const { dialogueId, nodeId } = state.dialogue;
  return { dialogueId, nodeId, node: getNode(content, dialogueId, nodeId) };
}

/** Scelte visibili (showIf vero), ciascuna con il suo indice ORIGINALE nell'array choices. */
function visibleChoices(state: GameState, node: DialogueNode): { index: number; choice: Choice }[] {
  return (node.choices ?? [])
    .map((choice, index) => ({ index, choice }))
    .filter(({ choice }) => evalConditions(state, choice.showIf));
}

/** Avvia un dialogo dal suo nodo `start`. Lancia se un altro dialogo è già aperto. */
export function startDialogue(state: GameState, content: Content, dialogueId: string): GameState {
  const dialogue = getDialogue(content, dialogueId);
  if (state.dialogue) {
    throw new Error(
      `Impossibile avviare "${dialogueId}": è già in corso il dialogo "${state.dialogue.dialogueId}"`,
    );
  }
  return enterNode(state, content, dialogue.id, dialogue.start);
}

/**
 * Vista del nodo corrente per la UI, o null se non c'è un dialogo.
 * Se il nodo ha scelte ma sono tutte nascoste, `choices` è vuoto: la UI mostra "Continua" e
 * advanceDialogue() chiude il dialogo.
 */
export function getDialogueView(state: GameState, content: Content): DialogueView | null {
  if (!state.dialogue) return null;
  const { dialogueId, node } = currentNode(state, content);
  return {
    dialogueId,
    speaker: node.speaker ?? null,
    text: node.text,
    choices: visibleChoices(state, node).map(({ index, choice }) => ({ index, text: choice.text })),
  };
}

/** Sceglie l'opzione con indice ORIGINALE `index`: applica i suoi effetti, poi va a `next`. */
export function chooseOption(state: GameState, content: Content, index: number): GameState {
  const { dialogueId, nodeId, node } = currentNode(state, content);
  if (!node.choices) {
    throw new Error(`Il nodo "${nodeId}" del dialogo "${dialogueId}" non ha scelte: usa advance`);
  }
  const choice = node.choices[index];
  if (!choice) {
    throw new Error(
      `Scelta ${index} inesistente nel nodo "${nodeId}" del dialogo "${dialogueId}" (ci sono ${node.choices.length} scelte)`,
    );
  }
  if (!evalConditions(state, choice.showIf)) {
    throw new Error(`La scelta ${index} del nodo "${nodeId}" ("${choice.text}") non è disponibile`);
  }
  const after = applyEffects(state, content, choice.effects ?? []);
  return goTo(after, content, dialogueId, choice.next);
}

/**
 * Prosegue da un nodo senza scelte visibili: va a `next` o chiude il dialogo se assente/null.
 * Un nodo con scelte tutte nascoste chiude il dialogo. Lancia se ci sono scelte visibili.
 */
export function advanceDialogue(state: GameState, content: Content): GameState {
  const { dialogueId, nodeId, node } = currentNode(state, content);
  if (node.choices) {
    if (visibleChoices(state, node).length > 0) {
      throw new Error(`Il nodo "${nodeId}" del dialogo "${dialogueId}" richiede una scelta`);
    }
    return { ...state, dialogue: null };
  }
  return goTo(state, content, dialogueId, node.next);
}

/**
 * Interazione con un elemento (id da places.json) del luogo in cui si trova il giocatore.
 * Lancia se l'elemento non è lì; no-op se un dialogo è già aperto.
 */
export function startInteraction(
  state: GameState,
  content: Content,
  interactableId: string,
): GameState {
  const place = content.places.find((p) => p.id === state.location);
  const interactable = place?.interactables.find((i) => i.id === interactableId);
  if (!place || !interactable) {
    throw new Error(`"${interactableId}" non si trova nel luogo corrente ("${state.location}")`);
  }
  if (state.dialogue) return state;
  return startDialogue(state, content, interactable.dialogueId);
}

/** Apre un'app dello smartphone. Lancia se l'app non esiste o non è visibile; no-op con un dialogo aperto. */
export function startPhoneApp(state: GameState, content: Content, appId: string): GameState {
  const app = getPhoneApp(content, appId);
  if (!evalConditions(state, app.showIf)) {
    throw new Error(`L'app "${app.name}" non è ancora disponibile`);
  }
  if (state.dialogue) return state;
  return startDialogue(state, content, app.dialogueId);
}

/** App dello smartphone visibili nello stato corrente. */
export function visiblePhoneApps(state: GameState, content: Content): Content["phoneApps"] {
  return content.phoneApps.filter((app) => evalConditions(state, app.showIf));
}
