"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  CheckCheck,
  Copy,
  Download,
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Star,
  Users,
  X,
  Clock3,
  Link as LinkIcon,
  MessageCircle,
} from "lucide-react";
import {
  calendarICS,
  calendarLinks,
  datesFor,
  dayLabel,
  levelNames,
  pickReason,
  rankTimes,
  slotCount,
  timeLabel,
  type EventConfig,
  type GroupEvent,
  type Level,
  type Pick,
} from "@/lib/schedule";

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: { transcript: string }[][] }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
const defaultConfig: EventConfig = {
  name: "Study group, finals week",
  startDate: "2026-12-07",
  endDate: "2026-12-11",
  startMinute: 1020,
  endMinute: 1320,
  duration: 60,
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
function Legend() {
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
function AvailabilityGrid({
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
  return (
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
              return (
                <button
                  type="button"
                  key={date}
                  disabled={disabled}
                  className={`slot ${slots ? `level-${level}` : "heat-slot"} ${selected === index ? "inspected" : ""}`}
                  style={
                    people
                      ? {
                          background: people.length
                            ? `color-mix(in srgb, #232D4B ${Math.round(((count + maybe * 0.45) / people.length) * 90)}%, #f0f3f7)`
                            : "#f0f3f7",
                          color:
                            (count + maybe * 0.45) / (people.length || 1) > 0.48
                              ? "white"
                              : "#232D4B",
                        }
                      : undefined
                  }
                  onClick={() =>
                    onChange ? onChange(index) : onInspect?.(index)
                  }
                  aria-label={`${dayLabel(date, true)}, ${timeLabel(config.startMinute + row * 30)} to ${timeLabel(config.startMinute + (row + 1) * 30)} Eastern: ${slots ? levelNames[level] + ". Tap to change." : `${count} free, ${maybe} if needed, ${(people?.length ?? 0) - count - maybe} busy. Show people.`}`}
                >
                  {slots ? (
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
  );
}

export default function Scheduler({
  eventId,
  initialView,
}: {
  eventId: string;
  initialView: string;
}) {
  const router = useRouter();
  const [config, setConfig] = useState<EventConfig>(defaultConfig);
  const [event, setEvent] = useState<GroupEvent | null>(null);
  const [tab, setTab] = useState<"availability" | "results">(
    initialView === "results" ? "results" : "availability",
  );
  const [name, setName] = useState("");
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
  const micSupported = useSyncExternalStore(
    (callback) => {
      window.addEventListener("pageshow", callback);
      return () => window.removeEventListener("pageshow", callback);
    },
    () =>
      !!(
        (window as SpeechWindow).SpeechRecognition ||
        (window as SpeechWindow).webkitSpeechRecognition
      ),
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [inspected, setInspected] = useState<number | null>(null);
  const [picked, setPicked] = useState<Pick | null>(null);
  const [manualCopy, setManualCopy] = useState<string | null>(null);
  const [showOrganizer, setShowOrganizer] = useState(false);
  const organizerToken = useRef(""),
    editToken = useRef("");
  const recognition = useRef<Recognition | null>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const actionLock = useRef(false);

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
      setSlots(mine?.slots ?? Array(slotCount(data.config)).fill(0));
      setName(mine?.name ?? "");
      setSaved(!!mine);
      setDirty(false);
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
    return () => {
      recognition.current?.stop();
    };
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
    if (picked) dialog.current?.showModal();
  }, [picked]);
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
        text: "Grid filled. Check every day, fix any slots, then save.",
        error: false,
      });
    });
  }
  function startMic() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Constructor =
      (window as SpeechWindow).SpeechRecognition ||
      (window as SpeechWindow).webkitSpeechRecognition;
    if (!Constructor) return;
    const r = new Constructor();
    recognition.current = r;
    r.lang = "en-US";
    r.continuous = false;
    r.interimResults = false;
    r.onresult = (e) => {
      const spoken = Array.from(e.results)
        .map((result) => result[0].transcript)
        .join(" ");
      setText((t) => (t.trim() ? t.trim() + ". " : "") + spoken);
      setDirty(true);
    };
    r.onerror = (e) => {
      setListening(false);
      setNotice({
        text:
          e.error === "not-allowed"
            ? "Microphone permission was denied. You can type your availability instead."
            : "The microphone could not hear you. Try again or type your availability.",
        error: true,
      });
    };
    r.onend = () => setListening(false);
    try {
      r.start();
      setListening(true);
    } catch {
      setNotice({
        text: "The microphone could not start. Type your availability instead.",
        error: true,
      });
    }
  }
  async function save() {
    if (!name.trim()) {
      setNotice({ text: "Enter your name before saving.", error: true });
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
      setNotice({
        text: "Your availability is saved. The group results are up to date.",
        error: false,
      });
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
  const picks = event ? rankTimes(event.config, event.people) : [];
  const days = event ? datesFor(event.config) : [];
  const inputTimes = Array.from({ length: 49 }, (_, i) => i * 30);
  function download(pick: Pick) {
    if (!event) return;
    const href = URL.createObjectURL(
      new Blob([calendarICS(event.config, pick, shareURL, eventId)], {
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
    <>
      <header className="site-header">
        <NextLink className="brand" href="/" aria-label="Hoos Free? home">
          <span className="brand-icon">
            <CalendarDays size={23} />
          </span>
          Hoos Free<span className="brand-question">?</span>
        </NextLink>
        <span className="header-note">Less planning. More showing up.</span>
        <NextLink className="new-event" href="/">
          <Plus size={18} />
          <span>New event</span>
        </NextLink>
      </header>
      <main>
        <p className="explainer">
          A group scheduler for Hoos. Describe when you’re free, check your
          grid, and find a time together.
        </p>
        {notice && !picked && (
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
            <h1>Getting the group together…</h1>
          </div>
        ) : event ? (
          <>
            <div className="event-heading">
              <div>
                <div className="event-kicker">
                  <span className="uva-tag">Made for UVA</span>
                  {example && (
                    <span className="sample-tag">
                      Example with sample responses
                    </span>
                  )}
                </div>
                <h1>{event.config.name}</h1>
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
              <div className="organizer-strip">
                <span>
                  <Star size={16} /> You’re the organizer. Star must-have people
                  in results.
                </span>
                <button onClick={() => setShowOrganizer(!showOrganizer)}>
                  {showOrganizer ? "Hide private link" : "Your organizer link"}
                </button>
                {showOrganizer && (
                  <div className="organizer-link">
                    <p>
                      Keep this private. It lets you manage must-haves from
                      another device.
                    </p>
                    <button
                      className="button outline"
                      onClick={() =>
                        copy(`${shareURL}#organizer=${organizerToken.current}`)
                      }
                    >
                      <Copy size={16} />
                      Copy private organizer link
                    </button>
                  </div>
                )}
              </div>
            )}
            <div className="tabs" role="tablist" aria-label="Event views">
              <button
                role="tab"
                aria-selected={tab === "availability"}
                aria-controls="availability-panel"
                id="availability-tab"
                onClick={() => setTab("availability")}
              >
                <Sparkles size={18} />
                Your availability{saved && <Check size={16} />}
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
                <Users size={18} />
                Group results
                <span className="count">{event.people.length}</span>
              </button>
            </div>
            {tab === "availability" ? (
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
                    onChange={(e) => {
                      setName(e.target.value);
                      setDirty(true);
                    }}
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
                      onChange={(e) => {
                        setText(e.target.value);
                        setDirty(true);
                      }}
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
                            listening
                              ? "Stop recording"
                              : "Speak your availability"
                          }
                          aria-pressed={listening}
                          onClick={startMic}
                        >
                          {listening ? <MicOff size={20} /> : <Mic size={20} />}
                        </button>
                      )}
                    </div>
                  </div>
                  <button
                    className="button primary full"
                    onClick={parse}
                    disabled={!!busy || listening}
                  >
                    <Sparkles size={18} />
                    {busy === "Reading schedule"
                      ? "Reading your schedule…"
                      : "Fill my grid"}
                  </button>
                  {!event.aiReady && (
                    <p className="connection-note">
                      AI is awaiting its server connection. For now, tap the
                      grid to add your availability.
                    </p>
                  )}
                  <div className="phrase-tip">
                    <MessageCircle size={20} />
                    <div>
                      <b>“Maybe” has a place, too.</b>
                      <p>
                        We mark it <strong>If needed</strong> so the group knows
                        you have some flexibility.
                      </p>
                    </div>
                  </div>
                  <p className="privacy-note">
                    No account needed. Everyone with the event link can see
                    names and saved availability. AI reads your text only when
                    you tap “Fill my grid.”
                  </p>
                </div>
                <div className="review-panel">
                  <div className="section-label">
                    <span className="step">2</span>
                    <h2>Check it. Make it yours.</h2>
                  </div>
                  <p className="muted">
                    Tap any slot to cycle: Busy, Free, If needed.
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
                    onChange={(index) => {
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
                    <button
                      className="button primary"
                      onClick={save}
                      disabled={!!busy}
                    >
                      {busy === "Saving"
                        ? "Saving…"
                        : saved && !dirty
                          ? "Save again"
                          : "Save availability"}
                    </button>
                  </div>
                </div>
              </section>
            ) : (
              <section
                id="results-panel"
                role="tabpanel"
                aria-labelledby="results-tab"
              >
                <div className="results-title">
                  <div>
                    <h2>The best times to get together.</h2>
                    <p className="muted">
                      Every must-have can attend. More Free comes first, then
                      fewer If needed.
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
                          onClick={() => setPicked(pick)}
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
                    <button
                      className="button primary"
                      onClick={() => setTab("availability")}
                    >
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
                      <button
                        className="refresh"
                        disabled={!!busy}
                        onClick={() =>
                          perform("Refreshing", () => load(eventId))
                        }
                      >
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
                                    ((event.config.endMinute -
                                      event.config.startMinute) /
                                      30),
                                )
                              ],
                              true,
                            )}
                            ,{" "}
                            {timeLabel(
                              event.config.startMinute +
                                (inspected %
                                  ((event.config.endMinute -
                                    event.config.startMinute) /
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
                        The group{" "}
                        <span className="muted">({event.people.length})</span>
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
                              {person.id === event.mine && (
                                <small> (you)</small>
                              )}
                            </b>
                            <span>
                              {person.starred ? "Must-have" : "Responded"}
                            </span>
                          </div>
                          <button
                            className={`star-button ${person.starred ? "starred" : ""}`}
                            disabled={!event.organizer || !!busy}
                            aria-label={`${person.starred ? "Remove" : "Make"} ${person.name} ${person.starred ? "as a" : "a"} must-have`}
                            aria-pressed={person.starred}
                            onClick={() =>
                              perform("Updating", async () => {
                                await api(
                                  `/api/events/${eventId}/responses/${person.id}/star`,
                                  {
                                    method: "POST",
                                    headers: {
                                      "x-organizer-token":
                                        organizerToken.current,
                                    },
                                    body: JSON.stringify({
                                      starred: !person.starred,
                                    }),
                                  },
                                );
                                await load(eventId);
                              })
                            }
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
                      Picks only include times when every must-have is Free or
                      If needed.
                    </p>
                    <button
                      className="button outline full"
                      onClick={() => copy(shareURL)}
                    >
                      <Copy size={16} />
                      Invite more Hoos
                    </button>
                  </aside>
                </div>
              </section>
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
          <div className="home-layout">
            <section className="home-intro">
              <span className="uva-tag">Made for UVA</span>
              <h1>
                Text it your schedule.
                <br />
                It finds the time.
              </h1>
              <p className="intro-copy">
                Study group, club meeting, or a plan that finally leaves the
                group chat. Find your overlap without the back-and-forth.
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
              <p className="muted">
                Start an event. Share one link. Find your time.
              </p>
              <form onSubmit={create}>
                <label htmlFor="event-name">What’s the plan?</label>
                <input
                  id="event-name"
                  required
                  maxLength={100}
                  value={config.name}
                  onChange={(e) =>
                    setConfig({ ...config, name: e.target.value })
                  }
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
                    setConfig(defaultConfig);
                    void create(e, true);
                  }}
                >
                  Explore an example
                </button>
              </div>
            </section>
          </div>
        )}
        <footer>
          <span className="footer-brand">Hoos Free?</span>
          <span>Text it your schedule. It finds the time.</span>
          <span>Built for the group chat.</span>
        </footer>
      </main>
      {picked && event && (
        <dialog
          ref={dialog}
          onClose={() => setPicked(null)}
          className="calendar-dialog"
        >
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
          <p className="muted">
            Add it to your calendar and let the group know.
          </p>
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
            <span className="calendar-hint">
              For Apple Calendar and Outlook
            </span>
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
                copy(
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
