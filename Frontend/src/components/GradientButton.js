export default function GradientButton({ children, loading, testId, type = "button", onClick, className = "", disabled }) {
  return (
    <button
      type={type}
      onClick={onClick}
      data-testid={testId}
      disabled={disabled || loading}
      className={`relative w-full h-14 rounded-full bg-gradient-cta text-[#0a0081] font-heading font-bold tracking-tight text-base transition-transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed overflow-hidden ${className}`}
    >
      <span className={`relative z-10 flex items-center justify-center gap-2 ${loading ? "opacity-0" : ""}`}>
        {children}
      </span>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="h-5 w-5 rounded-full border-2 border-[#0a0081] border-t-transparent animate-spin" />
        </span>
      )}
    </button>
  );
}
