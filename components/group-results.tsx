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
        <div>
          <h2>The best times to get together.</h2>
          <p className="muted">
            Every must-have can attend. More Free comes first, then fewer If
            needed.
          </p>
        </div>
        <span className="duration-pill">
          {event.config.duration} min meeting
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
                <span>
                  {index === 0 ? (
                    <>
                      <Sparkles size={16} />
                      Best fit
                    </>
                  ) : (
                    `Another good option`
                  )}
                </span>
                <span>{dayLabel(pick.date, true)}</span>
              </div>
              <h3>
                {timeLabel(pick.start)}–{timeLabel(pick.end)}
              </h3>
              <span className="eastern-label">Eastern Time</span>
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
              ? "No full meeting window fits the must-haves. Ask the group to revisit their availability, or adjust who must attend."
              : "Add your availability, then send the link to your group."}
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
              <h2>The whole picture.</h2>
              <p className="muted">
                Darker means more people can make it. Tap for names.
              </p>
            </div>
            <button className="refresh" disabled={!!busy} onClick={onRefresh}>
              {busy === "Refreshing" ? "Refreshing…" : "Refresh"}
            </button>
          </div>
          <div className="heat-legend">
            <span>Fewer</span>
            <i />
            <span>More available</span>
            <span className="heat-note">Numbers = Free</span>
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
          <p className="muted">
            {event.organizer
              ? "Star anyone who has to be there."
              : "Stars mark people who have to be there."}
          </p>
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
                  <span>{person.starred ? "Must-have" : "Responded"}</span>
                </div>
                <button
                  className={`star-button ${person.starred ? "starred" : ""}`}
                  disabled={!event.organizer || !!busy}
                  aria-label={`${person.starred ? "Remove" : "Make"} ${person.name} ${person.starred ? "as a" : "a"} must-have`}
                  aria-pressed={person.starred}
                  onClick={() => onToggleStar(person)}
                >
                  <Star
                    size={21}
                    fill={person.starred ? "currentColor" : "none"}
                  />
                </button>
              </div>
            ))}
          </div>
          <p className="must-have-note">
            <Star size={16} />
            Picks only include times when every must-have is Free or If needed.
          </p>
          <button className="button outline full" onClick={onInvite}>
            <Copy size={16} />
            Invite more Hoos
          </button>
        </aside>
      </div>
    </section>
  );
}
