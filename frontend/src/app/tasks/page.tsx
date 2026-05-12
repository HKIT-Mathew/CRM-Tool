"use client";

import AppLayout from "@/components/ui/AppLayout";
import { tasks } from "@/lib/api";
import type { Task } from "@/types";
import { CheckCircle2, Circle, Flag, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const PRIORITY_STYLES: Record<string, string> = {
  high:   "text-red-500",
  medium: "text-amber-500",
  low:    "text-slate-300",
};

const PRIORITY_LABELS = ["high", "medium", "low"];

function isOverdue(task: Task): boolean {
  if (task.done || !task.due_date) return false;
  return task.due_date < new Date().toISOString().split("T")[0];
}

export default function TasksPage() {
  const router = useRouter();
  const [list, setList] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDone, setShowDone] = useState(false);

  // New task form
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("medium");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    fetchTasks();
  }, [router, showDone]);

  async function fetchTasks() {
    setLoading(true);
    tasks.list(showDone ? undefined : false).then(setList).finally(() => setLoading(false));
  }

  async function addTask() {
    if (!title.trim()) return;
    setAdding(true);
    try {
      const task = await tasks.create({ title, due_date: dueDate || undefined, priority });
      setList((prev) => [task, ...prev]);
      setTitle(""); setDueDate(""); setPriority("medium");
    } finally { setAdding(false); }
  }

  async function toggleDone(task: Task) {
    const updated = await tasks.update(task.id, { done: !task.done });
    setList((prev) => showDone
      ? prev.map((t) => t.id === updated.id ? updated : t)
      : prev.filter((t) => t.id !== updated.id)
    );
  }

  async function deleteTask(id: string) {
    await tasks.delete(id);
    setList((prev) => prev.filter((t) => t.id !== id));
  }

  const pending = list.filter((t) => !t.done);
  const done = list.filter((t) => t.done);

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Tasks</h1>
            <p className="mt-1 text-sm text-slate-500">{pending.length} pending</p>
          </div>
          <button
            onClick={() => setShowDone(!showDone)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${showDone ? "bg-slate-200 text-slate-700" : "border border-slate-200 text-slate-500 hover:bg-slate-50"}`}
          >
            {showDone ? "Hide completed" : "Show completed"}
          </button>
        </div>

        {/* Quick-add task */}
        <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
          <div className="flex gap-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTask()}
              placeholder="Add a task… (press Enter)"
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            >
              {PRIORITY_LABELS.map((p) => (
                <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
              ))}
            </select>
            <button
              onClick={addTask}
              disabled={adding || !title.trim()}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              <Plus size={16} /> Add
            </button>
          </div>
        </div>

        {/* Task list */}
        {loading ? (
          <div className="flex h-32 items-center justify-center text-slate-400">Loading…</div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-slate-300">
            <CheckCircle2 size={40} />
            <p className="mt-3 text-sm font-medium">No tasks. You're all caught up!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {list.map((task) => (
              <div
                key={task.id}
                className={`flex items-start gap-3 rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 transition-all ${
                  task.done ? "opacity-50 ring-slate-100" : isOverdue(task) ? "ring-red-200" : "ring-slate-100"
                }`}
              >
                <button onClick={() => toggleDone(task)} className="mt-0.5 shrink-0 text-slate-400 hover:text-blue-600 transition-colors">
                  {task.done ? <CheckCircle2 size={20} className="text-emerald-500" /> : <Circle size={20} />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`font-medium ${task.done ? "line-through text-slate-400" : "text-slate-900"}`}>
                    {task.title}
                  </p>
                  {task.notes && <p className="mt-0.5 text-sm text-slate-400">{task.notes}</p>}
                  <div className="mt-1 flex items-center gap-3">
                    {task.due_date && (
                      <span className={`text-xs font-medium ${
                        isOverdue(task) ? "text-red-500" : "text-slate-400"
                      }`}>
                        {isOverdue(task) ? "⚠ " : ""}Due {task.due_date}
                      </span>
                    )}
                    <Flag size={12} className={PRIORITY_STYLES[task.priority]} />
                    <span className="text-xs capitalize text-slate-300">{task.priority}</span>
                  </div>
                </div>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="shrink-0 text-slate-200 hover:text-red-400 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
