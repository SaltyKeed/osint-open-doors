"use client";

import { Check, CircleAlert } from "lucide-react";
import type { ChangeEvent } from "react";
import { checkField, chipLabel, FIELD_META, fieldView, type FieldId, type FieldValues } from "@/lib/validation";
import { cn } from "@/lib/utils";

type Props = {
  id: FieldId;
  /** All the values: the first and last name are checked together. */
  values: FieldValues;
  /** Left by the visitor (isTouched): the error shows only then. */
  touched: boolean;
  /** Read-only during the launch. */
  locked: boolean;
  onChange(id: FieldId, value: string): void;
  onBlur(id: FieldId): void;
};

/**
 * Past this many characters, the type tag shrinks to its icon: with the full tag the value is cut after
 * about 15 characters (known gap 1 of the handoff, a long email). JetBrains Mono gives every character the
 * same width, so a count of characters is enough, no measuring.
 */
const COMPACT_AFTER = 15;

/**
 * One field: label, input, type tag (EMAIL, TEL...) and the message under it. The state (empty, pending,
 * valid, error) comes from fieldView() in validation.ts: an error shows only once the field was left.
 */
export function SmartField({ id, values, touched, locked, onChange, onBlur }: Props) {
  const meta = FIELD_META[id];
  const value = values[id];
  const check = checkField(id, values);
  const view = fieldView(id, values, touched);
  const inputId = `intake-${id}`;
  const messageId = `${inputId}-msg`;
  const compact = value.trim().length > COMPACT_AFTER;
  const isError = view === "error";
  const message = isError ? check.err : view === "valid" ? check.good : "";
  // The tag text is not read: the message under the field says the same thing (aria-hidden).
  const showTag = view !== "empty" && !(compact && view === "pending");

  return (
    <div className="group flex min-w-0 flex-col gap-2">
      <label
        htmlFor={inputId}
        className={cn("text-[16px] font-medium", isError ? "text-danger" : "text-label group-focus-within:text-text")}
      >
        {meta.label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          // No name attribute: if the page were sent before React starts, no value could end up in the URL.
          type="text"
          inputMode={meta.inputMode}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={meta.placeholder}
          maxLength={meta.maxLength}
          value={value}
          readOnly={locked}
          aria-invalid={isError}
          aria-describedby={messageId}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(id, event.target.value)}
          onBlur={() => onBlur(id)}
          className={cn(
            "peer h-[54px] w-full rounded-field border pl-4 font-mono text-[17px] text-text outline-none",
            "text-ellipsis transition-[border-color,box-shadow] duration-150 placeholder:text-placeholder",
            compact ? "pr-12" : "pr-32",
            "bg-input",
            isError
              ? "border-danger focus:shadow-[var(--ring-error)]"
              : "border-line-input focus:border-accent focus:shadow-[var(--ring-focus)]",
          )}
        />
        {view === "pending" && (
          // Sweep line while the field is focused and incomplete; hidden with prefers-reduced-motion.
          <span
            aria-hidden="true"
            className="absolute inset-x-2.5 bottom-0 hidden h-0.5 overflow-hidden peer-focus:block motion-reduce:hidden!"
          >
            <span className="block h-full w-2/5 animate-scan bg-[linear-gradient(90deg,transparent,#007bff,transparent)]" />
          </span>
        )}
        {showTag && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
            <span
              // key: the tag pops again when its text changes (NOM -> IDENTITÉ, EMAIL -> À VÉRIFIER).
              key={`${view}-${compact}-${chipLabel(id)}`}
              className={cn(
                "flex h-[30px] animate-pop items-center gap-1.5 rounded-full text-[13px] font-semibold tracking-[0.06em] whitespace-nowrap",
                compact ? "w-[30px] justify-center" : "px-2.5",
                isError && "bg-danger/12 text-danger",
                view === "pending" && "bg-surface-2 text-[#8d94a1]",
                view === "valid" && "bg-accent/14 text-accent-text",
              )}
            >
              {view === "valid" && <Check className="size-3.5" strokeWidth={3} />}
              {isError && compact && <CircleAlert className="size-4" strokeWidth={2.4} />}
              {!compact && (isError ? "À VÉRIFIER" : chipLabel(id))}
            </span>
          </span>
        )}
      </div>
      <p
        id={messageId}
        aria-live="polite"
        className={cn("min-h-[22px] text-[16px] leading-[22px]", isError ? "text-danger" : "text-accent-soft")}
      >
        {message}
      </p>
    </div>
  );
}
