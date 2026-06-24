"use client";

import { useState } from "react";
import { Check, X, CheckCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setMoveStatus } from "@/lib/actions/founder/model";
import type { StrategistMove, MoveStatus } from "@/lib/actions/founder/types";

const OPEN_STATUSES: MoveStatus[] = ["proposed", "accepted", "in_progress"];

const priorityStyles: Record<string, string> = {
  high: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  medium: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  low: "bg-slate-500/15 text-slate-300 border-slate-500/30",
};

const statusStyles: Record<string, string> = {
  accepted: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  in_progress: "bg-sky-500/15 text-sky-300 border-sky-500/30",
};

// The brain proposes moves; the founder accepts, progresses, or dismisses them.
export function StrategistMoves({ moves }: { moves: StrategistMove[] }) {
  const [items, setItems] = useState(moves);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const open = items.filter((m) => OPEN_STATUSES.includes(m.status));

  async function update(id: string, status: MoveStatus) {
    setBusyId(id);
    setError("");
    const res = await setMoveStatus(id, status);
    setBusyId(null);
    if (res.error) {
      setError(res.error);
      return;
    }
    setItems((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
  }

  if (!open.length) {
    return (
      <p className="text-gray-500 italic">
        No open moves. Run the weekly chief-of-staff pass to generate the next ones.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-rose-400">{error}</p>}
      {open.map((move) => {
        const busy = busyId === move.id;
        return (
          <div
            key={move.id}
            className="rounded-xl border border-gray-700 bg-white/5 p-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                      priorityStyles[move.priority] ?? priorityStyles.low
                    }`}
                  >
                    {move.priority} priority
                  </span>
                  {move.status !== "proposed" && (
                    <span
                      className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                        statusStyles[move.status] ?? ""
                      }`}
                    >
                      {move.status.replace("_", " ")}
                    </span>
                  )}
                  {move.source && (
                    <span className="text-xs text-gray-500">via {move.source}</span>
                  )}
                </div>
                <h4 className="font-semibold text-white">{move.title}</h4>
                {move.rationale && (
                  <p className="mt-1 text-sm text-gray-400">{move.rationale}</p>
                )}
              </div>
              {busy && (
                <Loader2 className="mt-1 h-4 w-4 shrink-0 animate-spin text-gray-400" />
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {move.status === "proposed" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => update(move.id, "accepted")}
                >
                  <Check className="h-4 w-4" /> Accept
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => update(move.id, "done")}
                >
                  <CheckCheck className="h-4 w-4" /> Mark done
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                className="text-gray-400 hover:text-white"
                onClick={() => update(move.id, "dismissed")}
              >
                <X className="h-4 w-4" /> Dismiss
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
