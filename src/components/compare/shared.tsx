import { Link } from "@tanstack/react-router";
import { NumInput } from "@/components/simulator/Panel";
import { useSim } from "@/components/simulator/store";

export const CHART = {
  wt: "var(--chart-1)",
  tat: "var(--chart-2)",
  rt: "var(--chart-3)",
  cs: "var(--chart-4)",
  util: "var(--chart-5)",
};


export function WorkloadBar({ showQuantum = true }: { showQuantum?: boolean }) {
  const { processes, config, setConfig } = useSim();
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border bg-card px-3 py-2 text-xs">
      <div className="min-w-0 text-muted-foreground">
        Workload: <span className="font-mono text-foreground">{processes.length} processes</span>{" "}
        · <span className="font-mono">{processes.map((p) => p.pid).join(", ")}</span>{" "}
        · <Link to="/" className="underline underline-offset-2 hover:text-foreground">edit in Simulator</Link>
      </div>
      <div className="ml-auto flex items-center gap-4">
        {showQuantum && (
          <label className="flex items-center gap-1.5 text-muted-foreground">
            Time quantum q
            <NumInput label="Time quantum" min={1} value={config.quantum} onChange={(n) => setConfig({ ...config, quantum: n })} />
          </label>
        )}
        <label className="flex items-center gap-1.5 text-muted-foreground">
          Dispatch latency cs
          <NumInput label="Dispatch latency" value={config.contextSwitch} onChange={(n) => setConfig({ ...config, contextSwitch: n })} />
        </label>
      </div>
    </div>
  );
}

type TipItem = { name?: string | number; value?: string | number; color?: string };
export function ChartTooltip({ active, payload, label, labelPrefix = "" }: { active?: boolean; payload?: TipItem[]; label?: string | number; labelPrefix?: string }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="min-w-40 rounded-lg border bg-popover px-3 py-2 text-[11px] text-popover-foreground shadow-lg">
      <div className="mb-1 font-mono font-semibold">{labelPrefix}{label}</div>
      {payload.map((p) => (
        <div key={String(p.name)} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 opacity-80"><span className="size-2 rounded-full" style={{ background: p.color }} />{p.name}</span>
          <span className="font-mono tabular-nums">{p.value}</span>
        </div>
      ))}
    </div>
  );
}
