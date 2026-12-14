import { Panel } from "./Panel";
import { useSim } from "./store";

const f = (n: number) => n.toFixed(2);

export function Metrics() {
  const { result, colorOf } = useSim();
  const kpis = [
    { label: "CPU Utilization", value: f(result.cpuUtilization), unit: "%" },
    { label: "Throughput", value: f(result.throughput), unit: "proc/t" },
    { label: "Avg Turnaround", value: f(result.avgTurnaround), unit: "t" },
    { label: "Avg Waiting", value: f(result.avgWaiting), unit: "t" },
    { label: "Avg Response", value: f(result.avgResponse), unit: "t" },
    { label: "Context Switches", value: String(result.contextSwitches), unit: "" },
  ];
  const num = "px-3 py-1.5 text-right";
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 divide-y rounded-lg border bg-card sm:grid-cols-3 sm:divide-y-0 xl:grid-cols-6 xl:divide-x">
        {kpis.map((k) => (
          <div key={k.label} className="px-4 py-3">
            <div className="section-label">{k.label}</div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums">
              {k.value}
              {k.unit && <span className="ml-1 text-xs font-normal text-muted-foreground">{k.unit}</span>}
            </div>
          </div>
        ))}
      </div>
      <Panel title="Per-Process Results">
        <div className="-m-4 max-h-96 overflow-auto">
          <table className="w-full font-mono text-xs tabular-nums">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b text-[10px] uppercase tracking-wider text-muted-foreground">
                {["PID", "AT", "CPU", "I/O", "CT", "TAT", "WT", "RT"].map((h, i) => (
                  <th key={h} className={i === 0 ? "px-4 py-2 text-left font-sans font-medium" : "px-3 py-2 text-right font-sans font-medium"}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.metrics.map((m, i) => (
                <tr key={i} className="border-b transition-colors hover:bg-muted/50">
                  <td className="px-4 py-1.5">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <span className="size-2 rounded-full" style={{ background: colorOf(m.pid) }} />
                      {m.pid}
                    </span>
                  </td>
                  <td className={num}>{m.arrival}</td>
                  <td className={num}>{m.cpu}</td>
                  <td className={num}>{m.io}</td>
                  <td className={num}>{m.completion}</td>
                  <td className={num}>{m.turnaround}</td>
                  <td className={num}>{m.waiting}</td>
                  <td className={num}>{m.response}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className="px-4 py-2 font-sans text-muted-foreground">Average</td>
                <td colSpan={4} />
                <td className={num}>{f(result.avgTurnaround)}</td>
                <td className={num}>{f(result.avgWaiting)}</td>
                <td className={num}>{f(result.avgResponse)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
