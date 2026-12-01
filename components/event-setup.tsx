"use client";
import type { Dispatch, SetStateAction, FormEvent } from "react";
import { CalendarDays, Clock3, Plus } from "lucide-react";
import { dayLabel, timeLabel, type EventDraft } from "@/lib/schedule";
export function EventSetup({
  config,
  setConfig,
  busy,
  create,
  error,
}: {
  config: EventDraft;
  setConfig: Dispatch<SetStateAction<EventDraft>>;
  busy: string;
  error?: string;
  create: (e: FormEvent, example?: boolean) => Promise<void>;
}) {
  const inputTimes = Array.from({ length: 49 }, (_, i) => i * 30);
  const minutes = config.endMinute - config.startMinute;
  return (
    <div className="home-layout">
      <div className="setup-intro">
        <h1 id="create-title">Create an event</h1>
      </div>
      <form
        className="create-panel"
        aria-labelledby="create-title"
        onSubmit={create}
      >
        <label htmlFor="event-name">Event name</label>
        <input
          id="event-name"
          required
          placeholder="e.g. Thursday study group"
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
        <div className="create-actions">
          <button
            type="submit"
            className="button primary"
            disabled={!!busy}
            aria-describedby={busy ? "create-message" : undefined}
          >
            <Plus size={18} />
            Create event
          </button>
          <button
            type="button"
            className="button outline"
            onClick={(e) => void create(e, true)}
            disabled={!!busy}
            aria-describedby={busy ? "create-message" : undefined}
          >
            Try example
          </button>
        </div>
        {(busy || error) && (
          <p
            id="create-message"
            className="action-message"
            role={error ? "alert" : "status"}
          >
            {error || "Creating your event…"}
          </p>
        )}
      </form>
      <aside className="setup-preview" aria-label="Event preview">
        <h2>{config.name.trim() || "Your event"}</h2>
        {config.startDate &&
          config.endDate &&
          config.startDate <= config.endDate && (
            <p className="preview-dates">
              <CalendarDays size={17} aria-hidden="true" />
              <span>
                {dayLabel(config.startDate, true)}
                {config.startDate !== config.endDate && (
                  <> – {dayLabel(config.endDate, true)}</>
                )}
              </span>
            </p>
          )}
        {minutes > 0 && (
          <div className="preview-time">
            <p>
              {timeLabel(config.startMinute)}–{timeLabel(config.endMinute)}
            </p>
            <span>
              <Clock3 size={16} aria-hidden="true" />
              {minutes % 60
                ? minutes + " min"
                : minutes / 60 + (minutes === 60 ? " hour" : " hours")}{" "}
              · Eastern Time
            </span>
          </div>
        )}
      </aside>
    </div>
  );
}
