"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Milestone } from "@/lib/config";
import type { BoardData, GanttCard, GanttLabel } from "@/lib/trello";

const DAY = 86_400_000;
const ZOOMS = { S: 18, M: 32, L: 56 } as const;
type Zoom = keyof typeof ZOOMS;
const ROW = 30;
const LEFT = 360;

// Couleurs des étiquettes Trello (base + variantes _light / _dark)
const LABEL_COLORS: Record<string, string> = {
  green: "#4bce97", yellow: "#e2b203", orange: "#faa53d", red: "#f87462",
  purple: "#9f8fef", blue: "#579dff", sky: "#6cc3e0", lime: "#94c748",
  pink: "#e774bb", black: "#8590a2",
};
function labelColor(c: string | null): string | null {
  if (!c) return null;
  const base = c.replace(/_(light|dark)$/, "");
  return LABEL_COLORS[base] ?? null;
}

// Jour local à minuit, en ms
function dayOf(iso: string | Date): number {
  const d = new Date(iso);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
function fromYmd(s: string): number {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}
const fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
const fmtMonth = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });
const fmtDow = new Intl.DateTimeFormat("fr-FR", { weekday: "narrow" });

type Row = GanttCard & { s: number | null; e: number | null };

export default function Gantt({
  board,
  milestones,
  user,
}: {
  board: BoardData;
  milestones: Milestone[];
  user: string;
}) {
  const [mounted, setMounted] = useState(false);
  const [zoom, setZoom] = useState<Zoom>("M");
  const [q, setQ] = useState("");
  const [hideDone, setHideDone] = useState(false);
  const [labelFilter, setLabelFilter] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    const z = localStorage.getItem("gantt-zoom") as Zoom | null;
    if (z && z in ZOOMS) setZoom(z);
  }, []);
  useEffect(() => {
    if (mounted) localStorage.setItem("gantt-zoom", zoom);
  }, [zoom, mounted]);

  const labels = useMemo(() => {
    const m = new Map<string, GanttLabel>();
    board.cards.forEach((c) => c.labels.forEach((l) => l.name && m.set(l.id, l)));
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  }, [board.cards]);

  const rows: Row[] = useMemo(() => {
    if (!mounted) return [];
    const needle = q.trim().toLowerCase();
    return board.cards
      .filter((c) => !hideDone || !c.done)
      .filter((c) => !labelFilter || c.labels.some((l) => l.id === labelFilter))
      .filter((c) => !needle || c.name.toLowerCase().includes(needle))
      .map((c) => {
        const e = c.due ? dayOf(c.due) : null;
        let s = c.start ? dayOf(c.start) : e;
        if (s !== null && e !== null && s > e) s = e;
        return { ...c, s, e: e ?? s };
      });
  }, [board.cards, q, hideDone, labelFilter, mounted]);

  const today = mounted ? dayOf(new Date()) : 0;

  const { from, days } = useMemo(() => {
    const ts = rows.flatMap((r) => [r.s, r.e]).filter((x): x is number => x !== null);
    milestones.forEach((m) => ts.push(fromYmd(m.date)));
    if (today) ts.push(today);
    if (!ts.length) return { from: today, days: 30 };
    const min = Math.min(...ts) - 3 * DAY;
    const max = Math.max(...ts) + 7 * DAY;
    // commencer un lundi
    const d = new Date(min);
    const back = (d.getDay() + 6) % 7;
    const start = min - back * DAY;
    return { from: start, days: Math.round((max - start) / DAY) + 1 };
  }, [rows, milestones, today]);

  const groups = useMemo(() => {
    return board.lists
      .map((l) => ({
        list: l,
        rows: rows
          .filter((r) => r.listId === l.id)
          .sort((a, b) => (a.s ?? Infinity) - (b.s ?? Infinity) || a.pos - b.pos),
      }))
      .filter((g) => g.rows.length);
  }, [board.lists, rows]);

  const w = ZOOMS[zoom];
  const x = (t: number) => Math.round((t - from) / DAY) * w;
  const width = days * w;

  const scrollToToday = () => {
    const el = scroller.current;
    if (el) el.scrollTo({ left: Math.max(0, x(today) - (el.clientWidth - LEFT) / 3), behavior: "smooth" });
  };
  useEffect(() => {
    if (mounted) scrollToToday();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  const stats = useMemo(() => {
    const dated = rows.filter((r) => r.e !== null);
    return {
      total: rows.length,
      done: rows.filter((r) => r.done).length,
      late: dated.filter((r) => !r.done && (r.e as number) < today).length,
      undated: rows.length - dated.length,
    };
  }, [rows, today]);

  // En-têtes : mois et jours
  const dayCells = Array.from({ length: days }, (_, i) => new Date(from + i * DAY + DAY / 2));
  const months: { label: string; left: number; width: number }[] = [];
  dayCells.forEach((d, i) => {
    const label = fmtMonth.format(d);
    const last = months[months.length - 1];
    if (last && last.label === label) last.width += w;
    else months.push({ label, left: i * w, width: w });
  });

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">A</span>
          <a href={board.url} target="_blank" rel="noreferrer">{board.name}</a>
          <span className="muted">· Gantt</span>
        </div>
        <div className="stats">
          <span>{stats.total} cartes</span>
          <span className="ok">{stats.done} terminées</span>
          {stats.late > 0 && <span className="late">{stats.late} en retard</span>}
          {stats.undated > 0 && <span className="muted">{stats.undated} sans date</span>}
        </div>
        <div className="user">
          <span className="muted">{user}</span>
          <form action="/api/auth/logout" method="post">
            <button className="link" type="submit">Déconnexion</button>
          </form>
        </div>
      </header>

      <div className="toolbar">
        <input
          className="search"
          placeholder="Rechercher une carte…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="seg">
          {(Object.keys(ZOOMS) as Zoom[]).map((z) => (
            <button key={z} className={z === zoom ? "on" : ""} onClick={() => setZoom(z)}>
              {z === "S" ? "Mois" : z === "M" ? "Semaines" : "Jours"}
            </button>
          ))}
        </div>
        <button className="btn-ghost" onClick={scrollToToday}>Aujourd&apos;hui</button>
        <label className="check">
          <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} />
          Masquer les terminées
        </label>
        <div className="chips">
          <button className={!labelFilter ? "chip on" : "chip"} onClick={() => setLabelFilter(null)}>
            Toutes
          </button>
          {labels.map((l) => (
            <button
              key={l.id}
              className={labelFilter === l.id ? "chip on" : "chip"}
              onClick={() => setLabelFilter(labelFilter === l.id ? null : l.id)}
            >
              <i style={{ background: labelColor(l.color) ?? "var(--brand)" }} />
              {l.name}
            </button>
          ))}
        </div>
      </div>

      <div className="gantt" ref={scroller}>
        {!mounted ? (
          <p className="pad muted">Chargement…</p>
        ) : (
          <div className="grid" style={{ width: LEFT + width }}>
            {/* En-tête */}
            <div className="head" style={{ height: 52 }}>
              <div className="head-left" style={{ width: LEFT }}>Carte</div>
              <div className="head-right" style={{ width }}>
                <div className="months">
                  {months.map((m) => (
                    <div key={m.label + m.left} style={{ left: m.left, width: m.width }}>
                      {m.width > 60 ? m.label : ""}
                    </div>
                  ))}
                </div>
                <div className="days">
                  {dayCells.map((d, i) => {
                    const we = d.getDay() === 0 || d.getDay() === 6;
                    const monday = d.getDay() === 1;
                    const isToday = from + i * DAY === today;
                    let txt = "";
                    if (zoom === "L") txt = `${fmtDow.format(d)} ${d.getDate()}`;
                    else if (zoom === "M") txt = String(d.getDate());
                    else if (monday) txt = String(d.getDate());
                    return (
                      <div
                        key={i}
                        className={`${we ? "we" : ""} ${isToday ? "today" : ""} ${monday ? "mon" : ""}`}
                        style={{ left: i * w, width: w }}
                      >
                        {txt}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Corps */}
            <div className="body">
              {/* fond : week-ends, aujourd'hui, jalons */}
              <div className="bg" style={{ left: LEFT, width }}>
                {dayCells.map((d, i) =>
                  d.getDay() === 0 || d.getDay() === 6 ? (
                    <div key={i} className="we-col" style={{ left: i * w, width: w }} />
                  ) : d.getDay() === 1 ? (
                    <div key={i} className="mon-line" style={{ left: i * w }} />
                  ) : null,
                )}
                {milestones.map((m) => (
                  <div key={m.date} className="milestone" style={{ left: x(fromYmd(m.date)) + w / 2 }}>
                    <span>{m.label} · {fmt.format(new Date(fromYmd(m.date)))}</span>
                  </div>
                ))}
                <div className="today-line" style={{ left: x(today) + w / 2 }} />
              </div>

              {groups.length === 0 && <p className="pad muted">Aucune carte ne correspond.</p>}

              {groups.map((g) => {
                const isCollapsed = collapsed[g.list.id];
                const ds = g.rows.flatMap((r) => [r.s, r.e]).filter((v): v is number => v !== null);
                const gs = ds.length ? Math.min(...ds) : null;
                const ge = ds.length ? Math.max(...ds) : null;
                const doneCount = g.rows.filter((r) => r.done).length;
                return (
                  <section key={g.list.id}>
                    <div className="row group" style={{ height: ROW + 4 }}>
                      <button
                        className="cell-left group-title"
                        style={{ width: LEFT }}
                        onClick={() => setCollapsed({ ...collapsed, [g.list.id]: !isCollapsed })}
                      >
                        <span className="caret">{isCollapsed ? "▸" : "▾"}</span>
                        <span className="ellipsis">{g.list.name}</span>
                        <span className="count">{doneCount}/{g.rows.length}</span>
                      </button>
                      <div className="cell-right" style={{ width }}>
                        {gs !== null && ge !== null && (
                          <div
                            className="summary"
                            style={{ left: x(gs), width: x(ge) - x(gs) + w }}
                          >
                            <div
                              className="summary-fill"
                              style={{ width: `${(doneCount / g.rows.length) * 100}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    {!isCollapsed &&
                      g.rows.map((r) => <CardRow key={r.id} r={r} x={x} w={w} width={width} today={today} />)}
                  </section>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CardRow({
  r,
  x,
  w,
  width,
  today,
}: {
  r: Row;
  x: (t: number) => number;
  w: number;
  width: number;
  today: number;
}) {
  const color = labelColor(r.labels.find((l) => labelColor(l.color))?.color ?? null) ?? "var(--brand)";
  const late = !r.done && r.e !== null && r.e < today;
  const single = r.s !== null && r.e !== null && r.s === r.e && !r.start;
  const title =
    r.s !== null && r.e !== null
      ? `${r.name}\n${fmt.format(new Date(r.s))} → ${fmt.format(new Date(r.e))}${r.done ? " · terminée" : late ? " · en retard" : ""}`
      : `${r.name}\nSans date`;
  const code = r.name.match(/^([A-Z]-S\d+-\d+)\s+(.*)$/);

  return (
    <div className="row" style={{ height: ROW }}>
      <a className="cell-left" style={{ width: LEFT }} href={r.url} target="_blank" rel="noreferrer" title={title}>
        {code ? (
          <>
            <span className="code">{code[1]}</span>
            <span className="ellipsis">{code[2]}</span>
          </>
        ) : (
          <span className="ellipsis">{r.name}</span>
        )}
        {r.done && <span className="tick">✓</span>}
      </a>
      <div className="cell-right" style={{ width }}>
        {r.s !== null && r.e !== null &&
          (single ? (
            <a
              className={`diamond ${r.done ? "done" : ""} ${late ? "late" : ""}`}
              href={r.url}
              target="_blank"
              rel="noreferrer"
              title={title}
              style={{ left: x(r.e) + w / 2 - 7, background: color }}
            />
          ) : (
            <a
              className={`bar ${r.done ? "done" : ""} ${late ? "late" : ""}`}
              href={r.url}
              target="_blank"
              rel="noreferrer"
              title={title}
              style={{ left: x(r.s) + 2, width: x(r.e) - x(r.s) + w - 4, background: color }}
            >
              {x(r.e) - x(r.s) + w > 70 && <span>{r.name.split(" ")[0]}</span>}
            </a>
          ))}
      </div>
    </div>
  );
}
