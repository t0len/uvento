import assert from "node:assert/strict";
import { after, test } from "node:test";
import { PrismaClient } from "@prisma/client";
import { reasonForBlacklistAction, visibleBlockReason } from "@/lib/block-reason";
import { activeTicketCount } from "@/lib/format";
import { displayedChargeCount, latestOpenPayment } from "@/lib/payments";
import { canCancelStatus, canPublishStatus, publishGaps, readEventForm } from "@/lib/participation";
import { registrationWhere } from "@/lib/registration-filters";
import {
  droppedHold,
  listStatus,
  personStatus,
  registrationListRows,
  personMatchesQuery,
  registrationPeople,
  registrationTotal,
} from "@/lib/registration-people";
import { rejectsBlockedBuyer } from "@/lib/tickets";

const buyer = {
  name: "Aneliya",
  lastName: "Kidraliyeva",
  phone: "+77001112233",
  email: "a_kidraliyeva@kbtu.kz",
};

function ticket(
  id: string,
  position: number,
  name: string,
  lastName: string,
  phone: string,
  checkedInAt: Date | null = null,
) {
  return { id, position, holderName: name, holderLastName: lastName, holderPhone: phone, checkedInAt };
}

function order(
  id: string,
  status: string,
  quantity: number,
  tickets: ReturnType<typeof ticket>[],
) {
  return { id, status, quantity, user: buyer, tickets };
}

test("each ticket is its own person, and the block button stays on the buyer", () => {
  const registration = order("reg", "CONFIRMED", 2, [
    ticket("self", 1, "Aneliya", "Kidraliyeva", "+77001112233"),
    ticket("guest", 2, "Aigerim", "Darmesh", "+77002223344"),
    ticket("dropped", 3, "Extra", "Person", "+77003334455"),
  ]);
  const people = registrationPeople(registration);
  assert.deepEqual(
    people.map((person) => person.name),
    ["Aneliya Kidraliyeva", "Aigerim Darmesh"],
  );
  assert.equal(people[0]?.email, buyer.email);
  assert.equal(people[0]?.buyer, true);
  assert.equal(people[1]?.email, null);
  assert.equal(people[1]?.buyer, false);
  assert.equal(people[1]?.phone, "+77002223344");

  const rows = registrationListRows([registration]);
  assert.deepEqual(
    rows.map((row) => row.account),
    [true, false],
  );
});

test("a registration without ticket rows still lists the buyer once", () => {
  const people = registrationPeople(order("bare", "CHECKED_IN", 4, []));
  assert.equal(people.length, 1);
  assert.equal(people[0]?.name, "Aneliya Kidraliyeva");
  assert.equal(people[0]?.buyer, true);
  assert.equal(people[0]?.checkedIn, true);
});

test("an empty holder name stays the buyer's row", () => {
  const people = registrationPeople(order("blank", "CONFIRMED", 1, [ticket("t", 1, "", "", "")]));
  assert.equal(people[0]?.name, "Aneliya Kidraliyeva");
  assert.equal(people[0]?.buyer, true);
  assert.equal(people[0]?.email, buyer.email);
});

test("the status column is payment or an organizer cancellation, never check-in", () => {
  assert.equal(listStatus("CHECKED_IN", "PUBLISHED"), "PAID");
  assert.equal(listStatus("CONFIRMED", "PUBLISHED"), "PAID");
  assert.equal(listStatus("PENDING", "PUBLISHED"), "PENDING");
  assert.equal(listStatus("CONFIRMED", "CANCELLED"), "EVENT_CANCELLED");
  assert.equal(listStatus("CHECKED_IN", "CANCELLED"), "EVENT_CANCELLED");
  assert.equal(listStatus("CANCELLED", "CANCELLED"), "EVENT_CANCELLED");
  assert.equal(droppedHold("CANCELLED", "PUBLISHED"), true);
  assert.equal(droppedHold("CANCELLED", "CANCELLED"), false);
  assert.equal(droppedHold("CONFIRMED", "PUBLISHED"), false);
});

test("a checked-in guest does not change a cancelled or pending order", () => {
  assert.equal(personStatus("CANCELLED", true), "CANCELLED");
  assert.equal(personStatus("PENDING", true), "PENDING");
  assert.equal(personStatus("CONFIRMED", true), "CHECKED_IN");
  assert.equal(personStatus("CONFIRMED", false), "CONFIRMED");
});

test("the registration total counts every ticket and leaves cancelled ones out", () => {
  const rows = registrationListRows([
    order("live", "CONFIRMED", 2, [
      ticket("a", 1, "Aneliya", "Kidraliyeva", "+77001112233"),
      ticket("b", 2, "Aigerim", "Darmesh", "+77002223344"),
    ]),
    order("gone", "CANCELLED", 3, [
      ticket("c", 1, "One", "Guest", "+77010000001"),
      ticket("d", 2, "Two", "Guest", "+77010000002"),
      ticket("e", 3, "Three", "Guest", "+77010000003"),
    ]),
    order("waiting", "PENDING", 1, [ticket("f", 1, "Aneliya", "Kidraliyeva", "+77001112233")]),
  ]);
  assert.equal(rows.length, 6);
  assert.equal(registrationTotal(rows), 3);
  assert.equal(registrationTotal(rows, "CANCELLED"), 6);
});

test("registration search matches a ticket holder as well as the account", () => {
  const where = registrationWhere(["org-1"], { q: "Aigerim" });
  const or = where.OR;
  assert.ok(Array.isArray(or));
  assert.equal(or.length, 2);
  const holder = or[1];
  assert.ok(holder && "tickets" in holder && holder.tickets);
  assert.deepEqual(holder.tickets, {
    some: {
      OR: [
        { holderName: { contains: "Aigerim", mode: "insensitive" } },
        { holderLastName: { contains: "Aigerim", mode: "insensitive" } },
        { holderPhone: { contains: "Aigerim", mode: "insensitive" } },
      ],
    },
  });
});

test("my tickets counts only upcoming confirmed passes", () => {
  assert.equal(
    activeTicketCount([
      { upcoming: true, status: "CONFIRMED", quantity: 2 },
      { upcoming: true, status: "CHECKED_IN", quantity: 1 },
      { upcoming: false, status: "CONFIRMED", quantity: 4 },
      { upcoming: true, status: "PENDING", quantity: 3 },
      { upcoming: true, status: "CANCELLED", quantity: 5 },
    ]),
    3,
  );
  assert.equal(activeTicketCount([]), 0);
});

test("a free or open event does not keep a typed ticket price", () => {
  const free = readEventForm(fields({ title: "Workshop", participationType: "FREE", price: "2000", capacity: "100" }));
  assert.ok("data" in free);
  if ("data" in free) {
    assert.equal(free.data.price, 0);
    assert.equal(free.data.capacity, 100);
    assert.equal(free.data.participationType, "FREE");
  }

  const open = readEventForm(fields({ title: "Workshop", participationType: "OPEN", price: "2000", capacity: "100" }));
  assert.ok("data" in open);
  if ("data" in open) {
    assert.equal(open.data.price, 0);
    assert.equal(open.data.capacity, null);
  }

  const paid = readEventForm(fields({ title: "Workshop", participationType: "PAID", price: "2000", capacity: "50" }));
  assert.ok("data" in paid);
  if ("data" in paid) {
    assert.equal(paid.data.price, 2000);
    assert.equal(paid.data.capacity, 50);
  }

  assert.deepEqual(
    readEventForm(fields({ title: "Workshop", participationType: "FREE", capacity: "" })),
    { error: "capacityRequired" },
  );
  assert.deepEqual(
    readEventForm(fields({ title: "Workshop", participationType: "PAID", price: "2000", capacity: "0" })),
    { error: "capacityRequired" },
  );
  const draft = readEventForm(fields({ title: "Workshop", participationType: "FREE", capacity: "" }), "", "", {
    draft: true,
  });
  assert.ok("data" in draft);
  if ("data" in draft) assert.equal(draft.data.capacity, null);

  const openEmpty = readEventForm(fields({ title: "Workshop", participationType: "OPEN", capacity: "" }));
  assert.ok("data" in openEmpty);
  if ("data" in openEmpty) assert.equal(openEmpty.data.capacity, null);
});

test("search matches each typed character of a person's name, email, or phone", () => {
  const person = { name: "Aruzhan Gazhbek", phone: "+77777777777", email: null };
  assert.equal(personMatchesQuery(person, ""), true);
  assert.equal(personMatchesQuery(person, "g"), true);
  assert.equal(personMatchesQuery(person, "Gazh"), true);
  assert.equal(personMatchesQuery(person, "7777"), true);
  assert.equal(personMatchesQuery(person, "some"), false);
});

test("an extra ticket shows its own price, not the tickets already bought", () => {
  const ownedTwo = {
    buyingMore: true,
    showStepper: false,
    pendingPayment: true,
    quantity: 1,
    owned: 2,
    booked: true,
  };
  assert.equal(displayedChargeCount({ ...ownedTwo, pendingExtra: 0 }), 1);
  assert.equal(displayedChargeCount({ ...ownedTwo, pendingExtra: 1 }), 1);
  assert.equal(
    displayedChargeCount({ ...ownedTwo, pendingPayment: false, pendingExtra: 0, showStepper: true }),
    1,
  );
  assert.equal(
    displayedChargeCount({
      buyingMore: false,
      showStepper: false,
      pendingPayment: false,
      pendingExtra: 0,
      quantity: 2,
      owned: 2,
      booked: true,
    }),
    2,
  );

  const now = new Date("2026-12-02T12:00:00.000Z");
  const open = latestOpenPayment(
    [
      { status: "COMPLETED", quantity: 2, amount: 10000, reservedUntil: null, createdAt: new Date("2026-12-01T12:00:00.000Z") },
      { status: "PENDING", quantity: 1, amount: 5000, reservedUntil: new Date("2026-12-02T12:10:00.000Z"), createdAt: new Date("2026-12-02T11:00:00.000Z") },
      { status: "PENDING", quantity: 1, amount: 5000, reservedUntil: null, createdAt: new Date("2026-12-02T11:30:00.000Z") },
    ],
    now,
  );
  assert.equal(open?.quantity, 1);
  assert.equal(open?.amount, 5000);
});

test("a cancelled event can be published again, and a published one can be cancelled", () => {
  assert.equal(canPublishStatus("DRAFT"), true);
  assert.equal(canPublishStatus("CANCELLED"), true);
  assert.equal(canPublishStatus("PUBLISHED"), false);
  assert.equal(canCancelStatus("DRAFT"), false);
  assert.equal(canCancelStatus("PUBLISHED"), true);
  assert.equal(canCancelStatus("CANCELLED"), false);

  const ready = {
    title: "Workshop",
    description: "A description long enough to publish",
    location: "KBTU",
    startDate: new Date("2027-02-01T04:00:00.000Z"),
    endDate: new Date("2027-02-01T08:00:00.000Z"),
    capacity: 100,
    price: 0,
    participationType: "FREE" as const,
  };
  assert.deepEqual(publishGaps(ready), []);
  assert.deepEqual(publishGaps({ ...ready, participationType: "PAID", price: 0 }), ["priceRequired"]);
  assert.deepEqual(publishGaps({ ...ready, participationType: "OPEN", capacity: null }), []);
});

test("unblocking does not require a reason, and an empty reason is not shown", () => {
  assert.deepEqual(reasonForBlacklistAction("UNBLOCK", ""), { reason: "" });
  assert.deepEqual(reasonForBlacklistAction("UNBLOCK", "лишний текст"), { reason: "" });
  assert.deepEqual(reasonForBlacklistAction("BLOCK", "   "), { error: "blockReasonRequired" });
  assert.deepEqual(reasonForBlacklistAction("BLOCK", "  опоздал без билета  "), { reason: "опоздал без билета" });
  assert.equal(visibleBlockReason(""), null);
  assert.equal(visibleBlockReason("   "), null);
  assert.equal(visibleBlockReason(" опоздал "), "опоздал");
});

test("check-in refuses only the blocked buyer's own pass", () => {
  const account = { name: "Buyer", lastName: "Person", phone: "+77001112233" };
  const own = { holderName: "Buyer", holderLastName: "Person", holderPhone: "+77001112233" };
  const guest = { holderName: "Aya", holderLastName: "Guest", holderPhone: "+77002223344" };
  const unnamed = { holderName: "", holderLastName: "", holderPhone: "" };
  assert.equal(rejectsBlockedBuyer(true, account, own), true);
  assert.equal(rejectsBlockedBuyer(true, account, unnamed), true);
  assert.equal(rejectsBlockedBuyer(true, account, guest), false);
  assert.equal(rejectsBlockedBuyer(false, account, own), false);
});

const directUrl = process.env.DIRECT_URL;
if (!directUrl) throw new Error("DIRECT_URL is required to run the seat test");

const db = new PrismaClient({ datasources: { db: { url: directUrl } } });

class Rollback extends Error {
  constructor() {
    super("rollback");
    this.name = "Rollback";
  }
}

const createdTags: string[] = [];

after(async () => {
  for (const tag of createdTags) await removeFixture(tag);
  await db.$disconnect();
});

test("republishing a cancelled event does not restore its registrations", async () => {
  const tag = `republish-${Date.now().toString(36)}`;
  createdTags.push(tag);
  const rollback = new Rollback();

  try {
    await db.$transaction(
      async (tx) => {
        const user = await tx.user.create({
          data: { email: `${tag}-buyer@test.local`, passwordHash: "x", name: "Buyer", role: "STUDENT" },
        });
        const org = await tx.organization.create({ data: { name: tag, slug: tag } });
        const event = await tx.event.create({
          data: {
            title: "Workshop",
            slug: tag,
            description: "A description long enough to publish",
            location: "KBTU",
            organizationId: org.id,
            capacity: 100,
            price: 0,
            participationType: "FREE",
            status: "PUBLISHED",
            startDate: new Date("2027-02-01T04:00:00.000Z"),
            endDate: new Date("2027-02-01T08:00:00.000Z"),
          },
        });
        const registration = await tx.registration.create({
          data: {
            userId: user.id,
            eventId: event.id,
            status: "CONFIRMED",
            quantity: 2,
            payments: {
              create: { userId: user.id, amount: 0, quantity: 2, status: "COMPLETED", paidAt: new Date() },
            },
          },
        });

        await tx.payment.updateMany({
          where: {
            status: "COMPLETED",
            registration: { eventId: event.id, status: { in: ["PENDING", "CONFIRMED"] } },
          },
          data: { status: "REFUNDED" },
        });
        await tx.registration.updateMany({
          where: { eventId: event.id, status: { in: ["PENDING", "CONFIRMED"] } },
          data: { status: "CANCELLED" },
        });
        await tx.event.update({ where: { id: event.id }, data: { status: "CANCELLED" } });

        const cancelled = await tx.event.findUniqueOrThrow({ where: { id: event.id } });
        assert.equal(cancelled.status, "CANCELLED");
        assert.equal(canPublishStatus(cancelled.status), true);
        assert.deepEqual(publishGaps(cancelled), []);

        await tx.event.update({ where: { id: event.id }, data: { status: "PUBLISHED" } });

        const republished = await tx.event.findUniqueOrThrow({ where: { id: event.id } });
        const kept = await tx.registration.findUniqueOrThrow({
          where: { id: registration.id },
          include: { payments: true },
        });
        assert.equal(republished.status, "PUBLISHED");
        assert.equal(canCancelStatus(republished.status), true);
        assert.equal(canPublishStatus(republished.status), false);
        assert.equal(kept.status, "CANCELLED", "republish does not bring the registration back");
        assert.equal(kept.payments[0]?.status, "REFUNDED");

        throw rollback;
      },
      { timeout: 30_000, maxWait: 15_000 },
    );
    assert.fail("transaction should roll back");
  } catch (error) {
    if (!(error instanceof Rollback)) throw error;
  }
});

function fields(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

async function removeFixture(tag: string) {
  const org = await db.organization.findUnique({ where: { slug: tag }, select: { id: true } });
  if (org) await db.organization.delete({ where: { id: org.id } });
  await db.user.deleteMany({ where: { email: { startsWith: `${tag}-` } } });
}
