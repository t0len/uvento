"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { SignOutButton } from "./sign-out-button";
import { useI18n } from "@/components/i18n/i18n-provider";

function circleClass(appearance: "default" | "lime" | "ink") {
  if (appearance === "lime") {
    return "h-10 w-10 bg-[#cfff04] text-base font-normal text-black";
  }
  if (appearance === "ink") {
    return "h-9 w-9 shrink-0 bg-black text-base font-medium text-white sm:h-10 sm:w-10";
  }
  return "h-9 w-9 bg-gray-900 text-sm font-medium text-white hover:bg-gray-700";
}

export function UserMenu({
  name,
  email,
  role,
  appearance = "default",
  label,
  menuPlacement = "down",
}: {
  name: string;
  email: string;
  role: string;
  appearance?: "default" | "lime" | "ink";
  label?: string;
  menuPlacement?: "down" | "up";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { t } = useI18n();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const roleLabel =
    role === "ADMIN"
      ? t.menu.roleAdmin
      : role === "ORGANIZER"
        ? t.menu.roleOrganizer
        : t.menu.roleStudent;
  const dark = appearance === "lime" || appearance === "ink";

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={
          label
            ? "flex items-center gap-3 text-left"
            : `flex items-center justify-center rounded-full transition-colors active:scale-95 ${circleClass(appearance)}`
        }
      >
        {label ? (
          <span className={`flex items-center justify-center rounded-full ${circleClass(appearance)}`}>
            {initials}
          </span>
        ) : (
          initials
        )}
        {label ? <span className="truncate text-base font-semibold text-white">{label}</span> : null}
      </button>

      {open && (
        <div
          className={`absolute z-50 w-56 rounded-xl border py-1 shadow-lg ${
            dark ? "border-white/12 bg-[#161717] text-white" : "border-gray-200 bg-white"
          } ${menuPlacement === "up" ? "bottom-full left-0 mb-2" : "right-0 mt-2"}`}
          style={dark ? { backgroundColor: "#161717", color: "#ffffff" } : undefined}
        >
          <div className={`border-b px-4 py-3 ${dark ? "border-white/10" : "border-gray-100"}`}>
            <p className={`text-sm font-medium ${dark ? "text-white" : "text-gray-900"}`}>{name}</p>
            <p className={`text-xs ${dark ? "text-white/55" : "text-gray-500"}`}>{email}</p>
            <span
              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs ${
                role === "ADMIN"
                  ? dark
                    ? "bg-red-500/15 text-red-300"
                    : "bg-red-100 text-red-700"
                  : dark
                    ? "border border-[#cfff04]/40 text-[#cfff04]"
                    : role === "ORGANIZER"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-gray-100 text-gray-600"
              }`}
            >
              {roleLabel}
            </span>
          </div>

          {role === "STUDENT" && (
            <div className="px-1 py-1">
              <MenuLink href="/my/tickets" onClick={() => setOpen(false)} label={t.menu.myTickets} dark={dark} />
              <MenuLink href="/my/settings" onClick={() => setOpen(false)} label={t.menu.settings} dark={dark} />
            </div>
          )}

          {role === "ORGANIZER" && (
            <div className="px-1 py-1">
              <MenuLink
                href="/dashboard"
                onClick={() => setOpen(false)}
                label={t.menu.organizerDashboard}
                highlight
                dark={dark}
              />
              <MenuLink href="/my/settings" onClick={() => setOpen(false)} label={t.menu.settings} dark={dark} />
            </div>
          )}

          {role === "ADMIN" && (
            <div className="px-1 py-1">
              <MenuLink
                href="/admin"
                onClick={() => setOpen(false)}
                label={t.menu.adminPanel}
                highlight
                dark={dark}
              />
              <MenuLink href="/my/settings" onClick={() => setOpen(false)} label={t.menu.settings} dark={dark} />
            </div>
          )}

          <div className={`border-t p-1 ${dark ? "border-white/10" : "border-gray-100"}`}>
            <SignOutButton tone={dark ? "dark" : "light"} />
          </div>
        </div>
      )}
    </div>
  );
}

function MenuLink({
  href,
  label,
  onClick,
  highlight,
  dark,
}: {
  href: string;
  label: string;
  onClick: () => void;
  highlight?: boolean;
  dark?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
        dark
          ? highlight
            ? "font-medium text-white hover:bg-white/10"
            : "text-white/80 hover:bg-white/10"
          : highlight
            ? "font-medium text-gray-900 hover:bg-gray-50"
            : "text-gray-700 hover:bg-gray-50 active:bg-gray-100"
      }`}
    >
      {label}
    </Link>
  );
}
