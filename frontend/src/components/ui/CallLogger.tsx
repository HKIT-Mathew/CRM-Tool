"use client";

import { engagements as engApi } from "@/lib/api";
import type { Activity } from "@/types";
import { PhoneCall, PhoneOff, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Props {
  engagementId: string;
  onLogged: (activity: Activity) => void;
  onClose: () => void;
}

export default function CallLogger({ engagementId, onLogged, onClose }: Props) {
  const [phase, setPhase] = useState<"setup" | "active" | "wrap-up">("setup");
  const [notes, setNotes] = useState("");
  const [elapsed, setElapsed] = useState(0); // seconds
  const [saving, setSaving] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function startCall() {
    setPhase("active");
    timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
  }

  function endCall() {
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase("wrap-up");
  }

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  function fmt(s: number) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  }

  async function save() {
    setSaving(true);
    try {
      const durationMinutes = Math.max(1, Math.round(elapsed / 60));
      const activity = await engApi.activities.create(engagementId, {
        activity_type: "call",
        subject: notes.trim() || "Phone call",
        body: notes.trim() || undefined,
        occurred_at: new Date().toISOString().split("T")[0],
        duration_minutes: durationMinutes,
      });
      onLogged(activity);
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* Timer display */}
        <div className={`flex flex-col items-center justify-center px-6 py-8 rounded-t-2xl transition-colors ${
          phase === "active" ? "bg-emerald-600 text-white" : "bg-slate-800 text-white"
        }`}>
          <div className="mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-white/20">
            {phase === "active" ? <PhoneCall size={28} /> : <PhoneOff size={28} />}
          </div>
          <p className="text-4xl font-bold font-mono tabular-nums">{fmt(elapsed)}</p>
          <p className="mt-1 text-sm opacity-75">
            {phase === "setup" ? "Ready to start call" : phase === "active" ? "Call in progress…" : "Call ended"}
          </p>
        </div>

        <div className="p-6 space-y-4">
          {phase === "setup" && (
            <button onClick={startCall}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors">
              <PhoneCall size={16} /> Start Call Timer
            </button>
          )}

          {phase === "active" && (
            <button onClick={endCall}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-500 py-3 text-sm font-semibold text-white hover:bg-red-600 transition-colors">
              <Square size={16} /> End Call
            </button>
          )}

          {(phase === "active" || phase === "wrap-up") && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Call Notes</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3}
                placeholder="What was discussed? Next steps?"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
            </div>
          )}

          {phase === "wrap-up" && (
            <div className="flex gap-3">
              <button onClick={save} disabled={saving}
                className="flex-1 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors">
                {saving ? "Saving…" : `Log ${Math.max(1, Math.round(elapsed / 60))} min call`}
              </button>
              <button onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                Discard
              </button>
            </div>
          )}

          {phase === "setup" && (
            <button onClick={onClose}
              className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
