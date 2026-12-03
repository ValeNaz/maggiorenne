/** CAF / Patronato: scrivanie sommerse di pratiche, scaffali di raccoglitori. */
import { C } from "../../gfx/palette";
import type { InteriorMap } from "../types";

const map: InteriorMap = {
  placeId: "caf",
  floor: "wood",
  wall: "office",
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
    { type: "poster", x: 3, y: 1, variant: "730" },
    { type: "window", x: 5, y: 1 },
    { type: "poster", x: 8, y: 1, variant: "isee" },
    { type: "clock", x: 9, y: 1 },
    { type: "bookcase", x: 1, y: 3 },
    { type: "printer", x: 3, y: 3 },
    { type: "cabinet", x: 8, y: 3 },
    { type: "bookcase", x: 10, y: 3 },
    { type: "deskComputer", x: 5, y: 4, variant: "papers" },
    { type: "officeChair", x: 6, y: 5 },
    { type: "officeChair", x: 1, y: 5 },
    { type: "desk", x: 1, y: 6, variant: "papers" },
    { type: "officeChair", x: 10, y: 5 },
    { type: "desk", x: 9, y: 6, variant: "papers" },
    { type: "coatRack", x: 1, y: 8 },
    { type: "plant", x: 11, y: 8 },
  ],
  interactables: [
    {
      id: "caf-operatore",
      kind: "npc",
      x: 5,
      y: 3,
      reach: { x: 5, y: 5 },
      look: {
        skin: C.skinLight,
        hair: C.brick,
        hairStyle: "ponytail",
        top: C.sage,
        bottom: C.blueDark,
        accent: C.ink,
        accessories: ["headset"],
      },
    },
  ],
};

export default map;
