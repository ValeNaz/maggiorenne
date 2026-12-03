interface BadgeProps {
  count: number;
  label: string;
  className?: string;
}

/** Pallino numerico (es. messaggi non letti). Nascosto se count <= 0. */
export function Badge({ count, label, className = "" }: BadgeProps) {
  if (count <= 0) return null;
  return (
    <span
      role="img"
      aria-label={label}
      className={`typed absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-ink bg-ochre px-1 text-xs font-bold text-ink ${className}`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}
