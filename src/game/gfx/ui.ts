/** Piccoli elementi nel mondo: indicatore sopra il bersaglio, targhette, cartello "CHIUSO". */
import { textWidth } from "./font";
import { C } from "./palette";
import { Pix } from "./pix";

/** Freccia che punta in basso, sopra il bersaglio più vicino. */
export function paintMarker(): Pix {
  const p = new Pix(11, 9);
  const rows = ["#########", ".#######.", "..#####..", "...###...", "....#...."];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row.charAt(x) === "#") p.px(x + 1, y + 1, C.ochre);
  });
  p.hline(2, 2, 3, C.ochreLight).px(2, 1, C.ochreLight);
  p.outline(C.ink);
  return p;
}

/** Targhetta col nome (carattere piccolo su carta). */
export function paintTag(text: string): Pix {
  const tw = textWidth(text, "small");
  const w = tw + 6;
  const h = 9;
  const p = new Pix(w, h + 1);
  p.rect(1, h, w - 1, 1, "rgba(43,42,51,0.35)");
  p.rect(1, 0, w - 2, h, C.ink).rect(0, 1, w, h - 2, C.ink);
  p.rect(1, 1, w - 2, h - 2, C.paperLight).hline(2, h - 2, w - 4, C.paperDark);
  p.text(text, 3, 2, C.ink, "small");
  return p;
}

/** Cartello rosso "CHIUSO" appeso alla porta. */
export function paintClosedTag(): Pix {
  const text = "CHIUSO";
  const tw = textWidth(text, "small");
  const w = tw + 6;
  const p = new Pix(w, 13);
  p.px(4, 0, C.ink)
    .px(5, 1, C.ink)
    .px(w - 5, 0, C.ink)
    .px(w - 6, 1, C.ink)
    .hline(5, 0, w - 10, C.ink);
  p.rect(1, 3, w - 2, 9, C.ink).rect(0, 4, w, 7, C.ink);
  p.rect(1, 4, w - 2, 7, C.flagRed).hline(1, 4, w - 2, "#d96a5f");
  p.text(text, 3, 5, C.paperLight, "small");
  p.rect(2, 12, w - 3, 1, "rgba(43,42,51,0.3)");
  return p;
}
