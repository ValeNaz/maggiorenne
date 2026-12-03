/**
 * Tavolozza della grafica. Base: carta, inchiostro, terracotta, ocra, salvia, ottanio, blu polvere,
 * mattone, pietra, legno scuro; le altre tinte sono luci/ombre delle stesse famiglie più poche
 * aggiunte (asfalto, vetro, acqua, verde persiane, rosso e verde della bandiera, incarnati).
 */
export const C = {
  paper: "#f4e9d8",
  paperLight: "#fbf5ea",
  paperDark: "#e4d3b9",
  ink: "#2b2a33",
  inkSoft: "#45414f",

  terracotta: "#c8553d",
  terracottaDark: "#a13f2c",
  terracottaLight: "#df7c5e",
  terracottaPale: "#eaa98e",

  ochre: "#e3a93c",
  ochreDark: "#c0872a",
  ochreLight: "#f0c672",
  ochrePale: "#f3dcae",

  sage: "#7a9e7e",
  sageDark: "#5f8467",
  sageLight: "#98b896",
  sageDeep: "#476a52",
  sageNight: "#35503f",

  teal: "#2f6f73",
  tealDark: "#23565a",
  tealLight: "#4f9397",

  blue: "#5d7fa3",
  blueDark: "#465f80",
  blueLight: "#89a6c4",
  blueNavy: "#34405a",

  brick: "#9c4a3c",
  brickDark: "#7a382e",

  stone: "#b9b1a3",
  stoneDark: "#968e81",
  stoneDeep: "#7a7368",
  stoneLight: "#d3ccbf",

  wood: "#6b4a3a",
  woodDark: "#4e3429",
  woodLight: "#8c6651",
  woodPale: "#b48a6a",

  asphalt: "#5f5d68",
  asphaltDark: "#4f4d58",
  asphaltLight: "#706e79",

  glass: "#47667f",
  glassDark: "#344d63",
  glassLight: "#a9c8dc",

  water: "#6aa6c2",
  waterDark: "#4c87a5",
  waterLight: "#b9def0",

  shutter: "#4c7a59",
  shutterDark: "#385d44",

  flagGreen: "#3d8a55",
  flagRed: "#c8413a",
  white: "#fffaf2",

  skinLight: "#f3cfae",
  skinMid: "#dfa883",
  skinTan: "#b97c56",
  skinDeep: "#7d5038",

  shadow: "rgba(43, 42, 51, 0.28)",
  shadowSoft: "rgba(43, 42, 51, 0.16)",
} as const;

export type ColorName = keyof typeof C;
