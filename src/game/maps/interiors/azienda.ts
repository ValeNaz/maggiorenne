/** Logistica Brambilla S.r.l.: open space, ufficio del personale, scatoloni ovunque. */
import { C } from "../../gfx/palette";
import type { InteriorMap } from "../types";

const map: InteriorMap = {
  placeId: "azienda",
  floor: "carpet",
  wall: "corporate",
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
    "TTTTTTTDTTTTTTT",
  ],
  furniture: [
    { type: "whiteboard", x: 2, y: 1 },
    { type: "window", x: 5, y: 1 },
    { type: "poster", x: 7, y: 1, variant: "logo" },
    { type: "window", x: 10, y: 1 },
    { type: "clock", x: 13, y: 1 },
    { type: "officeChair", x: 1, y: 3 },
    { type: "deskComputer", x: 1, y: 4 },
    { type: "officeChair", x: 4, y: 3 },
    { type: "deskComputer", x: 4, y: 4 },
    { type: "printer", x: 7, y: 3 },
    { type: "cooler", x: 8, y: 3 },
    { type: "deskComputer", x: 10, y: 4, variant: "papers" },
    { type: "officeChair", x: 11, y: 5 },
    { type: "cabinet", x: 12, y: 3 },
    { type: "plant", x: 13, y: 3 },
    { type: "desk", x: 4, y: 6, variant: "papers" },
    { type: "boxes", x: 1, y: 7 },
    { type: "boxes", x: 2, y: 7, variant: "tall" },
    { type: "boxes", x: 1, y: 8, variant: "tall" },
    { type: "coatRack", x: 13, y: 8 },
  ],
  interactables: [
    {
      id: "azienda-hr",
      kind: "npc",
      x: 10,
      y: 3,
      reach: { x: 10, y: 5 },
      look: {
        skin: C.skinMid,
        hair: C.wood,
        hairStyle: "side",
        top: C.blueNavy,
        bottom: C.inkSoft,
        accent: C.terracotta,
        accessories: ["blazer", "tie"],
      },
    },
  ],
};

export default map;
