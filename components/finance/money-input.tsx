"use client";

import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatCentsPlain, parseBRL } from "@/lib/money";

export interface MoneyInputProps
  extends Omit<
    React.ComponentProps<typeof Input>,
    "value" | "defaultValue" | "onChange" | "type"
  > {
  value: number;
  onValueChange: (cents: number) => void;
}

// Exibe/digita em reais, mas sempre emite o valor em centavos inteiros.
export function MoneyInput({
  value,
  onValueChange,
  onBlur,
  onFocus,
  ...props
}: MoneyInputProps) {
  // draft existe só enquanto editando; fora disso a exibição vem de `value`
  const [draft, setDraft] = React.useState<string | null>(null);

  const display =
    draft !== null ? draft : value === 0 ? "" : formatCentsPlain(value);

  return (
    <div className="relative">
      <span
        aria-hidden
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm select-none"
      >
        R$
      </span>
      <Input
        {...props}
        type="text"
        inputMode="decimal"
        className={cn("pl-9 text-right tabular-nums", props.className)}
        value={display}
        onChange={(e) => {
          const raw = e.target.value;
          setDraft(raw);
          onValueChange(parseBRL(raw));
        }}
        onFocus={(e) => {
          setDraft(value === 0 ? "" : formatCentsPlain(value));
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setDraft(null);
          onBlur?.(e);
        }}
      />
    </div>
  );
}
