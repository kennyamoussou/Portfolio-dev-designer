import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const field =
  "w-full border border-line bg-transparent px-3 py-2 text-sm text-paper outline-none transition-colors placeholder:text-stone/70 focus:border-accent disabled:opacity-50";

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  /** When given, the label is linked to the control with this id. */
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  const labelClass = "text-[11px] uppercase tracking-[0.18em] text-stone";
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {htmlFor ? (
        <label htmlFor={htmlFor} className={labelClass}>
          {label}
        </label>
      ) : (
        <span className={labelClass}>{label}</span>
      )}
      {children}
      {hint ? <span className="text-[11px] leading-relaxed text-stone">{hint}</span> : null}
    </div>
  );
}

export function TextInput({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(field, className)} {...props} />;
}

export function TextArea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(field, "min-h-24 resize-y", className)} {...props} />;
}

type Variant = "primary" | "secondary" | "danger" | "ghost";

const variants: Record<Variant, string> = {
  primary: "border border-paper bg-paper text-ink hover:border-accent hover:bg-accent",
  secondary: "border border-line text-paper hover:border-paper",
  danger:
    "border border-red-500/60 text-red-700 hover:border-red-600 hover:bg-red-600 hover:text-ink",
  ghost: "border border-transparent text-stone hover:text-paper",
};

export function Button({
  variant = "secondary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return (
    <button
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 px-4 py-2 text-[11px] uppercase tracking-[0.18em] transition-colors duration-150 [transition-timing-function:steps(2)] disabled:cursor-not-allowed disabled:opacity-40",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

export function Spinner({ label = "Chargement…" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-stone">
      <span className="h-3 w-3 animate-blink bg-accent" aria-hidden="true" />
      {label}
    </span>
  );
}
