"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n/i18n-provider";

export type DashboardEventCard = {
  id: string;
  title: string;
  dateLabel: string;
  statusKey: "published" | "draft" | "completed" | "cancelled";
  statusLabel: string;
  filled: number;
  capacity: number | null;
};

const filters = ["all", "published", "draft", "completed"] as const;

export function EventBoard({ cards }: { cards: DashboardEventCard[] }) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const [query, setQuery] = useState("");

  const labels: Record<(typeof filters)[number], string> = {
    all: t.dashboard.allEvents,
    published: t.status.PUBLISHED,
    draft: t.status.DRAFT,
    completed: t.status.COMPLETED,
  };

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return cards.filter((card) => {
      if (filter !== "all" && card.statusKey !== filter) return false;
      if (needle && !card.title.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [cards, filter, query]);

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {filters.map((key) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={
                  active
                    ? "inline-flex h-9 items-center rounded-full bg-[#cfff04] px-3.5 text-sm font-medium text-black"
                    : "inline-flex h-9 items-center rounded-full border border-black/15 bg-white px-3.5 text-sm font-medium text-black hover:border-black/40"
                }
              >
                {labels[key]}
              </button>
            );
          })}
        </div>
        <label className="relative block" style={{ width: 180 }}>
          <svg
            viewBox="0 0 20 20"
            aria-hidden
            className="pointer-events-none text-[#8a8a8a]"
            width="14"
            height="14"
            fill="none"
            style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }}
          >
            <circle cx="8.5" cy="8.5" r="5.25" stroke="currentColor" strokeWidth="1.6" />
            <path d="M12.5 12.5 16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.dashboard.searchEvents}
            className="w-full rounded-full border border-black/15 bg-white text-black outline-none placeholder:text-[#9a9a9a] focus:border-black"
            style={{ height: 32, paddingLeft: 30, paddingRight: 12, fontSize: 13 }}
          />
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-black/15 bg-white px-6 py-12 text-center text-sm text-[#676767]">
          {cards.length === 0 ? t.dashboard.noEvents : t.dashboard.noEventsMatch}
        </div>
      ) : (
        <div className="mt-5 flex flex-col gap-4">
          {visible.map((card) => {
            const total = card.capacity ?? 0;
            const percent = total > 0 ? Math.min(100, Math.round((card.filled / total) * 100)) : 0;
            return (
              <Link
                key={card.id}
                href={`/dashboard/events/${card.id}/edit`}
                className="block w-full rounded-2xl border border-[#d5d5d5] bg-white transition hover:border-[#012d6a]"
                style={{ padding: "18px 20px" }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="text-xl font-semibold text-[#012d6a]">{card.title}</h3>
                    <p className="mt-1 text-sm text-[#7a7a7a]">{card.dateLabel || "—"}</p>
                  </div>
                  <StatusPill statusKey={card.statusKey} label={card.statusLabel} />
                </div>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-[#012d6a]">{t.dashboard.registrations}</span>
                  <span className="font-medium text-[#676767]">
                    {card.filled}/{card.capacity ?? "—"}
                  </span>
                </div>
                <div className="mt-2 overflow-hidden" style={{ height: 8, borderRadius: 6, background: "#e4e4e4" }}>
                  <div style={{ width: `${percent}%`, height: "100%", borderRadius: 6, background: "#3dcc4a" }} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatusPill({
  statusKey,
  label,
}: {
  statusKey: DashboardEventCard["statusKey"];
  label: string;
}) {
  const className =
    statusKey === "published"
      ? "inline-flex h-6 shrink-0 items-center rounded-full bg-[#cfff04] px-2.5 text-xs font-medium text-black"
      : statusKey === "draft"
        ? "inline-flex h-6 shrink-0 items-center rounded-full border border-[#012d6a] px-2.5 text-xs font-medium text-[#012d6a]"
        : "inline-flex h-6 shrink-0 items-center rounded-full border border-[#c8c8c8] bg-[#f4f4f4] px-2.5 text-xs font-medium text-[#676767]";

  return <span className={className}>{label}</span>;
}
