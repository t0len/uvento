import Link from "next/link";
import { Inter, Kumbh_Sans } from "next/font/google";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth, currentUser, homePathForRole } from "@/lib/auth";
import { getI18n, localeDate } from "@/lib/i18n";
import { categoryLabel } from "@/lib/categories";
import { EVENT_TIME_ZONE, formatKzt } from "@/lib/format";
import { personName } from "@/lib/person";
import { LanguageSwitcher } from "@/components/i18n/i18n-provider";
import { UserMenu } from "@/components/layout/user-menu";
import { GuestAccountMenu } from "@/components/home/guest-account-menu";
import { HeroCarousel, type HeroSlide } from "@/components/home/hero-carousel";
import { UpcomingEvents, type LandingCard } from "@/components/home/upcoming-events";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
});

const kumbh = Kumbh_Sans({
  subsets: ["latin"],
  weight: "400",
});

function clock(value: Date | null, locale: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale, {
    timeZone: EVENT_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(value);
}

function dayMonth(value: Date | null, locale: string) {
  if (!value) return { day: "", month: "" };
  const day = new Intl.DateTimeFormat(locale, {
    timeZone: EVENT_TIME_ZONE,
    day: "2-digit",
  }).format(value);
  const month = new Intl.DateTimeFormat(locale, {
    timeZone: EVENT_TIME_ZONE,
    month: "short",
  })
    .format(value)
    .replace(".", "")
    .slice(0, 3)
    .toUpperCase();
  return { day, month };
}

export default async function HomePage() {
  const session = await auth();
  const role = session?.user?.role;
  if (role === "ORGANIZER" || role === "ADMIN") {
    redirect(homePathForRole(role));
  }

  const user = await currentUser();
  const { locale, t } = await getI18n();
  const dateLocale = localeDate[locale];

  const events = await prisma.event.findMany({
    where: { status: "PUBLISHED", endDate: { gte: new Date() } },
    include: { categories: { include: { category: true } } },
    orderBy: { startDate: "asc" },
    take: 8,
  });

  const slides: HeroSlide[] =
    events.length > 0
      ? events.map((event) => ({
          id: event.id,
          href: `/events/${event.slug}`,
          title: event.title,
          subtitle: event.shortDescription?.trim() || event.description.trim(),
          image: event.coverImageUrl || "/landing/hero.png",
          cta: t.home.buyTickets,
        }))
      : [
          {
            id: "empty",
            href: "/events",
            title: `${t.home.heroTitle1} ${t.home.heroTitle2}`,
            subtitle: t.home.heroSubtitle,
            image: "/landing/hero.png",
            cta: t.home.browseEvents,
          },
        ];

  const cards: LandingCard[] = events.map((event) => {
    const category = event.categories[0]?.category;
    const { day, month } = dayMonth(event.startDate, dateLocale);
    return {
      id: event.id,
      href: `/events/${event.slug}`,
      title: event.title,
      time: clock(event.startDate, dateLocale),
      place: event.venue || event.location,
      priceLabel: formatKzt(event.price, t.events.free, dateLocale),
      day,
      month,
      category: category ? categoryLabel(t, category) : "",
      categorySlug: category?.slug ?? "",
    };
  });

  const nav = [
    { href: "/events", label: t.nav.events },
    { href: "/organizations", label: t.nav.organizations },
    { href: "/about", label: t.nav.about },
  ];

  return (
    <div className={`${inter.className} uvento-frame relative min-h-dvh bg-[#101111] text-white`}>
      <img
        src="/landing/glow-left.svg"
        alt=""
        width={853}
        height={765}
        className="pointer-events-none absolute -left-40 top-16 max-w-none"
      />
      <img
        src="/landing/glow-right.svg"
        alt=""
        width={993}
        height={949}
        className="pointer-events-none absolute -top-24 -right-52 max-w-none"
      />

      <div className="relative mx-auto max-w-6xl px-4 pt-6 pb-12 sm:pt-8">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:grid-cols-[auto_1fr_auto]">
          <Link href="/" className="text-xl leading-none font-semibold tracking-tight sm:text-2xl">
            Uvento.
          </Link>
          <nav className="hidden items-center justify-center gap-6 md:flex lg:gap-8">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-[15px] text-white hover:text-white/80"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center justify-end gap-3">
            <LanguageSwitcher compact variant="dark" />
            {user ? (
              <UserMenu
                appearance="lime"
                name={personName(user) || t.common.user}
                email={user.email}
                role={user.role}
              />
            ) : (
              <GuestAccountMenu loginLabel={t.nav.login} signupLabel={t.nav.signup} />
            )}
          </div>
        </header>

        <nav className="mt-4 flex gap-5 overflow-x-auto md:hidden">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="shrink-0 text-base text-white/90">
              {item.label}
            </Link>
          ))}
        </nav>

        <section className="mt-6 rounded-[16px] bg-[#3a3131] p-2.5 sm:mt-8 sm:p-3">
          <HeroCarousel
            slides={slides}
            imageAlt={t.home.eventPhoto}
            previousLabel={t.events.prev}
            nextLabel={t.events.next}
            titleClassName={kumbh.className}
          />
        </section>

        <UpcomingEvents
          title={t.home.upcomingTitle}
          viewAllLabel={t.home.viewAll}
          emptyLabel={t.home.noEvents}
          previousLabel={t.events.prev}
          nextLabel={t.events.next}
          cards={cards}
        />
      </div>
    </div>
  );
}
