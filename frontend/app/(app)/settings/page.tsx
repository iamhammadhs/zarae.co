"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { TaskSetting } from "@/lib/types";

type Theme = "light" | "dark";

function getStoredTheme(): Theme | null {
  const t = localStorage.getItem("zarae-theme");
  return t === "light" || t === "dark" ? t : null;
}

function applyTheme(theme: Theme | null) {
  if (theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("zarae-theme", theme);
  } else {
    document.documentElement.removeAttribute("data-theme");
    localStorage.removeItem("zarae-theme");
  }
}

function Switch({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-60"
      style={{ background: checked ? "var(--text-primary)" : "var(--border)" }}
    >
      <span
        className="inline-block h-3.5 w-3.5 rounded-full transition-transform"
        style={{
          background: "var(--page)",
          transform: checked ? "translateX(18px)" : "translateX(3px)",
        }}
      />
    </button>
  );
}

export default function SettingsPage() {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<Theme | null>(null);
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);
  const [tasks, setTasks] = useState<TaskSetting[]>([]);
  const [intervalDrafts, setIntervalDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    setTheme(getStoredTheme());
    setSystemPrefersDark(window.matchMedia("(prefers-color-scheme: dark)").matches);
    loadTasks();
  }, []);

  function loadTasks() {
    api
      .get<TaskSetting[]>("/settings/tasks")
      .then((res) => {
        setTasks(res.data);
        const drafts: Record<string, string> = {};
        for (const t of res.data) drafts[t.task_key] = String(Math.round(t.interval_seconds / 60));
        setIntervalDrafts(drafts);
      })
      .catch((err) => setError(errorMessage(err, "Failed to load task settings")));
  }

  function handleThemeToggle(dark: boolean) {
    const next: Theme = dark ? "dark" : "light";
    setTheme(next);
    applyTheme(next);
  }

  async function toggleTask(task: TaskSetting) {
    try {
      const res = await api.patch<TaskSetting>(`/settings/tasks/${task.task_key}`, { enabled: !task.enabled });
      setTasks((prev) => prev.map((t) => (t.task_key === task.task_key ? res.data : t)));
    } catch (err) {
      setError(errorMessage(err, "Failed to update task"));
    }
  }

  async function saveInterval(task: TaskSetting) {
    const minutes = Number(intervalDrafts[task.task_key]);
    if (!Number.isFinite(minutes) || minutes < 1) {
      setError("Interval must be at least 1 minute");
      return;
    }
    const interval_seconds = Math.round(minutes * 60);
    if (interval_seconds === task.interval_seconds) return;

    try {
      const res = await api.patch<TaskSetting>(`/settings/tasks/${task.task_key}`, { interval_seconds });
      setTasks((prev) => prev.map((t) => (t.task_key === task.task_key ? res.data : t)));
      setError(null);
    } catch (err) {
      setError(errorMessage(err, "Failed to update interval"));
    }
  }

  const isDark = theme ? theme === "dark" : systemPrefersDark;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-text-primary">Settings</h1>
        <p className="mt-0.5 text-sm text-text-muted">Appearance and background jobs.</p>
      </div>

      {error && (
        <p className="text-sm" style={{ color: "var(--series-8)" }}>
          {error}
        </p>
      )}

      <section
        className="rounded-lg border p-4"
        style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
      >
        <h2 className="text-sm font-semibold text-text-primary">Appearance</h2>
        <p className="mt-0.5 text-xs text-text-muted">
          Follows your system setting until you switch it here.
        </p>

        {mounted && (
          <div className="mt-3 flex items-center gap-3">
            <Switch checked={isDark} onChange={handleThemeToggle} />
            <span className="text-sm text-text-secondary">Dark mode</span>
          </div>
        )}
      </section>

      <section
        className="rounded-lg border"
        style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
      >
        <div className="border-b p-4" style={{ borderColor: "var(--border)" }}>
          <h2 className="text-sm font-semibold text-text-primary">Background jobs</h2>
          <p className="mt-0.5 text-xs text-text-muted">
            Celery tasks that run automatically on a schedule.
          </p>
        </div>

        {tasks.length === 0 && <p className="p-4 text-sm text-text-muted">No scheduled tasks.</p>}

        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex items-center justify-between gap-4 border-b px-4 py-3 last:border-b-0"
            style={{ borderColor: "var(--border)" }}
          >
            <div className="min-w-0">
              <p className="text-sm text-text-primary">{task.display_name}</p>
              <p className="mt-0.5 text-xs text-text-muted">
                {task.last_run_at ? `Last ran ${formatDateTime(task.last_run_at)}` : "Hasn't run yet"}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-4">
              <label className="flex items-center gap-1.5 text-sm text-text-secondary">
                Runs every
                <input
                  type="number"
                  min={1}
                  value={intervalDrafts[task.task_key] ?? ""}
                  onChange={(e) =>
                    setIntervalDrafts((prev) => ({ ...prev, [task.task_key]: e.target.value }))
                  }
                  onBlur={() => saveInterval(task)}
                  disabled={!task.enabled}
                  className="tabular w-16 rounded-md border px-2 py-1 text-sm disabled:opacity-60"
                  style={{ borderColor: "var(--border)", background: "var(--page)" }}
                />
                min
              </label>

              <Switch checked={task.enabled} onChange={() => toggleTask(task)} />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
