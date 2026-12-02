"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelRegistration } from "@/actions/registrations";
import { useI18n } from "@/components/i18n/i18n-provider";

export function CancelRegistrationButton({ registrationId }: { registrationId: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <span className="inline-flex w-full flex-col items-stretch">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await cancelRegistration(registrationId);
            if (result?.error) {
              setError(result.error);
              return;
            }
            router.refresh();
          });
        }}
        className="inline-flex items-center justify-center rounded-[8px] border border-[#f9d9d9] bg-white text-[#bc1515] hover:bg-[#fff5f5] disabled:opacity-60"
        style={{ height: 28, padding: "0 8px", lineHeight: "16px", fontSize: 12, whiteSpace: "nowrap" }}
      >
        {t.dashboard.cancel}
      </button>
      {error ? (
        <span className="mt-1 text-left text-[11px] leading-snug text-[#bc1515]" style={{ maxWidth: 132 }}>
          {error}
        </span>
      ) : null}
    </span>
  );
}
