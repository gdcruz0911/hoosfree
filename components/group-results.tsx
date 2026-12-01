"use client";
import { useState } from "react";
import { CalendarDays, Copy, Sparkles, Star, Users, X } from "lucide-react";
import {
  datesFor,
  dayLabel,
  levelNames,
  pickReason,
  rankTimes,
  timeLabel,
  type GroupEvent,
  type Level,
  type Person,
  type Pick,
} from "@/lib/schedule";
import { AvailabilityGrid } from "./schedule-grid";
export function GroupResults({
  event,
  busy,
  onPick,
  onAddAvailability,
  onRefresh,
  onInvite,
  onToggleStar,
}: {
  event: GroupEvent;
  busy: string;
  onPick: (pick: Pick) => void;
  onAddAvailability: () => void;
  onRefresh: () => Promise<void>;
  onInvite: () => Promise<void>;
  onToggleStar: (person: Person) => Promise<void>;
}) {
  const [inspected, setInspected] = useState<number | null>(null);
  const picks = rankTimes(event.config, event.people),
    days = datesFor(event.config);
  return (
    <section id="results-panel" role="tabpanel" aria-labelledby="results-tab">
      <div className="results-title">
        <h2 id="best-times" tabIndex={-1}>Best times</h2>
        <span className="duration-pill">
          {event.config.duration} min · Eastern Time
        </span>
      </div>
      {picks.length ? (
        <div className="picks">
          {picks.map((pick, index) => (
            <article
              className={`pick-card ${index === 0 ? "best" : ""}`}
              key={pick.date + pick.start}
            >
              <div className="pick-top">
                <span>{dayLabel(pick.date, true)}</span>
                {index === 0 && (
                  <span className="best-label">
                    <Sparkles size={16} />
                    Best fit
                  </span>
                )}
              </div>
              <h3>
                {timeLabel(pick.start)}–{timeLabel(pick.end)}
              </h3>
              <p>{pickReason(pick, event.people)}</p>
              <button
                className={`button ${index === 0 ? "orange" : "outline"}`}
                onClick={() => onPick(pick)}
              >
                Pick this time
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <CalendarDays size={32} />
          <h3>
            {event.people.length
              ? "No shared time just yet."
              : "You’re the first one here."}
          </h3>
          <p>
            {event.people.length
              ? event.organizer
                ? "Ask the group to update their times, or change who is required below."
                : "Update any times you can make and ask your group to do the same."
              : "Add your times and share the invite link. The best times will appear here as people respond."}
          </p>
          <button className="button primary" onClick={onAddAvailability}>
            Add your availability
          </button>
        </div>
      )}
      <div className="results-lower">
        <section className="heatmap-panel">
          <div className="section-heading">
            <div>
              <h2>Group availability</h2>
            </div>
            <button
              className="refresh"
              disabled={!!busy}
              aria-describedby={busy ? "results-update" : undefined}
              onClick={onRefresh}
            >
              Refresh
            </button>
          </div>
          <p id="results-update" className="results-update" role="status">
            {busy === "Refreshing"
              ? "Refreshing results…"
              : busy === "Updating"
                ? "Updating who’s required…"
                : busy
                  ? "Wait for the current action to finish."
                  : ""}
          </p>
          <div className="heat-legend">
            <span>Fewer</span>
            <i />
            <span>More available</span>
            <span className="heat-note">Select a time for names</span>
          </div>
          <AvailabilityGrid
            config={event.config}
            people={event.people}
            onInspect={setInspected}
            selected={inspected}
          />
          {inspected !== null && (
            <div className="slot-details" aria-live="polite">
              <div>
                <b>
                  {dayLabel(
                    days[
                      Math.floor(
                        inspected /
                          ((event.config.endMinute - event.config.startMinute) /
                            30),
                      )
                    ],
                    true,
                  )}
                  ,{" "}
                  {timeLabel(
                    event.config.startMinute +
                      (inspected %
                        ((event.config.endMinute - event.config.startMinute) /
                          30)) *
                        30,
                  )}{" "}
                  ET
                </b>
                <button
                  aria-label="Close slot details"
                  onClick={() => setInspected(null)}
                >
                  <X size={18} />
                </button>
              </div>
              {([2, 1, 0] as Level[]).map((level) => (
                <p key={level}>
                  <span>
                    <i className={`level-${level}`} />
                    {levelNames[level]}
                  </span>
                  {event.people
                    .filter((p) => p.slots[inspected] === level)
                    .map((p) => p.name + (p.starred ? " ★" : ""))
                    .join(", ") || "Nobody"}
                </p>
              ))}
            </div>
          )}
        </section>
        <aside className="people-panel">
          <div className="section-heading">
            <h2>
              The group <span className="muted">({event.people.length})</span>
            </h2>
            <Users size={20} />
          </div>
          {event.organizer && (
            <p className="muted">Star anyone who needs to attend.</p>
          )}
          <div className="person-list">
            {event.people.map((person, index) => (
              <div className="person" key={person.id}>
                <span className={`avatar avatar-${index % 3}`}>
                  {person.name.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <b>
                    {person.name}
                    {person.id === event.mine && <small> (you)</small>}
                  </b>
                  {person.starred && (
                    <span>Required</span>
                  )}
                </div>
                {event.organizer && (
                  <button
                    className={`star-button ${person.starred ? "starred" : ""}`}
                    disabled={!!busy}
                    aria-describedby={busy ? "results-update" : undefined}
                    aria-label={`Require ${person.name}`}
                    aria-pressed={person.starred}
                    onClick={() => onToggleStar(person)}
                  >
                    <Star
                      size={21}
                      fill={person.starred ? "currentColor" : "none"}
                    />
                  </button>
                )}
              </div>
            ))}
          </div>
          {!event.people.length && (
            <p className="muted">Names will appear as people save their times.</p>
          )}
          <button className="button outline full" onClick={onInvite}>
            <Copy size={16} />
            Copy invite link
          </button>
        </aside>
      </div>
    </section>
  );
}
