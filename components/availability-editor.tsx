"use client";
import type { RefObject } from "react";
import { CheckCheck, Mic, MicOff, Sparkles } from "lucide-react";
import type { GroupEvent, Level } from "@/lib/schedule";
import { AvailabilityGrid, Legend } from "./schedule-grid";
export function AvailabilityEditor({
  event,
  draft,
  busy,
  nameError,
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
  nameError: boolean;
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
  const fillMessage = !event.aiReady
    ? "Auto-fill is unavailable. Tap the grid to choose your times."
    : listening
      ? "Stop recording to fill your grid."
      : busy === "Reading schedule"
        ? "Reading your schedule…"
        : busy
          ? "Wait for the current action to finish."
          : !text.trim()
            ? "Describe when you’re free to fill the grid."
            : "";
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
          aria-invalid={nameError || undefined}
          aria-describedby={nameError ? "name-error" : undefined}
          placeholder="e.g. Jordan"
          onChange={(e) => onNameChange(e.target.value)}
        />
        <div className="name-feedback">
          {nameError && (
            <p id="name-error" role="alert">
              Enter your name, then save again.
            </p>
          )}
        </div>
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
          aria-describedby={fillMessage ? "fill-message" : undefined}
          disabled={!!fillMessage}
        >
          <Sparkles size={18} />
          Fill my grid
        </button>
        <p id="fill-message" className="fill-message" role="status">
          {fillMessage}
        </p>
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
        <AvailabilityGrid
          config={event.config}
          slots={slots}
          disabled={!!busy}
          onChange={onSlotChange}
        />
        <div className="review-footer">
          <span id="save-message" role="status">
            {busy
              ? busy === "Saving"
                ? "Saving your availability…"
                : "Wait for the current action to finish."
              : dirty || saved
                ? <>
                    <CheckCheck size={17} aria-hidden="true" />
                    {dirty ? "Unsaved changes" : "Saved"}
                  </>
                : null}
          </span>
          <button
            className="button primary"
            onClick={onSave}
            disabled={!!busy}
            aria-describedby={busy ? "save-message" : undefined}
          >
            Save availability
          </button>
        </div>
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
      </div>
    </section>
  );
}
