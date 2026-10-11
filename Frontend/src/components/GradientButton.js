export default function GradientButton({ children, loading, testId, type = "button", onClick, className = "", disabled }) {
  return (
    <button
      type={type}
      onClick={onClick}
      data-testid={testId}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`relative w-full h-14 rounded-full bg-gradient-cta bg-gradient-cta-hover text-brand-onContainer font-heading font-bold tracking-tight text-base transition active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100 overflow-hidden ${className}`}
    >
      <span className={`relative z-10 flex items-center justify-center gap-2 ${loading ? "opacity-0" : ""}`}>
        {children}
      </span>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="h-5 w-5 rounded-full border-2 border-brand-onContainer border-t-transparent animate-spin" />
        </span>
      )}
    </button>
  );
}
