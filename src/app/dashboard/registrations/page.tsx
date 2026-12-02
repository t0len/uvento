import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { membershipOrganizations } from "@/lib/organizations";
import { getI18n, tReplace } from "@/lib/i18n";
import { forgetExpiredReservations } from "@/lib/reservations";
import { filterQuery, matchesAttendance, registrationWhere, type RegistrationFilters } from "@/lib/registration-filters";
import { personName } from "@/lib/person";
import { droppedHold, listStatus, registrationListRows } from "@/lib/registration-people";
import { BlockAction } from "@/components/blacklist/block-action";
import { RegistrationToolbar } from "@/components/dashboard/registration-toolbar";
import { CancelRegistrationButton } from "@/components/dashboard/cancel-registration";

const STATUSES = ["PAID", "PENDING", "EVENT_CANCELLED"] as const;

function listHref(filters: RegistrationFilters, patch: Partial<RegistrationFilters>) {
  const next: RegistrationFilters = { ...filters, ...patch };
  for (const key of Object.keys(next) as (keyof RegistrationFilters)[]) {
    if (!next[key]) delete next[key];
  }
  const query = filterQuery(next).toString();
  return query ? `/dashboard/registrations?${query}` : "/dashboard/registrations";
}

const statusPill =
  "inline-flex items-center justify-center whitespace-nowrap rounded-[10px] px-2.5 py-1 text-sm font-semibold leading-none";

function statusTone(status: string) {
  if (status === "PAID") return { backgroundColor: "#d8f8e5", color: "#2bbc15" };
  if (status === "EVENT_CANCELLED") return { backgroundColor: "#f9d9d9", color: "#bc1515" };
  if (status === "PENDING") return { backgroundColor: "#fff4d6", color: "#9a6b00" };
  return { backgroundColor: "#f3f3f3", color: "#4d4d4d" };
}

function statusLabel(t: { dashboard: { paymentReceived: string; eventCanceled: string }; status: { PENDING: string } }, status: string) {
  if (status === "PAID") return t.dashboard.paymentReceived;
  if (status === "EVENT_CANCELLED") return t.dashboard.eventCanceled;
  return t.status.PENDING;
}

export default async function DashboardRegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<RegistrationFilters>;
}) {
  await forgetExpiredReservations();
  const user = await requireRole("ORGANIZER");
  const filters = await searchParams;
  const { t } = await getI18n();

  const organizations = await membershipOrganizations(user.id);
  const orgIds = organizations.map((org) => org.id);

  const registrations =
    orgIds.length > 0
      ? await prisma.registration.findMany({
          where: registrationWhere(orgIds, filters),
          include: {
            user: { select: { id: true, name: true, lastName: true, phone: true, email: true } },
            event: { select: { title: true, organizationId: true, status: true } },
            payments: { select: { status: true, amount: true, createdAt: true } },
            tickets: {
              select: {
                id: true,
                position: true,
                holderName: true,
                holderLastName: true,
                holderPhone: true,
                checkedInAt: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        })
      : [];

  const blockedRows =
    orgIds.length > 0
      ? await prisma.organizationBlacklist.findMany({
          where: { organizationId: { in: orgIds }, active: true },
          select: { organizationId: true, userId: true },
        })
      : [];
  const blockedKeys = new Set(blockedRows.map((row) => `${row.organizationId}:${row.userId}`));

  const rows = registrationListRows(registrations).filter(
    ({ registration, person }) =>
      !droppedHold(registration.status, registration.event.status) &&
      matchesAttendance(person.checkedIn, filters.attendance),
  );
  const total = rows.length;
  const filtering = Boolean(
    filters.q || filters.status || filters.event || filters.payment || filters.feed || filters.attendance,
  );
  const moneyOn = filters.payment === "COMPLETED";
  const eventCanceledOn = filters.status === "EVENT_CANCELLED";
  const chip =
    "uvento-press inline-flex items-center rounded-[20px] border bg-white px-3 text-sm hover:brightness-95";

  return (
    <div className="w-full" style={{ maxWidth: 1040, margin: "0 auto", padding: "24px 28px 40px" }}>
      <style>{".uvento-press{transition:transform .16s ease,background-color .16s ease,border-color .16s ease,color .16s ease}.uvento-press:active:not(:disabled){transform:scale(.94)}"}</style>
      <h1 className="font-semibold text-[#012d6a]" style={{ fontSize: 32, lineHeight: 1.15 }}>
        {t.dashboard.registrations}
      </h1>
      <p className="mt-1 text-[#012d6a]" style={{ fontSize: 16 }}>
        {tReplace(t.dashboard.total, { count: total })}
      </p>

      <RegistrationToolbar
        q={filters.q}
        status={filters.status}
        attendance={filters.attendance}
        payment={filters.payment}
        feed={filters.feed}
        searchLabel={t.dashboard.searchAttendees}
        allStatuses={t.dashboard.allStatuses}
        attendanceLabel={t.dashboard.attendance}
        checkedInLabel={t.dashboard.attended}
        notCheckedInLabel={t.dashboard.notAttended}
        exportHref={`/dashboard/registrations/export?${filterQuery(filters).toString()}`}
        exportLabel={t.dashboard.exportList}
        statuses={STATUSES.map((status) => ({ value: status, label: statusLabel(t, status) }))}
      />

      <div className="mt-4 flex flex-wrap" style={{ gap: 10 }}>
        <Link
          href={listHref(filters, { payment: moneyOn ? undefined : "COMPLETED" })}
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
          {t.dashboard.moneyReceived}
        </Link>
        <Link
          href={listHref(filters, { status: eventCanceledOn ? undefined : "EVENT_CANCELLED" })}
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

      {rows.length === 0 ? (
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
              {rows.map(({ registration: reg, person, account }) => {
                const status = listStatus(reg.status, reg.event.status);
                const blocked = Boolean(account && blockedKeys.has(`${reg.event.organizationId}:${reg.user.id}`));
                const canCancel =
                  account &&
                  (reg.status === "CONFIRMED" || reg.status === "PENDING") &&
                  reg.event.status !== "CANCELLED" &&
                  !blocked;
                return (
                  <tr key={person.key} className="border-b border-[#ececec] last:border-b-0">
                    <td className="px-4 py-3 text-black">{person.name}</td>
                    <td className="px-4 py-3 text-black">{person.phone || "—"}</td>
                    <td className="px-4 py-3 text-black">
                      {person.email ? (
                        <a href={`mailto:${person.email}`} className="underline">
                          {person.email}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={statusPill} style={statusTone(status)}>
                        {statusLabel(t, status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-black" style={{ whiteSpace: "nowrap" }}>
                      {person.checkedIn ? t.dashboard.attended : t.dashboard.notAttended}
                    </td>
                    <td className="px-4 py-3" style={{ whiteSpace: "nowrap" }}>
                      {blocked ? (
                        <BlockAction
                          appearance="registration"
                          userId={reg.user.id}
                          organizationId={reg.event.organizationId}
                          blocked
                          name={personName(reg.user)}
                          email={reg.user.email}
                        />
                      ) : canCancel ? (
                        <CancelRegistrationButton registrationId={reg.id} />
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
