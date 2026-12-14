import { Link } from "@tanstack/react-router";
import { Cpu, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function AppHeader() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };
  const tab =
    "rounded px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground";
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Cpu className="size-4 shrink-0" />
          <h1 className="truncate text-sm font-semibold tracking-tight">CPU Scheduling Simulator &amp; Comparator</h1>
        </div>
        <nav className="ml-auto flex items-center gap-1 rounded-md border bg-surface p-0.5">
          {[
            { to: "/", label: "Simulator" },
            { to: "/comparator", label: "Comparator" },
            { to: "/quantum-lab", label: "Quantum Lab" },
          ].map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={tab}
              activeOptions={{ exact: true }}
              activeProps={{ className: "bg-background text-foreground shadow-xs" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={toggle}
          aria-label="Toggle theme"
          className="inline-flex size-8 items-center justify-center rounded-md border text-muted-foreground hover:text-foreground"
        >
          {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>
      </div>
    </header>
  );
}
