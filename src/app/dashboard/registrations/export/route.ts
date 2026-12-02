import { requireRole } from "@/lib/auth";
import { getI18n } from "@/lib/i18n";
import { prisma } from "@/lib/prisma";
import { membershipOrganizations } from "@/lib/organizations";
import { displayPayment } from "@/lib/payments";
import { droppedHold, listStatus, personMatchesQuery, registrationPeople } from "@/lib/registration-people";
import { filterQuery, matchesAttendance, registrationWhere } from "@/lib/registration-filters";
import { workbookFile } from "@/lib/xlsx-file";

export async function GET(request: Request) {
  const user = await requireRole("ORGANIZER");
  const { t } = await getI18n();
  const url = new URL(request.url);
  const filters = {
    q: url.searchParams.get("q") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    event: url.searchParams.get("event") ?? undefined,
    payment: url.searchParams.get("payment") ?? undefined,
    attendance: url.searchParams.get("attendance") ?? undefined,
  };

  const organizations = await membershipOrganizations(user.id);
  const orgIds = organizations.map((org) => org.id);

  const registrations =
    orgIds.length > 0
      ? await prisma.registration.findMany({
          where: registrationWhere(orgIds, filters),
          include: {
            user: { select: { name: true, lastName: true, phone: true, email: true } },
            event: { select: { title: true, status: true } },
            payments: { select: { status: true, createdAt: true } },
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

  const header = [
    t.dashboard.attendee,
    t.common.phone,
    t.dashboard.email,
    t.dashboard.events,
    t.dashboard.date,
    t.dashboard.status,
    t.dashboard.payment,
  ];
  const rows = registrations.flatMap((reg) =>
    registrationPeople(reg)
      .filter(
        (person) =>
          !droppedHold(reg.status, reg.event.status) &&
          matchesAttendance(person.checkedIn, filters.attendance) &&
          personMatchesQuery(person, filters.q),
      )
      .map((person) => {
      const status = listStatus(reg.status, reg.event.status);
      const statusText =
        status === "PAID" ? t.dashboard.paymentReceived : status === "EVENT_CANCELLED" ? t.dashboard.eventCanceled : t.status.PENDING;
      return [
    person.name,
    person.phone ?? "",
    person.email ?? "",
    reg.event.title,
    reg.createdAt.toISOString().slice(0, 10),
    statusText,
    (() => {
      const payment = displayPayment(reg.payments);
      return payment ? t.payment[payment.status as keyof typeof t.payment] || payment.status : t.payment.none;
    })(),
      ];
    }),
  );
  const file = workbookFile([header, ...rows]);
  const filename = filterQuery(filters).toString() ? "participants-filtered.xlsx" : "participants.xlsx";

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
