import { useId, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export interface SelectFieldProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  readonly label: string;
  readonly options: readonly SelectOption[];
}

export function SelectField({
  label,
  options,
  id,
  className,
  ...props
}: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={selectId}
        className="text-xs font-medium text-ink-secondary"
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          className="touch-target min-block-size-[2.5rem] w-full appearance-none rounded-[6px] border border-rule bg-surface py-2 ps-3 pe-9 text-sm text-ink transition-colors hover:border-rule-strong focus:border-accent"
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 inset-inline-end-2.5 my-auto size-4 text-ink-secondary"
          strokeWidth={1.6}
        />
      </div>
    </div>
  );
}
