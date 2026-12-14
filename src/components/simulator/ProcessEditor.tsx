import { Plus, Shuffle, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { Burst, ProcessInput } from "@/lib/scheduler/types";
import { usesPriority } from "@/lib/scheduler/types";
import { NumInput, Panel } from "./Panel";
import { useSim } from "./store";

const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

export function ProcessEditor() {
  const { processes, setProcesses, burstMode, setBurstMode, config, colorOf } = useSim();
  const showPri = usesPriority(config.algorithm);

  const update = (i: number, patch: Partial<ProcessInput>) =>
    setProcesses(processes.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const setBurst = (i: number, k: number, d: number) => {
    const p = processes[i];
    if (!p) return;
    update(i, { bursts: p.bursts.map((b, j) => (j === k ? { ...b, duration: d } : b)) });
  };
  const nextPid = () => {
    let n = processes.length + 1;
    while (processes.some((p) => p.pid === `P${n}`)) n++;
    return `P${n}`;
  };
  const add = () =>
    setProcesses([
      ...processes,
      { pid: nextPid(), arrival: 0, priority: 1, bursts: [{ type: "CPU", duration: 5 }] },
    ]);
  const randomize = () => {
    const n = rnd(4, 6);
    setProcesses(
      Array.from({ length: n }, (_, i) => {
        const bursts: Burst[] = [{ type: "CPU", duration: rnd(1, 10) }];
        if (burstMode && Math.random() < 0.6) {
          bursts.push({ type: "IO", duration: rnd(2, 6) }, { type: "CPU", duration: rnd(1, 6) });
        }
        return { pid: `P${i + 1}`, arrival: rnd(0, 8), priority: rnd(1, 5), bursts };
      }),
    );
  };

  return (
    <Panel
      title="Process Table"
      actions={
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          CPU/I/O bursts
          <Switch checked={burstMode} onCheckedChange={setBurstMode} aria-label="CPU/I/O burst mode" />
        </label>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="pb-2 font-medium">PID</th>
              <th className="pb-2 font-medium">AT</th>
              {showPri && <th className="pb-2 font-medium">Pri</th>}
              <th className="pb-2 font-medium">{burstMode ? "Bursts" : "CPU"}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {processes.map((p, i) => (
              <tr key={i} className="border-t align-top">
                <td className="py-1.5 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="size-2.5 shrink-0 rounded-sm" style={{ background: colorOf(p.pid) }} />
                    <input
                      aria-label="PID"
                      value={p.pid}
                      onChange={(e) => update(i, { pid: e.target.value.slice(0, 6) })}
                      className="h-7 w-12 rounded border border-input bg-background px-1.5 font-mono text-xs"
                    />
                  </div>
                </td>
                <td className="py-1.5 pr-2">
                  <NumInput label="Arrival time" value={p.arrival} onChange={(n) => update(i, { arrival: n })} className="w-12" />
                </td>
                {showPri && (
                  <td className="py-1.5 pr-2">
                    <NumInput label="Priority" value={p.priority} onChange={(n) => update(i, { priority: n })} className="w-12" />
                  </td>
                )}
                <td className="py-1.5 pr-2">
                  {burstMode ? (
                    <div className="flex flex-wrap items-center gap-1">
                      {p.bursts.map((b, k) => (
                        <span key={k} className="flex items-center gap-1">
                          {k > 0 && <span className="text-muted-foreground">→</span>}
                          <span
                            className={
                              "flex items-center rounded border px-1 font-mono text-[10px] " +
                              (b.type === "CPU" ? "bg-secondary" : "border-dashed bg-background")
                            }
                          >
                            {b.type}:
                            <input
                              type="number"
                              min={1}
                              aria-label={`${b.type} burst ${k + 1}`}
                              value={b.duration}
                              onChange={(e) => setBurst(i, k, Math.max(1, Math.floor(Number(e.target.value)) || 1))}
                              className="h-6 w-8 bg-transparent px-0.5 font-mono tabular-nums outline-hidden"
                            />
                          </span>
                        </span>
                      ))}
                      <button
                        type="button"
                        className="rounded border border-dashed px-1 font-mono text-[10px] text-muted-foreground hover:text-foreground"
                        onClick={() =>
                          update(i, { bursts: [...p.bursts, { type: "IO", duration: 3 }, { type: "CPU", duration: 2 }] })
                        }
                      >
                        +IO/CPU
                      </button>
                      {p.bursts.length > 1 && (
                        <button
                          type="button"
                          aria-label="Remove last I/O and CPU pair"
                          className="text-muted-foreground hover:text-foreground"
                          onClick={() => update(i, { bursts: p.bursts.slice(0, -2) })}
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <NumInput label="CPU burst" min={1} value={p.bursts[0]?.duration ?? 1} onChange={(n) => setBurst(i, 0, n)} />
                  )}
                </td>
                <td className="py-1.5 text-right">
                  <button
                    type="button"
                    aria-label={`Delete ${p.pid}`}
                    onClick={() => setProcesses(processes.filter((_, j) => j !== i))}
                    className="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="outline" onClick={add} disabled={processes.length >= 12}>
          <Plus /> Add
        </Button>
        <Button size="sm" variant="outline" onClick={randomize}>
          <Shuffle /> Randomize
        </Button>
      </div>
    </Panel>
  );
}
