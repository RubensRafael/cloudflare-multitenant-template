import { Check, ChevronsUpDown } from 'lucide-react';
import { useState } from 'react';

import { cn } from 'cn';

import { Button } from '../ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

export interface MultiSelectOption {
  value: string;
  label: string;
}

function ItemLine({
  checked,
  highlight,
  onClick,
  children,
}: {
  checked: boolean;
  highlight?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground"
    >
      <span
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input',
          checked && 'border-primary bg-primary text-primary-foreground',
        )}
      >
        {checked ? <Check className="size-3.5" /> : null}
      </span>
      <span className={cn('truncate', highlight && 'font-medium')}>{children}</span>
    </button>
  );
}

/** Multi-select combobox with search on top of `Popover` (without `@base-ui/react` or `cmdk`). The indicator is a check icon, not a `Checkbox`: a button inside a button is invalid HTML. */
export function MultiSelectCombobox({
  options,
  value,
  onValueChange,
  placeholder,
  searchPlaceholder = 'Fetch...',
  emptyText = 'No results.',
  className,
}: {
  options: MultiSelectOption[];
  value: string[];
  onValueChange: (value: string[]) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const optionsFiltered = options.filter((option) =>
    option.label.toLowerCase().includes(search.toLowerCase()),
  );

  function toggle(optionValue: string) {
    onValueChange(
      value.includes(optionValue)
        ? value.filter((v) => v !== optionValue)
        : [...value, optionValue],
    );
  }

  const label =
    value.length === 0
      ? placeholder
      : value.length === 1
        ? (options.find((o) => o.value === value[0])?.label ?? placeholder)
        : `${value.length} selecionados`;

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setSearch('');
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            'h-9 justify-between font-normal',
            value.length === 0 && 'text-muted-foreground',
            className,
          )}
        >
          <span className="truncate">{label}</span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-0" align="start">
        <div className="border-b p-2">
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div className="p-1">
          <ItemLine checked={value.length === 0} highlight onClick={() => onValueChange([])}>
            Todos
          </ItemLine>
        </div>
        <div className="h-px bg-border" />
        <div className="max-h-60 overflow-y-auto p-1">
          {optionsFiltered.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">{emptyText}</p>
          ) : (
            optionsFiltered.map((option) => (
              <ItemLine
                key={option.value}
                checked={value.includes(option.value)}
                onClick={() => toggle(option.value)}
              >
                {option.label}
              </ItemLine>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
