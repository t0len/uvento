"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export function GuestAccountMenu({
  loginLabel,
  signupLabel,
}: {
  loginLabel: string;
  signupLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={loginLabel}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="grid h-10 w-10 place-items-center rounded-full bg-[#cfff04] text-black hover:brightness-95"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="12" cy="8" r="3.25" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M5.5 19.25c1.2-3 3.4-4.5 6.5-4.5s5.3 1.5 6.5 4.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </button>
      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-44 rounded-2xl border border-white/10 bg-[#1c1c1c] p-2 shadow-lg">
          <Link
            href="/login"
            onClick={() => setOpen(false)}
            className="block rounded-xl bg-[#cfff04] px-3 py-2.5 text-center text-sm font-medium text-black hover:brightness-95"
          >
            {loginLabel}
          </Link>
          <Link
            href="/register"
            onClick={() => setOpen(false)}
            className="mt-2 block rounded-xl border border-white/25 px-3 py-2.5 text-center text-sm text-white hover:bg-white/10"
          >
            {signupLabel}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
