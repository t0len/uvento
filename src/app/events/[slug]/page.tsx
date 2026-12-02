import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Header } from "@/components/layout/header";
import { LandingFrame } from "@/components/layout/landing-frame";
import { EventCover } from "@/components/events/event-cover";
import { getI18n, localeDate, tReplace } from "@/lib/i18n";
import { formatEventDate, formatEventTime, formatKzt } from "@/lib/format";
import { forgetExpiredReservations } from "@/lib/reservations";
import { categoryLabel } from "@/lib/categories";
import { occupiedSeats } from "@/lib/seats";
import { hasSelfTicket } from "@/lib/tickets";
import { RegisterButton } from "./register-button";

export default async function EventDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tickets?: string }>;
}) {
  const { slug: rawSlug } = await params;
  const { tickets } = await searchParams;
  const slug = decodeURIComponent(rawSlug);
  const { locale, t } = await getI18n();
  await forgetExpiredReservations();

  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      organization: { select: { name: true, slug: true } },
      categories: { include: { category: true } },
    },
  });

  if (!event || event.status === "DRAFT") notFound();

  const session = await auth();
  const buyer = session?.user?.id
    ? await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { name: true, lastName: true, phone: true },
      })
    : null;
  let userRegistration = null;
  if (session?.user) {
    userRegistration = await prisma.registration.findUnique({
      where: { userId_eventId: { userId: session.user.id!, eventId: event.id } },
      include: {
        payments: { select: { status: true, quantity: true, reservedUntil: true } },
        tickets: { select: { position: true, holderName: true, holderLastName: true, holderPhone: true } },
      },
    });
  }

  const taken = await occupiedSeats(event.id);
  const spotsLeft = event.capacity == null ? null : event.capacity - taken;
  const requestedTickets = Number(tickets);
  const activeRegistration =
    userRegistration && userRegistration.status !== "CANCELLED" ? userRegistration : null;
  const buyingExisting =
    activeRegistration?.status === "CONFIRMED" || activeRegistration?.status === "CHECKED_IN";
  const initialQuantity = buyingExisting
    ? 1
    : Number.isInteger(requestedTickets) && requestedTickets > 0
      ? requestedTickets
      : 1;
  const pendingExtra =
    activeRegistration && buyingExisting
      ? activeRegistration.payments
          .filter(
            (payment) =>
              payment.status === "PENDING" && (!payment.reservedUntil || payment.reservedUntil >= new Date()),
          )
          .reduce((sum, payment) => sum + payment.quantity, 0)
      : 0;
  const isCancelled = event.status === "CANCELLED";
  const isPast = event.endDate ? event.endDate < new Date() : false;
  const startLabel = formatEventDate(event.startDate, localeDate[locale]);
  const endLabel = formatEventDate(event.endDate, localeDate[locale]);
  const dateLabel = startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`;
  const timeLabel = `${formatEventTime(event.startDate, localeDate[locale])} – ${formatEventTime(event.endDate, localeDate[locale])}`;

  return (
    <LandingFrame>
      <Header tone="dark" />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <Link href="/events" className="text-sm text-white/50 hover:text-white">
          ← {t.eventDetail.back}
        </Link>

        <div className="mt-6 grid items-start gap-8 lg:grid-cols-2">
          <EventCover
            url={event.coverImageUrl}
            label={t.eventDetail.photo}
            tone="dark"
            fit={event.coverImageUrl ? "contain" : "cover"}
            className={event.coverImageUrl ? "w-full rounded-xl" : "h-64 w-full rounded-xl"}
          />
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white">{event.title}</h1>
            <div className="mt-4 space-y-2 text-sm text-white/70">
              <p>
                {dateLabel}
                <span className="mx-2 text-white/25">·</span>
                {timeLabel}
              </p>
              <p>
                {event.location}
                {event.venue ? `, ${event.venue}` : ""}
              </p>
              <p>
                <Link href={`/organizations/${event.organization.slug}`} className="hover:text-[#cfff04]">
                  {tReplace(t.eventDetail.organizer, { name: event.organization.name })}
                </Link>
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {event.categories.map((ec) => (
                <span
                  key={ec.categoryId}
                  className="rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-white/80"
                >
                  {categoryLabel(t, ec.category)}
                </span>
              ))}
              {isCancelled && (
                <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-medium text-red-300">
                  {t.status.CANCELLED}
                </span>
              )}
            </div>
            <p className="mt-4 text-xs text-white/45">
              {event.participationType === "OPEN"
                ? t.events.openEvent
                : spotsLeft != null && spotsLeft > 0
                  ? `${spotsLeft} ${t.events.spots}`
                  : t.eventDetail.soldOut}
              {event.participationType === "PAID" ? (
                <span className="text-[#cfff04]"> · {formatKzt(event.price, t.common.free, locale)}</span>
              ) : null}
              {event.participationType === "FREE" ? ` · ${t.events.freeEvent}` : ""}
            </p>
          </div>
        </div>

        <section className="mt-10 border-t border-white/10 pt-6">
          <h2 className="text-lg font-semibold text-white">{t.eventDetail.about}</h2>
          <div className="mt-3 max-w-3xl whitespace-pre-wrap text-sm leading-relaxed text-white/70">
            {event.description}
          </div>
        </section>

        <section className="mt-8 max-w-xl">
          <RegisterButton
            eventId={event.id}
            price={event.price}
            isLoggedIn={!!session?.user}
            existingStatus={activeRegistration?.status ?? null}
            registrationId={activeRegistration?.id ?? null}
            isCancelled={isCancelled}
            isPast={isPast}
            isFull={spotsLeft != null && spotsLeft <= 0 && !activeRegistration}
            spotsLeft={spotsLeft}
            existingQuantity={activeRegistration?.quantity ?? 1}
            initialQuantity={initialQuantity}
            pendingExtra={pendingExtra}
            participationType={event.participationType}
            slug={event.slug}
            buyer={
              buyer
                ? { name: buyer.name, lastName: buyer.lastName, phone: buyer.phone ?? "" }
                : null
            }
            allowSelf={
              !(
                buyer &&
                activeRegistration &&
                hasSelfTicket(buyer, activeRegistration.tickets, activeRegistration.quantity)
              )
            }
            hasPendingPayment={
              activeRegistration?.status === "PENDING" ||
              Boolean(activeRegistration?.payments.some((payment) => payment.status === "PENDING"))
            }
            hasCompletedPayment={Boolean(
              activeRegistration?.payments.some((payment) => payment.status === "COMPLETED"),
            )}
          />
        </section>
      </main>
    </LandingFrame>
  );
}
