export function OrgMark({ name, tone = "light" }: { name: string; tone?: "light" | "dark" }) {
  const letters = name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div
      className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${
        tone === "dark" ? "bg-[#cfff04] text-black" : "bg-gray-100 text-gray-700"
      }`}
    >
      {letters || "—"}
    </div>
  );
}
