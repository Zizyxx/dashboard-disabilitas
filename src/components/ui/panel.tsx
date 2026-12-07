import * as React from "react";
import { cn } from "@/lib/utils";

export function Panel({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      data-card="surface"
      className={cn(
        "min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-5",
        className
      )}
      {...props}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  description,
  icon,
  actions,
  className,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "mb-4 flex flex-col gap-2 border-b border-slate-100 pb-3.5 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <h2 className="inline-flex items-center gap-2 font-heading text-sm font-semibold text-slate-900 sm:text-[15px]">
          {icon && (
            <span className="shrink-0 text-[#1E3A8A]" aria-hidden="true">
              {icon}
            </span>
          )}
          <span className="truncate">{title}</span>
        </h2>
        {description && (
          <p className="mt-0.5 text-xs text-slate-600">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
