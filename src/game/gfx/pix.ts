/**
 * Tela per disegnare pixel art su <canvas> (coordinate in pixel della grafica, interi).
 * Usata solo nel browser, all'avvio, per generare le texture.
 */
import { drawText, type FontName, textWidth } from "./font";

/** Generatore pseudo-casuale deterministico (mulberry32): stessa mappa, stessa grafica. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash deterministico di due interi → [0, 1). */
export function hash2(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class Pix {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = Math.max(1, Math.ceil(w));
    this.canvas.height = Math.max(1, Math.ceil(h));
    const ctx = this.canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas 2D non disponibile");
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;
  }

  rect(x: number, y: number, w: number, h: number, color: string): this {
    if (w <= 0 || h <= 0) return this;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    return this;
  }

  px(x: number, y: number, color: string): this {
    return this.rect(x, y, 1, 1, color);
  }

  hline(x: number, y: number, len: number, color: string): this {
    return this.rect(x, y, len, 1, color);
  }

  vline(x: number, y: number, len: number, color: string): this {
    return this.rect(x, y, 1, len, color);
  }

  /** Contorno di 1 px. */
  box(x: number, y: number, w: number, h: number, color: string): this {
    this.hline(x, y, w, color);
    this.hline(x, y + h - 1, w, color);
    this.vline(x, y, h, color);
    this.vline(x + w - 1, y, h, color);
    return this;
  }

  /** Rettangolo pieno con contorno. */
  panel(x: number, y: number, w: number, h: number, fill: string, border: string): this {
    this.rect(x, y, w, h, fill);
    return this.box(x, y, w, h, border);
  }

  clear(x = 0, y = 0, w = this.w, h = this.h): this {
    this.ctx.clearRect(x, y, w, h);
    return this;
  }

  /** Ellisse piena "a scalini" centrata in (cx, cy) con semiassi rx, ry. */
  ellipse(cx: number, cy: number, rx: number, ry: number, color: string): this {
    for (let y = -ry; y <= ry; y++) {
      const t = ry === 0 ? 0 : y / (ry + 0.5);
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)));
      this.hline(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, color);
    }
    return this;
  }

  /** Puntini sparsi deterministici in un'area. */
  speckle(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    density: number,
    seed: number,
  ): this {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (hash2(x + i, y + j, seed) < density) this.px(x + i, y + j, color);
      }
    }
    return this;
  }

  text(text: string, x: number, y: number, color: string, font: FontName): number {
    return drawText((rx, ry, rw, rh, c) => this.rect(rx, ry, rw, rh, c), text, x, y, color, font);
  }

  /** Testo centrato orizzontalmente su `cx`. */
  textCentered(text: string, cx: number, y: number, color: string, font: FontName): number {
    const w = textWidth(text, font);
    this.text(text, Math.round(cx - w / 2), y, color, font);
    return w;
  }

  /** Copia un'altra tela in (x, y). */
  draw(source: Pix, x: number, y: number): this {
    this.ctx.drawImage(source.canvas, x, y);
    return this;
  }

  /**
   * Contorno automatico: colora ogni pixel non pieno adiacente (in 4 direzioni) a un pixel pieno.
   * Le ombre semitrasparenti non contano come pieno, così non vengono contornate.
   */
  outline(color: string): this {
    const { width, height } = this.canvas;
    const data = this.ctx.getImageData(0, 0, width, height).data;
    const solid = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < width && y < height && (data[(y * width + x) * 4 + 3] ?? 0) >= 250;
    const marks: [number, number][] = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (solid(x, y)) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
          marks.push([x, y]);
        }
      }
    }
    this.ctx.fillStyle = color;
    for (const [x, y] of marks) {
      this.ctx.clearRect(x, y, 1, 1);
      this.ctx.fillRect(x, y, 1, 1);
    }
    return this;
  }

  /** Specchia orizzontalmente il contenuto. */
  flipped(): Pix {
    const out = new Pix(this.w, this.h);
    out.ctx.save();
    out.ctx.scale(-1, 1);
    out.ctx.drawImage(this.canvas, -this.w, 0);
    out.ctx.restore();
    return out;
  }
}
