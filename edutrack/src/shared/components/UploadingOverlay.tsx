export function UploadingOverlay({ label }: { label: string }) {
  return (
    <span className="absolute inset-0 z-10 grid place-items-center rounded-full bg-slate-950/60" role="status">
      <span aria-hidden="true" className="size-6 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      <span className="sr-only">{label}</span>
    </span>
  )
}
