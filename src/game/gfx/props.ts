/**
 * Oggetti della città. Ogni pittore restituisce la tela e la posizione (ox, oy), in pixel della
 * grafica, dell'angolo in alto a sinistra dell'ingombro: lo sprite può sporgere (chiome, lampioni).
 */
import type { PropType } from "../maps/types";
import { darken, lighten } from "./color";
import { C } from "./palette";
import { hash2, Pix } from "./pix";

export interface SpriteArt {
  pix: Pix;
  ox: number;
  oy: number;
}

function shadow(p: Pix, cx: number, cy: number, rx: number, ry = 2): void {
  p.ellipse(cx, cy, rx, ry, C.shadowSoft);
}

function tree(seed: number): SpriteArt {
  const p = new Pix(32, 40);
  shadow(p, 16, 37, 10, 2);
  p.rect(14, 26, 4, 11, C.wood)
    .vline(17, 26, 11, C.woodDark)
    .px(13, 36, C.wood)
    .px(18, 36, C.woodDark);
  const blobs: [number, number, number, number, string][] = [
    [16, 17, 13, 11, C.sageDeep],
    [10, 18, 6, 6, C.sageDeep],
    [22, 19, 6, 6, C.sageDeep],
    [15, 15, 11, 9, C.sageDark],
    [12, 12, 7, 6, C.sage],
    [20, 13, 5, 4, C.sage],
    [11, 10, 4, 3, C.sageLight],
  ];
  for (const [x, y, rx, ry, c] of blobs) p.ellipse(x, y, rx, ry, c);
  for (let i = 0; i < 26; i++) {
    const x = 5 + Math.floor(hash2(i, seed, 1) * 22);
    const y = 5 + Math.floor(hash2(i, seed, 2) * 22);
    p.px(x, y, hash2(i, seed, 3) < 0.5 ? C.sageLight : C.sageNight);
  }
  p.outline(C.sageNight);
  return { pix: p, ox: 8, oy: 24 };
}

function cypress(): SpriteArt {
  const p = new Pix(16, 46);
  shadow(p, 8, 43, 6, 2);
  p.rect(7, 38, 2, 5, C.woodDark);
  for (let y = 2; y < 40; y++) {
    const t = (y - 2) / 38;
    const half = Math.max(1, Math.round(Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) * 5.2));
    p.hline(8 - half, y, half * 2, C.sageDeep);
    p.hline(8 - half, y, Math.max(1, Math.floor(half * 0.8)), C.sageDark);
    if (y % 4 === 0) p.px(8 - half + 1, y, C.sage);
    if (y % 5 === 2) p.px(8 + half - 2, y, C.sageNight);
  }
  p.outline(C.sageNight);
  return { pix: p, ox: 0, oy: 30 };
}

function pine(): SpriteArt {
  const p = new Pix(48, 46);
  shadow(p, 24, 43, 14, 2);
  for (let y = 14; y < 43; y++) {
    const x = 23 + Math.round(Math.sin((y - 14) / 9) * 2);
    p.rect(x, y, 3, 1, C.wood).px(x + 2, y, C.woodDark);
  }
  p.ellipse(24, 12, 22, 7, C.sageNight);
  p.ellipse(24, 11, 21, 6, C.sageDeep);
  for (const [x, y, rx] of [
    [12, 9, 6],
    [24, 7, 7],
    [35, 9, 6],
  ] as const) {
    p.ellipse(x, y, rx, 3, C.sageDark);
    p.hline(x - rx + 2, y - 2, rx, C.sage);
  }
  p.speckle(4, 4, 40, 14, C.sageLight, 0.05, 9);
  p.outline(C.sageNight);
  return { pix: p, ox: 16, oy: 30 };
}

function bench(): SpriteArt {
  const p = new Pix(32, 18);
  shadow(p, 16, 16, 14, 1);
  for (const x of [3, 27]) p.rect(x, 4, 2, 12, C.ink);
  p.rect(1, 3, 30, 2, C.woodLight).hline(1, 4, 30, C.wood);
  p.rect(1, 6, 30, 2, C.woodLight).hline(1, 7, 30, C.wood);
  p.rect(1, 10, 30, 3, C.woodPale)
    .hline(1, 12, 30, C.wood)
    .hline(1, 10, 30, lighten(C.woodPale, 0.3));
  p.rect(1, 13, 30, 1, C.woodDark);
  return { pix: p, ox: 0, oy: 2 };
}

function lamp(): SpriteArt {
  const p = new Pix(16, 44);
  shadow(p, 8, 42, 4, 1);
  p.rect(6, 39, 4, 3, C.ink).rect(7, 10, 2, 30, C.inkSoft).vline(8, 10, 30, C.ink);
  p.rect(5, 3, 6, 7, C.ink);
  p.rect(6, 4, 4, 5, C.ochreLight).px(6, 4, C.paperLight).vline(9, 4, 5, C.ochre);
  p.rect(4, 2, 8, 1, C.ink).rect(6, 1, 4, 1, C.ink).px(7, 0, C.ink);
  return { pix: p, ox: 0, oy: 28 };
}

function fountain(frame: 0 | 1): SpriteArt {
  const p = new Pix(48, 58);
  const cy = 38;
  shadow(p, 24, cy + 16, 22, 2);
  p.ellipse(24, cy, 23, 16, C.stoneDeep);
  p.ellipse(24, cy - 1, 22, 15, C.stoneLight);
  p.ellipse(24, cy, 19, 12, C.stoneDark);
  p.ellipse(24, cy + 1, 18, 11, C.water);
  p.ellipse(24, cy + 3, 16, 8, C.waterDark);
  // Increspature.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + frame * 0.3;
    const x = Math.round(24 + Math.cos(a) * (10 + (i % 3) * 2));
    const y = Math.round(cy + 2 + Math.sin(a) * 6);
    p.hline(x, y, 2, C.waterLight);
  }
  // Colonna e vasca superiore.
  p.rect(21, 22, 6, 16, C.stone).vline(26, 22, 16, C.stoneDark).vline(21, 22, 16, C.stoneLight);
  p.ellipse(24, 22, 8, 3, C.stoneDark)
    .ellipse(24, 21, 7, 2, C.stoneLight)
    .ellipse(24, 21, 5, 1, C.water);
  // Zampillo.
  p.rect(23, 9, 2, 12, C.waterLight).px(24, 8, C.white);
  const drops =
    frame === 0
      ? [
          [20, 12],
          [28, 13],
          [17, 16],
          [31, 17],
          [16, 20],
          [32, 22],
        ]
      : [
          [21, 11],
          [27, 11],
          [18, 14],
          [30, 15],
          [15, 18],
          [33, 19],
          [16, 23],
        ];
  for (const [x, y] of drops) p.px(x ?? 0, y ?? 0, C.waterLight);
  p.hline(22, 10, 4, C.white);
  return { pix: p, ox: 0, oy: 10 };
}

function planter(): SpriteArt {
  const p = new Pix(16, 18);
  shadow(p, 8, 17, 7, 1);
  p.ellipse(8, 7, 7, 4, C.sageDark);
  p.ellipse(7, 6, 5, 3, C.sage);
  for (let i = 0; i < 14; i++) {
    const v = hash2(i, 5, 2);
    const color = v < 0.4 ? C.flagRed : v < 0.7 ? C.ochreLight : C.paperLight;
    p.px(2 + Math.floor(hash2(i, 1, 4) * 12), 3 + Math.floor(hash2(i, 2, 5) * 7), color);
  }
  p.rect(1, 9, 14, 7, C.terracotta)
    .hline(1, 9, 14, C.terracottaLight)
    .hline(1, 15, 14, C.terracottaDark);
  p.vline(14, 9, 7, C.terracottaDark);
  p.outline(C.inkSoft);
  return { pix: p, ox: 0, oy: 2 };
}

function pottedTree(): SpriteArt {
  const p = new Pix(16, 36);
  shadow(p, 8, 35, 6, 1);
  p.rect(7, 18, 2, 8, C.wood);
  p.ellipse(8, 11, 7, 8, C.sageDeep).ellipse(7, 9, 6, 6, C.sageDark).ellipse(6, 7, 3, 3, C.sage);
  for (const [x, y] of [
    [4, 12],
    [10, 8],
    [11, 14],
    [6, 16],
    [9, 4],
  ] as const) {
    p.px(x, y, C.ochre).px(x, y - 1, C.ochreLight);
  }
  p.rect(3, 26, 10, 8, C.terracotta)
    .rect(2, 25, 12, 2, C.terracottaLight)
    .vline(12, 27, 7, C.terracottaDark);
  p.hline(4, 33, 8, C.terracottaDark);
  p.outline(C.inkSoft);
  return { pix: p, ox: 0, oy: 20 };
}

function car(variant: number): SpriteArt {
  const body = [C.blueLight, C.ochre, C.terracotta][variant % 3] ?? C.blueLight;
  const p = new Pix(32, 22);
  shadow(p, 16, 20, 15, 1);
  // Carrozzeria tondeggiante.
  p.rect(3, 10, 26, 7, body).rect(2, 12, 28, 4, body);
  p.rect(8, 4, 15, 6, body).rect(7, 6, 17, 4, body);
  p.hline(3, 10, 26, lighten(body, 0.3)).hline(2, 16, 28, darken(body, 0.25));
  p.rect(9, 5, 6, 4, C.glass)
    .rect(16, 5, 6, 4, C.glass)
    .px(10, 5, C.glassLight)
    .px(17, 5, C.glassLight);
  p.vline(15, 5, 4, body);
  p.vline(15, 11, 5, darken(body, 0.2)).px(13, 12, C.paperLight);
  p.rect(1, 14, 3, 2, C.stoneLight).rect(28, 14, 3, 2, C.stoneLight);
  p.px(29, 11, C.paperLight).px(2, 11, C.flagRed);
  for (const x of [6, 22]) {
    p.ellipse(x + 2, 17, 3, 3, C.ink)
      .px(x + 2, 17, C.stone)
      .px(x + 1, 16, C.stoneDeep);
  }
  p.outline(C.ink);
  return { pix: p, ox: 0, oy: 6 };
}

function scooter(variant: number): SpriteArt {
  const body = [C.sageLight, C.ochre][variant % 2] ?? C.sageLight;
  const p = new Pix(18, 18);
  shadow(p, 9, 16, 8, 1);
  p.ellipse(4, 14, 2, 2, C.ink).ellipse(14, 14, 2, 2, C.ink).px(4, 14, C.stone).px(14, 14, C.stone);
  p.rect(9, 9, 7, 4, body).rect(10, 8, 5, 1, body).hline(9, 12, 7, darken(body, 0.25));
  p.rect(3, 6, 3, 7, body).vline(5, 6, 7, darken(body, 0.25));
  p.rect(6, 11, 4, 2, darken(body, 0.15));
  p.rect(10, 7, 5, 2, C.ink).hline(2, 4, 4, C.ink).vline(4, 4, 3, C.ink).px(2, 5, C.paperLight);
  p.outline(C.ink);
  return { pix: p, ox: 1, oy: 2 };
}

function cafeTable(): SpriteArt {
  const p = new Pix(28, 36);
  shadow(p, 14, 33, 11, 2);
  p.vline(14, 10, 22, C.stoneDeep);
  for (let i = 0; i < 26; i++) {
    const color = Math.floor(i / 4) % 2 === 0 ? C.terracotta : C.paperLight;
    const h = 5 - Math.round(Math.abs(i - 12.5) / 6);
    p.vline(1 + i, 4 + (5 - h), h + 3, color);
    if (i % 2 === 0) p.px(1 + i, 12, color);
  }
  p.hline(3, 3, 22, C.terracottaDark).px(14, 1, C.stoneDeep).px(14, 2, C.stoneDeep);
  p.ellipse(14, 26, 6, 2, C.paperLight).hline(9, 28, 11, C.stone);
  for (const x of [2, 22]) {
    p.rect(x, 22, 4, 2, C.teal)
      .rect(x + (x < 14 ? 0 : 3), 17, 1, 6, C.tealDark)
      .vline(x, 24, 7, C.ink)
      .vline(x + 3, 24, 7, C.ink);
  }
  p.outline(C.ink);
  return { pix: p, ox: 6, oy: 20 };
}

function bin(): SpriteArt {
  const p = new Pix(16, 18);
  shadow(p, 8, 17, 5, 1);
  p.rect(4, 5, 8, 11, C.sageDeep).vline(11, 5, 11, C.sageNight).vline(5, 6, 9, C.sageDark);
  p.rect(3, 3, 10, 2, C.sageDark).hline(3, 3, 10, C.sage).rect(7, 2, 2, 1, C.sageNight);
  p.outline(C.ink);
  return { pix: p, ox: 0, oy: 2 };
}

function hedge(): SpriteArt {
  const p = new Pix(16, 20);
  p.rect(0, 6, 16, 12, C.sageDeep).ellipse(8, 7, 8, 4, C.sageDark);
  p.speckle(0, 4, 16, 14, C.sage, 0.12, 4).speckle(0, 4, 16, 14, C.sageNight, 0.1, 6);
  p.hline(0, 17, 16, C.sageNight);
  return { pix: p, ox: 0, oy: 4 };
}

/** Grafica di un oggetto della città (fotogramma 0 o 1 per quelli animati). */
export function paintProp(type: PropType, variant = 0, frame: 0 | 1 = 0): SpriteArt {
  switch (type) {
    case "tree":
      return tree(variant);
    case "cypress":
      return cypress();
    case "pine":
      return pine();
    case "bench":
      return bench();
    case "lamp":
      return lamp();
    case "fountain":
      return fountain(frame);
    case "planter":
      return planter();
    case "pottedTree":
      return pottedTree();
    case "car":
      return car(variant);
    case "scooter":
      return scooter(variant);
    case "cafeTable":
      return cafeTable();
    case "bin":
      return bin();
    case "hedge":
      return hedge();
  }
}

/** Alone luminoso morbido (lampioni, di sera), da usare in modalità ADD. */
export function paintGlow(size = 48): Pix {
  const p = new Pix(size, size);
  const r = size / 2;
  const g = p.ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, "rgba(255, 214, 140, 0.85)");
  g.addColorStop(0.35, "rgba(240, 180, 100, 0.35)");
  g.addColorStop(1, "rgba(240, 180, 100, 0)");
  p.ctx.fillStyle = g;
  p.ctx.fillRect(0, 0, size, size);
  return p;
}
