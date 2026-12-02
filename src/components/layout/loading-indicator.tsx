export function LoadingIndicator({ label }: { label: string }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[80]">
      <div className="h-0.5 overflow-hidden bg-white/10">
        <div
          className="h-full w-1/3 bg-[#cfff04] shadow-[0_0_14px_#cfff04]"
          style={{ animation: "uvento-nav 1.1s ease-in-out infinite" }}
        />
      </div>
      <div className="mt-4 flex justify-center px-4">
        <div className="flex items-center gap-2.5 rounded-full border border-white/12 bg-[#161717]/95 px-4 py-2 text-sm font-medium text-white shadow-[0_10px_30px_rgba(0,0,0,0.45)] backdrop-blur-sm">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#cfff04]/25 border-t-[#cfff04]" />
          {label}
        </div>
      </div>
    </div>
  );
}
