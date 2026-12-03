import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  block?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary: "bg-terracotta text-white shadow-hard hover:bg-[#b84a34]",
  secondary: "bg-paper-light text-ink shadow-hard hover:bg-white",
  danger: "bg-brick text-white shadow-hard hover:bg-[#8a3f32]",
  ghost: "bg-transparent text-ink shadow-none underline-offset-4 hover:underline",
};

const SIZES: Record<Size, string> = {
  md: "min-h-11 px-4 py-2 text-base",
  lg: "min-h-14 px-6 py-3 text-lg",
};

export function Button({
  variant = "secondary",
  size = "md",
  block = false,
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  const border = variant === "ghost" ? "border-2 border-transparent" : "border-2 border-ink";
  const press =
    variant === "ghost"
      ? ""
      : "active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-transform duration-75";
  return (
    <button
      type={type}
      className={`pointer-events-auto inline-flex items-center justify-center gap-2 rounded-[3px] font-bold disabled:cursor-not-allowed disabled:opacity-50 ${border} ${press} ${VARIANTS[variant]} ${SIZES[size]} ${block ? "w-full" : ""} ${className}`}
      {...rest}
    />
  );
}
