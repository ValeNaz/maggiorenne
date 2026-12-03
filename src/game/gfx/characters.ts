/**
 * Personaggi 16×24 pixel: vista frontale, di spalle e di lato (la sinistra è lo specchio della
 * destra), fermo e due passi. Il contorno scuro viene aggiunto automaticamente alla fine.
 */
import { CHARACTER_ART } from "../maps/layout";
import type { Accessory, CharacterLook } from "../maps/types";
import { darken, lighten, mix } from "./color";
import { C } from "./palette";
import { Pix } from "./pix";

export type CharFacing = "down" | "up" | "right";
/** 0 = fermo, 1 = primo passo, 2 = secondo passo. */
export type CharFrame = 0 | 1 | 2;

interface Colors {
  skin: string;
  skinShade: string;
  blush: string;
  hair: string;
  hairShade: string;
  hairLight: string;
  top: string;
  topShade: string;
  bottom: string;
  bottomShade: string;
  shoes: string;
  accent: string;
  accentShade: string;
}

function colorsOf(look: CharacterLook): Colors {
  const accent = look.accent ?? C.paperLight;
  return {
    skin: look.skin,
    skinShade: darken(look.skin, 0.18),
    blush: mix(look.skin, C.terracotta, 0.35),
    hair: look.hair,
    hairShade: darken(look.hair, 0.25),
    hairLight: lighten(look.hair, 0.25),
    top: look.top,
    topShade: darken(look.top, 0.2),
    bottom: look.bottom,
    bottomShade: darken(look.bottom, 0.22),
    shoes: look.shoes ?? "#3a3542",
    accent,
    accentShade: darken(accent, 0.22),
  };
}

type Has = (a: Accessory) => boolean;

/* ---------------------------------------------------------------------------------------------- */
/* Vista frontale                                                                                 */
/* ---------------------------------------------------------------------------------------------- */

function legsFront(p: Pix, c: Colors, frame: CharFrame): void {
  const left = frame === 1 ? 4 : frame === 2 ? 2 : 3;
  const right = frame === 2 ? 4 : frame === 1 ? 2 : 3;
  p.rect(5, 19, 3, left, c.bottom).rect(5, 19 + left, 3, 1, c.shoes);
  p.rect(8, 19, 3, right, c.bottom).rect(8, 19 + right, 3, 1, c.shoes);
  p.vline(10, 19, right, c.bottomShade);
  p.vline(7, 19, Math.min(left, right), c.bottomShade);
}

function hairFront(p: Pix, c: Colors, look: CharacterLook, y: number): void {
  const { hair: H, hairShade: S, hairLight: L } = c;
  const cap = () => {
    p.rect(5, 2 + y, 6, 1, H).rect(4, 3 + y, 8, 3, H);
    p.px(4, 6 + y, H).px(11, 6 + y, H);
    p.hline(6, 3 + y, 2, L)
      .px(11, 4 + y, S)
      .px(11, 5 + y, S);
  };
  switch (look.hairStyle) {
    case "short":
      cap();
      p.px(5, 6 + y, H);
      break;
    case "messy":
      cap();
      p.px(5, 1 + y, H)
        .px(8, 1 + y, H)
        .px(10, 1 + y, H);
      p.rect(5, 6 + y, 2, 1, H).px(9, 6 + y, H);
      break;
    case "side":
      cap();
      p.rect(4, 6 + y, 4, 1, H).px(4, 7 + y, H);
      break;
    case "long":
      cap();
      p.rect(3, 5 + y, 2, 9, H)
        .rect(11, 5 + y, 2, 9, H)
        .vline(12, 5 + y, 9, S);
      break;
    case "bun":
      cap();
      p.rect(6, y, 4, 2, H).hline(7, y, 2, L);
      break;
    case "ponytail":
      cap();
      p.rect(12, 4 + y, 2, 5, H)
        .px(13, 9 + y, S)
        .vline(13, 4 + y, 5, S);
      break;
    case "curly":
      for (const x of [4, 5, 7, 8, 10, 11]) p.px(x, 1 + y, H);
      p.rect(3, 2 + y, 10, 4, H)
        .rect(3, 6 + y, 2, 2, H)
        .rect(11, 6 + y, 2, 2, H);
      for (const [x, yy] of [
        [5, 2],
        [8, 3],
        [10, 2],
        [4, 4],
        [6, 4],
      ] as const) {
        p.px(x, yy + y, L);
      }
      p.px(12, 4 + y, S).px(12, 6 + y, S);
      break;
    case "bald":
      p.rect(4, 6 + y, 1, 2, H).rect(11, 6 + y, 1, 2, H);
      p.px(6, 3 + y, lighten(c.skin, 0.35));
      break;
  }
}

function bodyFront(p: Pix, c: Colors, has: Has, y: number): void {
  // Busto e braccia.
  p.rect(4, 12 + y, 8, 7, c.top)
    .vline(11, 12 + y, 7, c.topShade)
    .hline(4, 18 + y, 8, c.topShade);
  p.rect(3, 13 + y, 1, 5, c.topShade).rect(12, 13 + y, 1, 5, c.topShade);
  p.px(3, 18 + y, c.skin).px(12, 18 + y, c.skinShade);
  p.rect(6, 12 + y, 4, 1, c.skinShade);

  if (has("labcoat")) {
    p.rect(7, 12 + y, 2, 6, c.accent)
      .rect(4, 19, 8, 2, c.top)
      .vline(11, 19, 2, c.topShade);
    p.rect(7, 19, 2, 2, c.topShade).hline(9, 16 + y, 2, c.topShade);
  }
  if (has("coat")) {
    p.rect(4, 19, 8, 2, c.top).vline(11, 19, 2, c.topShade);
    p.rect(5, 12 + y, 6, 1, lighten(c.top, 0.3)).hline(4, 16 + y, 8, c.topShade);
    p.px(7, 14 + y, c.topShade).px(7, 18 + y, c.topShade);
  }
  if (has("blazer")) {
    p.rect(6, 12 + y, 4, 1, C.white).rect(7, 13 + y, 2, 2, C.white);
    p.px(7, 16 + y, lighten(c.top, 0.3));
  }
  if (has("cardigan")) {
    p.rect(7, 12 + y, 2, 7, c.accent);
    p.px(6, 14 + y, lighten(c.top, 0.35)).px(6, 16 + y, lighten(c.top, 0.35));
  }
  if (has("hoodie")) {
    p.rect(3, 10 + y, 2, 2, c.topShade).rect(11, 10 + y, 2, 2, c.topShade);
    p.px(6, 13 + y, C.paperLight)
      .px(9, 13 + y, C.paperLight)
      .px(6, 14 + y, C.paperLight);
    p.hline(5, 16 + y, 6, c.topShade);
  }
  if (has("apron")) {
    p.rect(5, 14 + y, 6, 7 - y, c.accent).hline(6, 17 + y, 4, c.accentShade);
    p.rect(5, 12 + y, 1, 2, c.accent).rect(10, 12 + y, 1, 2, c.accent);
  }
  if (has("tie")) {
    p.px(6, 12 + y, C.white).px(9, 12 + y, C.white);
    p.rect(7, 13 + y, 2, 4, c.accent)
      .px(7, 16 + y, c.accentShade)
      .px(8, 17 + y, c.accentShade);
  }
  if (has("badge")) {
    p.px(6, 12 + y, c.accent)
      .px(7, 13 + y, c.accent)
      .px(8, 13 + y, c.accent);
    p.rect(9, 14 + y, 2, 2, C.paperLight).px(9, 14 + y, c.accent);
  }
  if (has("handbag")) {
    p.px(12, 13 + y, c.accentShade).px(13, 14 + y, c.accentShade);
    p.rect(12, 15 + y, 3, 3, c.accent).hline(12, 17 + y, 3, c.accentShade);
  }
}

function headFront(p: Pix, c: Colors, look: CharacterLook, has: Has, y: number): void {
  p.rect(5, 2 + y, 6, 1, c.skin)
    .rect(4, 3 + y, 8, 8, c.skin)
    .rect(5, 11 + y, 6, 1, c.skin);
  p.vline(11, 7 + y, 4, c.skinShade).px(10, 11 + y, c.skinShade);
  p.px(3, 8 + y, c.skin).px(12, 8 + y, c.skinShade);
  p.rect(6, 8 + y, 1, 2, C.ink).rect(9, 8 + y, 1, 2, C.ink);
  p.px(5, 10 + y, c.blush).px(10, 10 + y, c.blush);
  hairFront(p, c, look, y);

  if (has("beard")) {
    p.rect(4, 9 + y, 1, 2, c.hair).rect(11, 9 + y, 1, 2, c.hair);
    p.rect(5, 10 + y, 6, 2, c.hair)
      .rect(7, 10 + y, 2, 1, c.skinShade)
      .hline(5, 11 + y, 6, c.hairShade);
  }
  if (has("moustache")) p.rect(6, 10 + y, 4, 1, c.hair);
  if (has("glasses")) {
    p.hline(5, 8 + y, 6, C.ink);
    for (const x of [5, 7, 8, 10]) p.px(x, 9 + y, C.glassLight);
  }
  if (has("cap")) {
    p.rect(5, 1 + y, 6, 1, c.top)
      .rect(4, 2 + y, 8, 2, c.top)
      .hline(4, 4 + y, 8, c.accent);
    p.hline(3, 5 + y, 10, darken(c.top, 0.3)).px(7, 2 + y, lighten(c.top, 0.25));
    p.px(4, 6 + y, c.hair).px(11, 6 + y, c.hair);
  }
  if (has("headset")) {
    p.hline(5, 2 + y, 6, C.ink)
      .rect(3, 7 + y, 1, 3, c.accent)
      .rect(12, 7 + y, 1, 3, c.accent);
    p.px(11, 10 + y, C.ink).px(10, 11 + y, C.ink);
  }
  if (has("headphones")) {
    p.hline(5, 12 + y, 6, C.ink)
      .rect(4, 11 + y, 1, 2, c.accent)
      .rect(11, 11 + y, 1, 2, c.accent);
  }
}

function paintFront(p: Pix, c: Colors, look: CharacterLook, frame: CharFrame, bob: number): void {
  const has: Has = (a) => look.accessories?.includes(a) ?? false;
  legsFront(p, c, frame);
  bodyFront(p, c, has, bob);
  headFront(p, c, look, has, bob);
}

/* ---------------------------------------------------------------------------------------------- */
/* Di spalle                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

function paintBack(p: Pix, c: Colors, look: CharacterLook, frame: CharFrame, y: number): void {
  const has: Has = (a) => look.accessories?.includes(a) ?? false;
  legsFront(p, c, frame);
  p.rect(4, 12 + y, 8, 7, c.top)
    .vline(11, 12 + y, 7, c.topShade)
    .hline(4, 18 + y, 8, c.topShade);
  p.rect(3, 13 + y, 1, 5, c.topShade).rect(12, 13 + y, 1, 5, c.topShade);
  p.px(3, 18 + y, c.skin).px(12, 18 + y, c.skinShade);
  if (has("labcoat") || has("coat")) p.rect(4, 19, 8, 2, c.top).vline(11, 19, 2, c.topShade);
  if (has("apron"))
    p.rect(6, 15 + y, 4, 1, c.accent)
      .px(7, 16 + y, c.accent)
      .px(8, 16 + y, c.accent);
  if (has("hoodie")) p.rect(5, 12 + y, 6, 3, c.topShade).hline(6, 14 + y, 4, darken(c.top, 0.35));
  if (has("handbag")) p.rect(1, 15 + y, 3, 3, c.accent).px(2, 14 + y, c.accentShade);

  // Testa.
  const { hair: H, hairShade: S, hairLight: L } = c;
  p.rect(5, 2 + y, 6, 1, c.skin)
    .rect(4, 3 + y, 8, 8, c.skin)
    .rect(6, 11 + y, 4, 1, c.skinShade);
  p.px(3, 8 + y, c.skin).px(12, 8 + y, c.skinShade);
  const full = () => {
    p.rect(5, 2 + y, 6, 1, H)
      .rect(4, 3 + y, 8, 7, H)
      .rect(5, 10 + y, 6, 1, H);
    p.hline(6, 3 + y, 2, L).vline(11, 4 + y, 6, S);
  };
  switch (look.hairStyle) {
    case "bald":
      p.rect(4, 7 + y, 8, 3, H).px(6, 4 + y, lighten(c.skin, 0.35));
      break;
    case "long":
      full();
      p.rect(3, 5 + y, 10, 9, H)
        .vline(12, 5 + y, 9, S)
        .hline(4, 13 + y, 8, S);
      break;
    case "curly":
      full();
      p.rect(3, 1 + y, 10, 9, H)
        .px(5, 2 + y, L)
        .px(9, 3 + y, L)
        .px(6, 6 + y, L)
        .vline(12, 3 + y, 6, S);
      break;
    case "bun":
      full();
      p.rect(6, y, 4, 2, H).hline(7, y, 2, L);
      break;
    case "ponytail":
      full();
      p.rect(7, 10 + y, 2, 5, H).px(8, 14 + y, S);
      break;
    case "messy":
      full();
      p.px(5, 1 + y, H)
        .px(8, 1 + y, H)
        .px(10, 1 + y, H);
      break;
    default:
      full();
  }
  if (has("cap")) {
    p.rect(5, 1 + y, 6, 1, c.top)
      .rect(4, 2 + y, 8, 2, c.top)
      .hline(4, 4 + y, 8, c.accent);
  }
  if (has("headset"))
    p.hline(5, 2 + y, 6, C.ink)
      .rect(3, 7 + y, 1, 3, c.accent)
      .rect(12, 7 + y, 1, 3, c.accent);
  if (has("headphones"))
    p.rect(4, 11 + y, 1, 2, c.accent)
      .rect(11, 11 + y, 1, 2, c.accent)
      .hline(5, 12 + y, 6, C.ink);
}

/* ---------------------------------------------------------------------------------------------- */
/* Di lato (verso destra)                                                                         */
/* ---------------------------------------------------------------------------------------------- */

function paintSide(p: Pix, c: Colors, look: CharacterLook, frame: CharFrame, y: number): void {
  const has: Has = (a) => look.accessories?.includes(a) ?? false;
  const shoesShade = darken(c.shoes, 0.25);
  if (frame === 0) {
    p.vline(6, 19, 3, c.bottomShade).px(6, 22, shoesShade);
    p.rect(7, 19, 3, 3, c.bottom).rect(7, 22, 4, 1, c.shoes);
  } else {
    // Gamba avanti e gamba dietro; al secondo passo si scambiano luce e ombra.
    const front = frame === 1 ? c.bottom : c.bottomShade;
    const back = frame === 1 ? c.bottomShade : c.bottom;
    p.rect(5, 19, 2, 2, back)
      .px(4, 21, back)
      .rect(3, 22, 2, 1, frame === 1 ? shoesShade : c.shoes);
    p.rect(8, 19, 3, 2, front).rect(9, 21, 2, 1, front);
    p.rect(9, 22, 3, 1, frame === 1 ? c.shoes : shoesShade);
  }

  // Busto.
  p.rect(5, 12 + y, 6, 7, c.top)
    .vline(5, 12 + y, 7, c.topShade)
    .hline(5, 18 + y, 6, c.topShade);
  if (has("labcoat") || has("coat")) p.rect(5, 19, 6, 2, c.top).vline(5, 19, 2, c.topShade);
  if (has("apron")) p.rect(10, 14 + y, 2, 7 - y, c.accent);
  if (has("hoodie")) p.rect(4, 10 + y, 2, 3, c.topShade);
  if (has("handbag")) p.rect(6, 15 + y, 3, 3, c.accent).hline(6, 17 + y, 3, c.accentShade);
  if (has("blazer")) p.rect(10, 12 + y, 1, 2, C.white);
  if (has("cardigan") || has("labcoat")) p.vline(10, 12 + y, 6, c.accent);
  if (has("tie")) p.vline(10, 13 + y, 4, c.accent);
  if (has("badge")) p.px(10, 15 + y, C.paperLight);

  // Braccio che oscilla.
  const armX = frame === 1 ? 6 : frame === 2 ? 8 : 7;
  p.rect(armX, 13 + y, 2, 5, c.topShade).rect(armX + (frame === 2 ? 1 : 0), 18 + y, 2, 1, c.skin);

  // Testa.
  const { hair: H, hairShade: S, hairLight: L } = c;
  p.rect(6, 2 + y, 5, 1, c.skin)
    .rect(5, 3 + y, 7, 8, c.skin)
    .rect(7, 11 + y, 4, 1, c.skin);
  p.px(12, 8 + y, c.skin).px(12, 9 + y, c.skinShade);
  p.rect(10, 8 + y, 1, 2, C.ink).px(10, 10 + y, c.blush);
  p.px(7, 8 + y, c.skinShade).px(7, 9 + y, c.skinShade);
  const top = () => {
    p.rect(6, 2 + y, 5, 1, H)
      .rect(5, 3 + y, 7, 3, H)
      .rect(4, 5 + y, 3, 5, H);
    p.px(11, 6 + y, H)
      .hline(7, 3 + y, 2, L)
      .vline(4, 6 + y, 4, S);
  };
  switch (look.hairStyle) {
    case "bald":
      p.rect(5, 7 + y, 2, 3, H).px(8, 3 + y, lighten(c.skin, 0.35));
      break;
    case "long":
      top();
      p.rect(3, 5 + y, 4, 9, H).vline(3, 5 + y, 9, S);
      break;
    case "curly":
      top();
      p.rect(4, 1 + y, 8, 5, H)
        .rect(3, 4 + y, 4, 6, H)
        .px(6, 2 + y, L)
        .px(9, 2 + y, L);
      break;
    case "bun":
      top();
      p.rect(3, 2 + y, 3, 3, H).px(4, 2 + y, L);
      break;
    case "ponytail":
      top();
      p.rect(2, 4 + y, 3, 2, H)
        .rect(2, 6 + y, 2, 4, H)
        .vline(2, 4 + y, 6, S);
      break;
    case "messy":
      top();
      p.px(6, 1 + y, H)
        .px(9, 1 + y, H)
        .rect(10, 6 + y, 2, 1, H);
      break;
    case "side":
      top();
      p.rect(9, 6 + y, 3, 1, H);
      break;
    default:
      top();
  }
  if (has("beard"))
    p.rect(7, 9 + y, 5, 3, H)
      .px(11, 10 + y, c.skinShade)
      .hline(7, 11 + y, 5, S);
  if (has("moustache")) p.rect(10, 10 + y, 2, 1, H);
  if (has("glasses")) p.hline(8, 8 + y, 4, C.ink).px(11, 9 + y, C.glassLight);
  if (has("cap")) {
    p.rect(6, 1 + y, 5, 1, c.top)
      .rect(5, 2 + y, 7, 2, c.top)
      .hline(5, 4 + y, 7, c.accent);
    p.rect(11, 5 + y, 3, 1, darken(c.top, 0.3));
  }
  if (has("headset"))
    p.hline(6, 2 + y, 4, C.ink)
      .rect(7, 7 + y, 1, 3, c.accent)
      .hline(8, 10 + y, 3, C.ink);
  if (has("headphones")) p.rect(6, 11 + y, 1, 2, c.accent).hline(7, 12 + y, 3, C.ink);
}

/* ---------------------------------------------------------------------------------------------- */

/** Un fotogramma del personaggio (16×24, con ombra e contorno). `bob` abbassa testa e busto. */
export function paintCharacter(
  look: CharacterLook,
  facing: CharFacing,
  frame: CharFrame,
  bob = frame === 0 ? 0 : 1,
): Pix {
  const p = new Pix(CHARACTER_ART.w, CHARACTER_ART.h);
  p.ellipse(8, 22, 5, 1, C.shadow);
  const c = colorsOf(look);
  if (facing === "down") paintFront(p, c, look, frame, bob);
  else if (facing === "up") paintBack(p, c, look, frame, bob);
  else paintSide(p, c, look, frame, bob);
  return p.outline(C.ink);
}

export const PLAYER_LOOK: CharacterLook = {
  skin: C.skinMid,
  hair: "#5a3b2c",
  hairStyle: "messy",
  top: C.terracotta,
  bottom: C.blue,
  shoes: C.paperLight,
  accent: C.paperLight,
  accessories: [],
};

export const PLAYER_FRAMES: readonly { name: string; facing: CharFacing; frame: CharFrame }[] = (
  ["down", "up", "right"] as const
).flatMap((facing) =>
  ([0, 1, 2] as const).map((frame) => ({ name: `${facing}-${frame}`, facing, frame })),
);
