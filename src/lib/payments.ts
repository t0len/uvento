import type { PaymentStatus } from "@prisma/client";

export type PaymentSnapshot = {
  id: string;
  status: PaymentStatus;
  amount: number;
  quantity: number;
  createdAt: Date;
  reservedUntil?: Date | null;
};

const OPEN_RANK: Partial<Record<PaymentStatus, number>> = {
  PENDING: 0,
  FAILED: 1,
};

export function displayPayment<T extends { status: PaymentStatus; createdAt: Date }>(payments: T[]) {
  if (payments.length === 0) return null;
  const open = payments
    .filter((payment) => payment.status === "PENDING" || payment.status === "FAILED")
    .sort((a, b) => (OPEN_RANK[a.status] ?? 9) - (OPEN_RANK[b.status] ?? 9) || b.createdAt.getTime() - a.createdAt.getTime());
  if (open.length > 0) return open[0];
  const completed = payments
    .filter((payment) => payment.status === "COMPLETED")
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  if (completed.length > 0) return completed[0];
  return [...payments].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
}

export function completedRevenue(payments: { status: PaymentStatus; amount: number }[]) {
  return payments.reduce((sum, payment) => sum + (payment.status === "COMPLETED" ? payment.amount : 0), 0);
}

export function hasCompletedPayment(payments: { status: PaymentStatus }[]) {
  return payments.some((payment) => payment.status === "COMPLETED");
}

/** The pending charge checkout will take: the newest hold that is still open. */
export function latestOpenPayment<T extends { status: string; reservedUntil?: Date | null; createdAt: Date }>(
  payments: T[],
  now = new Date(),
) {
  return (
    payments
      .filter(
        (payment) =>
          payment.status === "PENDING" &&
          (payment.reservedUntil == null || payment.reservedUntil >= now),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null
  );
}

/**
 * Tickets the price box should multiply.
 * An extra purchase shows only the new tickets. Already owned tickets stay out of that total,
 * including the moment the pending flag flips before the server sends the new hold.
 */
export function displayedChargeCount(input: {
  buyingMore: boolean;
  showStepper: boolean;
  pendingPayment: boolean;
  pendingExtra: number;
  quantity: number;
  owned: number;
  booked: boolean;
}) {
  const adding = input.buyingMore && (input.showStepper || input.pendingExtra > 0 || input.pendingPayment);
  if (!adding) return input.booked ? input.owned : input.quantity;
  if (input.showStepper) return input.quantity;
  if (input.pendingExtra > 0) return input.pendingExtra;
  return input.quantity;
}
