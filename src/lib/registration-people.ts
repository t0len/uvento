import { personName } from "@/lib/person";
import { isGuestHolder } from "@/lib/tickets";

type TicketRow = {
  id: string;
  position: number;
  holderName: string;
  holderLastName: string;
  holderPhone: string;
  checkedInAt: Date | null;
};

type RegistrationLike = {
  id: string;
  status: string;
  quantity: number;
  user: { name: string; lastName: string; phone: string | null; email: string };
  tickets: TicketRow[];
};

export type RegistrationPerson = {
  key: string;
  name: string;
  phone: string | null;
  email: string | null;
  buyer: boolean;
  checkedIn: boolean;
};

export function registrationPeople(registration: RegistrationLike): RegistrationPerson[] {
  const buyer = registration.user;
  const active = registration.tickets
    .filter((ticket) => ticket.position <= registration.quantity)
    .sort((a, b) => a.position - b.position);

  if (active.length === 0) {
    return [
      {
        key: registration.id,
        name: personName(buyer),
        phone: buyer.phone,
        email: buyer.email,
        buyer: true,
        checkedIn: registration.status === "CHECKED_IN",
      },
    ];
  }

  return active.map((ticket) => {
    const guest = isGuestHolder(buyer, ticket);
    const named = personName({ name: ticket.holderName, lastName: ticket.holderLastName });
    return {
      key: ticket.id,
      name: named || personName(buyer),
      phone: ticket.holderPhone || (guest ? null : buyer.phone),
      email: guest ? null : buyer.email,
      buyer: !guest,
      checkedIn: Boolean(ticket.checkedInAt),
    };
  });
}

export function personStatus(registrationStatus: string, checkedIn: boolean) {
  if (registrationStatus === "CANCELLED" || registrationStatus === "PENDING") return registrationStatus;
  if (checkedIn) return "CHECKED_IN";
  return registrationStatus;
}

/** Status column: payment or the organizer cancelling the event. Check-in stays in Attendance. */
export type ListStatus = "PAID" | "PENDING" | "EVENT_CANCELLED";

export function listStatus(registrationStatus: string, eventStatus: string): ListStatus {
  if (eventStatus === "CANCELLED") return "EVENT_CANCELLED";
  if (registrationStatus === "PENDING") return "PENDING";
  return "PAID";
}

export function droppedHold(registrationStatus: string, eventStatus: string) {
  return registrationStatus === "CANCELLED" && eventStatus !== "CANCELLED";
}

/** Substring match on the visible person, updated on every typed character. */
export function personMatchesQuery(
  person: { name: string; phone: string | null; email: string | null },
  q?: string,
) {
  const query = q?.trim().toLowerCase();
  if (!query) return true;
  const phone = person.phone ?? "";
  if (
    person.name.toLowerCase().includes(query) ||
    (person.email ?? "").toLowerCase().includes(query) ||
    phone.toLowerCase().includes(query)
  ) {
    return true;
  }
  const digits = query.replace(/\D/g, "");
  return Boolean(digits) && phone.replace(/\D/g, "").includes(digits);
}

export function registrationListRows<T extends RegistrationLike>(registrations: T[]) {
  return registrations.flatMap((registration) => {
    const people = registrationPeople(registration);
    const accountKey = people.find((person) => person.buyer)?.key ?? people[0]?.key;
    return people.map((person) => ({
      registration,
      person,
      account: person.key === accountKey,
    }));
  });
}

/** Each ticket is one registration. Cancelled ones drop out unless that status is the active filter. */
export function registrationTotal(rows: { registration: { status: string } }[], statusFilter?: string) {
  return rows.filter(({ registration }) => statusFilter || registration.status !== "CANCELLED").length;
}
