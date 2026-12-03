/**
 * Borgo Timbro: la città all'aperto (40×32 caselle). Formato documentato in ./types.ts.
 *
 * Pianta: in alto CAF, Comune e ASL affacciati su via Roma; al centro i giardini, la piazza con
 * la fontana davanti al Comune e, a est, tabaccheria e bar; in basso, oltre via Garibaldi, casa,
 * palazzine e l'azienda.
 */
import { C } from "../gfx/palette";
import type { CityMap } from "./types";

const ROWS = [
  "........................................", // 0
  "........................................", // 1
  "..=======.....===========.....=======...", // 2
  "..=======.....===========.....=======...", // 3
  "..=======.....===========.....=======...", // 4
  "..=======.....===========.....=======...", // 5
  "..=======.....===========.....=======...", // 6
  "..=======.....===========.....=======...", // 7
  "========================================", // 8  marciapiede di via Roma
  "##################zzz###################", // 9  via Roma
  "##################zzz###################", // 10
  "==========##ooooooooooooooo##===========", // 11
  "....::....##ooooooooooooooo##===========", // 12 giardini | piazza | botteghe
  "....::....##ooooooooooooooo##===========", // 13
  "....::....##ooooooooooooooo##===========", // 14
  "::::::::::zzooooooooooooooo##===========", // 15
  "::::::::::zzooooooooooooooo##===========", // 16
  "....::....##ooooooooooooooo##===========", // 17
  "....::....##ooooooooooooooozz===========", // 18
  "....::....##ooooooooooooooozz===========", // 19
  "==========##ooooooooooooooo##===========", // 20
  "####zz############zzz#########zz########", // 21 via Garibaldi
  "####zz############zzz#########zz########", // 22
  "========================================", // 23
  ".=======.....============....==========.", // 24
  ".=======.....============....==========.", // 25
  ".=======.....============....==========.", // 26
  ".=======.....============....==========.", // 27
  ".=======.....============....==========.", // 28
  ".=======.....============....==========.", // 29
  "========================================", // 30
  "........................................", // 31
];

export const cityMap: CityMap = {
  width: 40,
  height: 32,
  rows: ROWS,
  spawn: { x: 4, y: 30 },
  buildings: [
    {
      placeId: "caf",
      sign: "CAF",
      x: 2,
      y: 2,
      w: 7,
      h: 6,
      door: 3,
      look: {
        wall: C.ochrePale,
        roof: "tiles",
        windows: "shutters",
        door: "glass",
        doorColor: C.blue,
        signBg: C.blue,
        signFg: C.paperLight,
        features: ["shopWindow", "posters", "flowers"],
      },
    },
    {
      placeId: "comune",
      sign: "COMUNE",
      x: 14,
      y: 2,
      w: 11,
      h: 6,
      door: 5,
      look: {
        wall: C.ochreLight,
        roof: "tiles",
        windows: "shutters",
        door: "arch",
        doorColor: C.woodDark,
        signBg: C.stoneLight,
        signFg: C.ink,
        features: ["clockTower", "balcony", "columns"],
      },
    },
    {
      placeId: "asl",
      sign: "ASL",
      x: 30,
      y: 2,
      w: 7,
      h: 6,
      door: 3,
      look: {
        wall: C.paperLight,
        roof: "flat",
        windows: "ribbon",
        door: "glass",
        doorColor: C.teal,
        signBg: C.teal,
        signFg: C.paperLight,
        features: ["cross"],
      },
    },
    {
      placeId: "tabaccheria",
      sign: "TABACCHI",
      x: 29,
      y: 12,
      w: 6,
      h: 5,
      door: 2,
      look: {
        wall: C.terracottaPale,
        roof: "tiles",
        windows: "shutters",
        door: "glass",
        doorColor: C.blueNavy,
        signBg: C.blueNavy,
        signFg: C.paperLight,
        awning: [C.teal, C.paperLight],
        features: ["shopWindow", "awning", "tabacchi"],
      },
    },
    {
      sign: "BAR",
      x: 35,
      y: 12,
      w: 5,
      h: 5,
      door: 2,
      look: {
        wall: C.ochrePale,
        roof: "tiles",
        windows: "shutters",
        door: "glass",
        doorColor: C.shutterDark,
        signBg: C.shutterDark,
        signFg: C.ochreLight,
        shutterColor: C.shutter,
        awning: [C.terracotta, C.paperLight],
        features: ["shopWindow", "awning", "flowers"],
      },
    },
    {
      placeId: "casa",
      sign: "CASA",
      x: 1,
      y: 24,
      w: 7,
      h: 6,
      door: 3,
      look: {
        wall: C.sageLight,
        roof: "tiles",
        windows: "shutters",
        door: "wood",
        doorColor: C.wood,
        shutterColor: C.shutterDark,
        signBg: C.paperLight,
        signFg: C.ink,
        features: ["flowers", "laundry"],
      },
    },
    {
      x: 13,
      y: 25,
      w: 6,
      h: 5,
      door: 2,
      look: {
        wall: C.terracottaLight,
        roof: "tiles",
        windows: "shutters",
        door: "wood",
        doorColor: C.woodDark,
        features: ["flowers"],
      },
    },
    {
      x: 19,
      y: 24,
      w: 6,
      h: 6,
      door: 3,
      look: {
        wall: C.ochreLight,
        roof: "tiles",
        windows: "shutters",
        door: "wood",
        doorColor: C.brick,
        shutterColor: C.shutter,
        features: ["laundry"],
      },
    },
    {
      placeId: "azienda",
      sign: "BRAMBILLA",
      x: 29,
      y: 24,
      w: 10,
      h: 6,
      door: 2,
      look: {
        wall: C.stoneLight,
        roof: "flat",
        windows: "ribbon",
        door: "glass",
        doorColor: C.blueDark,
        signBg: C.blueDark,
        signFg: C.ochreLight,
        features: ["cladding", "loadingBay"],
      },
    },
  ],
  props: [
    // Fascia nord, dietro e tra gli edifici.
    { type: "tree", x: 1, y: 1 },
    { type: "pine", x: 11, y: 1 },
    { type: "tree", x: 27, y: 1 },
    { type: "tree", x: 38, y: 1 },
    { type: "tree", x: 10, y: 4 },
    { type: "cypress", x: 13, y: 7 },
    { type: "cypress", x: 25, y: 7 },
    { type: "bench", x: 10, y: 7 },
    { type: "tree", x: 28, y: 4 },
    { type: "bench", x: 27, y: 7 },
    { type: "tree", x: 38, y: 4 },
    { type: "bin", x: 37, y: 7 },
    // Lampioni di via Roma e un'auto parcheggiata.
    { type: "lamp", x: 3, y: 8 },
    { type: "lamp", x: 12, y: 8 },
    { type: "lamp", x: 26, y: 8 },
    { type: "lamp", x: 37, y: 8 },
    { type: "car", x: 6, y: 9, variant: 0 },
    // Giardini.
    { type: "pine", x: 1, y: 12 },
    { type: "tree", x: 8, y: 12 },
    { type: "lamp", x: 6, y: 12 },
    { type: "bench", x: 1, y: 14 },
    { type: "bench", x: 6, y: 14 },
    { type: "planter", x: 2, y: 17 },
    { type: "planter", x: 7, y: 17 },
    { type: "tree", x: 1, y: 19 },
    { type: "tree", x: 8, y: 19 },
    // Piazza.
    { type: "fountain", x: 18, y: 14 },
    { type: "pottedTree", x: 13, y: 12 },
    { type: "pottedTree", x: 25, y: 12 },
    { type: "pottedTree", x: 13, y: 19 },
    { type: "pottedTree", x: 25, y: 19 },
    { type: "lamp", x: 16, y: 12 },
    { type: "lamp", x: 22, y: 12 },
    { type: "lamp", x: 16, y: 19 },
    { type: "lamp", x: 22, y: 19 },
    { type: "bench", x: 15, y: 15 },
    { type: "bench", x: 22, y: 15 },
    // Botteghe: dehors del bar, vespa, lampione.
    { type: "cafeTable", x: 36, y: 18 },
    { type: "cafeTable", x: 38, y: 18 },
    { type: "scooter", x: 29, y: 19, variant: 0 },
    { type: "lamp", x: 34, y: 17 },
    { type: "bin", x: 39, y: 20 },
    // Via Garibaldi e fascia sud.
    { type: "car", x: 33, y: 22, variant: 1 },
    { type: "lamp", x: 9, y: 23 },
    { type: "lamp", x: 26, y: 23 },
    { type: "tree", x: 10, y: 26 },
    { type: "cypress", x: 12, y: 28 },
    { type: "tree", x: 26, y: 25 },
    { type: "bench", x: 25, y: 28 },
    { type: "planter", x: 28, y: 29 },
    { type: "scooter", x: 9, y: 29, variant: 1 },
    { type: "lamp", x: 11, y: 30 },
    { type: "lamp", x: 27, y: 30 },
    // Bordo sud.
    { type: "cypress", x: 1, y: 31 },
    { type: "tree", x: 8, y: 31 },
    { type: "pine", x: 18, y: 31 },
    { type: "tree", x: 23, y: 31 },
    { type: "cypress", x: 30, y: 31 },
    { type: "tree", x: 36, y: 31 },
  ],
};
