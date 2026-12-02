"use client";

import { useState, useTransition } from "react";
import { checkIn } from "@/actions/checkin";
import { useI18n } from "@/components/i18n/i18n-provider";
import { QrScanner } from "./qr-scanner";

type CheckInResult = {
  success?: boolean;
  error?: string;
  attendee?: { name: string; email: string; phone?: string | null; event: string; seatLabel?: string | null };
};

export function CheckInForm({ events }: { events: { id: string; label: string }[] }) {
  const { t } = useI18n();
  const [eventId, setEventId] = useState(events[0]?.id ?? "");
  const [ticketCode, setTicketCode] = useState("");
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<CheckInResult | null>(null);

  const submitCode = (code: string) => {
    const trimmed = code.trim();
    if (!trimmed || isPending || !eventId) return;
    setTicketCode(trimmed);
    startTransition(async () => {
      const res = await checkIn(trimmed, eventId);
      setResult(res);
      if (res.success) setTicketCode("");
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCode(ticketCode);
  };

  return (
    <div className="space-y-6">
      <label className="block text-sm font-medium" style={{ color: "#012d6a" }}>
        {t.dashboard.checkInEvent}
        <select
          value={eventId}
          onChange={(event) => setEventId(event.target.value)}
          className="mt-1 w-full rounded-lg border bg-white px-4 py-3 text-sm outline-none"
          style={{ borderColor: "#012d6a", color: "#012d6a" }}
        >
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.label}
            </option>
          ))}
        </select>
      </label>
      <QrScanner onCode={submitCode} busy={isPending} />
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={ticketCode}
          onChange={(e) => setTicketCode(e.target.value)}
          placeholder={t.dashboard.ticketPlaceholder}
          className="flex-1 rounded-lg border bg-white px-4 py-3 text-sm outline-none"
          style={{ borderColor: "#012d6a", color: "#012d6a" }}
          autoFocus
        />
        <button
          type="submit"
          disabled={isPending || !ticketCode.trim()}
          className="rounded-lg px-6 py-3 text-sm font-medium hover:brightness-95 disabled:opacity-50 sm:shrink-0"
          style={{ background: "#cfff04", color: "#012d6a" }}
        >
          {isPending ? t.dashboard.checking : t.dashboard.submitCheckIn}
        </button>
      </form>

      {result?.success && result.attendee && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <div className="flex items-center gap-3">
            <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-lg font-semibold text-green-800">{t.dashboard.checkedInOk}</p>
              <p className="text-sm text-green-700">
                {result.attendee.name} — {result.attendee.event}
              </p>
              <p className="text-xs text-green-600">{result.attendee.email}</p>
              {result.attendee.phone ? <p className="text-xs text-green-700">{result.attendee.phone}</p> : null}
              {result.attendee.seatLabel ? (
                <p className="text-sm text-green-700">{result.attendee.seatLabel}</p>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {result?.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <div className="flex items-center gap-3">
            <svg className="h-8 w-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-lg font-semibold text-red-800">{t.dashboard.error}</p>
              <p className="text-sm text-red-700">{result.error}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
