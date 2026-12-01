"use client";
import type { Dispatch, SetStateAction, FormEvent } from "react";
import { Check, Plus } from "lucide-react";
import { Legend } from "./schedule-grid";
import { timeLabel, type EventConfig } from "@/lib/schedule";
export function EventSetup({
  config,
  setConfig,
  busy,
  create,
}: {
  config: EventConfig;
  setConfig: Dispatch<SetStateAction<EventConfig>>;
  busy: string;
  create: (e: FormEvent, example?: boolean) => Promise<void>;
}) {
  const inputTimes = Array.from({ length: 49 }, (_, i) => i * 30);
  return (
    <div className="home-layout">
      <section className="create-panel">
        <h1>Create an event</h1>
        <p className="setup-purpose">Find a time your group can meet.</p>
        <form onSubmit={create}>
          <label htmlFor="event-name">Event name</label>
          <input
            id="event-name"
            required
            maxLength={100}
            value={config.name}
            onChange={(e) => setConfig({ ...config, name: e.target.value })}
          />
          <div className="field-row">
            <div>
              <label htmlFor="start-date">First day</label>
              <input
                id="start-date"
                type="date"
                required
                value={config.startDate}
                onChange={(e) =>
                  setConfig({ ...config, startDate: e.target.value })
                }
              />
            </div>
            <div>
              <label htmlFor="end-date">Last day</label>
              <input
                id="end-date"
                type="date"
                required
                min={config.startDate}
                value={config.endDate}
                onChange={(e) =>
                  setConfig({ ...config, endDate: e.target.value })
                }
              />
            </div>
          </div>
          <div className="field-row">
            <div>
              <label htmlFor="start-time">Start time (ET)</label>
              <select
                id="start-time"
                value={config.startMinute}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    startMinute: Number(e.target.value),
                  })
                }
              >
                {inputTimes.slice(0, -1).map((t) => (
                  <option key={t} value={t}>
                    {timeLabel(t)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="end-time">End time (ET)</label>
              <select
                id="end-time"
                value={config.endMinute}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    endMinute: Number(e.target.value),
                  })
                }
              >
                {inputTimes.slice(1).map((t) => (
                  <option key={t} value={t}>
                    {t === 1440 ? "Midnight" : timeLabel(t)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <label htmlFor="duration">Meeting length</label>
          <select
            id="duration"
            value={config.duration}
            onChange={(e) =>
              setConfig({ ...config, duration: Number(e.target.value) })
            }
          >
            {[30, 60, 90, 120, 180, 240].map((t) => (
              <option key={t} value={t}>
                {t < 60
                  ? "30 minutes"
                  : `${t / 60} ${t === 60 ? "hour" : "hours"}`}
              </option>
            ))}
          </select>
          <div className="create-actions">
            <button type="submit" className="button primary" disabled={!!busy}>
              <Plus size={18} />
              {busy === "Creating" ? "Creating event…" : "Create event"}
            </button>
            <button
              type="button"
              className="button outline"
              onClick={(e) => void create(e, true)}
              disabled={!!busy}
            >
              Try example
            </button>
          </div>
        </form>
      </section>
      <aside className="setup-example" aria-label="Example availability">
        <h2>Study group, finals week</h2>
        <blockquote>“Free after 6 except Tuesday. Maybe Friday?”</blockquote>
        <div className="mini-week" aria-hidden="true">
          <div className="mini-times">
            <span>ET</span>
            {[17, 18, 19, 20, 21].map((hour) => (
              <span key={hour}>{timeLabel(hour * 60)}</span>
            ))}
          </div>
          {["Mon", "Tue", "Wed", "Thu", "Fri"].map((day, column) => (
            <div key={day}>
              <span>{day}</span>
              {[0, 1, 2, 3, 4].map((row) => {
                const level =
                  column === 1 || row === 0 ? 0 : column === 4 ? 1 : 2;
                return (
                  <i className={"level-" + level} key={row}>
                    {level === 2 ? (
                      <Check size={16} />
                    ) : level === 1 ? (
                      "~"
                    ) : (
                      "·"
                    )}
                  </i>
                );
              })}
            </div>
          ))}
        </div>
        <Legend />
      </aside>
    </div>
  );
}
