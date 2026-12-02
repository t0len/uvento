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
    <span className="inline-flex flex-col items-start">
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
        className="inline-flex shrink-0 items-center justify-center rounded-[10px] border border-[#f9d9d9] bg-white text-[#bc1515] hover:bg-[#fff5f5] disabled:opacity-60"
        style={{ height: 32, padding: "0 12px", whiteSpace: "nowrap", lineHeight: "20px", fontSize: 14 }}
      >
        {t.events.cancelRegistration}
      </button>
      {error ? <span className="mt-1 max-w-40 text-xs text-[#bc1515]">{error}</span> : null}
    </span>
  );
}
