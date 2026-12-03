export function AstralBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="bp-stage-bg pointer-events-none fixed inset-0 overflow-hidden"
    >
      {/* Standard dual-scale cyanotype drafting grid (28px minor / 140px major) */}
      <div className="bp-grid-layer absolute inset-0" />

      {/* Subtle cyanotype exposure vignette to anchor 4K screen edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(88% 88% at 54% 46%, rgba(8, 21, 44, 0) 46%, rgba(3, 9, 22, 0.56) 100%)',
        }}
      />

      {/* Fine cyanotype paper fiber grain to prevent banding across 4K displays */}
      <div className="bp-grain absolute inset-0 opacity-[0.05] mix-blend-overlay" />

      {/* 1px Swiss architectural frame with sharp solar-yellow corner registration marks */}
      <div className="absolute inset-3 border border-[var(--bp-line)] sm:inset-5">
        <span className="absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-[var(--bp-sun)]" />
        <span className="absolute -top-px -right-px h-3 w-3 border-t-2 border-r-2 border-[var(--bp-sun)]" />
        <span className="absolute -bottom-px -left-px h-3 w-3 border-b-2 border-l-2 border-[var(--bp-sun)]" />
        <span className="absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-[var(--bp-sun)]" />
      </div>
    </div>
  );
}
