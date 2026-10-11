import { Link } from "react-router-dom";

export default function Logo({ to = "/", size = "md", testId }) {
  const box = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const dot = size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3";
  return (
    <Link to={to} className="flex items-center gap-2" data-testid={testId}>
      <span className={`${box} rounded-xl bg-gradient-cta flex items-center justify-center`}>
        <span className={`${dot} rounded-sm bg-brand-onContainer`} />
      </span>
      <span className="font-heading font-extrabold text-lg tracking-tight">Eventpix</span>
    </Link>
  );
}
