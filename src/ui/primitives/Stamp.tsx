import type { CSSProperties, ReactNode } from "react";

type Tone = "terracotta" | "sage" | "teal" | "brick" | "ochre" | "ink";

const TONES: Record<Tone, string> = {
  terracotta: "text-terracotta",
  sage: "text-[#3f6a45]",
  teal: "text-teal",
  brick: "text-brick",
  ochre: "text-[#8a5d0b]",
  ink: "text-ink",
};

interface StampProps {
  children: ReactNode;
  tone?: Tone;
  rotate?: number;
  /** Anima l'effetto "timbro che cade". */
  animate?: boolean;
  className?: string;
}

/** Timbro di gomma: testo maiuscolo in Courier, bordo, leggera rotazione. */
export function Stamp({
  children,
  tone = "terracotta",
  rotate = -4,
  animate,
  className = "",
}: StampProps) {
  const style = { "--stamp-rot": `${rotate}deg` } as CSSProperties;
  return (
    <span
      className={`stamp text-xs ${TONES[tone]} ${animate ? "anim-thunk" : ""} ${className}`}
      style={style}
    >
      {children}
    </span>
  );
}
