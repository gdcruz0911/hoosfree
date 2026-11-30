"use client";
import { useEffect, useRef } from "react";
import { Check, Download, MessageCircle, X } from "lucide-react";
import {
  calendarICS,
  calendarLinks,
  dayLabel,
  pickReason,
  timeLabel,
  type GroupEvent,
  type Pick,
} from "@/lib/schedule";
export function CalendarDialog({
  event,
  picked,
  shareURL,
  notice,
  manualCopy,
  onClose,
  onCopy,
}: {
  event: GroupEvent;
  picked: Pick;
  shareURL: string;
  notice: { text: string; error: boolean } | null;
  manualCopy: string | null;
  onClose: () => void;
  onCopy: (value: string) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  function download(pick: Pick) {
    const href = URL.createObjectURL(
      new Blob([calendarICS(event.config, pick, shareURL, event.id)], {
        type: "text/calendar;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = href;
    link.download = "hoos-free.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  return (
    <dialog ref={dialog} onClose={onClose} className="calendar-dialog">
      <button
        className="dialog-close"
        aria-label="Close calendar options"
        onClick={() => dialog.current?.close()}
      >
        <X size={22} />
      </button>
      <span className="picked-check">
        <Check size={28} />
      </span>
      <h2>It’s a plan.</h2>
      <p className="muted">Add it to your calendar and let the group know.</p>
      <div className="picked-time">
        <b>{event.config.name}</b>
        <span>{dayLabel(picked.date, true)}</span>
        <strong>
          {timeLabel(picked.start)}–{timeLabel(picked.end)} ET
        </strong>
      </div>
      <div className="calendar-options">
        {notice && (
          <p role="status" className="calendar-copy-note">
            {notice.text}
          </p>
        )}
        {manualCopy && (
          <label>
            Copy this message
            <textarea
              readOnly
              value={manualCopy}
              onFocus={(e) => e.target.select()}
            />
          </label>
        )}
        <button
          className="button primary full"
          onClick={() => download(picked)}
        >
          <Download size={18} />
          Download .ics
        </button>
        <span className="calendar-hint">For Apple Calendar and Outlook</span>
        <a
          className="button outline"
          target="_blank"
          rel="noopener noreferrer"
          href={calendarLinks(event.config, picked, shareURL).google}
        >
          Add to Google Calendar
        </a>
        <a
          className="button outline"
          target="_blank"
          rel="noopener noreferrer"
          href={calendarLinks(event.config, picked, shareURL).outlook}
        >
          Compose in Outlook.com
        </a>
        <button
          className="button orange"
          onClick={() =>
            onCopy(
              `Hoos Free? found our time! ${event.config.name}: ${dayLabel(picked.date, true)}, ${timeLabel(picked.start)}–${timeLabel(picked.end)} Eastern Time. ${pickReason(picked, event.people)} Check the plan: ${shareURL}`,
            )
          }
        >
          <MessageCircle size={18} />
          Copy group chat message
        </button>
      </div>
      <p className="calendar-hint">
        Sharing a time doesn’t change anyone’s availability.
      </p>
    </dialog>
  );
}
