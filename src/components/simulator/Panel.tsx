import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({
  title,
  actions,
  children,
  className,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-lg border bg-card", className)}>
      <header className="flex min-h-11 items-center justify-between gap-2 border-b px-4 py-2.5">
        <h2 className="section-label">
          {title}
        </h2>
        {actions}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function NumInput({
  value,
  onChange,
  min = 0,
  className,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  className?: string;
  label: string;
}) {
  return (
    <input
      type="number"
      aria-label={label}
      min={min}
      value={value}
      onChange={(e) => {
        const n = Math.floor(Number(e.target.value));
        onChange(Number.isFinite(n) ? Math.max(min, n) : min);
      }}
      className={cn(
        "h-7 w-14 rounded border border-input bg-background px-1.5 font-mono text-xs tabular-nums outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    />
  );
}
