import { PaymentStatus, Prisma, RegistrationStatus } from "@prisma/client";

const STATUSES: RegistrationStatus[] = ["PENDING", "CONFIRMED", "CANCELLED", "CHECKED_IN"];
const PAYMENTS: PaymentStatus[] = ["PENDING", "COMPLETED", "FAILED", "REFUNDED"];

export type RegistrationFilters = {
  q?: string;
  status?: string;
  event?: string;
  payment?: string;
  feed?: string;
  attendance?: string;
};

export function matchesAttendance(checkedIn: boolean, attendance?: string) {
  if (attendance === "in") return checkedIn;
  if (attendance === "out") return !checkedIn;
  return true;
}

export function registrationWhere(organizationIds: string[], filters: RegistrationFilters): Prisma.RegistrationWhereInput {
  const event: Prisma.EventWhereInput = {
    organizationId: { in: organizationIds },
    ...(filters.event ? { id: filters.event } : {}),
  };
  const where: Prisma.RegistrationWhereInput = { event };

  if (filters.status === "EVENT_CANCELLED") {
    event.status = "CANCELLED";
  } else if (filters.status === "PENDING") {
    where.status = "PENDING";
    event.status = { not: "CANCELLED" };
  } else if (filters.status === "PAID") {
    where.status = { in: ["CONFIRMED", "CHECKED_IN"] };
    event.status = { not: "CANCELLED" };
  } else if (filters.status && STATUSES.includes(filters.status as RegistrationStatus)) {
    where.status = filters.status as RegistrationStatus;
  }

  const q = filters.q?.trim();
  if (q) {
    const person = [
      { name: { contains: q, mode: "insensitive" as const } },
      { lastName: { contains: q, mode: "insensitive" as const } },
      { phone: { contains: q, mode: "insensitive" as const } },
      { email: { contains: q, mode: "insensitive" as const } },
    ];
    where.OR = [
      { user: { OR: person } },
      {
        tickets: {
          some: {
            OR: [
              { holderName: { contains: q, mode: "insensitive" } },
              { holderLastName: { contains: q, mode: "insensitive" } },
              { holderPhone: { contains: q, mode: "insensitive" } },
            ],
          },
        },
      },
    ];
  }

  if (filters.payment === "NONE") {
    where.payments = { none: {} };
  } else if (filters.payment && PAYMENTS.includes(filters.payment as PaymentStatus)) {
    where.payments = { some: { status: filters.payment as PaymentStatus } };
  }

  return where;
}

export function filterQuery(filters: RegistrationFilters) {
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.status) query.set("status", filters.status);
  if (filters.event) query.set("event", filters.event);
  if (filters.payment) query.set("payment", filters.payment);
  if (filters.feed) query.set("feed", filters.feed);
  if (filters.attendance === "in" || filters.attendance === "out") query.set("attendance", filters.attendance);
  return query;
}
