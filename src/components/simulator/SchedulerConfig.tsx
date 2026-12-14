import { Plus, Trash2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ALGORITHM_LABELS, usesAging, usesPriority, usesQuantum, type Algorithm } from "@/lib/scheduler/types";
import { PRESETS } from "@/lib/scheduler/presets";
import { NumInput, Panel } from "./Panel";
import { useSim } from "./store";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

export function PresetPicker() {
  const { presetId, loadPreset } = useSim();
  const current = PRESETS.find((p) => p.id === presetId);
  return (
    <Panel title="Lecture Preset">
      <Select value={presetId ?? ""} onValueChange={loadPreset}>
        <SelectTrigger aria-label="Lecture preset" className="h-8 text-xs">
          <SelectValue placeholder="Custom workload — pick a preset" />
        </SelectTrigger>
        <SelectContent>
          {PRESETS.map((p) => (
            <SelectItem key={p.id} value={p.id} className="text-xs">
              {p.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="mt-2 text-xs text-muted-foreground">
        {current ? current.description : "Edited workload. Load a preset to reset."}
      </p>
    </Panel>
  );
}

export function SchedulerConfigPanel() {
  const { config, setConfig } = useSim();
  const set = (patch: Partial<typeof config>) => setConfig({ ...config, ...patch });
  const a = config.algorithm;
  const queues = config.mlfqQueues;
  const setQueue = (i: number, patch: Partial<(typeof queues)[number]>) =>
    set({ mlfqQueues: queues.map((q, j) => (j === i ? { ...q, ...patch } : q)) });

  return (
    <Panel title="Scheduler Config">
      <Select value={a} onValueChange={(v) => set({ algorithm: v as Algorithm })}>
        <SelectTrigger aria-label="Algorithm" className="h-8 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(ALGORITHM_LABELS) as Algorithm[]).map((k) => (
            <SelectItem key={k} value={k} className="text-xs">
              {ALGORITHM_LABELS[k]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="mt-2 divide-y">
        {usesQuantum(a) && (
          <Row label="Time quantum (q)">
            <NumInput label="Time quantum" min={1} value={config.quantum} onChange={(n) => set({ quantum: n })} />
          </Row>
        )}
        <Row label="Dispatch latency (cs ticks)">
          <NumInput label="Dispatch latency" value={config.contextSwitch} onChange={(n) => set({ contextSwitch: n })} />
        </Row>
        {usesPriority(a) && (
          <Row label={config.lowerIsHigher ? "Lower number = higher priority" : "Higher number = higher priority"}>
            <Switch
              aria-label="Invert priority order"
              checked={!config.lowerIsHigher}
              onCheckedChange={(v) => set({ lowerIsHigher: !v })}
            />
          </Row>
        )}
        {usesAging(a) && (
          <Row label="Aging">
            <div className="flex items-center gap-2">
              {config.aging && (
                <span className="flex items-center gap-1 text-muted-foreground">
                  every
                  <NumInput label="Aging interval" min={1} value={config.agingInterval} onChange={(n) => set({ agingInterval: n })} className="w-12" />
                  ticks
                </span>
              )}
              <Switch aria-label="Aging" checked={config.aging} onCheckedChange={(v) => set({ aging: v })} />
            </div>
          </Row>
        )}
      </div>
      {a === "MLFQ" && (
        <div className="mt-3 rounded border bg-surface p-2">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Queues</span>
            <button
              type="button"
              disabled={queues.length >= 5}
              onClick={() => set({ mlfqQueues: [...queues, { type: "FCFS", quantum: 0 }] })}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40"
            >
              <Plus className="size-3" /> Add queue
            </button>
          </div>
          {queues.map((q, i) => (
            <div key={i} className="flex items-center gap-2 py-1 text-xs">
              <span className="w-6 font-mono font-semibold">Q{i}</span>
              <Select value={q.type} onValueChange={(v) => setQueue(i, { type: v as "RR" | "FCFS", quantum: v === "RR" ? q.quantum || 8 : 0 })}>
                <SelectTrigger aria-label={`Q${i} policy`} className="h-7 w-20 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RR" className="text-xs">RR</SelectItem>
                  <SelectItem value="FCFS" className="text-xs">FCFS</SelectItem>
                </SelectContent>
              </Select>
              {q.type === "RR" ? (
                <span className="flex items-center gap-1 text-muted-foreground">
                  q=<NumInput label={`Q${i} quantum`} min={1} value={q.quantum} onChange={(n) => setQueue(i, { quantum: n })} className="w-12" />
                </span>
              ) : (
                <span className="text-muted-foreground">runs to completion</span>
              )}
              <button
                type="button"
                aria-label={`Remove Q${i}`}
                disabled={queues.length <= 1}
                onClick={() => set({ mlfqQueues: queues.filter((_, j) => j !== i) })}
                className="ml-auto text-muted-foreground hover:text-foreground disabled:opacity-30"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
