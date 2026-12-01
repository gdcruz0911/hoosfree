"use client";
import type { RefObject } from "react";
import { CheckCheck, Mic, MicOff, Sparkles } from "lucide-react";
import type { GroupEvent, Level } from "@/lib/schedule";
import { AvailabilityGrid, Legend } from "./schedule-grid";
export function AvailabilityEditor({
  event,
  draft,
  busy,
  micSupported,
  listening,
  inputRef,
  onNameChange,
  onTextChange,
  onSlotChange,
  onMic,
  onParse,
  onSave,
}: {
  event: GroupEvent;
  draft: {
    name: string;
    text: string;
    slots: Level[];
    summary: string;
    warnings: string[];
    dirty: boolean;
    saved: boolean;
  };
  busy: string;
  micSupported: boolean;
  listening: boolean;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onNameChange: (value: string) => void;
  onTextChange: (value: string) => void;
  onSlotChange: (index: number) => void;
  onMic: () => void;
  onParse: () => Promise<void>;
  onSave: () => Promise<void>;
}) {
  const { name, text, slots, summary, warnings, dirty, saved } = draft;
  return (
    <section
      id="availability-panel"
      role="tabpanel"
      aria-labelledby="availability-tab"
      className="join-layout"
    >
      <div className="describe-panel">
        <h2>Add your availability</h2>
        <label htmlFor="your-name">Your name</label>
        <input
          id="your-name"
          maxLength={40}
          value={name}
          autoComplete="given-name"
          onChange={(e) => onNameChange(e.target.value)}
        />
        <label htmlFor="schedule-text">When are you free?</label>
        <div className="text-box">
          <textarea
            ref={inputRef}
            id="schedule-text"
            disabled={!!busy}
            value={text}
            maxLength={2000}
            rows={5}
            placeholder="Free after 6 except Tuesday. Maybe Friday, I could make it work."
            onChange={(e) => onTextChange(e.target.value)}
          />
          {micSupported && (
            <div className="text-tools">
              {listening && <span role="status">Listening…</span>}
              <button
                type="button"
                className={`mic ${listening ? "listening" : ""}`}
                aria-label={
                  listening ? "Stop recording" : "Speak your availability"
                }
                aria-pressed={listening}
                onClick={onMic}
              >
                {listening ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
            </div>
          )}
        </div>
        <button
          className="button primary full"
          onClick={onParse}
          disabled={!!busy || listening}
        >
          <Sparkles size={18} />
          {busy === "Reading schedule"
            ? "Reading your schedule…"
            : "Fill my grid"}
        </button>
        {!event.aiReady && (
          <p className="connection-note">
            Automatic fill is unavailable. Choose your times in the grid.
          </p>
        )}
        <p className="privacy-note">
          Anyone with the event link can see saved names and times.
        </p>
      </div>
      <div className="review-panel">
        <h2>Review availability</h2>
        <p className="muted grid-instruction">
          Select a time to change its status.
        </p>
        <Legend />
        {summary && (
          <div className="interpretation">
            <Sparkles size={16} />
            <p>{summary}</p>
          </div>
        )}
        {warnings.length > 0 && (
          <div className="parse-warnings">
            {warnings.map((warning, i) => (
              <p key={i}>{warning}</p>
            ))}
          </div>
        )}
        <AvailabilityGrid
          config={event.config}
          slots={slots}
          disabled={!!busy}
          onChange={onSlotChange}
        />
        <div className="review-footer">
          {(dirty || saved) && (
            <span>
              <CheckCheck size={17} />
              {dirty ? "Unsaved changes" : "Saved"}
            </span>
          )}
          <button className="button primary" onClick={onSave} disabled={!!busy}>
            {busy === "Saving" ? "Saving…" : "Save availability"}
          </button>
        </div>
      </div>
    </section>
  );
}
