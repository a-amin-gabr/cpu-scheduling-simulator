import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Panel } from "@/components/simulator/Panel";
import { useSim } from "@/components/simulator/store";
import { ALL_ALGORITHMS, compareAll } from "@/lib/scheduler/analysis";
import { ALGORITHM_LABELS, type Algorithm, type SimulationResult } from "@/lib/scheduler/types";
import { cn } from "@/lib/utils";
import { CHART, ChartTooltip, WorkloadBar } from "./shared";

const SHORT: Record<Algorithm, string> = {
  FCFS: "FCFS", SJF: "SJF", SRTF: "SRTF", RR: "RR",
  PRIORITY_NP: "Prio-NP", PRIORITY_P: "Prio-P", PRIORITY_RR: "Prio-RR", MLFQ: "MLFQ",
};

type Col = { key: string; label: string; get: (r: SimulationResult) => number; fmt: (n: number) => string; higher: boolean };
const COLS: Col[] = [
  { key: "wt", label: "Avg WT", get: (r) => r.avgWaiting, fmt: (n) => n.toFixed(2), higher: false },
  { key: "tat", label: "Avg TAT", get: (r) => r.avgTurnaround, fmt: (n) => n.toFixed(2), higher: false },
  { key: "rt", label: "Avg RT", get: (r) => r.avgResponse, fmt: (n) => n.toFixed(2), higher: false },
  { key: "util", label: "CPU Util %", get: (r) => r.cpuUtilization, fmt: (n) => n.toFixed(2), higher: true },
  { key: "thr", label: "Throughput", get: (r) => r.throughput, fmt: (n) => n.toFixed(3), higher: true },
  { key: "cs", label: "Ctx Switches", get: (r) => r.contextSwitches, fmt: (n) => String(n), higher: false },
];

export function Comparator() {
  const { processes, config, colorOf } = useSim();
  const [selected, setSelected] = useState<Algorithm[]>(ALL_ALGORITHMS);
  const rows = useMemo(
    () => compareAll(processes, config, ALL_ALGORITHMS.filter((a) => selected.includes(a)), config.quantum, config.contextSwitch),
    [processes, config, selected],
  );
  const T = Math.max(1, ...rows.map((r) => r.result.totalTime));
  const pct = (n: number) => `${(n / T) * 100}%`;
  const ticks = Array.from(new Set([0, Math.round(T / 4), Math.round(T / 2), Math.round((3 * T) / 4), T]));

  const extremes = COLS.map((c) => {
    const vals = rows.map((r) => c.get(r.result));
    const best = c.higher ? Math.max(...vals) : Math.min(...vals);
    const worst = c.higher ? Math.min(...vals) : Math.max(...vals);
    return { best, worst };
  });
  const chartData = rows.map((r) => ({
    name: SHORT[r.algorithm],
    "Avg Waiting": +r.result.avgWaiting.toFixed(2),
    "Avg Turnaround": +r.result.avgTurnaround.toFixed(2),
    "Avg Response": +r.result.avgResponse.toFixed(2),
  }));

  const toggle = (a: Algorithm) =>
    setSelected((s) => (s.includes(a) ? s.filter((x) => x !== a) : [...s, a]));

  return (
    <div className="space-y-6">
      <WorkloadBar />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Algorithms">
        {ALL_ALGORITHMS.map((a) => {
          const on = selected.includes(a);
          return (
            <button
              key={a}
              type="button"
              aria-pressed={on}
              title={ALGORITHM_LABELS[a]}
              onClick={() => toggle(a)}
              className={cn(
                "rounded-full border px-3 py-1 font-mono text-xs transition-colors",
                on ? "border-foreground bg-foreground text-background" : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {SHORT[a]}
            </button>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">Select at least one algorithm.</p>
      ) : (
        <>
          <Panel title="Stacked Gantt Charts · shared time scale">
            <div className="space-y-1.5">
              {rows.map(({ algorithm, result }) => (
                <div key={algorithm} className="grid grid-cols-[80px_minmax(0,1fr)_40px] items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold">{SHORT[algorithm]}</span>
                  <div className="relative h-7 overflow-hidden rounded-md bg-muted/40">
                    {result.blocks.map((b, i) => (
                      <div
                        key={i}
                        title={`${b.kind === "PROCESS" ? b.pid : b.kind === "IDLE" ? "Idle" : "Context switch"} [${b.start}, ${b.end})`}
                        className={cn(
                          "absolute inset-y-0 flex items-center justify-center overflow-hidden border-r border-card font-mono text-[9px] font-semibold",
                          b.kind === "PROCESS" && "text-proc-foreground",
                          b.kind === "CONTEXT_SWITCH" && "stripes bg-surface",
                          b.kind === "IDLE" && "bg-transparent",
                        )}
                        style={{
                          left: pct(b.start),
                          width: pct(b.end - b.start),
                          ...(b.kind === "PROCESS" ? { background: colorOf(b.pid) } : {}),
                        }}
                      >
                        {b.kind === "PROCESS" && b.end - b.start >= T / 40 ? b.pid : ""}
                      </div>
                    ))}
                  </div>
                  <span className="text-right font-mono text-[11px] tabular-nums text-muted-foreground">{result.totalTime}</span>
                </div>
              ))}
              <div className="grid grid-cols-[80px_minmax(0,1fr)_40px] gap-2">
                <span />
                <div className="relative h-4">
                  {ticks.map((m) => (
                    <span key={m} className="absolute -translate-x-1/2 font-mono text-[10px] tabular-nums text-muted-foreground first:translate-x-0 last:-translate-x-full" style={{ left: pct(m) }}>
                      {m}
                    </span>
                  ))}
                </div>
                <span className="text-right text-[10px] text-muted-foreground">end</span>
              </div>
            </div>
          </Panel>

          <Panel
            title="Comparison Matrix"
            actions={
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-best" />Best</span>
                <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-worst" />Worst</span>
              </div>
            }
          >
            <div className="-m-4 overflow-auto">
              <table className="w-full font-mono text-xs tabular-nums">
                <thead className="sticky top-0 z-10 bg-card">
                  <tr className="border-b text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-2 font-sans font-medium">Algorithm</th>
                    {COLS.map((c) => (
                      <th key={c.key} className="px-3 py-2 text-right font-sans font-medium">{c.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ algorithm, result }) => (
                    <tr key={algorithm} className="border-b transition-colors last:border-b-0 hover:bg-muted/50">
                      <td className="px-4 py-1.5 font-sans text-xs">{ALGORITHM_LABELS[algorithm]}</td>
                      {COLS.map((c, ci) => {
                        const v = c.get(result);
                        const ex = extremes[ci];
                        const isBest = rows.length > 1 && ex !== undefined && Math.abs(v - ex.best) < 1e-9 && ex.best !== ex.worst;
                        const isWorst = rows.length > 1 && ex !== undefined && Math.abs(v - ex.worst) < 1e-9 && ex.best !== ex.worst;
                        return (
                          <td key={c.key} className="px-3 py-1 text-right">
                            <span
                              className={cn(
                                "inline-block rounded px-1.5 py-0.5",
                                isBest && "bg-best/15 font-semibold text-best",
                                isWorst && "bg-worst/15 font-semibold text-worst",
                              )}
                            >
                              {c.fmt(v)}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Average Times by Algorithm">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 16, right: 16, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="var(--muted-foreground)" strokeOpacity={0.15} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "var(--muted-foreground)" }} stroke="transparent" tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "var(--muted-foreground)" }} stroke="transparent" tickLine={false} />
                  <RTooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar isAnimationActive={false} dataKey="Avg Waiting" fill={CHART.wt} radius={[2, 2, 0, 0]} />
                  <Bar isAnimationActive={false} dataKey="Avg Turnaround" fill={CHART.tat} radius={[2, 2, 0, 0]} />
                  <Bar isAnimationActive={false} dataKey="Avg Response" fill={CHART.rt} radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
