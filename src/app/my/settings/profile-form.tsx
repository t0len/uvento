"use client";

import { useActionState } from "react";
import { updateProfile } from "@/actions/auth";
import { useI18n } from "@/components/i18n/i18n-provider";

const fieldClass =
  "uvento-ink mt-1.5 block w-full rounded-xl border border-white/15 px-3 py-2.5 text-sm outline-none focus:border-[#cfff04] focus:ring-1 focus:ring-[#cfff04]";

export function ProfileForm({
  name,
  lastName,
  phone,
  email,
}: {
  name: string;
  lastName: string;
  phone: string | null;
  email: string;
}) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(updateProfile, undefined);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="name" className="text-sm font-medium text-white/70">
          {t.common.name}
        </label>
        <input
          id="name"
          name="name"
          defaultValue={name}
          required
          minLength={2}
          autoComplete="given-name"
          className={fieldClass}
        />
      </div>
      <div>
        <label htmlFor="lastName" className="text-sm font-medium text-white/70">
          {t.common.lastName}
        </label>
        <input
          id="lastName"
          name="lastName"
          defaultValue={lastName}
          required
          minLength={2}
          autoComplete="family-name"
          className={fieldClass}
        />
      </div>
      <div>
        <label htmlFor="phone" className="text-sm font-medium text-white/70">
          {t.common.phone}
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={phone ?? ""}
          required
          autoComplete="tel"
          placeholder="+7 700 000 00 00"
          className={fieldClass}
        />
      </div>
      <div>
        <label className="text-sm font-medium text-white/70">{t.common.email}</label>
        <p className="mt-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white/70">{email}</p>
      </div>
      {state?.error ? <p className="text-sm text-red-300">{state.error}</p> : null}
      {state?.success ? <p className="text-sm text-[#cfff04]">{t.common.saved}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center rounded-xl bg-[#cfff04] px-4 py-2.5 text-sm font-semibold text-black hover:brightness-95 active:scale-[0.98] disabled:opacity-50"
      >
        {pending ? t.common.loading : t.common.save}
      </button>
    </form>
  );
}
