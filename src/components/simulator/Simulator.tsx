import { useEffect, useState } from "react";
import { GanttChart } from "./GanttChart";
import { Inspector } from "./Inspector";
import { Metrics } from "./Metrics";
import { Playback } from "./Playback";
import { ProcessEditor } from "./ProcessEditor";
import { PresetPicker, SchedulerConfigPanel } from "./SchedulerConfig";
import { useSim } from "./store";

function Workspace() {
  const { result } = useSim();
  const T = result.totalTime;
  const [tick, setTick] = useState(T);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    setPlaying(false);
    setTick(result.totalTime);
  }, [result]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setTick((t) => {
        if (t >= T) {
          setPlaying(false);
          return t;
        }
        return t + 1;
      });
    }, 500 / speed);
    return () => window.clearInterval(id);
  }, [playing, speed, T]);

  return (
    <div className="min-w-0 space-y-6">
      <GanttChart tick={tick} onSeek={(t) => { setPlaying(false); setTick(t); }} />
      <Playback tick={tick} setTick={setTick} playing={playing} setPlaying={setPlaying} speed={speed} setSpeed={setSpeed} />
      <Inspector tick={tick} />
      <Metrics />
    </div>
  );
}

export function Simulator() {
  return (
      <div className="grid gap-6 lg:grid-cols-[372px_minmax(0,1fr)]">
        <aside className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1">
          <PresetPicker />
          <ProcessEditor />
          <SchedulerConfigPanel />
        </aside>
        <Workspace />
      </div>
  );
}
