/**
 * Arredi degli interni. Ogni pittore disegna un ingombro di w×h caselle più `top` pixel sopra
 * (FURNITURE in maps/furniture.ts); l'angolo dell'ingombro è in (0, top) nella tela.
 * Gli arredi da parete disegnano a partire dall'alto della loro casella.
 */
import { ART_TILE } from "../config";
import { FURNITURE, furnitureSize } from "../maps/furniture";
import type { FurnitureType } from "../maps/types";
import { darken, lighten } from "./color";
import { textWidth } from "./font";
import { C } from "./palette";
import { hash2, Pix } from "./pix";
import type { SpriteArt } from "./props";

const T = ART_TILE;
const SHADOW = "rgba(43,42,51,0.22)";

interface Canvas {
  p: Pix;
  W: number;
  /** Y dell'angolo superiore dell'ingombro. */
  top: number;
  /** Y del bordo inferiore dell'ingombro. */
  bottom: number;
}

function canvas(type: FurnitureType, w?: number, extra = { w: 0, h: 0 }): Canvas {
  const size = furnitureSize(type, w);
  const top = FURNITURE[type].top;
  const W = size.w * T + extra.w;
  const H = size.h * T + top + extra.h;
  return { p: new Pix(W, H), W, top, bottom: top + size.h * T };
}

function done(c: Canvas, ox = 0): SpriteArt {
  return { pix: c.p, ox, oy: c.top };
}

function floorShadow(c: Canvas, x: number, w: number): void {
  c.p.rect(x, c.bottom - 2, w, 2, SHADOW);
}

function paperPile(p: Pix, x: number, y: number, height: number, seed: number): void {
  for (let i = 0; i < height; i++) {
    const dx = hash2(seed, i, 3) < 0.5 ? 0 : 1;
    p.rect(x + dx, y - i * 2, 7, 2, i % 2 === 0 ? C.paperLight : C.paper);
    p.hline(x + dx, y - i * 2 + 1, 7, C.paperDark);
  }
  // Graffetta sul foglio in cima.
  p.px(x + 5, y - height * 2 + 2, C.stoneDeep);
}

/* ---------------------------------------------------------------------------------------------- */

function counter(w: number): SpriteArt {
  const c = canvas("counter", w);
  const { p, W, top } = c;
  floorShadow(c, 0, W);
  p.rect(0, top - 6, W, 7, C.paperLight)
    .hline(0, top - 6, W, C.white)
    .hline(0, top, W, C.stone);
  p.rect(0, top + 1, W, 13, C.teal).hline(0, top + 1, W, C.tealLight);
  for (let x = 8; x < W; x += 16) p.vline(x, top + 3, 9, C.tealDark);
  p.rect(0, top + 14, W, 2, C.tealDark);
  for (let x = 4; x < W - 8; x += 22)
    paperPile(p, x, top - 3, 1 + Math.floor(hash2(x, w, 1) * 2), x);
  return done(c);
}

function glassCounter(w: number, variant?: string): SpriteArt {
  const c = canvas("glassCounter", w);
  const { p, W, top } = c;
  const windows = (variant ?? "")
    .split(",")
    .filter(Boolean)
    .map((s) => ({ col: Number.parseInt(s, 10), closed: s.endsWith("c") }));
  floorShadow(c, 0, W);
  // Bancone in legno.
  p.rect(0, top - 2, W, 5, C.woodPale).hline(0, top - 2, W, lighten(C.woodPale, 0.3));
  p.rect(0, top + 3, W, 11, C.wood).hline(0, top + 3, W, C.woodDark);
  for (let x = 2; x < W - 4; x += 8) p.box(x, top + 5, 6, 7, C.woodLight);
  p.rect(0, top + 14, W, 2, C.woodDark);
  // Vetro con montanti.
  const gTop = 1;
  const gBottom = top - 2;
  p.rect(0, gTop, W, gBottom - gTop, "rgba(169, 200, 220, 0.38)");
  for (let x = 2; x < W; x += 9)
    p.px(x, gTop + 3, "rgba(255,255,255,0.7)").px(x + 1, gTop + 2, "rgba(255,255,255,0.7)");
  p.rect(0, gTop - 1, W, 2, C.stoneDeep);
  for (let x = 0; x <= W; x += T) p.rect(Math.min(x, W - 2), gTop, 2, gBottom - gTop, C.stoneDeep);
  windows.forEach((win, i) => {
    const cx = win.col * T + T / 2;
    // Fessura per i documenti e foro per parlare.
    p.rect(cx - 5, gBottom - 3, 10, 3, C.inkSoft).hline(cx - 5, gBottom - 3, 10, C.ink);
    p.ellipse(cx, gTop + 8, 2, 2, "rgba(43,42,51,0.35)");
    // Numero dello sportello.
    p.panel(cx - 4, gTop - 1, 9, 7, C.ink, C.ink).text(
      String(i + 1),
      cx - 1,
      gTop,
      C.ochreLight,
      "small",
    );
    if (win.closed) {
      const tw = textWidth("CHIUSO", "small");
      p.panel(cx - tw / 2 - 2, gTop + 9, tw + 4, 8, C.paperLight, C.flagRed);
      p.text("CHIUSO", cx - tw / 2, gTop + 10, C.flagRed, "small");
    }
  });
  return done(c);
}

function shopCounter(w: number): SpriteArt {
  const c = canvas("shopCounter", w);
  const { p, W, top } = c;
  floorShadow(c, 0, W);
  p.rect(0, top - 2, W, 5, C.woodPale).hline(0, top - 2, W, lighten(C.woodPale, 0.3));
  p.rect(0, top + 3, W, 11, C.woodDark);
  // Vetrinetta con caramelle e accendini.
  p.rect(3, top + 5, W - 6, 7, C.glassDark);
  for (let x = 4; x < W - 4; x += 2) {
    const v = hash2(x, w, 9);
    p.px(
      x,
      top + 10,
      v < 0.3 ? C.flagRed : v < 0.6 ? C.ochreLight : v < 0.8 ? C.blueLight : C.sageLight,
    );
    if (v > 0.5) p.px(x, top + 9, v > 0.8 ? C.paperLight : C.terracottaLight);
  }
  p.hline(3, top + 5, W - 6, C.glassLight);
  p.rect(0, top + 14, W, 2, C.ink);
  // Registratore di cassa, gratta e vinci, giornali.
  p.panel(W - 14, top - 9, 10, 8, C.inkSoft, C.ink).rect(W - 12, top - 8, 6, 2, C.glassLight);
  p.rect(W - 12, top - 4, 6, 2, C.stone).rect(W - 11, top - 11, 3, 2, C.paperLight);
  for (let i = 0; i < 4; i++)
    p.rect(4 + i * 4, top - 6, 3, 5, [C.ochre, C.teal, C.terracotta, C.blueLight][i] ?? C.ochre);
  p.panel(3, top - 7, 17, 2, C.stoneDeep, C.stoneDeep);
  p.rect(22, top - 4, 9, 3, C.paperLight)
    .hline(22, top - 3, 9, C.stone)
    .hline(23, top - 4, 6, C.ink);
  return done(c);
}

function desk(withComputer: boolean, variant?: string): SpriteArt {
  const c = canvas(withComputer ? "deskComputer" : "desk");
  const { p, W, top } = c;
  floorShadow(c, 1, W - 2);
  p.rect(0, top + 2, W, 9, C.woodLight).hline(0, top + 2, W, lighten(C.woodLight, 0.3));
  p.rect(0, top + 11, W, 4, C.wood)
    .hline(2, top + 13, 10, C.woodDark)
    .hline(W - 12, top + 13, 10, C.woodDark);
  p.rect(1, top + 15, 2, 1, C.woodDark).rect(W - 3, top + 15, 2, 1, C.woodDark);
  if (withComputer) {
    p.panel(W / 2 - 7, top - 10, 14, 10, C.ink, C.ink).rect(W / 2 - 6, top - 9, 12, 7, C.blue);
    p.hline(W / 2 - 6, top - 9, 12, C.blueLight).px(W / 2 + 3, top - 7, C.glassLight);
    p.rect(W / 2 - 1, top - 1, 2, 3, C.inkSoft)
      .rect(W / 2 - 6, top + 5, 12, 2, C.stoneLight)
      .hline(W / 2 - 6, top + 6, 12, C.stone);
    p.rect(W / 2 + 8, top + 5, 2, 3, C.stoneLight);
  }
  if (variant === "papers" || !withComputer) {
    paperPile(p, 2, top + 6, 3 + Math.floor(hash2(W, top, 4) * 3), 1);
    paperPile(p, withComputer ? W - 9 : 11, top + 6, 2 + Math.floor(hash2(W, top, 5) * 4), 2);
    if (!withComputer) {
      paperPile(p, 21, top + 6, 2, 3);
      p.rect(W - 6, top + 3, 3, 3, C.paperLight)
        .px(W - 3, top + 4, C.paperLight)
        .px(W - 5, top + 3, C.woodDark);
    }
  } else {
    p.rect(3, top + 4, 6, 4, C.paperLight).hline(4, top + 5, 4, C.stone);
    p.rect(W - 6, top + 3, 3, 3, C.terracottaLight).px(W - 3, top + 4, C.terracottaLight);
  }
  return done(c);
}

function officeChair(): SpriteArt {
  const c = canvas("officeChair");
  const { p, top } = c;
  floorShadow(c, 3, 10);
  p.rect(4, top - 4, 8, 9, C.blueNavy).hline(4, top - 4, 8, lighten(C.blueNavy, 0.25));
  p.rect(3, top + 5, 10, 4, C.blueDark).hline(3, top + 5, 10, C.blue);
  p.vline(8, top + 9, 4, C.ink)
    .hline(4, top + 13, 9, C.ink)
    .px(4, top + 14, C.inkSoft)
    .px(12, top + 14, C.inkSoft);
  return done(c);
}

function waitingChairs(w: number, variant?: string): SpriteArt {
  const c = canvas("waitingChairs", w);
  const { p, W, top } = c;
  floorShadow(c, 0, W);
  p.rect(0, top + 9, W, 2, C.stoneDeep);
  const seat = C.blue;
  for (let i = 0; i < w; i++) {
    const x = i * T + 2;
    if (variant === "back") {
      p.rect(x, top + 2, 12, 3, darken(seat, 0.15));
      p.rect(x, top - 4, 12, 7, seat)
        .hline(x, top - 4, 12, C.blueLight)
        .vline(x + 11, top - 4, 7, darken(seat, 0.2));
    } else {
      p.rect(x, top - 4, 12, 7, darken(seat, 0.1)).hline(x, top - 4, 12, seat);
      p.rect(x, top + 3, 12, 5, seat).hline(x, top + 3, 12, C.blueLight);
    }
    p.vline(x + 1, top + 11, 4, C.ink).vline(x + 10, top + 11, 4, C.ink);
  }
  return done(c);
}

function rope(w: number): SpriteArt {
  const c = canvas("rope", w);
  const { p, W, top } = c;
  const posts: number[] = [];
  for (let x = 2; x <= W - 2; x += T) posts.push(x);
  if ((posts[posts.length - 1] ?? 0) < W - 3) posts.push(W - 3);
  for (let i = 0; i < posts.length - 1; i++) {
    const a = posts[i] ?? 0;
    const b = posts[i + 1] ?? 0;
    for (let x = a; x <= b; x++) {
      const t = (x - a) / Math.max(1, b - a);
      const sag = Math.round(Math.sin(t * Math.PI) * 3);
      p.px(x, top + 5 + sag, C.flagRed).px(x, top + 6 + sag, C.brick);
    }
  }
  for (const x of posts) {
    p.rect(x - 1, top + 13, 3, 1, SHADOW);
    p.rect(x - 1, top + 11, 3, 2, C.inkSoft)
      .vline(x, top + 2, 10, C.stoneLight)
      .px(x, top + 1, C.ochre)
      .px(x, top + 2, C.ochreLight);
  }
  return done(c);
}

function ticketMachine(): SpriteArt {
  const c = canvas("ticketMachine");
  const { p, top } = c;
  floorShadow(c, 3, 10);
  p.panel(3, top - 9, 10, 23, C.teal, C.tealDark).vline(4, top - 8, 21, C.tealLight);
  p.rect(5, top - 7, 6, 5, C.glassDark).text("A", 7, top - 7, C.ochreLight, "small");
  p.ellipse(8, top + 1, 1, 1, C.flagRed).px(7, top, lighten(C.flagRed, 0.4));
  p.rect(5, top + 4, 6, 1, C.ink)
    .rect(6, top + 5, 4, 3, C.paperLight)
    .hline(7, top + 6, 2, C.stone);
  p.rect(2, top + 14, 12, 2, C.tealDark);
  return done(c);
}

function cabinet(): SpriteArt {
  const c = canvas("cabinet");
  const { p, top } = c;
  floorShadow(c, 1, 14);
  p.panel(1, top - 9, 14, 25, C.stone, C.stoneDeep).vline(2, top - 8, 23, C.stoneLight);
  for (let i = 0; i < 3; i++) {
    const y = top - 7 + i * 8;
    p.box(3, y, 10, 7, C.stoneDark)
      .rect(6, y + 2, 4, 1, C.stoneDeep)
      .px(6, y + 4, C.paperLight);
  }
  if (hash2(top, 1, 2) < 0.9) paperPile(p, 4, top - 11, 2, 4);
  return done(c);
}

function bookcase(): SpriteArt {
  const c = canvas("bookcase");
  const { p, W, top } = c;
  floorShadow(c, 0, W);
  p.panel(0, top - 16, W, 32, C.wood, C.woodDark).rect(2, top - 14, W - 4, 28, C.woodDark);
  const colors = [C.blue, C.ochre, C.terracotta, C.sageDark, C.paperLight, C.teal, C.brick];
  for (let shelf = 0; shelf < 3; shelf++) {
    const y = top - 14 + shelf * 9;
    let x = 3;
    while (x < W - 4) {
      const v = hash2(x, shelf, top);
      const bw = v < 0.6 ? 3 : 2;
      const color = colors[Math.floor(v * colors.length)] ?? C.blue;
      const h = 7 - (v > 0.8 ? 1 : 0);
      p.rect(x, y + 8 - h, bw, h, color).px(x, y + 9 - h, lighten(color, 0.3));
      if (bw === 3) p.px(x + 1, y + 4, C.paperLight);
      x += bw + (v > 0.92 ? 3 : 0);
    }
    p.rect(1, y + 8, W - 2, 1, C.woodLight);
  }
  return done(c);
}

function plant(): SpriteArt {
  const c = canvas("plant");
  const { p, top } = c;
  floorShadow(c, 4, 8);
  const leaves: [number, number, number, number][] = [
    [8, top - 6, 0, 1],
    [4, top - 3, -1, 1],
    [12, top - 3, 1, 1],
    [6, top - 9, -1, 0],
    [10, top - 9, 1, 0],
    [3, top + 1, -1, 0],
    [13, top + 1, 1, 0],
    [8, top - 2, 0, 0],
  ];
  for (const [x, y, dx] of leaves) {
    p.ellipse(x, y, 2, 3, C.sageDark)
      .px(x + dx, y - 2, C.sage)
      .px(x, y - 1, C.sageLight);
  }
  p.rect(4, top + 6, 8, 8, C.terracotta)
    .rect(3, top + 5, 10, 2, C.terracottaLight)
    .vline(11, top + 7, 7, C.terracottaDark);
  p.outline(C.inkSoft);
  return done(c);
}

function cooler(): SpriteArt {
  const c = canvas("cooler");
  const { p, top } = c;
  floorShadow(c, 4, 8);
  p.rect(5, top - 12, 6, 8, C.waterLight)
    .box(5, top - 12, 6, 8, C.water)
    .rect(6, top - 10, 2, 5, C.white);
  p.panel(4, top - 4, 8, 18, C.paperLight, C.stone)
    .rect(6, top + 1, 4, 2, C.blue)
    .px(6, top + 1, C.flagRed);
  p.rect(12, top - 1, 2, 4, C.paperLight).hline(12, top - 1, 2, C.stone);
  return done(c);
}

function flags(): SpriteArt {
  const c = canvas("flags");
  const { p, top } = c;
  floorShadow(c, 3, 10);
  for (const x of [4, 11]) p.vline(x, top - 21, 33, C.ochreDark).px(x, top - 22, C.ochre);
  // Tricolore (a sinistra) e bandiera europea (a destra), drappeggiate.
  p.rect(5, top - 19, 2, 13, C.flagGreen)
    .rect(7, top - 19, 2, 11, C.white)
    .rect(9, top - 19, 1, 9, C.flagRed);
  p.rect(12, top - 19, 4, 12, C.blue).vline(15, top - 19, 10, C.blueDark);
  for (const [x, y] of [
    [13, top - 17],
    [14, top - 14],
    [13, top - 11],
    [14, top - 16],
  ] as const)
    p.px(x, y, C.ochreLight);
  p.rect(2, top + 11, 12, 3, C.stoneDeep).hline(2, top + 11, 12, C.stone);
  return done(c);
}

function bed(): SpriteArt {
  const c = canvas("bed");
  const { p, W, top } = c;
  floorShadow(c, 1, W - 2);
  p.rect(1, top - 4, W - 2, 8, C.wood)
    .hline(1, top - 4, W - 2, C.woodLight)
    .rect(1, top + 4, W - 2, 26, C.woodDark);
  p.rect(3, top + 2, W - 6, 26, C.paperLight);
  p.rect(5, top + 3, 10, 6, C.white).box(5, top + 3, 10, 6, C.paperDark);
  p.rect(17, top + 3, 10, 6, C.white).box(17, top + 3, 10, 6, C.paperDark);
  p.rect(3, top + 11, W - 6, 17, C.terracotta).hline(3, top + 11, W - 6, C.terracottaPale);
  p.hline(3, top + 12, W - 6, C.terracottaLight);
  for (let x = 6; x < W - 6; x += 6) p.vline(x, top + 14, 12, C.terracottaDark);
  p.rect(1, top + 28, W - 2, 3, C.wood).hline(1, top + 28, W - 2, C.woodLight);
  return done(c);
}

function table(): SpriteArt {
  const c = canvas("table");
  const { p, W, top } = c;
  floorShadow(c, 2, W - 4);
  // Sedie dietro e davanti.
  p.rect(6, top - 6, 7, 6, C.sageDark).rect(19, top - 6, 7, 6, C.sageDark);
  p.rect(2, top, W - 4, 10, C.woodLight)
    .hline(2, top, W - 4, lighten(C.woodLight, 0.35))
    .hline(2, top + 9, W - 4, C.wood);
  p.vline(3, top + 10, 5, C.woodDark).vline(W - 4, top + 10, 5, C.woodDark);
  p.ellipse(11, top + 4, 3, 2, C.paperLight)
    .px(10, top + 3, C.flagRed)
    .px(12, top + 3, C.ochre)
    .px(11, top + 4, C.sage);
  p.rect(20, top + 3, 3, 3, C.teal).px(23, top + 4, C.teal);
  return done(c);
}

function sofa(): SpriteArt {
  const c = canvas("sofa");
  const { p, W, top } = c;
  floorShadow(c, 1, W - 2);
  const base = C.teal;
  p.rect(0, top - 3, W, 18, darken(base, 0.15));
  p.rect(2, top - 4, W - 4, 13, base).hline(2, top - 4, W - 4, C.tealLight);
  for (let x = 16; x < W - 4; x += 16) p.vline(x, top - 3, 11, darken(base, 0.25));
  p.rect(0, top - 1, 4, 14, darken(base, 0.1)).rect(W - 4, top - 1, 4, 14, darken(base, 0.1));
  p.hline(0, top - 1, 4, C.tealLight).hline(W - 4, top - 1, 4, C.tealLight);
  p.rect(6, top - 6, 7, 4, C.ochre).hline(6, top - 6, 7, C.ochreLight);
  return done(c);
}

function tv(): SpriteArt {
  const c = canvas("tv");
  const { p, W, top } = c;
  floorShadow(c, 1, W - 2);
  p.rect(1, top + 3, W - 2, 12, C.wood).hline(1, top + 3, W - 2, C.woodLight);
  p.box(3, top + 6, 12, 7, C.woodDark).box(17, top + 6, 12, 7, C.woodDark);
  p.panel(4, top - 10, 24, 14, C.ink, C.ink).rect(5, top - 9, 22, 11, C.blueNavy);
  p.hline(6, top - 8, 6, C.blueLight).px(24, top, C.flagRed);
  p.rect(14, top + 2, 4, 1, C.ink);
  p.panel(19, top + 7, 8, 3, C.ink, C.ink).px(25, top + 8, C.flagGreen);
  return done(c);
}

function rug(w: number, variant?: string): SpriteArt {
  const c = canvas("rug", w);
  const { p, W, top } = c;
  const H = T;
  const topEdge = variant !== "bottom";
  const bottomEdge = variant !== "top";
  p.rect(
    1,
    top + (topEdge ? 1 : 0),
    W - 2,
    H - (topEdge ? 1 : 0) - (bottomEdge ? 1 : 0),
    C.terracottaDark,
  );
  p.rect(
    3,
    top + (topEdge ? 3 : 0),
    W - 6,
    H - (topEdge ? 3 : 0) - (bottomEdge ? 3 : 0),
    C.terracotta,
  );
  for (let x = 6; x < W - 6; x += 6) {
    for (let y = top + (topEdge ? 6 : 2); y < top + H - (bottomEdge ? 6 : 2); y += 6) {
      p.px(x, y, C.ochreLight).px(x + 1, y + 1, C.ochre);
    }
  }
  p.vline(1, top, H, C.ochre).vline(W - 2, top, H, C.ochre);
  if (topEdge) p.hline(1, top + 1, W - 2, C.ochre);
  if (bottomEdge) p.hline(1, top + H - 2, W - 2, C.ochre);
  return done(c);
}

function kitchen(): SpriteArt {
  const c = canvas("kitchen");
  const { p, W, top } = c;
  // Piastrelle del paraschizzi.
  p.rect(0, top - 12, W, 12, C.paperLight);
  for (let x = 0; x < W; x += 4) p.vline(x, top - 12, 12, C.blueLight);
  for (let y = top - 12; y < top; y += 4) p.hline(0, y, W, C.blueLight);
  p.rect(30, top - 11, 3, 5, C.terracotta)
    .rect(35, top - 10, 3, 4, C.ochre)
    .rect(40, top - 11, 2, 5, C.sage);
  // Piano di lavoro, lavello, fornelli, ante.
  p.rect(0, top, W, 4, C.stoneLight).hline(0, top + 3, W, C.stoneDark);
  p.rect(4, top, 12, 3, C.stoneDark)
    .rect(5, top, 10, 2, C.stone)
    .vline(10, top - 4, 4, C.stoneDeep)
    .px(11, top - 4, C.stoneDeep);
  p.rect(18, top, 12, 3, C.ink)
    .ellipse(21, top + 1, 1, 0, C.stoneDeep)
    .ellipse(27, top + 1, 1, 0, C.stoneDeep);
  p.rect(0, top + 4, W, 12, C.sage);
  for (let x = 1; x < W - 1; x += 12)
    p.box(x, top + 5, 11, 10, C.sageDark).rect(x + 5, top + 8, 1, 3, C.paperLight);
  p.rect(0, top + 14, W, 2, C.sageDeep);
  return done(c);
}

function fridge(): SpriteArt {
  const c = canvas("fridge");
  const { p, top } = c;
  floorShadow(c, 1, 14);
  p.panel(1, top - 12, 14, 28, C.paperLight, C.stoneDark).hline(2, top - 3, 12, C.stoneDark);
  p.vline(12, top - 10, 5, C.stoneDeep).vline(12, top, 6, C.stoneDeep);
  p.px(4, top - 9, C.flagRed)
    .px(7, top - 8, C.ochre)
    .rect(4, top + 1, 5, 6, C.paper)
    .hline(5, top + 3, 3, C.blue)
    .px(6, top + 1, C.flagRed);
  return done(c);
}

function photoBooth(): SpriteArt {
  const c = canvas("photoBooth");
  const { p, W, top } = c;
  floorShadow(c, 0, W);
  const body = C.ochre;
  p.panel(0, top - 8, W, 40, body, C.ochreDark).vline(1, top - 7, 38, C.ochreLight);
  // Insegna.
  p.panel(2, top - 14, W - 4, 8, C.blueNavy, C.ink);
  p.textCentered("FOTO", W / 2, top - 13, C.paperLight, "small");
  // Tenda.
  p.rect(14, top - 4, 16, 34, C.terracotta);
  for (let x = 15; x < 30; x += 3)
    p.vline(x, top - 4, 34, C.terracottaDark).vline(x + 1, top - 4, 34, C.terracottaLight);
  p.hline(14, top - 5, 16, C.stoneDeep);
  // Striscia di foto di esempio e gettoniera.
  p.panel(3, top - 2, 8, 20, C.paperLight, C.stone);
  for (let i = 0; i < 4; i++) {
    p.rect(4, top - 1 + i * 5, 6, 4, C.blueLight).ellipse(7, top + 1 + i * 5, 1, 1, C.skinMid);
  }
  p.rect(4, top + 21, 6, 3, C.ink).hline(5, top + 22, 4, C.stone);
  return done(c);
}

function tobaccoShelf(w: number): SpriteArt {
  const c = canvas("tobaccoShelf", w);
  const { p, W, top } = c;
  p.panel(0, top - 14, W, 30, C.woodDark, C.ink).rect(2, top - 12, W - 4, 26, C.wood);
  const colors = [
    C.paperLight,
    C.ink,
    C.flagRed,
    C.ochreLight,
    C.blueLight,
    C.sage,
    C.terracotta,
    C.white,
    C.blue,
  ];
  for (let row = 0; row < 4; row++) {
    const y = top - 11 + row * 6;
    for (let x = 3; x < W - 3; x += 3) {
      const v = hash2(x, row, 77);
      const color = colors[Math.floor(v * colors.length)] ?? C.paperLight;
      p.rect(x, y, 2, 4, color).px(x, y, lighten(color, 0.35));
    }
    p.rect(1, y + 4, W - 2, 1, C.woodLight);
  }
  return done(c);
}

function magazineRack(): SpriteArt {
  const c = canvas("magazineRack");
  const { p, top } = c;
  floorShadow(c, 2, 12);
  p.rect(2, top - 4, 12, 18, C.stoneDeep).rect(3, top - 3, 10, 16, C.stoneLight);
  const covers = [C.flagRed, C.blue, C.ochre, C.sage, C.terracotta, C.teal];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3; i++) {
      const color = covers[(row * 3 + i) % covers.length] ?? C.blue;
      p.rect(3 + i * 3 + (row % 2), top - 3 + row * 5, 3, 5, color).px(
        4 + i * 3,
        top - 2 + row * 5,
        C.paperLight,
      );
    }
  }
  p.vline(2, top + 14, 2, C.ink).vline(13, top + 14, 2, C.ink);
  return done(c);
}

function boxes(variant?: string): SpriteArt {
  const c = canvas("boxes");
  const { p, top } = c;
  floorShadow(c, 1, 14);
  const box = (x: number, y: number, w: number, h: number) => {
    p.panel(x, y, w, h, C.ochrePale, C.ochreDark).hline(
      x + 1,
      y + 1,
      w - 2,
      lighten(C.ochrePale, 0.3),
    );
    p.vline(x + Math.floor(w / 2), y, h, darken(C.ochrePale, 0.2)).rect(
      x + 2,
      y + h - 4,
      3,
      2,
      C.paperLight,
    );
  };
  if (variant === "tall") {
    box(2, top + 3, 12, 13);
    box(3, top - 6, 10, 10);
  } else {
    box(1, top + 5, 9, 11);
    box(8, top + 7, 7, 9);
  }
  return done(c);
}

function printer(): SpriteArt {
  const c = canvas("printer");
  const { p, top } = c;
  floorShadow(c, 1, 14);
  p.rect(1, top + 6, 14, 10, C.woodLight)
    .hline(1, top + 6, 14, lighten(C.woodLight, 0.3))
    .rect(2, top + 15, 12, 1, C.woodDark);
  p.panel(2, top - 2, 12, 8, C.stoneLight, C.stoneDeep)
    .rect(4, top - 4, 8, 3, C.paperLight)
    .rect(4, top + 2, 8, 1, C.ink);
  p.px(12, top, C.flagGreen);
  return done(c);
}

function coatRack(): SpriteArt {
  const c = canvas("coatRack");
  const { p, top } = c;
  floorShadow(c, 4, 8);
  p.vline(8, top - 15, 29, C.woodDark)
    .hline(5, top - 15, 7, C.woodDark)
    .hline(5, top + 13, 7, C.woodDark);
  p.rect(4, top - 13, 4, 12, C.terracottaDark).vline(4, top - 13, 12, C.terracotta);
  p.rect(9, top - 13, 3, 8, C.teal).px(10, top - 5, C.tealLight);
  p.vline(12, top + 2, 10, C.ink).px(13, top + 2, C.ink);
  return done(c);
}

/* Arredi da parete ----------------------------------------------------------------------------- */

function windowWall(): SpriteArt {
  const p = new Pix(32, 22);
  p.panel(2, 2, 28, 18, C.paperLight, C.stoneDark);
  p.rect(4, 4, 24, 14, C.blueLight)
    .rect(4, 12, 24, 6, C.sageLight)
    .ellipse(10, 13, 4, 3, C.sageDark);
  p.rect(18, 9, 8, 9, C.terracottaPale).rect(18, 8, 8, 2, C.terracotta).rect(20, 12, 2, 3, C.glass);
  p.vline(16, 4, 14, C.paperLight).hline(4, 10, 24, C.paperLight);
  p.px(6, 5, C.white).px(7, 6, C.white);
  p.rect(1, 20, 30, 2, C.stoneLight);
  return { pix: p, ox: 0, oy: -4 };
}

function noticeBoard(): SpriteArt {
  const p = new Pix(32, 22);
  p.panel(2, 2, 28, 18, C.ochreDark, C.wood).rect(3, 3, 26, 16, "#c99a5a");
  p.textCentered("AVVISI", 16, 4, C.ink, "small");
  const notes: [number, number, number, number][] = [
    [5, 10, 6, 7],
    [13, 11, 7, 6],
    [22, 10, 5, 7],
  ];
  for (const [x, y, w, h] of notes) {
    p.rect(x, y, w, h, C.paperLight)
      .hline(x + 1, y + 2, w - 2, C.stone)
      .hline(x + 1, y + 4, w - 2, C.stone);
    p.px(x + Math.floor(w / 2), y, C.flagRed);
  }
  return { pix: p, ox: 0, oy: -4 };
}

function clockWall(): SpriteArt {
  const p = new Pix(16, 16);
  p.ellipse(8, 8, 6, 6, C.ink).ellipse(8, 8, 5, 5, C.paperLight);
  p.vline(8, 4, 5, C.ink).hline(8, 8, 3, C.ink).px(8, 3, C.flagRed);
  return { pix: p, ox: 0, oy: -6 };
}

function portrait(): SpriteArt {
  const p = new Pix(16, 18);
  p.panel(2, 1, 12, 16, C.ochreDark, C.ochre).rect(4, 3, 8, 12, C.blueLight);
  p.ellipse(8, 7, 2, 3, C.skinLight)
    .rect(6, 4, 5, 2, C.stoneLight)
    .rect(5, 11, 7, 4, C.ink)
    .px(8, 11, C.white)
    .px(8, 12, C.flagRed);
  return { pix: p, ox: 0, oy: -4 };
}

function poster(variant?: string): SpriteArt {
  switch (variant) {
    case "heart": {
      const p = new Pix(16, 22);
      p.panel(2, 2, 12, 17, C.paperLight, C.stone).rect(3, 3, 10, 2, C.teal);
      p.ellipse(6, 8, 2, 2, C.flagRed)
        .ellipse(10, 8, 2, 2, C.flagRed)
        .rect(5, 9, 7, 2, C.flagRed)
        .rect(6, 11, 5, 1, C.flagRed)
        .px(8, 12, C.flagRed);
      p.hline(4, 15, 8, C.stone).hline(4, 17, 6, C.stone);
      return { pix: p, ox: 0, oy: -4 };
    }
    case "vax": {
      const p = new Pix(16, 22);
      p.panel(2, 2, 12, 17, C.tealLight, C.tealDark);
      p.rect(7, 5, 3, 7, C.paperLight).rect(5, 7, 7, 3, C.paperLight);
      p.hline(4, 14, 8, C.paperLight).hline(4, 16, 6, C.paperLight);
      return { pix: p, ox: 0, oy: -4 };
    }
    case "logo": {
      // Tre caselle di larghezza: marchio sopra, ragione sociale sotto.
      const p = new Pix(48, 20);
      p.panel(2, 2, 44, 15, C.blueDark, C.blueNavy);
      p.rect(21, 4, 6, 5, C.ochre).hline(21, 6, 6, C.ochreDark).vline(24, 4, 5, C.ochreDark);
      p.textCentered("BRAMBILLA", 24, 10, C.paperLight, "small");
      return { pix: p, ox: 0, oy: -4 };
    }
    case "lotto": {
      const p = new Pix(22, 20);
      p.panel(0, 2, 22, 14, C.blueNavy, C.ink);
      p.text("LOTTO", 2, 4, C.ochreLight, "small");
      for (let i = 0; i < 4; i++)
        p.ellipse(
          4 + i * 5,
          12,
          1,
          1,
          [C.flagRed, C.ochre, C.paperLight, C.flagGreen][i] ?? C.ochre,
        );
      return { pix: p, ox: 3, oy: -4 };
    }
    case "band": {
      const p = new Pix(16, 22);
      p.panel(2, 2, 12, 17, C.ink, C.inkSoft);
      p.ellipse(8, 9, 3, 3, C.ochre).ellipse(8, 9, 1, 1, C.ink).vline(8, 4, 3, C.terracotta);
      p.hline(4, 15, 8, C.terracotta).hline(5, 17, 6, C.paperDark);
      return { pix: p, ox: 0, oy: -4 };
    }
    default: {
      const text = (variant ?? "").toUpperCase();
      const tw = Math.max(9, textWidth(text, "small") + 4);
      const W = Math.max(16, tw + 2);
      const p = new Pix(W, 22);
      const x = Math.round((W - tw) / 2);
      p.panel(x, 2, tw, 17, C.paperLight, C.stone).rect(x + 1, 3, tw - 2, 3, C.terracotta);
      p.text(text, x + 2, 8, C.ink, "small");
      p.hline(x + 2, 15, tw - 4, C.stone).hline(x + 2, 17, tw - 6, C.stone);
      return { pix: p, ox: Math.round((W - 16) / 2), oy: -4 };
    }
  }
}

function queueDisplay(): SpriteArt {
  const p = new Pix(22, 14);
  p.panel(0, 1, 22, 11, C.ink, C.inkSoft);
  p.text("A47", 3, 4, C.flagRed, "small");
  p.px(18, 4, C.ochre).px(18, 7, C.ochre);
  return { pix: p, ox: 3, oy: -6 };
}

function whiteboard(): SpriteArt {
  const p = new Pix(32, 22);
  p.panel(1, 2, 30, 17, C.white, C.stoneDark);
  p.hline(4, 6, 10, C.blue).hline(4, 9, 7, C.blue).hline(4, 12, 9, C.blue);
  p.vline(19, 6, 9, C.ink).hline(19, 14, 9, C.ink);
  for (const [x, h] of [
    [21, 3],
    [24, 6],
    [27, 4],
  ] as const)
    p.rect(x, 14 - h, 2, h, C.flagRed);
  p.rect(10, 19, 12, 1, C.stone).px(12, 18, C.blue).px(14, 18, C.flagRed);
  return { pix: p, ox: 0, oy: -4 };
}

/** Grafica di un arredo. */
export function paintFurniture(type: FurnitureType, w?: number, variant?: string): SpriteArt {
  const width = furnitureSize(type, w).w;
  switch (type) {
    case "counter":
      return counter(width);
    case "glassCounter":
      return glassCounter(width, variant);
    case "shopCounter":
      return shopCounter(width);
    case "desk":
      return desk(false, variant);
    case "deskComputer":
      return desk(true, variant);
    case "officeChair":
      return officeChair();
    case "waitingChairs":
      return waitingChairs(width, variant);
    case "rope":
      return rope(width);
    case "ticketMachine":
      return ticketMachine();
    case "cabinet":
      return cabinet();
    case "bookcase":
      return bookcase();
    case "plant":
      return plant();
    case "cooler":
      return cooler();
    case "flags":
      return flags();
    case "bed":
      return bed();
    case "table":
      return table();
    case "sofa":
      return sofa();
    case "tv":
      return tv();
    case "rug":
      return rug(width, variant);
    case "kitchen":
      return kitchen();
    case "fridge":
      return fridge();
    case "photoBooth":
      return photoBooth();
    case "tobaccoShelf":
      return tobaccoShelf(width);
    case "magazineRack":
      return magazineRack();
    case "boxes":
      return boxes(variant);
    case "printer":
      return printer();
    case "coatRack":
      return coatRack();
    case "window":
      return windowWall();
    case "noticeBoard":
      return noticeBoard();
    case "clock":
      return clockWall();
    case "poster":
      return poster(variant);
    case "queueDisplay":
      return queueDisplay();
    case "whiteboard":
      return whiteboard();
    case "portrait":
      return portrait();
  }
}
