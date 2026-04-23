"use client";

import { useCallback, useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import SetupModal from "@/components/SetupModal";
import { ConfigStatus, FeedItem } from "@/types";
import { api } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  attendees?: { email: string; displayName?: string; responseStatus?: string }[];
  hangoutLink?: string;
  htmlLink?: string;
  organizer?: { email: string; displayName?: string };
  status?: string;
  colorId?: string;
}

interface NewEventForm {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  description: string;
  location: string;
  attendees: string;
  meetLink: boolean;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];
const MONTHS_SHORT = [
  "Jan","Feb","Mar","Apr","May","Jun",
  "Jul","Aug","Sep","Oct","Nov","Dec",
];

function formatTime(dt?: string): string {
  if (!dt) return "";
  const d = new Date(dt);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });
}

function formatDateLabel(dt?: string, date?: string): string {
  const d = dt ? new Date(dt) : date ? new Date(date + "T00:00:00") : null;
  if (!d) return "";
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

function isToday(d: Date) {
  return isSameDay(d, new Date());
}

function getDurationMins(event: CalendarEvent): number {
  const s = event.start.dateTime ? new Date(event.start.dateTime) : null;
  const e = event.end.dateTime ? new Date(event.end.dateTime) : null;
  if (!s || !e) return 0;
  return Math.round((e.getTime() - s.getTime()) / 60000);
}

function eventTypeTag(event: CalendarEvent): { label: string; color: string; bg: string } {
  const text = (event.summary + " " + (event.description || "")).toLowerCase();
  if (event.hangoutLink || text.includes("meet") || text.includes("zoom") || text.includes("call")) {
    return { label: "VIDEO", color: "var(--jade)", bg: "var(--jade-bg)" };
  }
  if (text.includes("interview") || text.includes("sync") || text.includes("standup")) {
    return { label: "SYNC", color: "#7B5EA7", bg: "#f3eeff" };
  }
  if (text.includes("review") || text.includes("retro") || text.includes("planning")) {
    return { label: "MEETING", color: "var(--vermillion)", bg: "#fff5f3" };
  }
  return { label: "EVENT", color: "var(--ink-muted)", bg: "var(--cream-dark)" };
}

function buildCalendarDays(year: number, month: number): (Date | null)[] {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  return cells;
}

// ─── Keyframe animations ──────────────────────────────────────────────────────
const ANIMATIONS = `
  @keyframes pulse-dot {
    0%, 100% { opacity: 0.3; transform: scale(0.8); }
    50% { opacity: 1; transform: scale(1); }
  }
  @keyframes float-up {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes slide-in-right {
    from { opacity: 0; transform: translateX(20px); }
    to   { opacity: 1; transform: translateX(0); }
  }
  @keyframes fade-in {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes empty-bob {
    0%, 100% { transform: translateY(0px); }
    50%       { transform: translateY(-7px); }
  }
  @keyframes ring-pulse {
    0%   { box-shadow: 0 0 0 0   rgba(204,75,55,0.30); }
    70%  { box-shadow: 0 0 0 10px rgba(204,75,55,0); }
    100% { box-shadow: 0 0 0 0   rgba(204,75,55,0); }
  }
  @keyframes dot-pulse {
    0%   { box-shadow: 0 0 0 0   rgba(204,75,55,0.5); }
    70%  { box-shadow: 0 0 0 6px rgba(204,75,55,0); }
    100% { box-shadow: 0 0 0 0   rgba(204,75,55,0); }
  }
  @keyframes colon-blink {
    0%, 49% { opacity: 1; }
    50%, 100% { opacity: 0.2; }
  }
  @keyframes skeleton-wave {
    0%   { background-position: -500px 0; }
    100% { background-position:  500px 0; }
  }
`;

// ─── Live Clock ───────────────────────────────────────────────────────────────

function LiveClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const h = time.getHours().toString().padStart(2, "0");
  const m = time.getMinutes().toString().padStart(2, "0");
  const s = time.getSeconds().toString().padStart(2, "0");

  return (
    <div style={{
      fontFamily: "var(--font-mono)", fontSize: 36, fontWeight: 400,
      color: "var(--ink)", letterSpacing: "0.04em", lineHeight: 1,
      display: "flex", alignItems: "baseline", gap: 1,
    }}>
      <span>{h}</span>
      <span style={{ animation: "colon-blink 1s step-end infinite", color: "var(--vermillion)", margin: "0 1px" }}>:</span>
      <span>{m}</span>
      <span style={{ fontSize: 20, color: "var(--ink-faint)", marginLeft: 6 }}>{s}</span>
    </div>
  );
}

// ─── 7-day mini strip ─────────────────────────────────────────────────────────

function WeekStrip() {
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    return d;
  });

  const ghostBars: Array<Array<{ top: number; h: number; color: string }>> = [
    [{ top: 18, h: 22, color: "var(--jade)" }],
    [{ top: 10, h: 14, color: "#7B5EA7" }, { top: 52, h: 18, color: "var(--vermillion)" }],
    [],
    [{ top: 14, h: 30, color: "var(--jade)" }],
    [{ top: 28, h: 18, color: "#7B5EA7" }],
    [{ top: 8, h: 22, color: "var(--vermillion)" }, { top: 55, h: 14, color: "var(--jade)" }],
    [],
  ];

  return (
    <div style={{ display: "flex", gap: 7, alignItems: "flex-end" }}>
      {days.map((day, i) => {
        const isTdy = isToday(day);
        return (
          <div key={i} style={{
            display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
            animation: `float-up 0.45s ease-out both`,
            animationDelay: `${i * 0.06 + 0.25}s`,
          }}>
            <div style={{
              width: 38, height: 86, borderRadius: 8,
              border: isTdy ? "1.5px solid var(--vermillion)" : "1px solid var(--border)",
              background: isTdy ? "#fff9f8" : "var(--cream-dark)",
              position: "relative", overflow: "hidden",
            }}>
              {ghostBars[i]?.map((b, bi) => (
                <div key={bi} style={{
                  position: "absolute", left: 5, right: 5,
                  top: `${b.top}%`, height: `${b.h}%`,
                  borderRadius: 3, opacity: 0.18,
                  background: b.color,
                }} />
              ))}
              {isTdy && (
                <div style={{
                  position: "absolute", top: 6, right: 6,
                  width: 5, height: 5, borderRadius: "50%",
                  background: "var(--vermillion)",
                  animation: "dot-pulse 2s ease-out infinite",
                }} />
              )}
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{
                fontSize: 8, fontFamily: "var(--font-mono)", textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: isTdy ? "var(--vermillion)" : "var(--ink-faint)",
                fontWeight: isTdy ? 700 : 400,
              }}>{DAYS[day.getDay()]}</div>
              <div style={{
                fontSize: 11, fontFamily: "var(--font-mono)",
                color: isTdy ? "var(--ink)" : "var(--ink-muted)",
                fontWeight: isTdy ? 700 : 400,
              }}>{day.getDate()}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Skeleton ghost rows ──────────────────────────────────────────────────────

function SkeletonRows() {
  const rows = [
    { timeW: 52, tagW: 46, titleW: "68%", delay: "0s" },
    { timeW: 52, tagW: 54, titleW: "52%", delay: "0.08s" },
    { timeW: 52, tagW: 40, titleW: "61%", delay: "0.16s" },
  ];
  const skelStyle = (w: number | string, delay: string): React.CSSProperties => ({
    width: w, height: 11, borderRadius: 5, flexShrink: 0,
    background: "linear-gradient(90deg, var(--border) 25%, var(--cream-dark) 50%, var(--border) 75%)",
    backgroundSize: "500px 100%",
    animation: `skeleton-wave 1.7s ease-in-out ${delay} infinite`,
  });

  return (
    <div style={{ width: "100%", maxWidth: 500, animation: "float-up 0.5s ease-out both", animationDelay: "0.5s" }}>
      <div style={{
        fontSize: 8.5, fontFamily: "var(--font-mono)", color: "var(--ink-faint)",
        textTransform: "uppercase", letterSpacing: "0.12em",
        marginBottom: 10, textAlign: "center",
      }}>Events will appear here</div>
      {rows.map((r, i) => (
        <div key={i} style={{
          display: "flex", alignItems: "center", gap: 12,
          padding: "11px 0",
          borderBottom: i < rows.length - 1 ? "1px solid var(--border)" : "none",
          opacity: 1 - i * 0.28,
        }}>
          <div style={skelStyle(r.timeW, r.delay)} />
          <div style={{ ...skelStyle(r.tagW, r.delay), borderRadius: 4, height: 16 }} />
          <div style={skelStyle(r.titleW, r.delay)} />
        </div>
      ))}
    </div>
  );
}

// ─── Empty Agenda State ───────────────────────────────────────────────────────

function EmptyAgendaState({ onAddEvent }: { onAddEvent: () => void }) {
  const [hov, setHov] = useState(false);

  return (
    <div style={{
      flex: 1, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      padding: "0 40px 60px", gap: 0,
      animation: "fade-in 0.45s ease-out both",
    }}>
      {/* Animated calendar icon */}
      <div style={{
        position: "relative", marginBottom: 24,
        animation: "empty-bob 3.2s ease-in-out infinite",
      }}>
        <div style={{
          position: "absolute", inset: -14, borderRadius: 28,
          background: "radial-gradient(ellipse at center, rgba(204,75,55,0.07) 0%, transparent 68%)",
        }} />
        <div style={{
          width: 68, height: 68, borderRadius: 18,
          background: "linear-gradient(145deg, #fff9f8 0%, #fff3f0 100%)",
          border: "1.5px solid rgba(204,75,55,0.22)",
          display: "flex", flexDirection: "column", overflow: "hidden",
          boxShadow: "0 6px 22px rgba(204,75,55,0.13), 0 1px 4px rgba(0,0,0,0.07)",
        }}>
          <div style={{
            background: "var(--vermillion)", height: 22,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <span style={{ fontSize: 8.5, fontFamily: "var(--font-mono)", color: "#fff", letterSpacing: "0.12em" }}>
              {MONTHS_SHORT[new Date().getMonth()].toUpperCase()}
            </span>
          </div>
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{
              fontSize: 22, fontFamily: "var(--font-mono)", fontWeight: 700,
              color: "var(--ink)", lineHeight: 1,
            }}>
              {new Date().getDate()}
            </span>
          </div>
        </div>
      </div>

      {/* Live clock */}
      <div style={{ marginBottom: 6, animation: "float-up 0.4s ease-out both", animationDelay: "0.1s" }}>
        <LiveClock />
      </div>

      {/* Date string */}
      <div style={{
        fontFamily: "var(--font-mono)", fontSize: 9.5, color: "var(--ink-faint)",
        textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: 20,
        animation: "float-up 0.4s ease-out both", animationDelay: "0.15s",
      }}>
        {new Date().toLocaleDateString("en-GB", { weekday:"long", day:"numeric", month:"long", year:"numeric" }).toUpperCase()}
      </div>

      {/* Headline + body */}
      <h2 style={{
        fontFamily: "var(--font-serif)", fontSize: 20, fontWeight: 400,
        color: "var(--ink)", letterSpacing: "-0.025em", marginBottom: 7, textAlign: "center",
        animation: "float-up 0.4s ease-out both", animationDelay: "0.2s",
      }}>
        Clear skies ahead
      </h2>
      <p style={{
        fontSize: 13, color: "var(--ink-muted)", fontFamily: "var(--font-sans)",
        lineHeight: 1.65, maxWidth: 270, textAlign: "center", marginBottom: 26,
        animation: "float-up 0.4s ease-out both", animationDelay: "0.25s",
      }}>
        No upcoming events. Your schedule is wide open — enjoy the breathing room.
      </p>

      {/* 7-day week strip */}
      <div style={{ marginBottom: 26, animation: "float-up 0.4s ease-out both", animationDelay: "0.3s" }}>
        <WeekStrip />
      </div>

      {/* CTA */}
      <button
        onClick={onAddEvent}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          padding: "9px 24px", borderRadius: 24,
          border: `1.5px solid ${hov ? "var(--vermillion)" : "var(--border-med)"}`,
          background: hov ? "var(--vermillion)" : "transparent",
          color: hov ? "#fff" : "var(--ink-muted)",
          cursor: "pointer", fontSize: 12.5, fontFamily: "var(--font-sans)", fontWeight: 600,
          transition: "all 0.18s ease",
          display: "flex", alignItems: "center", gap: 7,
          animation: "float-up 0.4s ease-out both", animationDelay: "0.35s",
        }}
      >
        <span style={{ fontSize: 16 }}>+</span> Schedule something
      </button>

      {/* Ghost skeleton */}
      <div style={{ marginTop: 34, width: "40%", maxWidth: 500, animation: "float-up 0.5s ease-out both", animationDelay: "0.4s" }}>
        <SkeletonRows />
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CalendarPage() {
  const [allItems, setAllItems] = useState<FeedItem[]>([]);
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [setupOpen, setSetupOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [viewMode, setViewMode] = useState<"agenda" | "month">("agenda");
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDay, setSelectedDay] = useState<Date>(new Date());
  const [form, setForm] = useState<NewEventForm>({
    title: "", date: "", startTime: "", endTime: "",
    description: "", location: "", attendees: "", meetLink: true,
  });
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [filter, setFilter] = useState("all");

  const loadConfig = useCallback(async () => {
    const cfg = await api.getConfigStatus();
    setConfig(cfg);
  }, []);

  const loadInbox = useCallback(async () => {
    try { const items = await api.getInbox(); setAllItems(items); } catch {}
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/calendar/events`);
      const data = await res.json();
      setEvents(data.events || []);
    } catch (e) { console.error("[calendar]", e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadConfig(); loadInbox(); loadEvents(); }, [loadConfig, loadInbox, loadEvents]);

  const now = new Date();
  const futureEvents = events
    .filter((e) => {
      const dt = e.start.dateTime || e.start.date;
      return dt && new Date(dt) >= new Date(now.getFullYear(), now.getMonth(), now.getDate());
    })
    .sort((a, b) => (a.start.dateTime || a.start.date || "").localeCompare(b.start.dateTime || b.start.date || ""));

  const grouped: Record<string, CalendarEvent[]> = {};
  for (const ev of futureEvents) {
    const key = (ev.start.dateTime || ev.start.date || "").slice(0, 10);
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(ev);
  }

  const calDays = buildCalendarDays(calMonth.year, calMonth.month);
  const eventsInMonth = events.filter((e) => {
    const dt = e.start.dateTime || e.start.date;
    if (!dt) return false;
    const d = new Date(dt);
    return d.getFullYear() === calMonth.year && d.getMonth() === calMonth.month;
  });
  const eventsOnDay = (day: Date) =>
    eventsInMonth.filter((e) => {
      const dt = e.start.dateTime || e.start.date;
      if (!dt) return false;
      return isSameDay(new Date(dt + (e.start.date ? "T00:00:00" : "")), day);
    });
  const selectedDayEvents = events
    .filter((e) => {
      const dt = e.start.dateTime || e.start.date;
      if (!dt) return false;
      return isSameDay(new Date(dt + (e.start.date ? "T00:00:00" : "")), selectedDay);
    })
    .sort((a, b) => (a.start.dateTime || "").localeCompare(b.start.dateTime || ""));

  async function handleSaveEvent() {
    if (!form.title || !form.date || !form.startTime) { setSaveMsg("Title, date, and start time are required."); return; }
    setSaving(true); setSaveMsg("");
    try {
      const res = await fetch(`${API_URL}/api/calendar/events`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.ok) {
        setSaveMsg("Event created ✓"); setAddOpen(false);
        setForm({ title:"",date:"",startTime:"",endTime:"",description:"",location:"",attendees:"",meetLink:true });
        loadEvents();
      } else { setSaveMsg(data.error || "Failed to create event."); }
    } catch { setSaveMsg("Network error."); }
    finally { setSaving(false); }
  }

  const chipStyle = (active: boolean): React.CSSProperties => ({
    fontSize: 11.5, fontFamily: "var(--font-sans)", padding: "5px 14px",
    borderRadius: 20, border: active ? "1px solid var(--border-med)" : "1px solid var(--border)",
    background: active ? "var(--cream-dark)" : "transparent",
    color: active ? "var(--ink)" : "var(--ink-muted)",
    cursor: "pointer", fontWeight: active ? 600 : 400, transition: "all 0.12s",
  });

  return (
    <div style={{
      display: "grid", gridTemplateColumns: "220px 1fr",
      height: "100vh", maxWidth: 1280, margin: "0 auto",
      background: "var(--cream)", boxShadow: "0 0 0 1px var(--border)",
    }}>
      <style>{ANIMATIONS}</style>

      <Sidebar
        items={allItems} activeFilter={filter as any} onFilter={setFilter}
        config={config} onOpenSetup={() => setSetupOpen(true)}
        onConnectSlack={() => { window.location.href = `${API_URL}/auth/slack`; }}
        onConnectGmail={() => { window.location.href = `${API_URL}/auth/google`; }}
        onOpenImportantChannels={() => {}}
      />

      <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Topbar */}
        <div style={{
          padding: "18px 24px 16px", borderBottom: "1px solid var(--border)",
          display: "flex", alignItems: "flex-start", justifyContent: "space-between",
          flexShrink: 0, background: "var(--cream)",
        }}>
          <div>
            <div style={{
              fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--ink-faint)",
              textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: 5,
            }}>
              {new Date().toLocaleDateString("en-GB", { weekday:"long", day:"numeric", month:"short" }).toUpperCase()} · google calendar
            </div>
            <h1 style={{
              fontFamily: "var(--font-serif)", fontSize: 22, fontWeight: 400,
              color: "var(--ink)", letterSpacing: "-0.025em", lineHeight: 1.15,
            }}>
              Your calendar —{" "}
              <span style={{ color: futureEvents.length > 0 ? "var(--vermillion)" : "var(--jade)" }}>
                {loading ? "…" : `${futureEvents.length} upcoming`}
              </span>
            </h1>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 4 }}>
            <button style={chipStyle(viewMode === "agenda")} onClick={() => setViewMode("agenda")}>Agenda</button>
            <button style={chipStyle(viewMode === "month")} onClick={() => setViewMode("month")}>Month</button>
            <button
              onClick={() => setAddOpen(true)}
              style={{
                fontSize: 11.5, fontFamily: "var(--font-sans)", padding: "5px 16px",
                borderRadius: 20, border: "1px solid var(--vermillion)",
                background: "var(--vermillion)", color: "#fff",
                cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 6,
                animation: "ring-pulse 2.5s ease-out infinite",
              }}
            >+ New event</button>
            <button onClick={loadEvents} style={{ ...chipStyle(false), display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ fontSize: 13 }}>↻</span> Refresh
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", display: "flex" }}>
          {loading ? (
            <LoadingState />
          ) : !config?.hasGmail ? (
            <ConnectPrompt onConnect={() => { window.location.href = `${API_URL}/auth/google`; }} />
          ) : viewMode === "agenda" ? (
            <AgendaView grouped={grouped} onSelect={setSelectedEvent} selectedEvent={selectedEvent} onAddEvent={() => setAddOpen(true)} />
          ) : (
            <MonthView
              calMonth={calMonth} setCalMonth={setCalMonth} calDays={calDays}
              eventsOnDay={eventsOnDay} selectedDay={selectedDay} setSelectedDay={setSelectedDay}
              selectedDayEvents={selectedDayEvents} onSelect={setSelectedEvent}
            />
          )}
        </div>
      </div>

      {selectedEvent && <EventDrawer event={selectedEvent} onClose={() => setSelectedEvent(null)} />}
      {addOpen && (
        <AddEventModal
          form={form} setForm={setForm}
          onClose={() => { setAddOpen(false); setSaveMsg(""); }}
          onSave={handleSaveEvent} saving={saving} saveMsg={saveMsg}
        />
      )}
      <SetupModal open={setupOpen} config={config} onClose={() => setSetupOpen(false)} onSaved={() => { loadConfig(); }} />
    </div>
  );
}

// ─── Agenda View ──────────────────────────────────────────────────────────────

function AgendaView({
  grouped, onSelect, selectedEvent, onAddEvent,
}: {
  grouped: Record<string, CalendarEvent[]>;
  onSelect: (e: CalendarEvent) => void;
  selectedEvent: CalendarEvent | null;
  onAddEvent: () => void;
}) {
  const dates = Object.keys(grouped).sort();
  if (dates.length === 0) return <EmptyAgendaState onAddEvent={onAddEvent} />;

  return (
    <div style={{ flex: 1, padding: "0 0 40px" }}>
      {dates.map((dateKey) => {
        const dayEvents = grouped[dateKey];
        const d = new Date(dateKey + "T00:00:00");
        const todayFlag = isToday(d);
        return (
          <div key={dateKey} style={{ animation: "fade-in 0.3s ease-out both" }}>
            <div style={{
              position: "sticky", top: 0, zIndex: 10,
              display: "flex", alignItems: "center", gap: 10,
              padding: "7px 20px",
              background: todayFlag ? "#fffdf9" : "var(--cream-dark)",
              borderBottom: "1px solid var(--border)", borderTop: "1px solid var(--border)",
            }}>
              <span style={{
                width: 6, height: 6, borderRadius: "50%", flexShrink: 0,
                background: todayFlag ? "var(--vermillion)" : "var(--border-med)",
                ...(todayFlag ? { animation: "dot-pulse 2s ease-out infinite" } : {}),
              }} />
              <span style={{
                fontSize: 9, fontFamily: "var(--font-mono)", textTransform: "uppercase",
                letterSpacing: "0.12em", fontWeight: 600,
                color: todayFlag ? "var(--vermillion)" : "var(--ink-muted)",
              }}>
                {todayFlag ? "Today · " : ""}{DAYS[d.getDay()]} {d.getDate()} {MONTHS_SHORT[d.getMonth()]}
              </span>
              <span style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--ink-faint)", marginLeft: 2 }}>
                · {dayEvents.length} event{dayEvents.length !== 1 ? "s" : ""}
              </span>
            </div>
            {dayEvents.map((ev, idx) => (
              <AgendaRow
                key={ev.id} event={ev}
                selected={selectedEvent?.id === ev.id}
                onSelect={() => onSelect(ev)}
                animDelay={idx * 0.04}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}

function AgendaRow({ event, selected, onSelect, animDelay = 0 }: {
  event: CalendarEvent; selected: boolean; onSelect: () => void; animDelay?: number;
}) {
  const tag = eventTypeTag(event);
  const dur = getDurationMins(event);
  const isAllDay = !!event.start.date && !event.start.dateTime;

  return (
    <div
      onClick={onSelect}
      style={{
        padding: "14px 20px", borderBottom: "1px solid var(--border)",
        cursor: "pointer", background: selected ? "var(--cream-dark)" : "transparent",
        transition: "background 0.1s", display: "flex", gap: 16, alignItems: "flex-start",
        animation: `slide-in-right 0.3s ease-out both`,
        animationDelay: `${animDelay}s`,
      }}
      onMouseEnter={(e) => { if (!selected) (e.currentTarget as HTMLDivElement).style.background = "#faf9f6"; }}
      onMouseLeave={(e) => { if (!selected) (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}
    >
      <div style={{ minWidth: 72, fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-muted)", paddingTop: 2, lineHeight: 1.5 }}>
        {isAllDay ? <span style={{ color: "var(--jade)", fontWeight: 600 }}>ALL DAY</span> : (
          <><div>{formatTime(event.start.dateTime)}</div>{dur > 0 && <div style={{ color: "var(--ink-faint)", fontSize: 10 }}>{dur}m</div>}</>
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
          <span style={{
            fontSize: 9, fontFamily: "var(--font-mono)", padding: "2px 7px", borderRadius: 4,
            border: `1px solid ${tag.color}33`, color: tag.color, background: tag.bg,
            letterSpacing: "0.08em", fontWeight: 600,
          }}>{tag.label}</span>
          {event.hangoutLink && (
            <span style={{
              fontSize: 9, fontFamily: "var(--font-mono)", padding: "2px 7px", borderRadius: 4,
              color: "var(--jade)", background: "var(--jade-bg)",
              border: "1px solid rgba(26,122,74,0.2)", letterSpacing: "0.08em",
            }}>📹 MEET</span>
          )}
          {event.attendees && event.attendees.length > 0 && (
            <span style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--ink-faint)", letterSpacing: "0.06em" }}>
              {event.attendees.length} attendee{event.attendees.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <div style={{
          fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--ink)", fontWeight: 500,
          lineHeight: 1.35, marginBottom: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>{event.summary || "(No title)"}</div>
        {event.location && (
          <div style={{ fontSize: 11.5, color: "var(--ink-muted)", fontFamily: "var(--font-sans)" }}>📍 {event.location}</div>
        )}
      </div>
      <div style={{ color: "var(--ink-faint)", fontSize: 14, paddingTop: 4 }}>›</div>
    </div>
  );
}

// ─── Month View ───────────────────────────────────────────────────────────────

function MonthView({
  calMonth, setCalMonth, calDays, eventsOnDay,
  selectedDay, setSelectedDay, selectedDayEvents, onSelect,
}: {
  calMonth: { year: number; month: number };
  setCalMonth: (m: { year: number; month: number }) => void;
  calDays: (Date | null)[];
  eventsOnDay: (day: Date) => CalendarEvent[];
  selectedDay: Date; setSelectedDay: (d: Date) => void;
  selectedDayEvents: CalendarEvent[]; onSelect: (e: CalendarEvent) => void;
}) {
  const prevMonth = () => setCalMonth(calMonth.month === 0 ? { year: calMonth.year - 1, month: 11 } : { year: calMonth.year, month: calMonth.month - 1 });
  const nextMonth = () => setCalMonth(calMonth.month === 11 ? { year: calMonth.year + 1, month: 0 } : { year: calMonth.year, month: calMonth.month + 1 });

  return (
    <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
      <div style={{ flex: 1, padding: "20px 20px 0", overflow: "auto", minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <button onClick={prevMonth} style={navBtnStyle}>‹</button>
          <span style={{ fontFamily: "var(--font-serif)", fontSize: 18, fontWeight: 400, color: "var(--ink)", letterSpacing: "-0.02em" }}>
            {MONTHS[calMonth.month]} {calMonth.year}
          </span>
          <button onClick={nextMonth} style={navBtnStyle}>›</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginBottom: 4 }}>
          {DAYS.map((d) => (
            <div key={d} style={{
              textAlign: "center", fontSize: 9, fontFamily: "var(--font-mono)",
              color: "var(--ink-faint)", textTransform: "uppercase", letterSpacing: "0.1em", padding: "4px 0",
            }}>{d}</div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
          {calDays.map((day, i) => {
            if (!day) return <div key={`empty-${i}`} />;
            const dayEvs = eventsOnDay(day);
            const today = isToday(day);
            const selected = isSameDay(day, selectedDay);
            return (
              <div key={day.toISOString()} onClick={() => setSelectedDay(day)} style={{
                minHeight: 64, padding: "6px 6px 4px", borderRadius: 8, cursor: "pointer",
                border: selected ? "1.5px solid var(--vermillion)" : "1px solid transparent",
                background: selected ? "#fff9f8" : today ? "#fffdf9" : "var(--cream)",
                transition: "all 0.1s",
                animation: `fade-in 0.3s ease-out both`, animationDelay: `${i * 0.007}s`,
              }}
                onMouseEnter={(e) => { if (!selected) (e.currentTarget as HTMLDivElement).style.background = "var(--cream-dark)"; }}
                onMouseLeave={(e) => { if (!selected) (e.currentTarget as HTMLDivElement).style.background = today ? "#fffdf9" : "var(--cream)"; }}
              >
                <div style={{ fontSize: 11.5, fontFamily: "var(--font-mono)", fontWeight: today ? 700 : 400, color: today ? "var(--vermillion)" : "var(--ink)", marginBottom: 4 }}>
                  {day.getDate()}
                </div>
                {dayEvs.slice(0, 2).map((ev) => {
                  const tag = eventTypeTag(ev);
                  return (
                    <div key={ev.id} style={{
                      fontSize: 9.5, fontFamily: "var(--font-sans)", color: tag.color, background: tag.bg,
                      borderRadius: 3, padding: "1px 4px", marginBottom: 2,
                      whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                      border: `1px solid ${tag.color}22`,
                    }}>{ev.summary || "(No title)"}</div>
                  );
                })}
                {dayEvs.length > 2 && (
                  <div style={{ fontSize: 9, color: "var(--ink-faint)", fontFamily: "var(--font-mono)" }}>+{dayEvs.length - 2} more</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ width: 280, borderLeft: "1px solid var(--border)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{
          padding: "16px 16px 12px", borderBottom: "1px solid var(--border)",
          fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--ink-muted)",
          textTransform: "uppercase", letterSpacing: "0.12em",
        }}>
          {isToday(selectedDay) ? "Today · " : ""}{DAYS[selectedDay.getDay()]} {selectedDay.getDate()} {MONTHS_SHORT[selectedDay.getMonth()]}
        </div>
        <div style={{ flex: 1, overflowY: "auto" }}>
          {selectedDayEvents.length === 0 ? (
            <div style={{
              padding: "32px 16px", textAlign: "center",
              color: "var(--ink-faint)", fontFamily: "var(--font-mono)", fontSize: 11,
              display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
            }}>
              <span style={{ fontSize: 20 }}>🌤</span>No events
            </div>
          ) : selectedDayEvents.map((ev, idx) => {
            const tag = eventTypeTag(ev);
            return (
              <div key={ev.id} onClick={() => onSelect(ev)} style={{
                padding: "12px 16px", borderBottom: "1px solid var(--border)", cursor: "pointer",
                animation: `slide-in-right 0.25s ease-out both`, animationDelay: `${idx * 0.05}s`,
              }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = "var(--cream-dark)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                  <span style={{
                    fontSize: 8.5, fontFamily: "var(--font-mono)", padding: "1px 6px", borderRadius: 3,
                    color: tag.color, background: tag.bg, border: `1px solid ${tag.color}33`, letterSpacing: "0.08em",
                  }}>{tag.label}</span>
                </div>
                <div style={{ fontSize: 13, fontFamily: "var(--font-sans)", fontWeight: 500, color: "var(--ink)", marginBottom: 3, lineHeight: 1.3 }}>
                  {ev.summary || "(No title)"}
                </div>
                <div style={{ fontSize: 10.5, fontFamily: "var(--font-mono)", color: "var(--ink-faint)" }}>
                  {ev.start.dateTime ? formatTime(ev.start.dateTime) : "All day"}
                  {ev.end.dateTime && ` – ${formatTime(ev.end.dateTime)}`}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const navBtnStyle: React.CSSProperties = {
  width: 28, height: 28, borderRadius: 8, border: "1px solid var(--border)",
  background: "transparent", cursor: "pointer", fontSize: 16, color: "var(--ink-muted)",
  display: "flex", alignItems: "center", justifyContent: "center",
};

// ─── Event Drawer ─────────────────────────────────────────────────────────────

function EventDrawer({ event, onClose }: { event: CalendarEvent; onClose: () => void }) {
  const tag = eventTypeTag(event);
  const dur = getDurationMins(event);
  const isAllDay = !!event.start.date && !event.start.dateTime;

  return (
    <>
      <div style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,0.18)", animation: "fade-in 0.2s ease-out" }} onClick={onClose} />
      <div style={{
        position: "fixed", top: 0, right: 0, bottom: 0, width: 380, zIndex: 101,
        background: "var(--cream)", borderLeft: "1px solid var(--border)",
        display: "flex", flexDirection: "column", overflow: "hidden",
        boxShadow: "-4px 0 24px rgba(0,0,0,0.08)",
        animation: "slide-in-right 0.25s ease-out both",
      }}>
        <div style={{
          padding: "18px 20px 14px", borderBottom: "1px solid var(--border)",
          display: "flex", alignItems: "flex-start", justifyContent: "space-between",
        }}>
          <div>
            <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
              <span style={{
                fontSize: 9, fontFamily: "var(--font-mono)", padding: "2px 8px", borderRadius: 4,
                color: tag.color, background: tag.bg, border: `1px solid ${tag.color}33`, letterSpacing: "0.08em", fontWeight: 700,
              }}>{tag.label}</span>
              {event.hangoutLink && (
                <a href={event.hangoutLink} target="_blank" rel="noreferrer" style={{
                  fontSize: 9, fontFamily: "var(--font-mono)", padding: "2px 8px", borderRadius: 4,
                  color: "var(--jade)", background: "var(--jade-bg)",
                  border: "1px solid rgba(26,122,74,0.3)", letterSpacing: "0.08em",
                  textDecoration: "none", cursor: "pointer",
                }}>📹 Join Meet</a>
              )}
            </div>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 19, fontWeight: 400, color: "var(--ink)", letterSpacing: "-0.025em", lineHeight: 1.25 }}>
              {event.summary || "(No title)"}
            </h2>
          </div>
          <button onClick={onClose} style={{ width: 28, height: 28, borderRadius: 8, border: "1px solid var(--border)", background: "transparent", cursor: "pointer", fontSize: 16, color: "var(--ink-faint)", flexShrink: 0 }}>×</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
          <DetailRow label="DATE">{formatDateLabel(event.start.dateTime, event.start.date)}</DetailRow>
          <DetailRow label="TIME">
            {isAllDay ? "All day" : `${formatTime(event.start.dateTime)} – ${formatTime(event.end.dateTime)}${dur ? ` (${dur}m)` : ""}`}
          </DetailRow>
          {event.location && <DetailRow label="LOCATION">{event.location}</DetailRow>}
          {event.organizer && <DetailRow label="ORGANIZER">{event.organizer.displayName || event.organizer.email}</DetailRow>}
          {event.attendees && event.attendees.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--ink-faint)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>
                ATTENDEES · {event.attendees.length}
              </div>
              {event.attendees.map((a, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontSize: 12.5, fontFamily: "var(--font-sans)", color: "var(--ink)" }}>{a.displayName || a.email}</span>
                  <span style={{
                    fontSize: 9, fontFamily: "var(--font-mono)", padding: "1px 7px", borderRadius: 4,
                    color: a.responseStatus === "accepted" ? "var(--jade)" : a.responseStatus === "declined" ? "var(--vermillion)" : "var(--ink-faint)",
                    background: a.responseStatus === "accepted" ? "var(--jade-bg)" : a.responseStatus === "declined" ? "#fff5f3" : "var(--cream-dark)",
                    border: "1px solid transparent",
                  }}>{a.responseStatus || "pending"}</span>
                </div>
              ))}
            </div>
          )}
          {event.description && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--ink-faint)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>DESCRIPTION</div>
              <div style={{ fontSize: 12.5, fontFamily: "var(--font-sans)", color: "var(--ink-muted)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                {event.description.replace(/<[^>]+>/g, "")}
              </div>
            </div>
          )}
        </div>
        {event.htmlLink && (
          <div style={{ padding: "14px 20px", borderTop: "1px solid var(--border)" }}>
            <a href={event.htmlLink} target="_blank" rel="noreferrer" style={{
              display: "block", textAlign: "center", padding: "9px", borderRadius: 10,
              border: "1px solid var(--border)", background: "var(--cream-dark)",
              fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--ink-muted)", textDecoration: "none",
            }}>Open in Google Calendar ↗</a>
          </div>
        )}
      </div>
    </>
  );
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--ink-faint)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 13, fontFamily: "var(--font-sans)", color: "var(--ink)" }}>{children}</div>
    </div>
  );
}

// ─── Add Event Modal ──────────────────────────────────────────────────────────

function AddEventModal({ form, setForm, onClose, onSave, saving, saveMsg }: {
  form: NewEventForm; setForm: (f: NewEventForm) => void;
  onClose: () => void; onSave: () => void; saving: boolean; saveMsg: string;
}) {
  const set = (key: keyof NewEventForm, val: string | boolean) => setForm({ ...form, [key]: val });

  return (
    <>
      <div style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.22)", animation: "fade-in 0.2s ease-out" }} onClick={onClose} />
      <div style={{
        position: "fixed", top: "15%", left: "41%", zIndex: 201,
        transform: "translate(-50%, -50%)", width: 480, maxHeight: "90vh",
        background: "var(--cream)", borderRadius: 16, border: "1px solid var(--border)",
        boxShadow: "0 8px 48px rgba(0,0,0,0.14)", display: "flex", flexDirection: "column", overflow: "hidden",
        animation: "float-up 0.25s ease-out both",
      }}>
        <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--ink-faint)", textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: 4 }}>GOOGLE CALENDAR</div>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 19, fontWeight: 400, color: "var(--ink)", letterSpacing: "-0.025em" }}>New event</h2>
          </div>
          <button onClick={onClose} style={{ width: 28, height: 28, borderRadius: 8, border: "1px solid var(--border)", background: "transparent", cursor: "pointer", fontSize: 16, color: "var(--ink-faint)" }}>×</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
          <FieldLabel>Title *</FieldLabel>
          <input style={inputStyle} placeholder="e.g. Sync with design team" value={form.title} onChange={(e) => set("title", e.target.value)} autoFocus />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <div><FieldLabel>Date *</FieldLabel><input type="date" style={inputStyle} value={form.date} onChange={(e) => set("date", e.target.value)} /></div>
            <div><FieldLabel>Start *</FieldLabel><input type="time" style={inputStyle} value={form.startTime} onChange={(e) => set("startTime", e.target.value)} /></div>
            <div><FieldLabel>End</FieldLabel><input type="time" style={inputStyle} value={form.endTime} onChange={(e) => set("endTime", e.target.value)} /></div>
          </div>
          <FieldLabel>Attendees (emails, comma-separated)</FieldLabel>
          <input style={inputStyle} placeholder="person@example.com, another@example.com" value={form.attendees} onChange={(e) => set("attendees", e.target.value)} />
          <FieldLabel>Location</FieldLabel>
          <input style={inputStyle} placeholder="Office, Zoom link, or address" value={form.location} onChange={(e) => set("location", e.target.value)} />
          <FieldLabel>Description</FieldLabel>
          <textarea style={{ ...inputStyle, minHeight: 72, resize: "vertical" }} placeholder="Agenda, notes, or context…" value={form.description} onChange={(e) => set("description", e.target.value)} />
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 4 }}>
            <div onClick={() => set("meetLink", !form.meetLink)} style={{
              width: 36, height: 20, borderRadius: 10, cursor: "pointer",
              background: form.meetLink ? "var(--jade)" : "var(--border-med)",
              position: "relative", transition: "background 0.2s", flexShrink: 0,
            }}>
              <div style={{ position: "absolute", top: 3, left: form.meetLink ? 18 : 3, width: 14, height: 14, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.15)" }} />
            </div>
            <span style={{ fontSize: 12.5, fontFamily: "var(--font-sans)", color: "var(--ink-muted)" }}>Add Google Meet link</span>
          </div>
          {saveMsg && (
            <div style={{
              marginTop: 14, padding: "8px 12px", borderRadius: 8,
              background: saveMsg.includes("✓") ? "var(--jade-bg)" : "#fff5f3",
              border: `1px solid ${saveMsg.includes("✓") ? "rgba(26,122,74,0.2)" : "rgba(204,75,55,0.2)"}`,
              fontSize: 12.5, fontFamily: "var(--font-sans)",
              color: saveMsg.includes("✓") ? "var(--jade)" : "var(--vermillion)",
            }}>{saveMsg}</div>
          )}
        </div>
        <div style={{ padding: "14px 24px", borderTop: "1px solid var(--border)", display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ padding: "8px 18px", borderRadius: 10, border: "1px solid var(--border)", background: "transparent", cursor: "pointer", fontSize: 13, fontFamily: "var(--font-sans)", color: "var(--ink-muted)" }}>Cancel</button>
          <button onClick={onSave} disabled={saving} style={{
            padding: "8px 22px", borderRadius: 10, border: "none",
            background: saving ? "var(--border-med)" : "var(--vermillion)",
            color: saving ? "var(--ink-muted)" : "#fff",
            cursor: saving ? "not-allowed" : "pointer",
            fontSize: 13, fontFamily: "var(--font-sans)", fontWeight: 600,
          }}>{saving ? "Creating…" : "Create event"}</button>
        </div>
      </div>
    </>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "8px 12px", borderRadius: 8,
  border: "1px solid var(--border-med)", background: "var(--cream)",
  fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--ink)",
  outline: "none", marginBottom: 14, boxSizing: "border-box",
};

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--ink-faint)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 5 }}>{children}</div>
  );
}

// ─── Loading & Connect states ─────────────────────────────────────────────────

function LoadingState() {
  return (
    <div style={{
      flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", color: "var(--ink-faint)", fontFamily: "var(--font-mono)", fontSize: 12, gap: 12,
    }}>
      <div style={{ display: "flex", gap: 6 }}>
        {[0,1,2].map((i) => (
          <span key={i} style={{
            width: 6, height: 6, borderRadius: "50%", background: "var(--ink-faint)",
            animation: "pulse-dot 1.2s ease-in-out infinite",
            animationDelay: `${i * 0.2}s`, display: "block",
          }} />
        ))}
      </div>
      Fetching your calendar…
    </div>
  );
}

function ConnectPrompt({ onConnect }: { onConnect: () => void }) {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 40px", textAlign: "center" }}>
      <div style={{ width: 52, height: 52, borderRadius: 16, background: "#f0f4ff", border: "1px solid rgba(66,133,244,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, marginBottom: 16 }}>📅</div>
      <h3 style={{ fontFamily: "var(--font-serif)", fontSize: 20, fontWeight: 400, color: "var(--ink)", letterSpacing: "-0.02em", marginBottom: 8 }}>Connect Google Calendar</h3>
      <p style={{ fontSize: 13, color: "var(--ink-muted)", fontFamily: "var(--font-sans)", lineHeight: 1.6, maxWidth: 260, marginBottom: 20 }}>
        See all your meetings and events, and create new ones without leaving Reply Queue.
      </p>
      <button onClick={onConnect} style={{ padding: "10px 24px", borderRadius: 10, border: "none", background: "var(--vermillion)", color: "#fff", cursor: "pointer", fontSize: 13, fontFamily: "var(--font-sans)", fontWeight: 600 }}>
        Connect Google Calendar
      </button>
    </div>
  );
}