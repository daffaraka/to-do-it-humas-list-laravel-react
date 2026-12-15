interface CharacterCounterProps {
  current: number;
  max: number;
}

export function CharacterCounter({ current, max }: CharacterCounterProps) {
  const ratio = max > 0 ? current / max : 0;
  const colorClass =
    current > max
      ? "font-semibold text-red-500"
      : ratio >= 0.85
        ? "text-amber-500"
        : "text-textSecondary";

  return (
    <span className={`text-[11px] tabular-nums ${colorClass}`}>
      {current.toLocaleString("id-ID")} / {max.toLocaleString("id-ID")} karakter
    </span>
  );
}
