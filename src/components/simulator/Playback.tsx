import { ChevronFirst, ChevronLast, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { useSim } from "./store";

export const SPEEDS = [0.5, 1, 2, 5];

export function Playback({
  tick,
  setTick,
  playing,
  setPlaying,
  speed,
  setSpeed,
}: {
  tick: number;
  setTick: (t: number) => void;
  playing: boolean;
  setPlaying: (p: boolean) => void;
  speed: number;
  setSpeed: (s: number) => void;
}) {
  const { result } = useSim();
  const T = result.totalTime;
  return (
    <div className="-mt-3 flex flex-col gap-3 rounded-lg border bg-card px-3 py-2 md:flex-row md:items-center">
      <div className="flex items-center gap-0.5 md:border-r md:pr-3">
        <Button size="icon" variant="ghost" className="size-8" aria-label="Reset" onClick={() => { setPlaying(false); setTick(0); }}>
          <ChevronFirst />
        </Button>
        <Button size="icon" variant="ghost" className="size-8" aria-label="Step back" onClick={() => setTick(Math.max(0, tick - 1))}>
          <SkipBack />
        </Button>
        <Button
          size="icon"
          className="size-8 rounded-full"
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => {
            if (!playing && tick >= T) setTick(0);
            setPlaying(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </Button>
        <Button size="icon" variant="ghost" className="size-8" aria-label="Step forward" onClick={() => setTick(Math.min(T, tick + 1))}>
          <SkipForward />
        </Button>
        <Button size="icon" variant="ghost" className="size-8" aria-label="Jump to end" onClick={() => { setPlaying(false); setTick(T); }}>
          <ChevronLast />
        </Button>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Slider
          aria-label="Tick"
          min={0}
          max={Math.max(1, T)}
          step={1}
          value={[tick]}
          onValueChange={(v) => setTick(v[0] ?? 0)}
          className="flex-1"
        />
        <span className="shrink-0 rounded-md border bg-surface px-2 py-0.5 font-mono text-xs tabular-nums">
          t = <span className="font-semibold">{tick}</span>
          <span className="text-muted-foreground"> / {T}</span>
        </span>
      </div>
      <div role="group" aria-label="Speed" className="flex shrink-0 gap-0.5 rounded-md border bg-surface p-0.5">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === speed}
            onClick={() => setSpeed(s)}
            className={cn(
              "rounded px-2 py-0.5 font-mono text-[11px] tabular-nums transition-colors",
              s === speed ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  );
}
