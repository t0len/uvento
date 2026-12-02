"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { LoadingIndicator } from "@/components/layout/loading-indicator";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import {
  LOCALE_COOKIE,
  localeLabels,
  locales,
  type Locale,
} from "@/lib/i18n/config";

type I18nContextValue = {
  locale: Locale;
  t: Dictionary;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: ReactNode;
}) {
  return (
    <I18nContext.Provider value={{ locale, t: dictionary }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}

const LOCALE_MAX_AGE = 60 * 60 * 24 * 365;

export function LanguageSwitcher({
  compact,
  variant = "default",
}: {
  compact?: boolean;
  variant?: "default" | "dark" | "lime";
}) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function select(code: Locale) {
    setOpen(false);
    if (code === locale || pending) return;
    document.cookie = `${LOCALE_COOKIE}=${code}; Path=/; Max-Age=${LOCALE_MAX_AGE}; SameSite=Lax`;
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div ref={ref} className="relative">
      {pending ? <LoadingIndicator label={t.common.loading} /> : null}
      <button
        type="button"
        disabled={pending}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-busy={pending}
        aria-label={t.nav.language}
        className={`inline-flex items-center gap-1 border font-medium disabled:opacity-60 ${
          variant === "lime"
            ? "h-9 shrink-0 rounded-[10px] border-black bg-transparent px-3 text-sm text-black hover:bg-black/5 sm:h-10 sm:px-3.5"
            : variant === "dark"
              ? `rounded-lg border-white/20 bg-transparent text-sm text-white hover:bg-white/10 active:bg-white/15 ${compact ? "px-2 py-1.5 text-xs" : "px-2.5 py-1.5"}`
              : `rounded-lg border-gray-200 bg-white text-sm text-gray-700 hover:bg-gray-50 active:bg-gray-100 ${compact ? "px-2 py-1.5 text-xs" : "px-2.5 py-1.5"}`
        }`}
      >
        {pending ? (
          <span
            className={`h-3.5 w-3.5 animate-spin rounded-full border-2 ${
              variant === "dark"
                ? "border-[#cfff04]/30 border-t-[#cfff04]"
                : variant === "lime"
                  ? "border-black/20 border-t-black"
                  : "border-gray-300 border-t-gray-900"
            }`}
          />
        ) : null}
        {localeLabels[locale]}
        <svg
          className={`h-3.5 w-3.5 opacity-70 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 z-50 mt-1 min-w-[7rem] overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
        >
          {locales.map((code) => {
            const active = code === locale;
            return (
              <li key={code} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => select(code)}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-gray-50 active:bg-gray-100 ${
                    active ? "font-medium text-gray-900" : "text-gray-600"
                  }`}
                >
                  {localeLabels[code]}
                  {active && (
                    <svg className="h-3.5 w-3.5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
