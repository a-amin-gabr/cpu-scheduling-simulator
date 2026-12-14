import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { simulate } from "@/lib/scheduler/engine";
import { PRESETS, DEFAULT_CONFIG } from "@/lib/scheduler/presets";
import type { ProcessInput, SchedulerConfig, SimulationResult } from "@/lib/scheduler/types";

interface SimStore {
  processes: ProcessInput[];
  setProcesses: (p: ProcessInput[]) => void;
  config: SchedulerConfig;
  setConfig: (c: SchedulerConfig) => void;
  burstMode: boolean;
  setBurstMode: (b: boolean) => void;
  presetId: string | null;
  loadPreset: (id: string) => void;
  result: SimulationResult;
  colorOf: (pid: string | null) => string;
}

const Ctx = createContext<SimStore | null>(null);
const first = PRESETS[0];

export function SimProvider({ children }: { children: ReactNode }) {
  const [processes, setP] = useState<ProcessInput[]>(first?.processes ?? []);
  const [config, setC] = useState<SchedulerConfig>(first?.config ?? DEFAULT_CONFIG);
  const [burstMode, setB] = useState(first?.burstMode ?? false);
  const [presetId, setPresetId] = useState<string | null>(first?.id ?? null);

  const result = useMemo(() => simulate(processes, config), [processes, config]);
  const colorMap = useMemo(() => {
    const m = new Map<string, number>();
    processes.forEach((p, i) => m.set(p.pid, (i % 8) + 1));
    return m;
  }, [processes]);

  const value: SimStore = {
    processes,
    setProcesses: (p) => {
      setP(p);
      setPresetId(null);
    },
    config,
    setConfig: (c) => {
      setC(c);
      setPresetId(null);
    },
    burstMode,
    setBurstMode: (b) => {
      setB(b);
      if (!b) setP(processes.map((p) => ({ ...p, bursts: p.bursts.slice(0, 1) })));
      setPresetId(null);
    },
    presetId,
    loadPreset: (id) => {
      const preset = PRESETS.find((x) => x.id === id);
      if (!preset) return;
      setP(preset.processes.map((p) => ({ ...p, bursts: p.bursts.map((b) => ({ ...b })) })));
      setC({ ...preset.config, mlfqQueues: preset.config.mlfqQueues.map((q) => ({ ...q })) });
      setB(preset.burstMode);
      setPresetId(id);
    },
    result,
    colorOf: (pid) => (pid ? `var(--proc-${colorMap.get(pid) ?? 1})` : "var(--muted)"),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSim() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSim must be used inside SimProvider");
  return v;
}
