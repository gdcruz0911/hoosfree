"use client";
import { Check } from "lucide-react";
import { easternWindow } from "@/lib/eastern-time";
import {
  datesFor,
  dayLabel,
  levelNames,
  timeLabel,
  type EventConfig,
  type GroupEvent,
  type Level,
} from "@/lib/schedule";
export function Legend() {
  return (
    <div className="legend">
      <span>
        <i className="level-2" />
        Free
      </span>
      <span>
        <i className="level-1" />
        If needed
      </span>
      <span>
        <i className="level-0" />
        Busy
      </span>
    </div>
  );
}
export function AvailabilityGrid({
  config,
  slots,
  onChange,
  people,
  onInspect,
  selected,
  disabled = false,
}: {
  config: EventConfig;
  slots?: Level[];
  onChange?: (index: number) => void;
  people?: GroupEvent["people"];
  onInspect?: (index: number) => void;
  selected?: number | null;
  disabled?: boolean;
}) {
  const days = datesFor(config),
    perDay = (config.endMinute - config.startMinute) / 30;
  const validWindows = days.map((date) =>
    Array.from({ length: perDay }, (_, row) => {
      const start = config.startMinute + row * 30;
      return easternWindow(date, start, start + 30) !== null;
    }),
  );
  return (
    <>
      {validWindows.some((day) => day.includes(false)) && (
        <p className="clock-change-note">
          Clocks change during this event. Crossed-out times are skipped or
          repeated in Eastern Time.
        </p>
      )}
      <div className="grid-scroll">
        <div
          className="availability-grid"
          style={{
            gridTemplateColumns: `62px repeat(${days.length}, minmax(46px, 1fr))`,
            minWidth: `${62 + days.length * 48}px`,
          }}
        >
          <span className="grid-corner">ET</span>
          {days.map((date) => (
            <div className="day-heading" key={date}>
              <b>{dayLabel(date)}</b>
              <span>{new Date(date + "T12:00:00Z").getUTCDate()}</span>
            </div>
          ))}
          {Array.from({ length: perDay }, (_, row) => (
            <div className="grid-row" key={row}>
              <span className="time-heading">
                {timeLabel(config.startMinute + row * 30)}
              </span>
              {days.map((date, day) => {
                const index = day * perDay + row;
                const count =
                  people?.filter((p) => p.slots[index] === 2).length ?? 0;
                const maybe =
                  people?.filter((p) => p.slots[index] === 1).length ?? 0;
                const level = slots?.[index] ?? 0;
                const valid = validWindows[day][row];
                return (
                  <button
                    type="button"
                    key={date}
                    disabled={disabled || !valid}
                    className={`slot ${!valid ? "unavailable" : slots ? `level-${level}` : "heat-slot"} ${selected === index ? "inspected" : ""}`}
                    style={
                      people && valid
                        ? {
                            background: people.length
                              ? `color-mix(in srgb, #232D4B ${Math.round(((count + maybe * 0.45) / people.length) * 90)}%, #f0f3f7)`
                              : "#f0f3f7",
                            color:
                              (count + maybe * 0.45) / (people.length || 1) >
                              0.48
                                ? "white"
                                : "#232D4B",
                          }
                        : undefined
                    }
                    onClick={() =>
                      onChange ? onChange(index) : onInspect?.(index)
                    }
                    aria-pressed={people && valid ? selected === index : undefined}
                    aria-label={`${dayLabel(date, true)}, ${timeLabel(config.startMinute + row * 30)} to ${timeLabel(config.startMinute + (row + 1) * 30)} Eastern: ${!valid ? "Unavailable because clocks change." : slots ? levelNames[level] + ". Tap to change." : `${count} free, ${maybe} if needed, ${(people?.length ?? 0) - count - maybe} busy. Show people.`}`}
                  >
                    {!valid ? (
                      <span aria-hidden="true">×</span>
                    ) : slots ? (
                      level === 2 ? (
                        <Check size={18} />
                      ) : level === 1 ? (
                        <span className="maybe-mark">~</span>
                      ) : (
                        <span className="busy-mark">·</span>
                      )
                    ) : (
                      <span>{people?.length ? count : "·"}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
