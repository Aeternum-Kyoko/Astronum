"use client";
import { useId, type ReactNode } from "react";
export default function BirthField({
  label,
  children,
  error,
}: {
  label: string;
  children: ReactNode;
  error?: string;
}) {
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      aria-invalid={!!error}
      aria-describedby={error ? id + "-error" : undefined}
    >
      <span id={id} className="mb-1.5 block text-sm font-semibold text-cream">
        {label}
      </span>
      {children}
      {error && (
        <p className="mt-1 text-sm text-rose" id={id + "-error"}>
          {error}
        </p>
      )}
    </div>
  );
}
export function focusInvalid(form: HTMLFormElement) {
  requestAnimationFrame(() =>
    form
      .querySelector<HTMLElement>(
        '[aria-invalid="true"] :is(input:not([type=hidden]),button)',
      )
      ?.focus(),
  );
}
