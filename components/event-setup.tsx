"use client";
import type { Dispatch, SetStateAction, FormEvent } from "react";
import { Check, CheckCheck, Clock3, Plus, Sparkles, Users } from "lucide-react";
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
      <section className="home-intro">
        <span className="uva-tag">Made for UVA</span>
        <h1>
          Text it your schedule.
          <br />
          It finds the time.
        </h1>
        <p className="intro-copy">
          Study group, club meeting, or a plan that finally leaves the group
          chat. Find your overlap without the back-and-forth.
        </p>
        <div className="conversation">
          <div className="chat-bubble">
            “Free after 6 except Tuesday.
            <br />
            Maybe Friday?”
          </div>
          <div className="chat-result">
            <span className="spark-icon">
              <Sparkles size={20} />
            </span>
            <div>
              <b>Got it. Here’s your week.</b>
              <span>You get the final say on every slot.</span>
            </div>
          </div>
          <div className="mini-week" aria-hidden="true">
            {["M", "T", "W", "T", "F"].map((day, d) => (
              <div key={d}>
                <span>{day}</span>
                {[0, 1, 2, 3].map((t) => (
                  <i
                    key={t}
                    className={
                      d === 1 || t === 0
                        ? "level-0"
                        : d === 4
                          ? "level-1"
                          : "level-2"
                    }
                  >
                    {d !== 1 &&
                      t !== 0 &&
                      (d === 4 ? "~" : <Check size={15} />)}
                  </i>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="home-benefits">
          <span>
            <Users size={18} />
            No accounts
          </span>
          <span>
            <CheckCheck size={18} />
            Always review first
          </span>
          <span>
            <Clock3 size={18} />
            All times Eastern
          </span>
        </div>
      </section>
      <section className="create-panel">
        <h2>Get your group together.</h2>
        <p className="muted">Start an event. Share one link. Find your time.</p>
        <form onSubmit={create}>
          <label htmlFor="event-name">What’s the plan?</label>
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
              <label htmlFor="start-time">No earlier than</label>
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
              <label htmlFor="end-time">No later than</label>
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
          <label htmlFor="duration">How long do you need?</label>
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
          <p className="form-note">
            <Clock3 size={15} />
            Eastern Time · Up to 14 days · 30-minute slots
          </p>
          <button
            type="submit"
            className="button primary full"
            disabled={!!busy}
          >
            <Plus size={18} />
            {busy === "Creating"
              ? "Creating event…"
              : "Create event & get link"}
          </button>
        </form>
        <div className="example-option">
          <span>Want to see it in action?</span>
          <button
            type="button"
            disabled={!!busy}
            onClick={(e) => {
              void create(e, true);
            }}
          >
            Explore an example
          </button>
        </div>
      </section>
    </div>
  );
}
