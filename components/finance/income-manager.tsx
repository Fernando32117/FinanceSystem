"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Pencil, Plus, ShieldCheck, Trash2, TrendingUp } from "lucide-react";
import { toast } from "sonner";

import {
  createIncomeSource,
  deleteIncomeSource,
  updateIncomeSource,
} from "@/app/actions/income";
import { incomeSchema, type IncomeInput } from "@/lib/schemas";
import { formatBRL, sumCents } from "@/lib/money";
import type { IncomeKind, IncomeSource } from "@/lib/finance/types";
import { MoneyInput } from "@/components/finance/money-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const KIND_LABEL: Record<IncomeKind, string> = {
  formal_clt: "Formal (CLT)",
  informal: 'Informal ("por fora")',
  benefit: "Benefício",
};

const EMPTY: IncomeInput = {
  name: "",
  amount_cents: 0,
  kind: "formal_clt",
  counts_for_credit: true,
  active: true,
};

export function IncomeManager({ incomes }: { incomes: IncomeSource[] }) {
  const router = useRouter();
  const [formOpen, setFormOpen] = React.useState(false);
  const [formNonce, setFormNonce] = React.useState(0);
  const [editing, setEditing] = React.useState<IncomeSource | null>(null);
  const [deleting, setDeleting] = React.useState<IncomeSource | null>(null);

  const active = incomes.filter((i) => i.active);
  const totalCents = sumCents(active.map((i) => i.amount_cents));
  const provableCents = sumCents(
    active.filter((i) => i.counts_for_credit).map((i) => i.amount_cents),
  );

  function open(income: IncomeSource | null) {
    setEditing(income);
    setFormNonce((n) => n + 1);
    setFormOpen(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Entradas</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Suas fontes de renda mensais.
          </p>
        </div>
        <Button onClick={() => open(null)}>
          <Plus className="size-4" />
          Nova entrada
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <SummaryCard
          icon={<TrendingUp className="size-4" />}
          label="Renda total"
          value={totalCents}
          hint={`${active.length} ${active.length === 1 ? "fonte ativa" : "fontes ativas"}`}
          accent
        />
        <SummaryCard
          icon={<ShieldCheck className="size-4" />}
          label="Renda comprovável"
          value={provableCents}
          hint="Considerada na análise de crédito"
        />
      </div>

      {incomes.length === 0 ? (
        <div className="border-border/60 bg-muted/30 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
          <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
            <TrendingUp className="size-6" />
          </div>
          <p className="text-sm font-medium">Nenhuma entrada cadastrada</p>
          <Button variant="outline" size="sm" onClick={() => open(null)}>
            <Plus className="size-4" />
            Adicionar a primeira
          </Button>
        </div>
      ) : (
        <ul className="divide-border divide-y rounded-xl border">
          {incomes.map((income) => (
            <li
              key={income.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium wrap-break-word">{income.name}</span>
                  {!income.active && <Badge variant="outline">Inativa</Badge>}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary">{KIND_LABEL[income.kind]}</Badge>
                  {income.counts_for_credit && (
                    <Badge variant="outline" className="gap-1">
                      <ShieldCheck className="size-3" />
                      Comprovável
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <span
                  className={`font-semibold tabular-nums ${
                    income.active
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-muted-foreground line-through"
                  }`}
                >
                  {formatBRL(income.amount_cents)}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => open(income)}
                    aria-label={`Editar ${income.name}`}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleting(income)}
                    aria-label={`Excluir ${income.name}`}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <IncomeFormDialog
        key={formNonce}
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onDone={() => router.refresh()}
      />

      <DeleteDialog
        income={deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        onDone={() => router.refresh()}
      />
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  hint,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  hint: string;
  accent?: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="text-muted-foreground flex items-center gap-1.5 text-sm">
          {icon}
          {label}
        </div>
        <p
          className={`mt-1 text-2xl font-semibold tabular-nums ${
            accent ? "text-emerald-600 dark:text-emerald-400" : ""
          }`}
        >
          {formatBRL(value)}
        </p>
        <p className="text-muted-foreground mt-0.5 text-xs">{hint}</p>
      </CardContent>
    </Card>
  );
}

function IncomeFormDialog({
  open,
  onOpenChange,
  editing,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: IncomeSource | null;
  onDone: () => void;
}) {
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<IncomeInput>({
    resolver: zodResolver(incomeSchema),
    mode: "onBlur",
    defaultValues: editing
      ? {
          name: editing.name,
          amount_cents: editing.amount_cents,
          kind: editing.kind,
          counts_for_credit: editing.counts_for_credit,
          active: editing.active,
        }
      : EMPTY,
  });

  const kind = useWatch({ control, name: "kind" });
  const isFormal = kind === "formal_clt";

  async function onSubmit(values: IncomeInput) {
    const result = editing
      ? await updateIncomeSource(editing.id, values)
      : await createIncomeSource(values);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(editing ? "Entrada atualizada." : "Entrada criada.");
    onOpenChange(false);
    onDone();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar entrada" : "Nova entrada"}</DialogTitle>
          <DialogDescription>
            Uma fonte de renda mensal recorrente.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Nome</Label>
            <Input
              id="name"
              placeholder="Salário, freela, aposentadoria..."
              aria-invalid={!!errors.name}
              {...register("name")}
            />
            {errors.name && (
              <p className="text-destructive text-sm" role="alert">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="amount">Valor mensal</Label>
            <Controller
              control={control}
              name="amount_cents"
              render={({ field }) => (
                <MoneyInput
                  id="amount"
                  value={field.value}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  aria-invalid={!!errors.amount_cents}
                />
              )}
            />
            {errors.amount_cents && (
              <p className="text-destructive text-sm" role="alert">
                {errors.amount_cents.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="kind">Tipo</Label>
            <Controller
              control={control}
              name="kind"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(v: IncomeKind) => {
                    field.onChange(v);
                    // default automático; fora do CLT a renda não é comprovável
                    setValue("counts_for_credit", v === "formal_clt");
                  }}
                >
                  <SelectTrigger id="kind" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="formal_clt">Formal (CLT)</SelectItem>
                    <SelectItem value="informal">
                      Informal (&quot;por fora&quot;)
                    </SelectItem>
                    <SelectItem value="benefit">Benefício</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
            <div className="min-w-0">
              <Label htmlFor="provable">Conta como renda comprovável?</Label>
              <p className="text-muted-foreground mt-1 text-xs">
                {isFormal
                  ? "Entra na análise de crédito da Caixa."
                  : "Só renda formal (CLT) pode ser comprovada."}
              </p>
            </div>
            <Controller
              control={control}
              name="counts_for_credit"
              render={({ field }) => (
                <Switch
                  id="provable"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={!isFormal}
                />
              )}
            />
          </div>

          <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
            <div className="min-w-0">
              <Label htmlFor="active">Ativa</Label>
              <p className="text-muted-foreground mt-1 text-xs">
                Inativas não entram nos totais nem na projeção.
              </p>
            </div>
            <Controller
              control={control}
              name="active"
              render={({ field }) => (
                <Switch
                  id="active"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {editing ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({
  income,
  onOpenChange,
  onDone,
}: {
  income: IncomeSource | null;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const [pending, setPending] = React.useState(false);

  async function handleDelete() {
    if (!income) return;
    setPending(true);
    const result = await deleteIncomeSource(income.id);
    setPending(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Entrada excluída.");
    onOpenChange(false);
    onDone();
  }

  return (
    <AlertDialog open={!!income} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir entrada</AlertDialogTitle>
          <AlertDialogDescription>
            {income?.name} será removida. Esta ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleDelete();
            }}
            disabled={pending}
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
