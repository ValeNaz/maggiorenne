/**
 * Terreno: la città e le stanze vengono "cotte" ciascuna in un'unica immagine (una sola texture,
 * nessuna cucitura tra caselle). Coordinate in pixel della grafica; una casella = ART_TILE.
 */
import { ART_TILE } from "../config";
import { PROPS } from "../maps/props";
import type { CityMap, FloorStyle, InteriorMap, WallStyle } from "../maps/types";
import { darken, lighten, mix } from "./color";
import { C } from "./palette";
import { hash2, Pix } from "./pix";

const T = ART_TILE;
const ROADISH = new Set(["#", "z"]);
const HARD = new Set(["=", "o"]);

const PAVE = "#d9cfbe";
const PAVE_LINE = "#c3b8a6";
const COBBLE = "#cdb99c";
const COBBLE_DARK = "#ad9a7e";
const COBBLE_LIGHT = "#ddcdb2";
const GRAVEL = "#d8c39c";

function charAt(rows: readonly string[], x: number, y: number): string {
  return rows[y]?.charAt(x) ?? "";
}

/** Lunghezza della striscia di strada che passa per (x, y) lungo un asse. */
function roadRun(rows: readonly string[], x: number, y: number, dx: number, dy: number): number {
  let n = 1;
  for (const s of [-1, 1]) {
    let i = 1;
    while (ROADISH.has(charAt(rows, x + dx * s * i, y + dy * s * i))) {
      n++;
      i++;
    }
  }
  return n;
}

function grass(p: Pix, x: number, y: number, tx: number, ty: number): void {
  p.rect(x, y, T, T, C.sage);
  p.speckle(x, y, T, T, C.sageDark, 0.1, 11).speckle(x, y, T, T, C.sageLight, 0.05, 12);
  const v = hash2(tx, ty, 1);
  if (v < 0.45) {
    // Ciuffo d'erba.
    const cx = x + 3 + Math.floor(hash2(tx, ty, 2) * 10);
    const cy = y + 4 + Math.floor(hash2(tx, ty, 3) * 9);
    p.px(cx, cy, C.sageDeep)
      .px(cx + 2, cy, C.sageDeep)
      .px(cx + 1, cy + 1, C.sageDeep)
      .px(cx + 1, cy - 1, C.sageLight);
  }
  if (v > 0.82) {
    // Fiorellini.
    const colors = [C.paperLight, C.ochreLight, C.terracottaPale];
    for (let i = 0; i < 3; i++) {
      const fx = x + 2 + Math.floor(hash2(tx + i, ty, 4) * 12);
      const fy = y + 2 + Math.floor(hash2(tx, ty + i, 5) * 12);
      p.px(fx, fy, colors[i % colors.length] ?? C.paperLight);
    }
  }
}

function pavement(p: Pix, x: number, y: number, tx: number, ty: number): void {
  p.rect(x, y, T, T, PAVE);
  p.speckle(x, y, T, T, lighten(PAVE, 0.3), 0.05, 21).speckle(x, y, T, T, PAVE_LINE, 0.04, 22);
  // Lastre 8×8 sfalsate.
  for (let j = 0; j < 2; j++) {
    p.hline(x, y + j * 8, T, PAVE_LINE);
    const off = (ty * 2 + j) % 2 === 0 ? 0 : 4;
    for (let i = off; i < T; i += 8) p.vline(x + i, y + j * 8, 8, PAVE_LINE);
  }
  if (hash2(tx, ty, 23) < 0.15) p.rect(x + 9, y + 9, 6, 6, darken(PAVE, 0.04));
}

function road(p: Pix, rows: readonly string[], x: number, y: number, tx: number, ty: number): void {
  p.rect(x, y, T, T, C.asphalt);
  p.speckle(x, y, T, T, C.asphaltLight, 0.08, 31).speckle(x, y, T, T, C.asphaltDark, 0.08, 32);
  const up = charAt(rows, tx, ty - 1);
  const down = charAt(rows, tx, ty + 1);
  const left = charAt(rows, tx - 1, ty);
  const right = charAt(rows, tx + 1, ty);
  // Mezzeria tratteggiata tra le due corsie.
  if (up === "#" && !ROADISH.has(down) && left === "#" && right === "#") {
    for (let i = (tx % 2) * 8; i < T; i += 16) p.hline(x + i + 2, y, 6, C.paperDark);
  }
  if (left === "#" && !ROADISH.has(right) && up === "#" && down === "#") {
    for (let i = (ty % 2) * 8; i < T; i += 16) p.vline(x, y + i + 2, 6, C.paperDark);
  }
}

function zebra(
  p: Pix,
  rows: readonly string[],
  x: number,
  y: number,
  tx: number,
  ty: number,
): void {
  p.rect(x, y, T, T, C.asphalt);
  p.speckle(x, y, T, T, C.asphaltLight, 0.08, 31);
  const horizontalRoad = roadRun(rows, tx, ty, 1, 0) >= roadRun(rows, tx, ty, 0, 1);
  const stripe = C.paperDark;
  if (horizontalRoad) {
    const from = charAt(rows, tx - 1, ty) === "z" ? 0 : 2;
    const to = charAt(rows, tx + 1, ty) === "z" ? T : T - 2;
    for (let j = 1; j < T; j += 4) p.rect(x + from, y + j, to - from, 2, stripe);
  } else {
    const from = charAt(rows, tx, ty - 1) === "z" ? 0 : 2;
    const to = charAt(rows, tx, ty + 1) === "z" ? T : T - 2;
    for (let i = 1; i < T; i += 4) p.rect(x + i, y + from, 2, to - from, stripe);
  }
}

function cobbles(p: Pix, x: number, y: number, tx: number, ty: number): void {
  p.rect(x, y, T, T, COBBLE_DARK);
  for (let j = 0; j < T; j += 4) {
    const off = ((ty * T + j) / 4) % 2 === 0 ? 0 : 2;
    for (let i = -off; i < T; i += 4) {
      const v = hash2(tx * T + i, ty * T + j, 41);
      const c = v < 0.18 ? COBBLE_LIGHT : v > 0.88 ? darken(COBBLE, 0.08) : COBBLE;
      const sx = Math.max(x, x + i);
      const w = Math.min(x + i + 3, x + T) - sx;
      if (w > 0) {
        p.rect(sx, y + j, w, 3, c);
        p.px(sx, y + j, lighten(c, 0.2));
      }
    }
  }
}

function gravel(
  p: Pix,
  rows: readonly string[],
  x: number,
  y: number,
  tx: number,
  ty: number,
): void {
  p.rect(x, y, T, T, GRAVEL);
  p.speckle(x, y, T, T, darken(GRAVEL, 0.15), 0.12, 51).speckle(x, y, T, T, C.paperLight, 0.05, 52);
  // Bordi irregolari verso il prato.
  const sides: [number, number, boolean][] = [
    [0, -1, charAt(rows, tx, ty - 1) === "."],
    [0, 1, charAt(rows, tx, ty + 1) === "."],
    [-1, 0, charAt(rows, tx - 1, ty) === "."],
    [1, 0, charAt(rows, tx + 1, ty) === "."],
  ];
  for (const [dx, dy, isGrass] of sides) {
    if (!isGrass) continue;
    for (let i = 0; i < T; i++) {
      const depth = hash2(tx * T + i, ty * T + dx + dy * 3, 53) < 0.5 ? 1 : 2;
      for (let d = 0; d < depth; d++) {
        if (dy === -1) p.px(x + i, y + d, C.sage);
        if (dy === 1) p.px(x + i, y + T - 1 - d, C.sage);
        if (dx === -1) p.px(x + d, y + i, C.sage);
        if (dx === 1) p.px(x + T - 1 - d, y + i, C.sage);
      }
    }
  }
}

/** Cordoli e bordi tra superfici diverse (secondo passaggio). */
function edges(
  p: Pix,
  rows: readonly string[],
  x: number,
  y: number,
  tx: number,
  ty: number,
): void {
  const ch = charAt(rows, tx, ty);
  const n = [
    { dx: 0, dy: -1, c: charAt(rows, tx, ty - 1) },
    { dx: 0, dy: 1, c: charAt(rows, tx, ty + 1) },
    { dx: -1, dy: 0, c: charAt(rows, tx - 1, ty) },
    { dx: 1, dy: 0, c: charAt(rows, tx + 1, ty) },
  ];
  for (const { dx, dy, c } of n) {
    if (!c) continue;
    const line = (offset: number, color: string) => {
      if (dy === -1) p.hline(x, y + offset, T, color);
      if (dy === 1) p.hline(x, y + T - 1 - offset, T, color);
      if (dx === -1) p.vline(x + offset, y, T, color);
      if (dx === 1) p.vline(x + T - 1 - offset, y, T, color);
    };
    if (HARD.has(ch) && ROADISH.has(c)) {
      // Cordolo del marciapiede.
      line(0, C.stoneDeep);
      line(1, C.stoneLight);
      line(2, C.stone);
    } else if (ROADISH.has(ch) && HARD.has(c)) {
      line(0, C.asphaltDark);
    } else if (HARD.has(ch) && c === ".") {
      line(0, C.stoneDark);
    } else if (ch === "." && HARD.has(c)) {
      line(0, C.sageDeep);
    } else if (ch === "o" && c === "=") {
      line(0, C.stone);
    }
  }
}

/** Anello decorativo di sampietrini attorno alla fontana della piazza. */
function fountainRing(p: Pix, city: CityMap): void {
  const f = city.props.find((pr) => pr.type === "fountain");
  if (!f) return;
  const def = PROPS.fountain;
  const cx = (f.x + def.w / 2) * T;
  const cy = (f.y + def.h / 2) * T;
  const r1 = def.w * T * 0.72;
  const r2 = r1 + 3;
  for (let y = Math.floor(cy - r2); y <= cy + r2; y++) {
    for (let x = Math.floor(cx - r2); x <= cx + r2; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (charAt(city.rows, Math.floor(x / T), Math.floor(y / T)) !== "o") continue;
      if (d >= r1 && d < r1 + 1) p.px(x, y, COBBLE_DARK);
      else if (d >= r1 + 1 && d < r2) p.px(x, y, (x + y) % 3 === 0 ? COBBLE : COBBLE_LIGHT);
      else if (d >= r2 && d < r2 + 1) p.px(x, y, COBBLE_DARK);
    }
  }
}

/** Immagine del terreno della città. */
export function paintCityGround(city: CityMap): Pix {
  const p = new Pix(city.width * T, city.height * T);
  city.rows.forEach((row, ty) => {
    for (let tx = 0; tx < row.length; tx++) {
      const x = tx * T;
      const y = ty * T;
      switch (row.charAt(tx)) {
        case "=":
          pavement(p, x, y, tx, ty);
          break;
        case "#":
          road(p, city.rows, x, y, tx, ty);
          break;
        case "z":
          zebra(p, city.rows, x, y, tx, ty);
          break;
        case "o":
          cobbles(p, x, y, tx, ty);
          break;
        case ":":
          gravel(p, city.rows, x, y, tx, ty);
          break;
        default:
          grass(p, x, y, tx, ty);
      }
    }
  });
  city.rows.forEach((row, ty) => {
    for (let tx = 0; tx < row.length; tx++) edges(p, city.rows, tx * T, ty * T, tx, ty);
  });
  fountainRing(p, city);
  return p;
}

/* ---------------------------------------------------------------------------------------------- */
/* Interni                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

interface WallLook {
  upper: string;
  lower: string;
  trim: string;
  pattern: "stripes" | "band" | "dots" | "plain" | "panels";
}

const WALLS: Record<WallStyle, WallLook> = {
  institutional: { upper: "#efe0c2", lower: C.sageDark, trim: C.stoneLight, pattern: "stripes" },
  clinic: { upper: "#dcebe6", lower: "#eef5f2", trim: C.teal, pattern: "band" },
  office: { upper: C.paper, lower: C.stone, trim: C.stoneDark, pattern: "plain" },
  shop: { upper: C.ochrePale, lower: C.woodLight, trim: C.woodDark, pattern: "panels" },
  corporate: { upper: "#e3e2de", lower: C.blueDark, trim: C.blue, pattern: "plain" },
  home: { upper: "#f0d9c4", lower: C.woodLight, trim: C.wood, pattern: "dots" },
};

function wallTop(
  p: Pix,
  rows: readonly string[],
  x: number,
  y: number,
  tx: number,
  ty: number,
): void {
  const top = "#3d3744";
  p.rect(x, y, T, T, top);
  p.speckle(x, y, T, T, "#463f4e", 0.1, 61);
  const below = charAt(rows, tx, ty + 1);
  const right = charAt(rows, tx + 1, ty);
  const left = charAt(rows, tx - 1, ty);
  const above = charAt(rows, tx, ty - 1);
  if (below === "." || below === "W" || below === "D")
    p.hline(x, y + T - 2, T, "#5a5163").hline(x, y + T - 1, T, "#6b6174");
  if (right === ".") p.vline(x + T - 2, y, T, "#5a5163").vline(x + T - 1, y, T, "#6b6174");
  if (left === ".") p.vline(x, y, T, "#6b6174").vline(x + 1, y, T, "#5a5163");
  if (above === "." || above === "D") p.hline(x, y, T, "#6b6174").hline(x, y + 1, T, "#5a5163");
}

function wallFace(
  p: Pix,
  rows: readonly string[],
  look: WallLook,
  x: number,
  y: number,
  tx: number,
  ty: number,
): void {
  const isUpper = charAt(rows, tx, ty - 1) !== "W";
  const isLower = charAt(rows, tx, ty + 1) !== "W";
  p.rect(x, y, T, T, look.upper);
  switch (look.pattern) {
    case "stripes":
      for (let i = 0; i < T; i += 4) p.vline(x + i, y, T, darken(look.upper, 0.04));
      break;
    case "dots":
      for (let j = 2; j < T; j += 6) {
        for (let i = j % 12 === 2 ? 1 : 4; i < T; i += 6) p.px(x + i, y + j, C.terracottaPale);
      }
      break;
    case "panels":
      if (isUpper) p.hline(x, y + 6, T, darken(look.upper, 0.08));
      break;
    default:
      p.speckle(x, y, T, T, darken(look.upper, 0.04), 0.05, 62);
  }
  if (isUpper) {
    p.hline(x, y, T, "rgba(43,42,51,0.45)").hline(x, y + 1, T, "rgba(43,42,51,0.2)");
    p.hline(x, y + 3, T, look.trim);
  }
  if (isLower) {
    // Zoccolatura e battiscopa.
    const h = 10;
    p.rect(x, y + T - h, T, h, look.lower);
    if (look.pattern === "band") {
      for (let i = 0; i < T; i += 4) p.vline(x + i, y + T - h, h, darken(look.lower, 0.06));
      p.hline(x, y + T - h - 3, T, look.trim).hline(x, y + T - h - 2, T, look.trim);
    }
    if (look.pattern === "panels") {
      for (let i = 1; i < T; i += 8)
        p.box(x + i, y + T - h + 2, 6, h - 4, darken(look.lower, 0.15));
    }
    p.hline(x, y + T - h, T, lighten(look.lower, 0.25));
    p.rect(x, y + T - 2, T, 2, darken(look.lower, 0.35));
  }
}

function floor(p: Pix, style: FloorStyle, x: number, y: number, tx: number, ty: number): void {
  switch (style) {
    case "marble": {
      for (let j = 0; j < T; j += 8) {
        for (let i = 0; i < T; i += 8) {
          const dark = ((tx * T + i) / 8 + (ty * T + j) / 8) % 2 === 0;
          p.rect(x + i, y + j, 8, 8, dark ? "#cfc5b4" : "#efe7d8");
        }
      }
      p.speckle(x, y, T, T, "#bdb2a0", 0.03, 71);
      break;
    }
    case "linoleum": {
      p.rect(x, y, T, T, "#cfe0da");
      p.speckle(x, y, T, T, "#bfd3cc", 0.08, 72).speckle(x, y, T, T, "#e3eeea", 0.05, 73);
      p.hline(x, y, T, "#bccfc8").vline(x, y, T, "#bccfc8");
      break;
    }
    case "wood": {
      for (let j = 0; j < T; j += 4) {
        const row = (ty * T + j) / 4;
        const base = row % 2 === 0 ? C.woodPale : mix(C.woodPale, C.woodLight, 0.4);
        p.rect(x, y + j, T, 4, base).hline(x, y + j + 3, T, darken(C.woodPale, 0.2));
        const seam = (row * 7) % 16;
        p.vline(x + seam, y + j, 3, darken(C.woodPale, 0.25));
      }
      break;
    }
    case "terracotta": {
      p.rect(x, y, T, T, "#b8694d");
      for (let j = 0; j < T; j += 8) {
        for (let i = 0; i < T; i += 8) {
          const v = hash2(tx * 2 + i, ty * 2 + j, 74);
          p.rect(x + i, y + j, 7, 7, v < 0.3 ? "#d98d6c" : v > 0.85 ? "#c97b5b" : "#d4835f");
          p.px(x + i, y + j, "#e6a083");
        }
      }
      break;
    }
    case "carpet": {
      p.rect(x, y, T, T, "#8194a7");
      p.speckle(x, y, T, T, "#74879a", 0.18, 76).speckle(x, y, T, T, "#90a2b4", 0.08, 77);
      break;
    }
    case "parquet": {
      for (let j = 0; j < T; j += 8) {
        for (let i = 0; i < T; i += 8) {
          const vertical = ((tx * T + i) / 8 + (ty * T + j) / 8) % 2 === 0;
          const a = "#c99a68";
          const b = "#b8875a";
          if (vertical) {
            p.rect(x + i, y + j, 4, 8, a).rect(x + i + 4, y + j, 4, 8, b);
            p.vline(x + i + 3, y + j, 8, darken(a, 0.15));
          } else {
            p.rect(x + i, y + j, 8, 4, b).rect(x + i, y + j + 4, 8, 4, a);
            p.hline(x + i, y + j + 3, 8, darken(a, 0.15));
          }
        }
      }
      break;
    }
  }
}

function doorTile(p: Pix, style: FloorStyle, x: number, y: number, tx: number, ty: number): void {
  floor(p, style, x, y, tx, ty);
  p.rect(x, y + 10, T, 6, "#3d3744");
  p.rect(x + 1, y + 1, T - 2, 10, C.brick).box(x + 1, y + 1, T - 2, 10, C.brickDark);
  for (let i = 3; i < T - 3; i += 2) p.vline(x + i, y + 3, 6, darken(C.brick, 0.12));
  p.rect(x, y, 2, T, C.woodDark).rect(x + T - 2, y, 2, T, C.woodDark);
  p.hline(x + 2, y + 12, T - 4, C.ochrePale).hline(x + 2, y + 13, T - 4, C.paperLight);
}

/** Immagine della stanza: pavimento, pareti, porta d'uscita. */
export function paintRoom(map: InteriorMap): Pix {
  const width = Math.max(...map.rows.map((r) => r.length));
  const p = new Pix(width * T, map.rows.length * T);
  const wall = WALLS[map.wall];
  map.rows.forEach((row, ty) => {
    for (let tx = 0; tx < row.length; tx++) {
      const x = tx * T;
      const y = ty * T;
      const ch = row.charAt(tx);
      if (ch === "T") wallTop(p, map.rows, x, y, tx, ty);
      else if (ch === "W") wallFace(p, map.rows, wall, x, y, tx, ty);
      else if (ch === "D") doorTile(p, map.floor, x, y, tx, ty);
      else floor(p, map.floor, x, y, tx, ty);
    }
  });
  // Ombre morbide del muro sul pavimento.
  map.rows.forEach((row, ty) => {
    for (let tx = 0; tx < row.length; tx++) {
      if (row.charAt(tx) !== ".") continue;
      const x = tx * T;
      const y = ty * T;
      const up = charAt(map.rows, tx, ty - 1);
      if (up === "W" || up === "T")
        p.rect(x, y, T, 3, "rgba(43,42,51,0.22)").hline(x, y + 3, T, "rgba(43,42,51,0.1)");
      if (charAt(map.rows, tx - 1, ty) === "T") p.rect(x, y, 2, T, "rgba(43,42,51,0.18)");
      if (charAt(map.rows, tx + 1, ty) === "T") p.rect(x + T - 2, y, 2, T, "rgba(43,42,51,0.12)");
    }
  });
  return p;
}
