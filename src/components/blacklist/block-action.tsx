"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n/i18n-provider";
import { ReasonDialog } from "./reason-dialog";

export function BlockAction({
  userId,
  organizationId,
  blocked,
  name,
  email,
  appearance = "plain",
}: {
  userId: string;
  organizationId: string;
  blocked: boolean;
  name: string;
  email: string;
  appearance?: "plain" | "registration";
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          appearance === "registration"
            ? "inline-flex shrink-0 items-center justify-center rounded-[10px] border border-[#8c8c8c] bg-white text-[#4d4d4d] hover:bg-[#f7f7f7]"
            : `rounded-md px-2.5 py-1 text-xs font-medium ${
                blocked
                  ? "border border-gray-300 text-gray-700 hover:bg-gray-50"
                  : "border border-red-200 text-red-700 hover:bg-red-50"
              }`
        }
        style={appearance === "registration" ? { height: 32, padding: "0 12px", whiteSpace: "nowrap", lineHeight: "20px", fontSize: 14 } : undefined}
      >
        {blocked ? t.blacklist.unblock : t.blacklist.block}
      </button>
      {open ? (
        <ReasonDialog
          mode={blocked ? "unblock" : "block"}
          userId={userId}
          organizationId={organizationId}
          name={name}
          email={email}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
