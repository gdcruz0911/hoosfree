"use client";
import type { RefObject } from "react";
import { CheckCheck, MessageCircle, Mic, MicOff, Sparkles } from "lucide-react";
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
        <div className="section-label">
          <span className="step">1</span>
          <h2>Say when you’re free.</h2>
        </div>
        <p className="muted">
          A sentence is all it takes. We’ll turn it into time slots.
        </p>
        <label htmlFor="your-name">Your name</label>
        <input
          id="your-name"
          maxLength={40}
          value={name}
          autoComplete="given-name"
          placeholder="What should the group call you?"
          onChange={(e) => onNameChange(e.target.value)}
        />
        <label htmlFor="schedule-text">When can you make it?</label>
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
          <div className="text-tools">
            <span>
              {listening
                ? "Listening… tap to stop"
                : "Use everyday words. We get it."}
            </span>
            {micSupported && (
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
            )}
          </div>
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
            AI is awaiting its server connection. For now, tap the grid to add
            your availability.
          </p>
        )}
        <div className="phrase-tip">
          <MessageCircle size={20} />
          <div>
            <b>“Maybe” has a place, too.</b>
            <p>
              We mark it <strong>If needed</strong> so the group knows you have
              some flexibility.
            </p>
          </div>
        </div>
        <p className="privacy-note">
          No account needed. Everyone with the event link can see names and
          saved availability. AI reads your text only when you tap “Fill my
          grid.”
        </p>
      </div>
      <div className="review-panel">
        <div className="section-label">
          <span className="step">2</span>
          <h2>Check it. Make it yours.</h2>
        </div>
        <p className="muted">Tap any slot to cycle: Busy, Free, If needed.</p>
        <Legend />
        {summary && (
          <div className="interpretation">
            <Sparkles size={16} />
            <p>{summary}</p>
          </div>
        )}
        {warnings.length > 0 && (
          <div className="parse-warnings">
            <b>A quick check:</b>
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
          <span>
            <CheckCheck size={17} />
            {dirty
              ? "Changes not saved yet"
              : saved
                ? "Your saved availability"
                : "Unmentioned times start as Busy"}
          </span>
          <button className="button primary" onClick={onSave} disabled={!!busy}>
            {busy === "Saving"
              ? "Saving…"
              : saved && !dirty
                ? "Save again"
                : "Save availability"}
          </button>
        </div>
      </div>
    </section>
  );
}
