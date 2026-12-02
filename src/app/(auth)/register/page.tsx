"use client";

import { useState, useTransition } from "react";
import { register } from "@/actions/auth";
import Link from "next/link";
import { useI18n, LanguageSwitcher } from "@/components/i18n/i18n-provider";

function isRedirect(error: unknown) {
  const digest = typeof error === "object" && error && "digest" in error ? String(error.digest) : "";
  return digest.startsWith("NEXT_REDIRECT");
}

export default function RegisterPage() {
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div
      className="relative rounded-xl border border-white/12 bg-[#161717] p-8 text-white"
      style={{ backgroundColor: "#161717", color: "#ffffff" }}
    >
      {pending && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-xl bg-[#161717]/90">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-[#cfff04]" />
          <p className="text-sm font-medium text-white">{t.auth.creating}</p>
        </div>
      )}
      <div className="mb-4 flex justify-end">
        <LanguageSwitcher compact variant="dark" />
      </div>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-white">{t.auth.registerTitle}</h1>
        <p className="mt-1 text-sm text-white/55">{t.auth.registerSubtitle}</p>
      </div>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          setError(null);
          startTransition(async () => {
            try {
              const result = await register(formData);
              if (result?.error) setError(result.error);
            } catch (error) {
              if (isRedirect(error)) throw error;
              setError(t.auth.createFailed);
            }
          });
        }}
      >
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-white/80">
            {t.auth.name}
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            autoComplete="given-name"
            minLength={2}
            className="uvento-ink mt-1 block w-full rounded-lg border border-white/15 px-3 py-2 outline-none focus:border-[#cfff04] focus:ring-1 focus:ring-[#cfff04]"
          />
        </div>

        <div>
          <label htmlFor="lastName" className="block text-sm font-medium text-white/80">
            {t.auth.lastName}
          </label>
          <input
            id="lastName"
            name="lastName"
            type="text"
            required
            autoComplete="family-name"
            minLength={2}
            className="uvento-ink mt-1 block w-full rounded-lg border border-white/15 px-3 py-2 outline-none focus:border-[#cfff04] focus:ring-1 focus:ring-[#cfff04]"
          />
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-white/80">
            {t.auth.phone}
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            placeholder="+7 700 000 00 00"
            className="uvento-ink mt-1 block w-full rounded-lg border border-white/15 px-3 py-2 outline-none focus:border-[#cfff04] focus:ring-1 focus:ring-[#cfff04]"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-white/80">
            {t.auth.email}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="uvento-ink mt-1 block w-full rounded-lg border border-white/15 px-3 py-2 outline-none focus:border-[#cfff04] focus:ring-1 focus:ring-[#cfff04]"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-white/80">
            {t.auth.password}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            className="uvento-ink mt-1 block w-full rounded-lg border border-white/15 px-3 py-2 outline-none focus:border-[#cfff04] focus:ring-1 focus:ring-[#cfff04]"
          />
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-white/80">
            {t.auth.confirmPassword}
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            required
            className="uvento-ink mt-1 block w-full rounded-lg border border-white/15 px-3 py-2 outline-none focus:border-[#cfff04] focus:ring-1 focus:ring-[#cfff04]"
          />
        </div>

        {error && !pending ? (
          <div className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</div>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#cfff04] px-4 py-2.5 text-sm font-semibold text-black hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-[#cfff04] focus:ring-offset-2 focus:ring-offset-[#161717] disabled:cursor-wait disabled:opacity-90"
        >
          {pending ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black" />
          ) : null}
          {pending ? t.auth.creating : t.auth.createAccount}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-white/55">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="font-medium text-[#cfff04] hover:underline">
          {t.auth.loginLink}
        </Link>
      </p>
    </div>
  );
}
