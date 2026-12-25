"use client";

export function FilterBar({
  chips,
  value,
  onChange,
  search,
  onSearch,
  placeholder,
}: {
  chips: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  search?: string;
  onSearch?: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => {
          const active = chip.id === value;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => onChange(chip.id)}
              className={`rounded-full border px-3 py-1.5 text-sm capitalize transition ${
                active
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>
      {onSearch ? (
        <input
          value={search ?? ""}
          onChange={(event) => onSearch(event.target.value)}
          placeholder={placeholder}
          className="h-10 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none ring-ring focus:ring-2 lg:max-w-xs"
        />
      ) : null}
    </div>
  );
}
