"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  Copy,
  Plus,
  Users,
  X,
  Clock3,
  Link as LinkIcon,
} from "lucide-react";
import {
  datesFor,
  dayLabel,
  slotCount,
  timeLabel,
  type EventDraft,
  type GroupEvent,
  type Level,
  type Pick,
} from "@/lib/schedule";
import { useSpeechAvailability } from "@/hooks/use-speech-availability";
import { easternWindow } from "@/lib/eastern-time";
import { EventSetup } from "@/components/event-setup";
import { AvailabilityEditor } from "@/components/availability-editor";
import { GroupResults } from "@/components/group-results";
import { CalendarDialog } from "@/components/calendar-dialog";

const defaultConfig: EventDraft = {
  name: "Study group, finals week",
  startDate: "2026-12-07",
  endDate: "2026-12-11",
  startMinute: 1140,
  endMinute: 1200,
};
const makeToken = () => crypto.randomUUID() + crypto.randomUUID();

async function api<T = { saved: boolean }>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      (data as { error?: string }).error ||
        "The request failed. Please try again.",
    );
  return data as T;
}

export default function Scheduler({
  eventId,
  initialView,
}: {
  eventId: string;
  initialView: string;
}) {
  const router = useRouter();
  const [config, setConfig] = useState<EventDraft>(defaultConfig);
  const [event, setEvent] = useState<GroupEvent | null>(null);
  const [tab, setTab] = useState<"availability" | "results">(
    initialView === "results" ? "results" : "availability",
  );
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState(false);
  const [text, setText] = useState("");
  const [slots, setSlots] = useState<Level[]>([]);
  const [summary, setSummary] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(
    null,
  );
  const [loading, setLoading] = useState(!!eventId);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [example, setExample] = useState(false);
  const speech = useSpeechAvailability(
    (spoken) => {
      setText(
        (previous) => (previous.trim() ? previous.trim() + ". " : "") + spoken,
      );
      setDirty(true);
    },
    (message) => setNotice({ text: message, error: true }),
  );
  const [picked, setPicked] = useState<Pick | null>(null);
  const [manualCopy, setManualCopy] = useState<string | null>(null);
  const organizerToken = useRef(""),
    editToken = useRef("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const actionLock = useRef(false);
  const nextFocus = useRef<"best-times" | "your-name" | null>(null);

  useEffect(() => {
    if (!nextFocus.current) return;
    document.getElementById(nextFocus.current)?.focus();
    nextFocus.current = null;
  }, [busy, tab]);

  async function perform(label: string, work: () => Promise<void>) {
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(label);
    setNotice(null);
    try {
      await work();
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.",
        error: true,
      });
    } finally {
      actionLock.current = false;
      setBusy("");
    }
  }
  const load = useCallback(async (id: string, initial = false) => {
    const data: GroupEvent = await api<GroupEvent>(`/api/events/${id}`, {
      headers: {
        "x-organizer-token": organizerToken.current,
        "x-edit-token": editToken.current,
      },
    });
    setEvent(data);
    if (initial) {
      const mine = data.people.find((p) => p.id === data.mine);
      const original: Level[] =
        mine?.slots ?? Array(slotCount(data.config)).fill(0);
      const days = datesFor(data.config);
      const perDay = (data.config.endMinute - data.config.startMinute) / 30;
      const reviewed = original.map((level, index) => {
        const start = data.config.startMinute + (index % perDay) * 30;
        return easternWindow(
          days[Math.floor(index / perDay)],
          start,
          start + 30,
        )
          ? level
          : 0;
      });
      setSlots(reviewed);
      setName(mine?.name ?? "");
      setSaved(!!mine);
      setDirty(reviewed.some((level, index) => level !== original[index]));
    }
  }, []);
  useEffect(() => {
    if (!eventId) return;
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const admin = fragment.get("organizer");
    if (admin) {
      localStorage.setItem(`hoos-organizer-${eventId}`, admin);
      history.replaceState(null, "", `?event=${eventId}`);
    }
    organizerToken.current =
      localStorage.getItem(`hoos-organizer-${eventId}`) ?? "";
    editToken.current =
      localStorage.getItem(`hoos-edit-${eventId}`) ?? makeToken();
    localStorage.setItem(`hoos-edit-${eventId}`, editToken.current);
    const isExample =
      localStorage.getItem(`hoos-example-${eventId}`) === "true";
    void load(eventId, true)
      .then(() => setExample(isExample))
      .catch((error) =>
        setNotice({
          text:
            error instanceof Error
              ? error.message
              : "This event could not be loaded.",
          error: true,
        }),
      )
      .finally(() => setLoading(false));
  }, [eventId, load]);
  const hasEvent = !!event;
  useEffect(() => {
    if (!eventId || !hasEvent) return;
    const interval = window.setInterval(() => {
      void load(eventId).catch(() =>
        setNotice({
          text: "Live updates paused. Check your connection, then refresh results.",
          error: true,
        }),
      );
    }, 10000);
    return () => clearInterval(interval);
  }, [eventId, hasEvent, load]);
  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  async function create(e: FormEvent, isExample = false) {
    e.preventDefault();
    await perform("Creating", async () => {
      const data = await api<{ id: string; organizerToken: string }>(
        "/api/events",
        {
          method: "POST",
          body: JSON.stringify({
            config: isExample ? defaultConfig : config,
            example: isExample,
          }),
        },
      );
      localStorage.setItem(`hoos-organizer-${data.id}`, data.organizerToken);
      if (isExample) localStorage.setItem(`hoos-example-${data.id}`, "true");
      router.push(`?event=${data.id}${isExample ? "&view=results" : ""}`);
    });
  }
  async function parse() {
    if (!text.trim()) {
      setNotice({
        text: "Describe when you are free first, or tap the grid below.",
        error: true,
      });
      inputRef.current?.focus();
      return;
    }
    await perform("Reading schedule", async () => {
      const result = await api<{
        slots: Level[];
        summary: string;
        warnings: string[];
      }>(`/api/events/${eventId}/parse`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      setSlots(result.slots);
      setSummary(result.summary);
      setWarnings(result.warnings);
      setDirty(true);
      setSaved(false);
      setNotice({
        text: "Check the grid before saving. Reading notes are below the grid.",
        error: false,
      });
    });
  }
  async function save() {
    if (!name.trim()) {
      setNameError(true);
      document.getElementById("your-name")?.focus();
      return;
    }
    await perform("Saving", async () => {
      await api(`/api/events/${eventId}/responses`, {
        method: "POST",
        body: JSON.stringify({ name, slots, editToken: editToken.current }),
      });
      setDirty(false);
      setSaved(true);
      await load(eventId);
      nextFocus.current = "best-times";
      setTab("results");
    });
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice({ text: "Copied. Ready for the group chat.", error: false });
    } catch {
      setManualCopy(value);
    }
  }
  const shareURL =
    typeof window === "undefined"
      ? ""
      : `${window.location.origin}/?event=${eventId}`;
  const days = event ? datesFor(event.config) : [];

  return (
    <>
      <header className="site-header">
        <NextLink className="brand" href="/" aria-label="Hoos Free? home">
          <span className="brand-icon">
            <CalendarDays size={23} />
          </span>
          Hoos Free<span className="brand-question">?</span>
        </NextLink>
        <NextLink className="new-event" href="/">
          <Plus size={18} />
          <span>New event</span>
        </NextLink>
      </header>
      <main>
        {eventId && notice && !picked && (
          <div
            role={notice.error ? "alert" : "status"}
            className={`notice ${notice.error ? "error" : "success"}`}
          >
            <span>{notice.text}</span>
            <button
              aria-label="Dismiss message"
              onClick={() => setNotice(null)}
            >
              <X size={18} />
            </button>
          </div>
        )}
        {loading ? (
          <div className="loading-panel">
            <CalendarDays className="pulse" size={36} />
            <h1>Loading event…</h1>
          </div>
        ) : event ? (
          <>
            <div className="event-heading">
              <div>
                <h1>{event.config.name}</h1>
                {example && <span className="sample-tag">Example event</span>}
                <div className="event-meta">
                  <span>
                    <CalendarDays size={16} />
                    {dayLabel(days[0], true)} –{" "}
                    {dayLabel(days[days.length - 1], true)}
                  </span>
                  <span>
                    <Clock3 size={16} />
                    {timeLabel(event.config.startMinute)}–
                    {timeLabel(event.config.endMinute)} ET
                  </span>
                  <span>
                    <Users size={16} />
                    {event.people.length}{" "}
                    {event.people.length === 1 ? "response" : "responses"}
                  </span>
                </div>
              </div>
              <button
                className="button outline share-button"
                onClick={() => copy(shareURL)}
              >
                <LinkIcon size={18} />
                Copy invite link
              </button>
            </div>
            {event.organizer && (
              <details className="organizer-strip">
                <summary>Private organizer link</summary>
                <div className="organizer-link">
                  <p>Keep this link private. It controls who is required.</p>
                  <button
                    className="button outline"
                    onClick={() =>
                      copy(shareURL + "#organizer=" + organizerToken.current)
                    }
                  >
                    <Copy size={16} />
                    Copy private link
                  </button>
                </div>
              </details>
            )}
            <div className="tabs" role="tablist" aria-label="Scheduling steps">
              <button
                role="tab"
                aria-selected={tab === "availability"}
                aria-controls="availability-panel"
                id="availability-tab"
                aria-describedby={saved && !dirty ? "availability-complete" : undefined}
                onClick={() => setTab("availability")}
              >
                <span className="step-number" aria-hidden="true">
                  {saved && !dirty ? <Check size={16} /> : "1"}
                </span>
                Your availability
              </button>
              <button
                role="tab"
                aria-selected={tab === "results"}
                aria-controls="results-panel"
                id="results-tab"
                onClick={() => {
                  setTab("results");
                  void perform("Refreshing", () => load(eventId));
                }}
              >
                <span className="step-number" aria-hidden="true">2</span>
                Group results
              </button>
            </div>
            {saved && !dirty && (
              <span id="availability-complete" className="sr-only">Step complete</span>
            )}
            {tab === "availability" ? (
              <AvailabilityEditor
                event={event}
                draft={{ name, text, slots, summary, warnings, dirty, saved }}
                busy={busy}
                nameError={nameError}
                micSupported={speech.supported}
                listening={speech.listening}
                inputRef={inputRef}
                onNameChange={(value) => {
                  setName(value);
                  if (value.trim()) setNameError(false);
                  setDirty(true);
                }}
                onTextChange={(value) => {
                  setText(value);
                  setDirty(true);
                }}
                onSlotChange={(index) => {
                  setSlots((previous) =>
                    previous.map((value, i) =>
                      i === index
                        ? ({ 0: 2, 2: 1, 1: 0 } as const)[value]
                        : value,
                    ),
                  );
                  setDirty(true);
                  setSaved(false);
                }}
                onMic={speech.toggle}
                onParse={parse}
                onSave={save}
              />
            ) : (
              <GroupResults
                event={event}
                busy={busy}
                onPick={(pick) => {
                  setNotice(null);
                  setManualCopy(null);
                  setPicked(pick);
                }}
                onAddAvailability={() => {
                  nextFocus.current = "your-name";
                  setTab("availability");
                }}
                onRefresh={() => perform("Refreshing", () => load(eventId))}
                onInvite={() => copy(shareURL)}
                onToggleStar={(person) =>
                  perform("Updating", async () => {
                    await api(
                      `/api/events/${eventId}/responses/${person.id}/star`,
                      {
                        method: "POST",
                        headers: {
                          "x-organizer-token": organizerToken.current,
                        },
                        body: JSON.stringify({ starred: !person.starred }),
                      },
                    );
                    await load(eventId);
                  })
                }
              />
            )}
          </>
        ) : eventId ? (
          <div className="empty-state">
            <h1>We couldn’t open that event.</h1>
            <p>Check your connection or ask the organizer for a fresh link.</p>
            <button
              className="button primary"
              onClick={() => location.reload()}
            >
              Try again
            </button>
          </div>
        ) : (
          <EventSetup
            config={config}
            setConfig={setConfig}
            busy={busy}
            create={create}
            error={notice?.error ? notice.text : undefined}
          />
        )}
      </main>
      {picked && event && (
        <CalendarDialog
          event={event}
          picked={picked}
          shareURL={shareURL}
          notice={notice}
          manualCopy={manualCopy}
          onClose={() => {
            setPicked(null);
            setNotice(null);
            setManualCopy(null);
          }}
          onCopy={copy}
        />
      )}
      {manualCopy && !picked && (
        <div className="copy-fallback" role="dialog" aria-label="Copy message">
          <b>Copy this text</b>
          <textarea
            readOnly
            value={manualCopy}
            onFocus={(e) => e.target.select()}
          />
          <button
            className="button primary"
            onClick={() => setManualCopy(null)}
          >
            Done
          </button>
        </div>
      )}
    </>
  );
}
