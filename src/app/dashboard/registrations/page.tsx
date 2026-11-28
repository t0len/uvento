import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { membershipOrganizations } from "@/lib/organizations";
import { getI18n, localeDate, tReplace } from "@/lib/i18n";
import { formatEventDate } from "@/lib/format";
import { forgetExpiredReservations } from "@/lib/reservations";
import { filterQuery, registrationWhere, type RegistrationFilters } from "@/lib/registration-filters";
import { displayPayment } from "@/lib/payments";
import { personName } from "@/lib/person";
import { personStatus, registrationListRows, registrationTotal } from "@/lib/registration-people";
import { BlockAction } from "@/components/blacklist/block-action";

const STATUSES = ["PENDING", "CONFIRMED", "CHECKED_IN", "CANCELLED"] as const;

export default async function DashboardRegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<RegistrationFilters>;
}) {
  await forgetExpiredReservations();
  const user = await requireRole("ORGANIZER");
  const filters = await searchParams;
  const { locale, t } = await getI18n();

  const organizations = await membershipOrganizations(user.id);
  const orgIds = organizations.map((org) => org.id);

  const events =
    orgIds.length > 0
      ? await prisma.event.findMany({
          where: { organizationId: { in: orgIds } },
          select: { id: true, title: true },
          orderBy: { startDate: "desc" },
        })
      : [];

  const registrations =
    orgIds.length > 0
      ? await prisma.registration.findMany({
          where: registrationWhere(orgIds, filters),
        include: {
          user: { select: { id: true, name: true, lastName: true, phone: true, email: true } },
          event: { select: { title: true, organizationId: true } },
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

  const statusColors: Record<string, string> = {
    CONFIRMED: "bg-green-100 text-green-700",
    PENDING: "bg-yellow-100 text-yellow-700",
    CANCELLED: "bg-red-100 text-red-700",
    CHECKED_IN: "bg-blue-100 text-blue-700",
  };
  const rows = registrationListRows(registrations);
  const total = registrationTotal(rows, filters.status);
  const filtering = Boolean(filters.q || filters.status || filters.event || filters.payment);
  const exportHref = `/dashboard/registrations/export?${filterQuery(filters).toString()}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t.dashboard.registrations}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {tReplace(t.dashboard.total, { count: total })}
          </p>
        </div>
        <Link
          href={exportHref}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          {t.dashboard.exportList}
        </Link>
      </div>

      <form className="mt-6 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <input
          type="text"
          name="q"
          defaultValue={filters.q}
          placeholder={t.dashboard.searchAttendees}
          className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-gray-500 sm:w-56"
        />
        <select
          name="event"
          defaultValue={filters.event || ""}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm sm:w-auto"
        >
          <option value="">{t.dashboard.allEventsFilter}</option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title}
            </option>
          ))}
        </select>
        <select
          name="status"
          defaultValue={filters.status || ""}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm sm:w-auto"
        >
          <option value="">{t.dashboard.allStatuses}</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {t.status[status]}
            </option>
          ))}
        </select>
        <select
          name="payment"
          defaultValue={filters.payment || ""}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm sm:w-auto"
        >
          <option value="">{t.dashboard.allPayments}</option>
          <option value="PENDING">{t.payment.PENDING}</option>
          <option value="COMPLETED">{t.payment.COMPLETED}</option>
          <option value="NONE">{t.payment.none}</option>
        </select>
        <button
          type="submit"
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          {t.events.search}
        </button>
      </form>

      {rows.length === 0 ? (
        <div className="mt-12 text-center text-gray-500">
          {filtering ? t.dashboard.noFilterResults : t.dashboard.noRegistrations}
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                <th className="px-4 py-3 font-medium text-gray-700">{t.dashboard.attendee}</th>
                <th className="px-4 py-3 font-medium text-gray-700">{t.dashboard.events}</th>
                <th className="hidden px-4 py-3 font-medium text-gray-700 sm:table-cell">
                  {t.dashboard.date}
                </th>
                <th className="px-4 py-3 font-medium text-gray-700">{t.dashboard.status}</th>
                <th className="hidden px-4 py-3 font-medium text-gray-700 md:table-cell">
                  {t.dashboard.payment}
                </th>
                <th className="px-4 py-3 font-medium text-gray-700">{t.dashboard.attendance}</th>
                <th className="px-4 py-3 font-medium text-gray-700">{t.dashboard.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map(({ registration: reg, person, account }) => {
                const status = personStatus(reg.status, person.checkedIn);
                const blocked = account && blockedKeys.has(`${reg.event.organizationId}:${reg.user.id}`);
                return (
                <tr key={person.key} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">
                      {person.name}
                      {blocked ? (
                        <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                          {t.blacklist.blocked}
                        </span>
                      ) : null}
                    </p>
                    {person.phone ? <p className="text-xs text-gray-700">{person.phone}</p> : null}
                    {person.email ? <p className="text-xs text-gray-500">{person.email}</p> : null}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{reg.event.title}</td>
                  <td className="hidden px-4 py-3 text-gray-500 sm:table-cell">
                    {formatEventDate(reg.createdAt, localeDate[locale], { month: "short", day: "numeric" })}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[status] || "bg-gray-100"}`}
                    >
                      {t.status[status as keyof typeof t.status] || status}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 md:table-cell">
                    <span className="text-gray-600">
                      {(() => {
                        const payment = displayPayment(reg.payments);
                        return payment
                          ? t.payment[payment.status as keyof typeof t.payment] || payment.status
                          : t.payment.notApplicable;
                      })()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {person.checkedIn ? t.dashboard.attended : t.dashboard.notAttended}
                  </td>
                  <td className="px-4 py-3">
                    {account && reg.user.id !== user.id ? (
                      <BlockAction
                        userId={reg.user.id}
                        organizationId={reg.event.organizationId}
                        blocked={blocked}
                        name={personName(reg.user)}
                        email={reg.user.email}
                      />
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
