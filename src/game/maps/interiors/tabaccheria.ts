/** Tabaccheria: banco, scaffale dei tabacchi, giornali e la cabina delle fototessere. */
import { C } from "../../gfx/palette";
import type { InteriorMap } from "../types";

const map: InteriorMap = {
  placeId: "tabaccheria",
  floor: "terracotta",
  wall: "shop",
  rows: [
    "TTTTTTTTTTT",
    "TWWWWWWWWWT",
    "TWWWWWWWWWT",
    "T.........T",
    "T.........T",
    "T.........T",
    "T.........T",
    "T.........T",
    "TTTTTDTTTTT",
  ],
  furniture: [
    { type: "tobaccoShelf", x: 1, y: 3, w: 6 },
    { type: "poster", x: 7, y: 1, variant: "lotto" },
    { type: "shopCounter", x: 1, y: 5, w: 6 },
    { type: "magazineRack", x: 7, y: 4 },
    { type: "plant", x: 9, y: 7 },
    { type: "boxes", x: 1, y: 7 },
  ],
  interactables: [
    {
      id: "tabaccaio",
      kind: "npc",
      x: 3,
      y: 4,
      reach: { x: 3, y: 6 },
      look: {
        skin: C.skinMid,
        hair: C.woodDark,
        hairStyle: "bald",
        top: C.blueLight,
        bottom: C.inkSoft,
        accent: C.wood,
        accessories: ["beard", "apron"],
      },
    },
    { id: "cabina-foto", kind: "object", x: 8, y: 3, furniture: "photoBooth" },
  ],
};

export default map;
