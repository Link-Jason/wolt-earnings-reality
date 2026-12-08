import {
  acceptDecimal,
  normalizeDecimal,
  type Provenance,
} from "@/lib/earnings";
import { ProvenanceTag } from "@/components/provenance-tag";

type NumberFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  tag: Provenance;
  suffix?: string;
  prefix?: string;
  hint?: string;
  warning?: string;
  max?: number;
  money?: boolean;
  disabled?: boolean;
};

export function NumberField({
  id,
  label,
  value,
  onChange,
  tag,
  suffix,
  prefix,
  hint,
  warning,
  max,
  money = false,
  disabled = false,
}: NumberFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const warningId = warning ? `${id}-warning` : undefined;
  const describedBy = [hintId, warningId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={disabled ? "opacity-60" : undefined}>
      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        <ProvenanceTag kind={tag} />
      </div>
      <div
        className={`flex min-h-11 items-center border bg-white ${
          disabled ? "border-line" : "border-line focus-within:border-accent"
        }`}
      >
        {prefix ? (
          <span className="pl-3 font-mono text-sm text-muted">{prefix}</span>
        ) : null}
        <input
          id={id}
          value={value}
          disabled={disabled}
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          aria-describedby={describedBy}
          onChange={(event) => {
            const next = acceptDecimal(event.target.value);
            if (next !== null) onChange(next);
          }}
          onBlur={() => {
            onChange(normalizeDecimal(value, money ? 2 : null, max));
          }}
          className="w-full min-w-0 bg-transparent px-3 py-2.5 font-mono text-base text-ink tabular-nums outline-none disabled:cursor-not-allowed"
        />
        {suffix ? (
          <span className="pr-3 text-sm whitespace-nowrap text-muted">{suffix}</span>
        ) : null}
      </div>
      {hint ? (
        <p id={hintId} className="mt-1.5 text-xs leading-5 text-muted">
          {hint}
        </p>
      ) : null}
      {warning ? (
        <p id={warningId} className="mt-1.5 text-xs leading-5 text-[#6d4d12]">
          {warning}
        </p>
      ) : null}
    </div>
  );
}
