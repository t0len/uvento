import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { membershipOrganizations } from "@/lib/organizations";
import { getI18n } from "@/lib/i18n";
import { forgetExpiredReservations } from "@/lib/reservations";
import { matchesAttendance, registrationWhere, type RegistrationFilters } from "@/lib/registration-filters";
import { personName } from "@/lib/person";
import { droppedHold, listStatus, registrationListRows } from "@/lib/registration-people";
import { RegistrationBrowser, type RegistrationListItem } from "@/components/dashboard/registration-browser";

const STATUSES = ["PAID", "PENDING", "EVENT_CANCELLED"] as const;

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
          where: registrationWhere(orgIds, { ...filters, q: undefined }),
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

  const rows: RegistrationListItem[] = registrationListRows(registrations)
    .filter(
      ({ registration, person }) =>
        !droppedHold(registration.status, registration.event.status) &&
        matchesAttendance(person.checkedIn, filters.attendance),
    )
    .map(({ registration: reg, person, account }) => {
      const blocked = Boolean(account && blockedKeys.has(`${reg.event.organizationId}:${reg.user.id}`));
      return {
        key: person.key,
        name: person.name,
        phone: person.phone,
        email: person.email,
        status: listStatus(reg.status, reg.event.status),
        checkedIn: person.checkedIn,
        registrationId: reg.id,
        blocked,
        showBlock: Boolean(account && reg.user.id !== user.id),
        userId: reg.user.id,
        organizationId: reg.event.organizationId,
        buyerName: personName(reg.user),
        buyerEmail: reg.user.email,
        canCancel: Boolean(
          account &&
            (reg.status === "CONFIRMED" || reg.status === "PENDING") &&
            reg.event.status !== "CANCELLED" &&
            !blocked,
        ),
      };
    });

  return (
    <RegistrationBrowser
      rows={rows}
      filters={filters}
      statuses={STATUSES.map((status) => ({ value: status, label: statusLabel(t, status) }))}
    />
  );
}
