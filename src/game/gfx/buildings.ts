/**
 * Facciate degli edifici della città, viste di fronte dall'alto (3/4): tetto, intonaco, finestre
 * con persiane, porta, insegna e dettagli (torre civica, tenda, insegna "T", croce…).
 * Tutto è guidato da `BuildingLook`: un nuovo luogo può riusare lo stesso pittore.
 */
import { ART_TILE } from "../config";
import type { Rect } from "../logic/geometry";
import type { CityBuilding } from "../maps/types";
import { darken, lighten } from "./color";
import { textWidth } from "./font";
import { C } from "./palette";
import { hash2, Pix } from "./pix";

export interface BuildingArt {
  /** Facciata completa. */
  pix: Pix;
  /** Solo i vetri, da accendere di sera. */
  glow: Pix;
  /** Pixel della grafica sopra l'ingombro (torre civica). */
  extraTop: number;
  /** Punto (pixel della grafica, relativo alla tela) dove piantare la bandiera, se c'è. */
  flagAt: { x: number; y: number } | null;
  /** Insegna sopra la porta (pixel della grafica, relativo alla tela), se c'è. */
  signRect: Rect | null;
}

const TOWER_TOP = 24;

interface Ctx {
  p: Pix;
  glow: Pix;
  b: CityBuilding;
  W: number;
  H: number;
  /** Y della base dell'edificio nella tela (sotto la torre). */
  oy: number;
  roofH: number;
  has: (f: NonNullable<CityBuilding["look"]["features"]>[number]) => boolean;
  /** Aree da non coprire con le finestre (insegna, porta, saracinesca). */
  reserved: Rect[];
}

function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/* ---------------------------------------------------------------------------------------------- */
/* Tetti                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

function tiledRoof(ctx: Ctx): void {
  const { p, W, oy, roofH, b } = ctx;
  const base = C.terracotta;
  p.rect(0, oy, W, roofH, base);
  // File di coppi: scanalature verticali sfalsate e ombra sotto ogni fila.
  let row = 0;
  for (let y = oy + 4; y < oy + roofH - 3; y += 4, row++) {
    for (let x = (row % 2) * 2; x < W; x += 4) {
      const v = hash2(b.x * 31 + x, y, 7);
      const tile = v < 0.12 ? C.terracottaLight : v > 0.93 ? C.brick : base;
      p.rect(x, y, 3, 3, tile);
      p.px(x, y, C.terracottaLight);
      p.vline(x + 3, y, 3, C.terracottaDark);
    }
    p.hline(0, y + 3, W, C.terracottaDark);
  }
  // Colmo e grondaia.
  p.rect(0, oy, W, 3, C.terracottaDark).hline(0, oy, W, C.terracottaLight);
  for (let x = 1; x < W; x += 5) p.px(x, oy + 1, C.brick);
  p.rect(0, oy + roofH - 3, W, 2, C.terracottaDark).hline(0, oy + roofH - 1, W, C.brickDark);
  p.vline(0, oy, roofH, C.terracottaDark).vline(W - 1, oy, roofH, C.terracottaDark);
}

function flatRoof(ctx: Ctx): void {
  const { p, W, oy, roofH, b } = ctx;
  p.rect(0, oy, W, roofH, C.stone);
  p.speckle(1, oy + 3, W - 2, roofH - 7, C.stoneDark, 0.18, b.x + 3);
  p.speckle(1, oy + 3, W - 2, roofH - 7, C.stoneLight, 0.08, b.x + 5);
  p.rect(0, oy, W, 2, C.stoneLight).hline(0, oy + 2, W, C.stoneDark);
  p.vline(0, oy, roofH, C.stoneDark).vline(W - 1, oy, roofH, C.stoneDark);
  // Cornicione.
  p.rect(0, oy + roofH - 4, W, 3, C.stoneLight).hline(0, oy + roofH - 1, W, C.stoneDeep);
  // Macchina dell'aria condizionata e sfiato.
  const ax = W - 14;
  p.panel(ax, oy + 3, 9, 5, C.paperDark, C.stoneDeep).hline(ax + 2, oy + 5, 5, C.stoneDeep);
  p.panel(6, oy + 4, 3, 3, C.stoneDeep, C.stoneDeep).px(7, oy + 3, C.inkSoft);
}

/* ---------------------------------------------------------------------------------------------- */
/* Muri                                                                                           */
/* ---------------------------------------------------------------------------------------------- */

function walls(ctx: Ctx): void {
  const { p, W, H, oy, roofH, b } = ctx;
  const wall = b.look.wall;
  const top = oy + roofH;
  const h = H - roofH;
  p.rect(1, top, W - 2, h, wall);
  p.speckle(1, top, W - 2, h - 4, darken(wall, 0.07), 0.05, b.x * 13 + b.y);
  p.speckle(1, top, W - 2, h - 4, lighten(wall, 0.18), 0.04, b.x * 7 + 3);
  if (ctx.has("cladding")) {
    for (let x = 2; x < W - 2; x += 3) p.vline(x, top + 2, h - 6, darken(wall, 0.1));
  }
  // Ombra della gronda, spigoli, zoccolo in pietra.
  p.hline(1, top, W - 2, darken(wall, 0.35)).hline(1, top + 1, W - 2, darken(wall, 0.15));
  p.vline(1, top, h, darken(wall, 0.12)).vline(W - 2, top, h, darken(wall, 0.18));
  p.rect(1, oy + H - 4, W - 2, 4, C.stone).hline(1, oy + H - 4, W - 2, C.stoneLight);
  p.hline(1, oy + H - 1, W - 2, C.stoneDeep);
  for (let x = 4; x < W - 2; x += 6) p.vline(x, oy + H - 3, 2, C.stoneDark);
}

/* ---------------------------------------------------------------------------------------------- */
/* Finestre                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

function glass(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const { p, glow } = ctx;
  p.rect(x, y, w, h, C.glass);
  p.rect(x, y + h - Math.ceil(h / 3), w, Math.ceil(h / 3), C.glassDark);
  for (let i = 0; i < Math.min(w, h); i++) {
    if (x + 1 + i < x + w && y + h - 2 - i >= y) p.px(x + 1 + i, y + h - 2 - i, C.glassLight);
  }
  p.px(x + w - 2, y + 1, C.glassLight);
  glow.rect(x, y, w, h, C.ochreLight);
  glow.hline(x, y + h - 1, w, C.ochre);
}

function shutterWindow(ctx: Ctx, cx: number, y: number, tall = false): void {
  const { p, b } = ctx;
  const h = tall ? 13 : 10;
  const x = cx - 4;
  const shutter = b.look.shutterColor ?? C.shutter;
  const frame = C.paperLight;
  if (b.look.windows === "shutters") {
    for (const sx of [x - 3, x + 8]) {
      p.rect(sx, y, 3, h, shutter);
      for (let yy = y + 1; yy < y + h; yy += 2) p.hline(sx, yy, 3, darken(shutter, 0.25));
      p.vline(sx === x - 3 ? sx : sx + 2, y, h, darken(shutter, 0.35));
    }
  }
  p.box(x, y, 8, h, frame);
  glass(ctx, x + 1, y + 1, 6, h - 2);
  p.vline(x + 4, y + 1, h - 2, frame);
  if (!tall) p.hline(x + 1, y + 4, 6, frame);
  // Davanzale.
  p.hline(x - 1, y + h, 10, C.stoneLight).hline(x - 1, y + h + 1, 10, darken(b.look.wall, 0.25));
  if (ctx.has("flowers") && !tall && hash2(cx, y, b.x) < 0.75) {
    p.rect(x, y + h - 2, 8, 2, C.terracottaDark);
    for (let i = 0; i < 8; i++) {
      const v = hash2(cx + i, y, 3);
      p.px(x + i, y + h - 3, v < 0.45 ? C.flagRed : v < 0.6 ? C.terracottaPale : C.sageDark);
    }
  }
}

function ribbonWindows(ctx: Ctx, y: number, from: number, to: number): void {
  const { p } = ctx;
  const w = to - from;
  if (w < 6) return;
  p.rect(from - 1, y - 1, w + 2, 10, C.stoneDeep);
  glass(ctx, from, y, w, 8);
  for (let x = from + 7; x < to - 2; x += 8) p.vline(x, y, 8, C.stoneDeep);
  p.hline(from - 1, y + 9, w + 2, C.stoneLight);
}

function shopWindow(ctx: Ctx, x: number, w: number, y: number): void {
  const { p, b } = ctx;
  const frame = b.look.doorColor ?? C.woodDark;
  p.rect(x, y, w, 13, frame);
  glass(ctx, x + 1, y + 1, w - 2, 11);
  // Merce in vetrina.
  for (let i = 0; i < w - 4; i += 3) {
    const v = hash2(b.x + i, y, 11);
    const color =
      v < 0.3 ? C.ochre : v < 0.55 ? C.terracottaLight : v < 0.8 ? C.paperLight : C.sage;
    p.rect(x + 2 + i, y + 8 + (v < 0.5 ? 0 : 1), 2, v < 0.5 ? 3 : 2, color);
  }
  if (ctx.has("posters")) {
    const posters = ["730", "ISEE"];
    let px = x + 2;
    for (const text of posters) {
      const tw = textWidth(text, "small") + 2;
      if (px + tw > x + w - 2) break;
      p.panel(px, y + 2, tw, 7, C.paperLight, C.stone).text(
        text,
        px + 1,
        y + 3,
        C.terracottaDark,
        "small",
      );
      px += tw + 2;
    }
  }
  p.hline(x - 1, y + 13, w + 2, C.stoneLight);
}

function awning(ctx: Ctx, x: number, w: number, y: number): void {
  const { p, b } = ctx;
  const [a, c] = b.look.awning ?? [C.terracotta, C.paperLight];
  for (let i = 0; i < w; i++) {
    const color = Math.floor(i / 3) % 2 === 0 ? a : c;
    p.vline(x + i, y, 5, color);
    if (i % 2 === 0) p.px(x + i, y + 5, color);
  }
  p.hline(x, y, w, darken(a, 0.25));
  p.hline(x, y + 6, w, "rgba(43,42,51,0.25)");
}

/* ---------------------------------------------------------------------------------------------- */
/* Porta e insegna                                                                                */
/* ---------------------------------------------------------------------------------------------- */

function door(ctx: Ctx): Rect {
  const { p, b, oy, H } = ctx;
  const col = b.door * ART_TILE;
  const bottom = oy + H - 1;
  const color = b.look.doorColor ?? C.wood;
  if (b.look.door === "arch") {
    const x = col + 1;
    const y = bottom - 19;
    p.rect(x - 1, y - 2, 16, 21, C.stoneLight).hline(x, y - 3, 14, C.stoneLight);
    p.rect(x + 1, y + 1, 12, 17, color);
    p.hline(x + 2, y, 10, color).hline(x + 3, y - 1, 8, color);
    p.vline(x + 7, y, 18, darken(color, 0.3));
    for (const dx of [2, 9])
      p.box(x + dx, y + 4, 3, 5, lighten(color, 0.15)).box(
        x + dx,
        y + 11,
        3,
        5,
        lighten(color, 0.15),
      );
    p.px(x + 6, y + 10, C.ochre).px(x + 8, y + 10, C.ochre);
    p.px(x + 7, y - 2, C.stoneDark).rect(x + 6, y - 3, 3, 1, C.stone);
    p.rect(x - 2, bottom, 18, 1, C.stoneDark);
    return { x: x - 2, y: y - 4, w: 18, h: 24 };
  }
  const x = col + 3;
  const y = bottom - 16;
  p.rect(x - 1, y - 1, 12, 17, C.stoneLight);
  if (b.look.door === "glass") {
    p.rect(x, y, 10, 16, color);
    glass(ctx, x + 1, y + 1, 8, 14);
    p.vline(x + 5, y + 1, 14, color);
    p.vline(x + 3, y + 7, 3, C.paperLight).vline(x + 7, y + 7, 3, C.paperLight);
  } else {
    p.rect(x, y, 10, 16, color);
    p.box(x + 1, y + 2, 8, 5, lighten(color, 0.15)).box(x + 1, y + 9, 8, 5, lighten(color, 0.15));
    p.vline(x + 9, y, 16, darken(color, 0.25)).px(x + 7, y + 8, C.ochre);
    // Lunetta sopra la porta.
    p.rect(x + 2, y - 4, 6, 3, C.stoneLight);
    glass(ctx, x + 3, y - 3, 4, 2);
  }
  p.rect(x - 2, bottom, 14, 1, C.stoneDark);
  return { x: x - 3, y: y - 5, w: 16, h: 22 };
}

function sign(ctx: Ctx, doorRect: Rect): Rect | null {
  const { p, b } = ctx;
  if (!b.sign) return null;
  const tw = textWidth(b.sign, "big");
  const w = tw + 6;
  const h = 11;
  const cx = b.door * ART_TILE + ART_TILE / 2;
  let x = Math.round(cx - w / 2);
  x = Math.max(2, Math.min(ctx.W - w - 2, x));
  const y = doorRect.y - h - (ctx.has("awning") ? 1 : 2);
  const bg = b.look.signBg ?? C.paperLight;
  const fg = b.look.signFg ?? C.ink;
  p.rect(x + 1, y + h, w, 1, "rgba(43,42,51,0.3)");
  p.panel(x, y, w, h, bg, darken(bg, 0.35));
  p.hline(x + 1, y + 1, w - 2, lighten(bg, 0.25));
  p.text(b.sign, x + 3, y + 2, fg, "big");
  return { x: x - 1, y: y - 1, w: w + 2, h: h + 2 };
}

/* ---------------------------------------------------------------------------------------------- */
/* Dettagli                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

function clockTower(ctx: Ctx): { x: number; y: number } {
  const { p, W, oy } = ctx;
  const w = 22;
  const x = Math.round(W / 2 - w / 2);
  const bottom = oy + 14;
  // Corpo della torretta.
  p.rect(x, 6, w, bottom - 6, C.ochre).vline(x + w - 1, 6, bottom - 6, C.ochreDark);
  p.vline(x, 6, bottom - 6, lighten(C.ochre, 0.2)).hline(x, bottom - 1, w, C.ochreDark);
  p.rect(x - 1, 12, w + 2, 2, C.stoneLight).hline(x - 1, 14, w + 2, C.stoneDark);
  // Tettuccio.
  p.rect(x - 2, 3, w + 4, 3, C.terracotta).hline(x - 2, 5, w + 4, C.terracottaDark);
  p.rect(x + 1, 1, w - 2, 2, C.terracotta).hline(x + 1, 1, w - 2, C.terracottaLight);
  // Orologio.
  const cx = x + w / 2;
  p.ellipse(cx, 21, 5, 5, C.stoneDeep).ellipse(cx, 21, 4, 4, C.paperLight);
  p.vline(cx, 18, 4, C.ink).hline(cx, 21, 3, C.ink).px(cx, 17, C.stoneDark);
  // Asta della bandiera piantata sul tetto accanto alla torretta (sopra la torretta uscirebbe
  // dalla mappa, che inizia poco sopra il Comune).
  return { x: x + w + 5, y: oy + 9 };
}

function balcony(ctx: Ctx, cx: number, y: number): void {
  const { p } = ctx;
  const w = 22;
  const x = cx - w / 2;
  p.rect(x, y, w, 2, C.stoneLight).hline(x, y + 2, w, C.stoneDark);
  p.hline(x, y - 5, w, C.stoneLight);
  for (let i = 0; i < w; i += 3) p.vline(x + i, y - 4, 4, C.stone);
  p.vline(x, y - 5, 6, C.stoneDark).vline(x + w - 1, y - 5, 6, C.stoneDark);
  p.hline(x + 1, y + 3, w - 2, "rgba(43,42,51,0.25)");
}

function columns(ctx: Ctx, doorRect: Rect): void {
  const { p, oy, H } = ctx;
  const top = doorRect.y - 2;
  for (const x of [doorRect.x - 4, doorRect.x + doorRect.w + 1]) {
    p.rect(x, top, 3, oy + H - 1 - top, C.stoneLight).vline(
      x + 2,
      top,
      oy + H - 1 - top,
      C.stoneDark,
    );
    p.rect(x - 1, top - 1, 5, 2, C.stoneLight).hline(x - 1, top + 1, 5, C.stoneDark);
  }
}

function tabacchiSign(ctx: Ctx, doorRect: Rect): void {
  const { p } = ctx;
  const x = doorRect.x + doorRect.w + 2;
  const y = doorRect.y - 2;
  p.hline(x - 2, y + 2, 3, C.ink);
  p.panel(x, y, 9, 11, C.blueNavy, C.ink);
  p.hline(x + 1, y + 1, 7, lighten(C.blueNavy, 0.25));
  p.text("T", x + 2, y + 2, C.paperLight, "big");
}

function healthCross(ctx: Ctx, x: number, y: number): void {
  const { p } = ctx;
  p.panel(x, y, 11, 11, C.paperLight, C.stoneDark);
  p.rect(x + 4, y + 2, 3, 7, C.teal).rect(x + 2, y + 4, 7, 3, C.teal);
}

function loadingBay(ctx: Ctx): Rect {
  const { p, b, oy, H } = ctx;
  const from = (b.door + 2) * ART_TILE + 2;
  const to = Math.min(ctx.W - 6, from + 3 * ART_TILE);
  const y = oy + H - 25;
  const w = to - from;
  p.rect(from - 2, y - 2, w + 4, 26, C.stoneDeep);
  for (let yy = y; yy < oy + H - 1; yy += 2) {
    p.hline(from, yy, w, C.stone).hline(from, yy + 1, w, C.stoneDark);
  }
  p.rect(from + w / 2 - 3, oy + H - 6, 6, 2, C.inkSoft);
  for (let i = 0; i < w + 4; i++) {
    p.px(from - 2 + i, oy + H - 1, Math.floor(i / 2) % 2 === 0 ? C.ochre : C.ink);
  }
  return { x: from - 3, y: y - 3, w: w + 6, h: 28 };
}

function laundry(ctx: Ctx, y: number, from: number, to: number): void {
  const { p, b } = ctx;
  p.hline(from, y, to - from, C.stoneDeep);
  const colors = [C.paperLight, C.blueLight, C.terracottaPale, C.ochreLight, C.sageLight];
  for (let x = from + 2; x < to - 3; x += 5) {
    const v = hash2(x, y, b.x);
    if (v < 0.25) continue;
    const color = colors[Math.floor(v * colors.length)] ?? C.paperLight;
    p.rect(x, y + 1, 3, v > 0.6 ? 4 : 3, color).px(x, y + 1, darken(color, 0.2));
  }
}

/* ---------------------------------------------------------------------------------------------- */

function windowColumns(b: CityBuilding): number[] {
  const cols: number[] = [];
  for (let c = 1; c < b.w - 1; c++) if ((c - b.door) % 2 === 0) cols.push(c);
  if (cols.length < 2 && b.w >= 4) return [1, b.w - 2];
  return cols;
}

/** Disegna la facciata di un edificio. */
export function paintBuilding(b: CityBuilding): BuildingArt {
  const has: Ctx["has"] = (f) => b.look.features?.includes(f) ?? false;
  const extraTop = has("clockTower") ? TOWER_TOP : 0;
  const W = b.w * ART_TILE;
  const H = b.h * ART_TILE;
  const p = new Pix(W, H + extraTop);
  const glowPix = new Pix(W, H + extraTop);
  const roofH = b.look.roof === "flat" ? 14 : b.h >= 6 ? 34 : 28;
  const ctx: Ctx = { p, glow: glowPix, b, W, H, oy: extraTop, roofH, has, reserved: [] };

  walls(ctx);
  if (b.look.roof === "flat") flatRoof(ctx);
  else tiledRoof(ctx);
  const flagAt = has("clockTower") ? clockTower(ctx) : null;

  const doorRect = door(ctx);
  ctx.reserved.push(doorRect);
  if (has("columns")) {
    columns(ctx, doorRect);
    ctx.reserved.push({
      x: doorRect.x - 6,
      y: doorRect.y - 3,
      w: doorRect.w + 12,
      h: doorRect.h + 3,
    });
  }
  if (has("loadingBay")) ctx.reserved.push(loadingBay(ctx));

  const oy = ctx.oy;
  const doorTop = doorRect.y + 4;
  const groundY = oy + H - 17;
  const wallTop = oy + roofH + 3;

  // Vetrine con tenda al piano terra.
  const shopRuns: { x: number; w: number }[] = [];
  if (has("shopWindow")) {
    const left = { x: 4, w: b.door * ART_TILE - 4 };
    const right = { x: (b.door + 1) * ART_TILE + 2, w: W - (b.door + 1) * ART_TILE - 6 };
    for (const run of [left, right]) if (run.w >= 10) shopRuns.push(run);
  }
  const awningY = groundY - 8;
  const signRect = sign(
    ctx,
    has("awning") && shopRuns.length > 0
      ? { ...doorRect, y: Math.min(doorRect.y, awningY) }
      : doorRect,
  );
  if (signRect) ctx.reserved.push(signRect);
  for (const run of shopRuns) {
    shopWindow(ctx, run.x, run.w, groundY - 1);
    if (has("awning")) awning(ctx, run.x - 1, run.w + 2, awningY);
    ctx.reserved.push({ x: run.x - 2, y: awningY - 1, w: run.w + 4, h: 24 });
  }

  // Piani superiori e piano terra.
  const cols = windowColumns(b);
  const floors: number[] = [];
  for (let y = doorTop - 16; y >= wallTop; y -= 15) floors.push(y);
  const allFloors = [groundY, ...floors];
  // Balcone sopra la porta: al primo piano libero (l'insegna può occupare il primo).
  const doorCx = b.door * ART_TILE + ART_TILE / 2;
  const balconyY = has("balcony")
    ? floors.find(
        (fy) => !ctx.reserved.some((r) => overlaps(r, { x: doorCx - 11, y: fy - 3, w: 22, h: 16 })),
      )
    : undefined;
  allFloors.forEach((y, floorIndex) => {
    if (b.look.windows === "ribbon" && floorIndex > 0) {
      // Fascia vetrata continua, interrotta da insegna e croce.
      let start = 4;
      const end = W - 4;
      const blockers = ctx.reserved.filter((r) => overlaps(r, { x: 0, y, w: W, h: 9 }));
      blockers.sort((a, c) => a.x - c.x);
      for (const r of blockers) {
        ribbonWindows(ctx, y, start, Math.min(end, r.x - 2));
        start = Math.max(start, r.x + r.w + 2);
      }
      ribbonWindows(ctx, y, start, end);
      return;
    }
    for (const col of cols) {
      const cx = col * ART_TILE + ART_TILE / 2;
      const rect = { x: cx - 8, y: y - 1, w: 16, h: 13 };
      if (ctx.reserved.some((r) => overlaps(r, rect))) continue;
      const isBalcony =
        balconyY !== undefined && floorIndex > 0 && y === balconyY && col === b.door;
      if (isBalcony) continue;
      if (floorIndex === 0 && b.look.windows === "ribbon") {
        ribbonWindows(ctx, y + 1, cx - 6, cx + 6);
        continue;
      }
      shutterWindow(ctx, cx, y);
    }
  });

  if (balconyY !== undefined) {
    shutterWindow(ctx, doorCx, balconyY - 2, true);
    balcony(ctx, doorCx, balconyY + 10);
  }
  if (has("tabacchi")) tabacchiSign(ctx, doorRect);
  if (has("cross")) {
    const x = b.door * ART_TILE + ART_TILE + 6;
    healthCross(ctx, Math.min(W - 14, x), (floors[0] ?? groundY) - 1);
  }
  if (has("laundry") && floors[1] !== undefined && cols.length >= 2) {
    const first = cols[0] ?? 1;
    const last = cols[cols.length - 1] ?? b.w - 2;
    laundry(ctx, floors[1] + 2, first * ART_TILE + 12, last * ART_TILE + 4);
  }

  return { pix: p, glow: glowPix, extraTop, flagAt, signRect };
}

/** Bandiera italiana con asta: due fotogrammi (sventola), 14×20 ciascuno. */
export function paintFlag(frame: 0 | 1): Pix {
  const p = new Pix(14, 20);
  p.vline(1, 0, 20, C.stoneDeep).px(1, 0, C.ochre).px(1, 1, C.ochreDark);
  const bands = [C.flagGreen, C.white, C.flagRed];
  for (let i = 0; i < 12; i++) {
    const color = bands[Math.floor(i / 4)] ?? C.white;
    const wave = frame === 0 ? (i >= 4 && i < 8 ? 1 : 0) : i >= 8 ? 1 : i < 4 ? 0 : 0;
    p.vline(2 + i, 2 + wave, 7, color);
    p.px(2 + i, 8 + wave, darken(color, 0.2));
  }
  return p;
}
