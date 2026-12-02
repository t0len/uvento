"use client";

import { useEffect, useState } from "react";

export function Countdown({ target, label }: { target: string | null; label: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!target || now == null) {
    return <p className="text-[18px] font-light text-[#012d6a]">{label}</p>;
  }

  const diff = new Date(target).getTime() - now;
  if (diff <= 0) {
    return <p className="text-[18px] font-light text-[#012d6a]">{label}</p>;
  }

  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  const clock = [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");

  return (
    <p className="text-[18px] font-light text-[#012d6a]">
      {label}{" "}
      <span className="font-medium tabular-nums">
        {days}d {clock}
      </span>
    </p>
  );
}
