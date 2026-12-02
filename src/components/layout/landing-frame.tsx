import { Inter } from "next/font/google";
import type { ReactNode } from "react";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

export function LandingFrame({ children }: { children: ReactNode }) {
  return (
    <div className={`${inter.className} uvento-frame relative min-h-dvh bg-[#101111] text-white`}>
      <img
        src="/landing/glow-left.svg"
        alt=""
        width={853}
        height={765}
        className="pointer-events-none absolute -left-72 top-80 max-w-none opacity-50"
      />
      <img
        src="/landing/glow-right.svg"
        alt=""
        width={993}
        height={949}
        className="pointer-events-none absolute top-32 -right-72 max-w-none opacity-45"
      />
      <div className="relative flex min-h-dvh flex-col">{children}</div>
    </div>
  );
}
