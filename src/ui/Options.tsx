interface Props<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

export const Options = <T extends string>({ label, value, options, onChange }: Props<T>) => (
  <div role="group" aria-label={label} className="flex min-h-11 items-center justify-between gap-4 text-label">
    <span className="text-dim">{label}</span>
    <span className="flex gap-4">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="border-b border-transparent py-2 text-dim transition-colors hover:text-paper aria-pressed:border-signal aria-pressed:text-paper"
        >
          {option.label}
        </button>
      ))}
    </span>
  </div>
);
