import type { Prisma, RegistrationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { personName } from "@/lib/person";
import type { BlockHistoryEntry } from "@/lib/block-reason";
import { isGuestHolder } from "@/lib/tickets";

type Db = Prisma.TransactionClient | typeof prisma;

export async function isUserBlocked(db: Db, organizationId: string, userId: string) {
  const row = await db.organizationBlacklist.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
    select: { active: true },
  });
  return row?.active === true;
}

type BlockedRegistration = {
  id: string;
  status: RegistrationStatus;
  quantity: number;
  event: { price: number };
  payments: { status: string }[];
  user: { name: string; lastName: string; phone: string | null };
  tickets: {
    id: string;
    position: number;
    holderName: string;
    holderLastName: string;
    holderPhone: string;
    checkedInAt: Date | null;
  }[];
};

/** Drop only the blocked person's own unpaid tickets. Passes issued to other people stay. */
async function keepTicketsForOtherPeople(tx: Prisma.TransactionClient, registration: BlockedRegistration) {
  const active = registration.tickets.filter((ticket) => ticket.position <= registration.quantity);
  const guests = active.filter((ticket) => isGuestHolder(registration.user, ticket));
  if (guests.length === 0) return false;

  const paid = registration.payments.some((payment) => payment.status === "COMPLETED");
  if (paid) {
    await tx.payment.updateMany({
      where: { registrationId: registration.id, status: "PENDING" },
      data: { status: "FAILED", reservedUntil: null },
    });
    if (registration.status === "PENDING") {
      await tx.registration.update({
        where: { id: registration.id, status: "PENDING" },
        data: { status: "CONFIRMED", reservedUntil: null },
      });
    }
    return true;
  }

  const staying = active.filter((ticket) => guests.includes(ticket) || ticket.checkedInAt);
  const removing = active.filter((ticket) => !staying.includes(ticket));
  if (removing.length === 0) return true;

  await tx.ticket.deleteMany({ where: { id: { in: removing.map((ticket) => ticket.id) } } });
  const ordered = [...staying].sort((a, b) => a.position - b.position);
  for (const ticket of ordered) {
    await tx.ticket.update({
      where: { id: ticket.id },
      data: { position: ticket.position + 10_000 },
    });
  }
  for (let index = 0; index < ordered.length; index += 1) {
    await tx.ticket.update({
      where: { id: ordered[index].id },
      data: { position: index + 1 },
    });
  }

  const quantity = ordered.length;
  await tx.registration.update({
    where: { id: registration.id },
    data: { quantity },
  });
  const pending = await tx.payment.findMany({
    where: { registrationId: registration.id, status: "PENDING" },
    select: { id: true, quantity: true },
  });
  for (const payment of pending) {
    if (payment.quantity <= quantity) continue;
    await tx.payment.update({
      where: { id: payment.id },
      data: { quantity, amount: registration.event.price * quantity },
    });
  }
  return true;
}

export async function cancelActiveRegistrations(
  tx: Prisma.TransactionClient,
  organizationId: string,
  userId: string,
) {
  const registrations = await tx.registration.findMany({
    where: {
      userId,
      status: { in: ["PENDING", "CONFIRMED"] },
      event: { organizationId },
    },
    select: {
      id: true,
      status: true,
      quantity: true,
      eventId: true,
      event: { select: { slug: true, price: true } },
      payments: { select: { status: true } },
      user: { select: { name: true, lastName: true, phone: true } },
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
  });
  if (registrations.length === 0) return registrations;

  const kept = new Set<string>();
  for (const registration of registrations) {
    if (await keepTicketsForOtherPeople(tx, registration)) kept.add(registration.id);
  }
  const rest = registrations.filter((registration) => !kept.has(registration.id));

  const paid = rest.filter((registration) =>
    registration.payments.some((payment) => payment.status === "COMPLETED"),
  );
  const unpaid = rest.filter((registration) => !paid.includes(registration));

  if (paid.length > 0) {
    const paidIds = paid.map((registration) => registration.id);
    await tx.payment.updateMany({
      where: { registrationId: { in: paidIds }, status: "PENDING" },
      data: { status: "FAILED", reservedUntil: null },
    });
    const pendingPaid = paid
      .filter((registration) => registration.status === "PENDING")
      .map((registration) => registration.id);
    if (pendingPaid.length > 0) {
      await tx.registration.updateMany({
        where: { id: { in: pendingPaid }, status: "PENDING" },
        data: { status: "CONFIRMED", reservedUntil: null },
      });
    }
  }

  if (unpaid.length > 0) {
    const ids = unpaid.map((registration) => registration.id);
    await tx.registration.updateMany({
      where: { id: { in: ids }, status: { in: ["PENDING", "CONFIRMED"] } },
      data: { status: "CANCELLED", reservedUntil: null },
    });
    await tx.payment.updateMany({
      where: { registrationId: { in: ids }, status: "PENDING" },
      data: { status: "FAILED", reservedUntil: null },
    });
  }

  return registrations;
}

export function historyEntry(entry: {
  id: string;
  action: "BLOCK" | "UNBLOCK";
  reason: string;
  documentName: string | null;
  documentPath: string | null;
  createdAt: Date;
  actor: { name: string; lastName: string } | null;
}): BlockHistoryEntry {
  return {
    id: entry.id,
    action: entry.action,
    reason: entry.reason,
    documentName: entry.documentPath ? entry.documentName || "document" : null,
    createdAt: entry.createdAt.toISOString(),
    actorName: entry.actor ? personName(entry.actor) : "",
  };
}
