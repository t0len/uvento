"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Inter } from "next/font/google";
import { LanguageSwitcher } from "@/components/i18n/i18n-provider";
import { UserMenu } from "@/components/layout/user-menu";
import { useI18n } from "@/components/i18n/i18n-provider";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
});

export type ShellEvent = {
  id: string;
  title: string;
  startDate: string | null;
  endDate: string | null;
  status: string;
};

export function DashboardShell({
  user,
  organizationName,
  events,
  children,
}: {
  user: { name: string; email: string; role: string };
  organizationName: string;
  events: ShellEvent[];
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
    setEventsOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (switcherRef.current && !switcherRef.current.contains(event.target as Node)) {
        setEventsOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const eventMatch = pathname.match(/^\/dashboard\/events\/(?!new(?:\/|$))([^/]+)/);
  const now = Date.now();
  const upcoming = events.find(
    (event) =>
      event.status === "PUBLISHED" &&
      event.endDate != null &&
      new Date(event.endDate).getTime() >= now,
  );
  const latest = [...events].reverse().find((event) => event.status === "PUBLISHED") ?? events.at(-1);
  const selected = events.find((event) => event.id === eventMatch?.[1]) ?? upcoming ?? latest;

  const items = [
    {
      href: "/dashboard",
      label: t.dashboard.myEvents,
      iconLight: "/dashboard/my-events-light.png",
      iconDark: "/dashboard/my-events-dark.png",
      active: pathname === "/dashboard",
      group: "workspace" as const,
    },
    {
      href: "/dashboard/blocked",
      label: t.blacklist.nav,
      iconLight: "/dashboard/blacklist-light.png",
      iconDark: "/dashboard/blacklist-dark.png",
      active: pathname.startsWith("/dashboard/blocked"),
      group: "workspace" as const,
    },
    {
      href: selected ? `/dashboard/events/${selected.id}` : "/dashboard",
      label: t.dashboard.overview,
      iconLight: "/dashboard/overview-light.png",
      iconDark: "/dashboard/overview-dark.png",
      active: /^\/dashboard\/events\/(?!new(?:\/|$))/.test(pathname),
      group: "event" as const,
    },
    {
      href: "/dashboard/registrations",
      label: t.dashboard.registrations,
      iconLight: "/dashboard/registrations-light.png",
      iconDark: "/dashboard/registrations-dark.png",
      active: pathname.startsWith("/dashboard/registrations"),
      group: "event" as const,
    },
    {
      href: "/dashboard/events/new",
      label: t.dashboard.createEvent,
      iconLight: "/dashboard/create-light.png",
      iconDark: "/dashboard/create-dark.png",
      active: pathname.startsWith("/dashboard/events/new"),
      group: "event" as const,
    },
    {
      href: "/dashboard/check-in",
      label: t.dashboard.checkIn,
      iconLight: "/dashboard/checkin-light.png",
      iconDark: "/dashboard/checkin-dark.png",
      active: pathname.startsWith("/dashboard/check-in"),
      group: "event" as const,
    },
    {
      href: "/my/settings",
      label: t.menu.settings,
      iconLight: "/dashboard/settings-light.png",
      iconDark: "/dashboard/settings-dark.png",
      active: pathname.startsWith("/my/settings"),
      group: "account" as const,
    },
  ];

  const asideClass = open
    ? "fixed inset-y-0 left-0 z-50 flex h-dvh w-[280px] max-w-[86vw] shrink-0 flex-col overflow-hidden bg-black"
    : "sticky top-0 hidden h-dvh w-[280px] shrink-0 flex-col overflow-hidden bg-black lg:flex lg:h-screen";

  return (
    <div className={inter.className}>
      <style>{".uvento-scroll{scrollbar-width:none}.uvento-scroll::-webkit-scrollbar{display:none;width:0;height:0}"}</style>
      <div className="min-h-screen bg-[#fbfbfb] lg:flex">
      {open ? (
        <button
          type="button"
          aria-label={t.common.close}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside className={asideClass} style={{ height: "100dvh", width: "min(280px, 86vw)" }}>
        <Link href="/dashboard" className="shrink-0 px-5 pt-6 text-[26px] leading-none font-semibold tracking-tight text-white">
          Uvento.
        </Link>

        <div
          className="uvento-scroll mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <SectionLabel>{t.dashboard.workspace}</SectionLabel>
          <nav className="flex flex-col gap-1">
            {items
              .filter((item) => item.group === "workspace")
              .map((item) => (
                <NavItem key={item.href} item={item} />
              ))}
          </nav>

          <SectionLabel>{t.dashboard.eventManagement}</SectionLabel>
          <div ref={switcherRef} className="relative px-1">
            <button
              type="button"
              onClick={() => setEventsOpen((value) => !value)}
              className="flex h-10 w-full items-center justify-between gap-2 rounded-[10px] border border-white/25 bg-[#3a3a3a] px-3 text-left text-sm text-white"
            >
              <span className="truncate">{selected?.title ?? "—"}</span>
              <span className="flex shrink-0 flex-col gap-0.5" aria-hidden>
                <span className="block h-0 w-0 border-x-[4px] border-b-[4px] border-x-transparent border-b-white" />
                <span className="block h-0 w-0 border-x-[4px] border-t-[4px] border-x-transparent border-t-white" />
              </span>
            </button>
            {eventsOpen && events.length > 0 ? (
              <ul
                className="uvento-scroll mt-1 overflow-y-auto rounded-[10px] border border-white/15 bg-[#1a1a1a] py-1"
                style={{ maxHeight: 220, scrollbarWidth: "none", msOverflowStyle: "none" }}
              >
                {events.map((event) => {
                  const current = event.id === selected?.id;
                  return (
                    <li key={event.id}>
                      <Link
                        href={`/dashboard/events/${event.id}`}
                        className={
                          current
                            ? "block truncate bg-[#cfff04] font-medium text-black"
                            : "block truncate text-white hover:bg-white/10"
                        }
                        style={{ padding: "8px 12px", fontSize: 14, lineHeight: "20px" }}
                      >
                        {event.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
          <nav className="mt-2 flex flex-col gap-1">
            {items
              .filter((item) => item.group === "event")
              .map((item) => (
                <NavItem key={item.label} item={item} />
              ))}
          </nav>
        </div>

        <div className="shrink-0 border-t border-white/15" style={{ padding: "12px 12px 20px" }}>
          <SectionLabel>{t.dashboard.account}</SectionLabel>
          <NavItem item={items.find((item) => item.group === "account")!} />
          <div className="mt-2 px-1">
            <UserMenu
              appearance="lime"
              label={organizationName || user.name}
              menuPlacement="up"
              name={user.name}
              email={user.email}
              role={user.role}
            />
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex h-16 w-full min-w-0 items-center gap-2 bg-[#cfff04] px-3 sm:px-5 lg:h-[76px] lg:rounded-br-[20px] lg:px-8">
          <button
            type="button"
            className="inline-flex h-9 shrink-0 items-center rounded-[10px] border border-black px-3 text-sm font-semibold lg:hidden"
            onClick={() => setOpen(true)}
          >
            {t.nav.menu}
          </button>
          <div className="min-w-0 flex-1" />
          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitcher variant="lime" />
            <UserMenu appearance="ink" name={user.name} email={user.email} role={user.role} />
          </div>
        </header>
        <div className="min-w-0">{children}</div>
      </div>
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="px-3 pt-4 pb-2 text-[11px] font-semibold uppercase"
      style={{ color: "#e4f08a", letterSpacing: "0.16em" }}
    >
      {children}
    </p>
  );
}

function NavItem({
  item,
}: {
  item: {
    href: string;
    label: string;
    iconLight: string;
    iconDark: string;
    active: boolean;
  };
}) {
  const itemClass = item.active
    ? "flex h-11 items-center gap-2.5 rounded-[10px] px-2.5 text-[15px] font-medium border border-black bg-[#cfff04] text-black"
    : "flex h-11 items-center gap-2.5 rounded-[10px] px-2.5 text-[15px] font-medium text-white hover:bg-white/10";

  return (
    <Link
      href={item.href}
      aria-current={item.active ? "page" : undefined}
      className={itemClass}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        height: 44,
        paddingInline: 12,
        borderRadius: 10,
        fontSize: 15,
        fontWeight: 500,
      }}
    >
      <img
        src={item.active ? item.iconDark : item.iconLight}
        alt=""
        width={20}
        height={20}
        style={{ width: 20, height: 20, flexShrink: 0, objectFit: "contain" }}
      />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}
