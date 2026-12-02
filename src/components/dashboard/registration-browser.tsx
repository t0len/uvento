"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n/i18n-provider";
import { personMatchesQuery, type ListStatus } from "@/lib/registration-people";
import { BlockAction } from "@/components/blacklist/block-action";
import { CancelRegistrationButton } from "@/components/dashboard/cancel-registration";
import { RegistrationToolbar } from "@/components/dashboard/registration-toolbar";

export type RegistrationListItem = {
  key: string;
  name: string;
  phone: string | null;
  email: string | null;
  status: ListStatus;
  checkedIn: boolean;
  registrationId: string;
  blocked: boolean;
  showBlock: boolean;
  userId: string;
  organizationId: string;
  buyerName: string;
  buyerEmail: string;
  canCancel: boolean;
};

type Filters = {
  q?: string;
  status?: string;
  event?: string;
  payment?: string;
  feed?: string;
  attendance?: string;
};

function filterQuery(filters: Filters) {
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.status) query.set("status", filters.status);
  if (filters.event) query.set("event", filters.event);
  if (filters.payment) query.set("payment", filters.payment);
  if (filters.feed) query.set("feed", filters.feed);
  if (filters.attendance === "in" || filters.attendance === "out") query.set("attendance", filters.attendance);
  return query;
}

const statusPill =
  "inline-flex items-center justify-center whitespace-nowrap rounded-[10px] px-2.5 py-1 text-sm font-semibold leading-none";

const paidPill =
  "inline-flex items-center justify-center whitespace-nowrap rounded-[20px] border px-3 text-sm font-medium leading-none";

function statusTone(status: ListStatus) {
  if (status === "PAID") return { backgroundColor: "#ffffff", color: "#2bbc15", borderColor: "#2bbc15" };
  if (status === "EVENT_CANCELLED") return { backgroundColor: "#f9d9d9", color: "#bc1515" };
  if (status === "PENDING") return { backgroundColor: "#fff4d6", color: "#9a6b00" };
  return { backgroundColor: "#f3f3f3", color: "#4d4d4d" };
}

function listHref(filters: Filters, patch: Partial<Filters>) {
  const next: Filters = { ...filters, ...patch };
  for (const key of Object.keys(next) as (keyof Filters)[]) {
    if (!next[key]) delete next[key];
  }
  const query = filterQuery(next).toString();
  return query ? `/dashboard/registrations?${query}` : "/dashboard/registrations";
}

export function RegistrationBrowser({
  rows,
  filters,
  statuses,
}: {
  rows: RegistrationListItem[];
  filters: Filters;
  statuses: { value: string; label: string }[];
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState(filters.q ?? "");
  const liveFilters = useMemo(() => ({ ...filters, q: query.trim() || undefined }), [filters, query]);
  const visible = useMemo(
    () => rows.filter((row) => personMatchesQuery(row, query)),
    [rows, query],
  );
  const filtering = Boolean(
    query.trim() || filters.status || filters.event || filters.payment || filters.feed || filters.attendance,
  );
  const moneyOn = filters.payment === "COMPLETED";
  const eventCanceledOn = filters.status === "EVENT_CANCELLED";
  const chip =
    "uvento-press inline-flex items-center rounded-[20px] border bg-white px-3 text-sm hover:brightness-95";

  function rememberQuery(value: string) {
    setQuery(value);
    const url = new URL(window.location.href);
    const trimmed = value.trim();
    if (trimmed) url.searchParams.set("q", trimmed);
    else url.searchParams.delete("q");
    const next = `${url.pathname}${url.search}`;
    if (next !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(window.history.state, "", next);
    }
  }

  function statusLabel(status: ListStatus) {
    if (status === "PAID") return t.dashboard.paymentReceived;
    if (status === "EVENT_CANCELLED") return t.dashboard.eventCanceled;
    return t.status.PENDING;
  }

  return (
    <div className="w-full" style={{ maxWidth: 1040, margin: "0 auto", padding: "24px 28px 40px" }}>
      <style>{".uvento-press{transition:transform .16s ease,background-color .16s ease,border-color .16s ease,color .16s ease}.uvento-press:active:not(:disabled){transform:scale(.94)}"}</style>
      <h1 className="font-semibold text-[#012d6a]" style={{ fontSize: 32, lineHeight: 1.15 }}>
        {t.dashboard.registrations}
      </h1>
      <p className="mt-1 text-[#012d6a]" style={{ fontSize: 16 }}>
        {t.dashboard.total.replaceAll("{count}", String(visible.length))}
      </p>

      <RegistrationToolbar
        q={query}
        onQueryChange={rememberQuery}
        status={filters.status}
        attendance={filters.attendance}
        payment={filters.payment}
        feed={filters.feed}
        event={filters.event}
        searchLabel={t.dashboard.searchAttendees}
        allStatuses={t.dashboard.allStatuses}
        attendanceLabel={t.dashboard.attendance}
        checkedInLabel={t.dashboard.attended}
        notCheckedInLabel={t.dashboard.notAttended}
        exportHref={`/dashboard/registrations/export?${filterQuery(liveFilters).toString()}`}
        exportLabel={t.dashboard.exportList}
        statuses={statuses}
      />

      <div className="mt-4 flex flex-wrap" style={{ gap: 10 }}>
        <Link
          href={listHref(liveFilters, { payment: moneyOn ? undefined : "COMPLETED" })}
          className={chip}
          style={{
            height: 34,
            padding: "0 14px",
            whiteSpace: "nowrap",
            borderColor: "#2bbc15",
            color: moneyOn ? "#042b08" : "#2bbc15",
            background: moneyOn ? "#2bbc15" : "#fff",
            fontWeight: moneyOn ? 700 : 500,
          }}
        >
          {t.dashboard.paymentReceived}
        </Link>
        <Link
          href={listHref(liveFilters, { status: eventCanceledOn ? undefined : "EVENT_CANCELLED" })}
          className={chip}
          style={{
            height: 34,
            padding: "0 14px",
            whiteSpace: "nowrap",
            borderColor: "#bc1515",
            color: eventCanceledOn ? "#ffffff" : "#bc1515",
            background: eventCanceledOn ? "#bc1515" : "#fff",
            fontWeight: eventCanceledOn ? 700 : 500,
          }}
        >
          {t.dashboard.eventCanceled}
        </Link>
      </div>

      {visible.length === 0 ? (
        <p className="mt-12 text-center text-sm text-[#848fa4]">
          {filtering ? t.dashboard.noFilterResults : t.dashboard.noRegistrations}
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-[20px] border border-[#012d6a] bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#d5d5d5] text-[#012d6a]">
                <th className="px-4 py-3 font-medium">{t.dashboard.columnName}</th>
                <th className="px-4 py-3 font-medium">{t.auth.phone}</th>
                <th className="px-4 py-3 font-medium">{t.auth.email}</th>
                <th className="px-4 py-3 font-medium">{t.dashboard.status}</th>
                <th className="px-4 py-3 font-medium">{t.dashboard.attendance}</th>
                <th className="px-4 py-3 font-medium" style={{ textAlign: "center" }}>{t.dashboard.actions}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.key} className="border-b border-[#ececec] last:border-b-0">
                  <td className="px-4 py-3 text-black">{row.name}</td>
                  <td className="px-4 py-3 text-black">{row.phone || "—"}</td>
                  <td className="px-4 py-3 text-black">
                    {row.email ? (
                      <a href={`mailto:${row.email}`} className="underline">
                        {row.email}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={row.status === "PAID" ? paidPill : statusPill}
                      style={
                        row.status === "PAID"
                          ? { ...statusTone(row.status), height: 28, borderWidth: 1, borderStyle: "solid" }
                          : statusTone(row.status)
                      }
                    >
                      {statusLabel(row.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-black" style={{ whiteSpace: "nowrap" }}>
                    {row.checkedIn ? t.dashboard.attended : t.dashboard.notAttended}
                  </td>
                  <td className="px-4 py-3" style={{ whiteSpace: "nowrap", textAlign: "center" }}>
                    <div className="inline-flex items-center justify-center" style={{ gap: 8 }}>
                      {row.showBlock ? (
                        <BlockAction
                          appearance="registration"
                          userId={row.userId}
                          organizationId={row.organizationId}
                          blocked={row.blocked}
                          name={row.buyerName}
                          email={row.buyerEmail}
                        />
                      ) : null}
                      {row.canCancel ? <CancelRegistrationButton registrationId={row.registrationId} /> : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
