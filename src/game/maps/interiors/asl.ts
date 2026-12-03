/** ASL — Scelta e revoca: sportello, display dei turni, sedie d'attesa, chi è in coda. */
import { C } from "../../gfx/palette";
import type { InteriorMap } from "../types";

const map: InteriorMap = {
  placeId: "asl",
  floor: "linoleum",
  wall: "clinic",
  rows: [
    "TTTTTTTTTTTTT",
    "TWWWWWWWWWWWT",
    "TWWWWWWWWWWWT",
    "T...........T",
    "T...........T",
    "T...........T",
    "T...........T",
    "T...........T",
    "T...........T",
    "TTTTTTDTTTTTT",
  ],
  furniture: [
    { type: "poster", x: 1, y: 1, variant: "heart" },
    { type: "poster", x: 3, y: 1, variant: "vax" },
    { type: "clock", x: 5, y: 1 },
    { type: "queueDisplay", x: 8, y: 1 },
    { type: "window", x: 10, y: 1 },
    { type: "cooler", x: 1, y: 3 },
    { type: "plant", x: 2, y: 3 },
    { type: "cabinet", x: 3, y: 3 },
    { type: "cabinet", x: 11, y: 3 },
    { type: "counter", x: 4, y: 4, w: 8 },
    { type: "waitingChairs", x: 1, y: 6, w: 3, variant: "back" },
    { type: "waitingChairs", x: 8, y: 7, w: 3, variant: "back" },
    { type: "plant", x: 11, y: 8 },
  ],
  interactables: [
    {
      id: "asl-sportello",
      kind: "npc",
      x: 8,
      y: 3,
      reach: { x: 8, y: 5 },
      look: {
        skin: C.skinTan,
        hair: C.ink,
        hairStyle: "side",
        top: C.white,
        bottom: C.tealDark,
        accent: C.teal,
        accessories: ["labcoat", "badge"],
      },
    },
    {
      id: "asl-paziente",
      kind: "npc",
      x: 5,
      y: 5,
      look: {
        skin: C.skinLight,
        hair: C.stoneLight,
        hairStyle: "curly",
        top: C.brick,
        bottom: C.stoneDark,
        shoes: C.woodDark,
        accent: C.ochre,
        accessories: ["coat", "handbag"],
      },
    },
  ],
};

export default map;
