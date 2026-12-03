/** Casa: l'appartamento in condivisione. Letto, angolo cottura, divano davanti alla TV. */
import { C } from "../../gfx/palette";
import type { InteriorMap } from "../types";

const map: InteriorMap = {
  placeId: "casa",
  floor: "parquet",
  wall: "home",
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
    { type: "window", x: 1, y: 1 },
    { type: "poster", x: 4, y: 1, variant: "band" },
    { type: "clock", x: 7, y: 1 },
    { type: "window", x: 9, y: 1 },
    { type: "plant", x: 3, y: 3 },
    { type: "tv", x: 5, y: 3 },
    { type: "fridge", x: 8, y: 3 },
    { type: "kitchen", x: 9, y: 3 },
    { type: "rug", x: 4, y: 4, w: 3, variant: "top" },
    { type: "rug", x: 4, y: 5, w: 3, variant: "bottom" },
    { type: "sofa", x: 4, y: 6 },
    { type: "table", x: 9, y: 6 },
    { type: "coatRack", x: 7, y: 8 },
    { type: "plant", x: 11, y: 8 },
  ],
  interactables: [
    { id: "letto", kind: "object", x: 1, y: 3, furniture: "bed" },
    {
      id: "coinquilino",
      kind: "npc",
      x: 8,
      y: 5,
      look: {
        skin: C.skinDeep,
        hair: C.ink,
        hairStyle: "messy",
        top: C.ochre,
        bottom: C.stoneDark,
        shoes: C.paperLight,
        accent: C.teal,
        accessories: ["hoodie", "headphones"],
      },
    },
  ],
};

export default map;
