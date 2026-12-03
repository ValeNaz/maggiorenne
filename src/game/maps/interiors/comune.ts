/** Comune — Ufficio Anagrafe: sportelli dietro il vetro, cordoni per la coda, eliminacode. */
import { C } from "../../gfx/palette";
import type { InteriorMap } from "../types";

const map: InteriorMap = {
  placeId: "comune",
  floor: "marble",
  wall: "institutional",
  rows: [
    "TTTTTTTTTTTTTTT",
    "TWWWWWWWWWWWWWT",
    "TWWWWWWWWWWWWWT",
    "T.............T",
    "T.............T",
    "T.............T",
    "T.............T",
    "T.............T",
    "T.............T",
    "T.............T",
    "TTTTTTTDTTTTTTT",
  ],
  furniture: [
    { type: "window", x: 2, y: 1 },
    { type: "noticeBoard", x: 4, y: 1 },
    { type: "clock", x: 7, y: 1 },
    { type: "portrait", x: 9, y: 1 },
    { type: "window", x: 11, y: 1 },
    { type: "flags", x: 1, y: 3 },
    { type: "bookcase", x: 2, y: 3 },
    { type: "cabinet", x: 12, y: 3 },
    { type: "cabinet", x: 13, y: 3 },
    // Sportelli (offset rispetto all'inizio del bancone; "c" = sportello chiuso).
    { type: "glassCounter", x: 1, y: 5, w: 13, variant: "3c,6,9" },
    { type: "plant", x: 1, y: 6 },
    { type: "plant", x: 13, y: 6 },
    { type: "rope", x: 3, y: 7, w: 3 },
    { type: "rope", x: 9, y: 7, w: 3 },
    { type: "ticketMachine", x: 5, y: 8 },
    { type: "waitingChairs", x: 1, y: 9, w: 3, variant: "back" },
    { type: "waitingChairs", x: 11, y: 9, w: 3, variant: "back" },
  ],
  interactables: [
    {
      id: "comune-anagrafe",
      kind: "npc",
      x: 7,
      y: 4,
      reach: { x: 7, y: 6 },
      look: {
        skin: C.skinLight,
        hair: C.woodDark,
        hairStyle: "bun",
        top: C.terracottaDark,
        bottom: C.inkSoft,
        accent: C.paperLight,
        accessories: ["glasses", "cardigan"],
      },
    },
    {
      id: "comune-usciere",
      kind: "npc",
      x: 10,
      y: 8,
      look: {
        skin: C.skinMid,
        hair: C.stoneLight,
        hairStyle: "short",
        top: C.blueNavy,
        bottom: C.blueNavy,
        accent: C.ochre,
        accessories: ["cap", "moustache", "blazer"],
      },
    },
  ],
};

export default map;
