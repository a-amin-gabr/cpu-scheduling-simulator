import { useMemo, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Panel } from "@/components/simulator/Panel";
import { useSim } from "@/components/simulator/store";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { quantumSweep } from "@/lib/scheduler/analysis";
import { CHART, ChartTooltip } from "./shared";
import { Link } from "@tanstack/react-router";

const axisTick = { fontSize: 11, fontFamily: "var(--font-mono)", fill: "var(--muted-foreground)" };

export function QuantumLab() {
  const { processes, config, setConfig } = useSim();
  const [showUtil, setShowUtil] = useState(true);
  const sweep = useMemo(() => quantumSweep(processes, config, config.contextSwitch), [processes, config]);
  const data = sweep.points.map((p) => ({
    q: p.q,
    "Avg Waiting": +p.avgWaiting.toFixed(2),
    "Avg Turnaround": +p.avgTurnaround.toFixed(2),
    "Avg Response": +p.avgResponse.toFixed(2),
    "Context Switches": p.contextSwitches,
    "CPU Util %": +p.cpuUtilization.toFixed(2),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border bg-card px-3 py-2 text-xs">
        <div className="min-w-0 text-muted-foreground">
          Round Robin on <span className="font-mono text-foreground">{processes.length} processes</span>, q = 1…{sweep.qMax}{" "}
          · <Link to="/" className="underline underline-offset-2 hover:text-foreground">edit workload</Link>
        </div>
        <label className="ml-auto flex items-center gap-3 text-muted-foreground">
          Dispatch latency cs
          <Slider
            aria-label="Dispatch latency"
            className="w-40"
            min={0}
            max={5}
            step={1}
            value={[config.contextSwitch]}
            onValueChange={([v]) => setConfig({ ...config, contextSwitch: v ?? 0 })}
          />
          <span className="w-6 font-mono tabular-nums text-foreground">{config.contextSwitch}</span>
        </label>
      </div>

      <div role="status" className="rounded-md border border-l-4 border-l-best bg-card px-3 py-2.5 text-sm">
        <span className="font-semibold">Insight: </span>
        Lowest average waiting time is <span className="font-mono font-semibold">{sweep.bestWaiting.toFixed(2)}</span> at{" "}
        <span className="font-mono font-semibold">q = {sweep.bestQ}</span>.{" "}
        {sweep.convergeQ !== null ? (
          <>From <span className="font-mono font-semibold">q = {sweep.convergeQ}</span> upward, Round Robin produces exactly the FCFS schedule.</>
        ) : (
          <>Round Robin does not reduce to FCFS within this range (I/O or arrivals keep the order different).</>
        )}
        {config.contextSwitch > 0 && (
          <> With cs = {config.contextSwitch}, CPU utilization ranges from {Math.min(...sweep.points.map((p) => p.cpuUtilization)).toFixed(1)}% to {Math.max(...sweep.points.map((p) => p.cpuUtilization)).toFixed(1)}%.</>
        )}
      </div>

      <Panel title="Metrics vs Time Quantum">
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 28, right: 24, left: 16, bottom: 16 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="var(--muted-foreground)" strokeOpacity={0.15} vertical={false} />
              <XAxis dataKey="q" tick={axisTick} stroke="transparent" tickLine={false} label={{ value: "quantum q", position: "insideBottom", offset: -4, fontSize: 11, fill: "var(--muted-foreground)" }} />
              <YAxis yAxisId="time" tick={axisTick} stroke="transparent" tickLine={false} label={{ value: "ticks", angle: -90, position: "insideLeft", offset: 16, fontSize: 11, fill: "var(--muted-foreground)" }} />
              <YAxis yAxisId="cs" orientation="right" allowDecimals={false} tick={axisTick} stroke="transparent" tickLine={false} label={{ value: "context switches", angle: 90, position: "insideRight", offset: 10, fontSize: 11, fill: "var(--muted-foreground)" }} />
              <RTooltip content={<ChartTooltip labelPrefix="q = " />} />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              <ReferenceLine yAxisId="time" x={sweep.bestQ} stroke="var(--best)" strokeDasharray="4 3" />
              {sweep.convergeQ !== null && <ReferenceLine yAxisId="time" x={sweep.convergeQ} stroke="var(--muted-foreground)" strokeDasharray="2 3" label={{ value: "= FCFS", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />}
              <Line isAnimationActive={false} yAxisId="time" type="monotone" dataKey="Avg Waiting" stroke={CHART.wt} strokeWidth={2} dot={{ r: 2.5 }} />
              <Line isAnimationActive={false} yAxisId="time" type="monotone" dataKey="Avg Turnaround" stroke={CHART.tat} strokeWidth={2} dot={{ r: 2.5 }} />
              <Line isAnimationActive={false} yAxisId="time" type="monotone" dataKey="Avg Response" stroke={CHART.rt} strokeWidth={2} dot={{ r: 2.5 }} />
              <Line isAnimationActive={false} yAxisId="cs" type="stepAfter" dataKey="Context Switches" stroke={CHART.cs} strokeWidth={2} strokeDasharray="5 3" dot={{ r: 2.5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel
        title="CPU Utilization vs Time Quantum"
        actions={
          <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
            Show <Switch checked={showUtil} onCheckedChange={setShowUtil} aria-label="Show CPU utilization chart" />
          </label>
        }
      >
        {showUtil ? (
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 12, right: 24, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="var(--muted-foreground)" strokeOpacity={0.15} vertical={false} />
                <XAxis dataKey="q" tick={axisTick} stroke="transparent" tickLine={false} />
                <YAxis domain={["auto", 100]} tick={axisTick} stroke="transparent" tickLine={false} unit="%" />
                <RTooltip content={<ChartTooltip labelPrefix="q = " />} />
                <Line isAnimationActive={false} type="monotone" dataKey="CPU Util %" stroke={CHART.util} strokeWidth={2} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Hidden.</p>
        )}
      </Panel>
    </div>
  );
}
