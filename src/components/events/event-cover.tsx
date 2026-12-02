export function EventCover({
  url,
  label,
  className,
  tone = "light",
  fit = "cover",
}: {
  url?: string | null;
  label: string;
  className: string;
  tone?: "light" | "dark";
  fit?: "cover" | "contain";
}) {
  if (url) {
    return (
      <img
        src={url}
        alt={label}
        className={`block ${fit === "contain" ? "h-auto w-full" : "object-cover"} ${className}`}
      />
    );
  }

  if (tone === "dark") {
    return (
      <div className={`relative flex flex-col items-center justify-center gap-2 overflow-hidden bg-[#1a1c1c] ${className}`}>
        <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(207,255,4,0.18),transparent_62%)]" />
        <svg className="relative h-8 w-8 text-[#cfff04]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="9" cy="10" r="1.4" fill="currentColor" />
          <path d="M7 16.5l3.2-3.2a1 1 0 011.4 0L17 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="relative text-xs font-medium tracking-wide text-white/70">{label}</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-center bg-gray-200 text-sm text-gray-400 ${className}`}>
      {label}
    </div>
  );
}
