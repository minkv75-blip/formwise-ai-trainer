import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-8", className)} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <g className="fill-primary-foreground">
        <rect x="10" y="22" width="7" height="20" rx="3" />
        <rect x="19" y="16" width="8" height="32" rx="3.5" />
        <rect x="27" y="28" width="10" height="8" rx="1" />
        <rect x="37" y="16" width="8" height="32" rx="3.5" />
        <rect x="47" y="22" width="7" height="20" rx="3" />
      </g>
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-display text-lg font-extrabold tracking-tight">
        FIT<span className="text-primary">PERSONAL</span>
      </span>
    </span>
  );
}
