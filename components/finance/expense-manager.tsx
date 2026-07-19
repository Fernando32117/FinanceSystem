"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarRange,
  CircleDashed,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  TrendingDown,
} from "lucide-react";
import { toast } from "sonner";

import {
  createExpense,
  deleteExpense,
  updateExpense,
} from "@/app/actions/expenses";
import { expenseSchema, type ExpenseInput } from "@/lib/schemas";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABEL,
} from "@/lib/finance/labels";
import {
  currentMonthKey,
  expenseAmountForMonth,
  formatMonth,
  installmentRange,
  monthKey,
  totalForMonth,
} from "@/lib/finance/installments";
import type { Expense, ExpenseInstallment } from "@/lib/finance/types";
import { formatBRL, sumCents } from "@/lib/money";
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

const EMPTY: ExpenseInput = {
  category: "housing",
  name: "",
  amount_cents: 0,
  is_installment: false,
  installments_total: 0,
  start_month: null,
  is_estimate: false,
  active: true,
};

export function ExpenseManager({
  expenses,
  installments,
}: {
  expenses: Expense[];
  installments: ExpenseInstallment[];
}) {
  const router = useRouter();
  const [formOpen, setFormOpen] = React.useState(false);
  const [formNonce, setFormNonce] = React.useState(0);
  const [editing, setEditing] = React.useState<Expense | null>(null);
  const [deleting, setDeleting] = React.useState<Expense | null>(null);
  const [viewing, setViewing] = React.useState<Expense | null>(null);

  const month = currentMonthKey();
  const monthTotal = totalForMonth(expenses, installments, month);

  const active = expenses.filter((e) => e.active);
  const estimates = active.filter((e) => e.is_estimate);
  const estimatedCents = sumCents(
    estimates.map((e) => expenseAmountForMonth(e, installments, month)),
  );

  const groups = EXPENSE_CATEGORIES.map((category) => {
    const items = expenses.filter((e) => e.category === category.value);
    return {
      ...category,
      items,
      subtotal: sumCents(
        items.map((e) => expenseAmountForMonth(e, installments, month)),
      ),
    };
  }).filter((g) => g.items.length > 0);

  function open(expense: Expense | null) {
    setEditing(expense);
    setFormNonce((n) => n + 1);
    setFormOpen(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Despesas</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            O que sai em {formatMonth(month)} — recorrentes e parcelas do mês.
          </p>
        </div>
        <Button onClick={() => open(null)}>
          <Plus className="size-4" />
          Nova despesa
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardContent className="p-4">
            <div className="text-muted-foreground flex items-center gap-1.5 text-sm">
              <TrendingDown className="size-4" />
              Total de {formatMonth(month)}
            </div>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
              {formatBRL(monthTotal)}
            </p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {active.length}{" "}
              {active.length === 1 ? "despesa ativa" : "despesas ativas"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="text-muted-foreground flex items-center gap-1.5 text-sm">
              <CircleDashed className="size-4" />
              Em estimativa
            </div>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
              {formatBRL(estimatedCents)}
            </p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {estimates.length === 0
                ? "Todos os valores confirmados"
                : `${estimates.length} ${estimates.length === 1 ? "valor ainda não confirmado" : "valores ainda não confirmados"}`}
            </p>
          </CardContent>
        </Card>
      </div>

      {expenses.length === 0 ? (
        <div className="border-border/60 bg-muted/30 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
          <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
            <TrendingDown className="size-6" />
          </div>
          <p className="text-sm font-medium">Nenhuma despesa cadastrada</p>
          <p className="text-muted-foreground max-w-sm text-sm">
            Comece pelo básico: moradia, contas de casa e mercado. Financiamentos
            e empréstimos entram como parcelados.
          </p>
          <Button variant="outline" size="sm" onClick={() => open(null)}>
            <Plus className="size-4" />
            Adicionar a primeira
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map((group) => (
            <section key={group.value}>
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <h2 className="text-muted-foreground text-sm font-medium">
                  {group.label}
                </h2>
                <span className="text-muted-foreground text-sm tabular-nums">
                  {formatBRL(group.subtotal)}
                </span>
              </div>

              <ul className="divide-border divide-y rounded-xl border">
                {group.items.map((expense) => (
                  <ExpenseRow
                    key={expense.id}
                    expense={expense}
                    installments={installments}
                    month={month}
                    onView={() => setViewing(expense)}
                    onEdit={() => open(expense)}
                    onDelete={() => setDeleting(expense)}
                  />
                ))}
              </ul>
            </section>
          ))}

          <div className="flex items-baseline justify-between gap-3 rounded-xl border px-4 py-3">
            <span className="font-medium">Total de {formatMonth(month)}</span>
            <span className="text-lg font-semibold tabular-nums text-rose-600 dark:text-rose-400">
              {formatBRL(monthTotal)}
            </span>
          </div>
        </div>
      )}

      <ExpenseFormDialog
        key={formNonce}
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onDone={() => router.refresh()}
      />

      <ViewDialog
        expense={viewing}
        installments={installments}
        month={month}
        onOpenChange={(o) => !o && setViewing(null)}
      />

      <DeleteDialog
        expense={deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        onDone={() => router.refresh()}
      />
    </div>
  );
}

function ExpenseRow({
  expense,
  installments,
  month,
  onView,
  onEdit,
  onDelete,
}: {
  expense: Expense;
  installments: ExpenseInstallment[];
  month: string;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const amount = expenseAmountForMonth(expense, installments, month);
  const range = installmentRange(expense);
  const paidSoFar = expense.is_installment
    ? installments.filter(
        (i) => i.expense_id === expense.id && monthKey(i.due_month) <= month,
      ).length
    : 0;

  return (
    <li className="hover:bg-muted/40 flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium wrap-break-word">{expense.name}</span>
          {expense.is_estimate && (
            <Badge
              variant="outline"
              className="gap-1 border-amber-500/40 text-amber-600 dark:text-amber-400"
            >
              <CircleDashed className="size-3" />
              Estimativa
            </Badge>
          )}
          {!expense.active && <Badge variant="outline">Inativa</Badge>}
        </div>

        <div className="text-muted-foreground mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
          {expense.is_installment && range ? (
            <>
              <Badge variant="secondary" className="gap-1">
                <CalendarRange className="size-3" />
                {Math.min(paidSoFar, expense.installments_total)}/
                {expense.installments_total}
              </Badge>
              <span className="tabular-nums">
                {formatMonth(range.start)} → {formatMonth(range.end)}
              </span>
            </>
          ) : (
            <Badge variant="secondary" className="gap-1">
              <Repeat className="size-3" />
              Recorrente
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <span
          className={`font-semibold tabular-nums ${
            amount === 0
              ? "text-muted-foreground"
              : expense.is_estimate
                ? "text-amber-600 dark:text-amber-400"
                : ""
          }`}
        >
          {formatBRL(amount)}
        </span>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={onView}
            aria-label={`Ver detalhes de ${expense.name}`}
          >
            <Eye className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onEdit}
            aria-label={`Editar ${expense.name}`}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            aria-label={`Excluir ${expense.name}`}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </li>
  );
}

function ViewDialog({
  expense,
  installments,
  month,
  onOpenChange,
}: {
  expense: Expense | null;
  installments: ExpenseInstallment[];
  month: string;
  onOpenChange: (open: boolean) => void;
}) {
  if (!expense) return null;

  const rows = installments
    .filter((i) => i.expense_id === expense.id)
    .sort((a, b) => a.number - b.number);
  const range = installmentRange(expense);
  const total = sumCents(rows.map((r) => r.amount_cents));

  return (
    <Dialog open={!!expense} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{expense.name}</DialogTitle>
          <DialogDescription>
            {EXPENSE_CATEGORY_LABEL[expense.category]}
            {expense.is_installment && range
              ? ` · ${expense.installments_total}x de ${formatBRL(expense.amount_cents)}`
              : " · recorrente"}
          </DialogDescription>
        </DialogHeader>

        {expense.is_installment ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border p-3">
                <p className="text-muted-foreground text-xs">Período</p>
                <p className="mt-0.5 font-medium">
                  {range ? `${formatMonth(range.start)} → ${formatMonth(range.end)}` : "—"}
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-muted-foreground text-xs">Total do parcelamento</p>
                <p className="mt-0.5 font-medium tabular-nums">
                  {formatBRL(total)}
                </p>
              </div>
            </div>

            {rows.length === 0 ? (
              <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
                Nenhuma parcela gerada.
              </p>
            ) : (
              <ul className="divide-border max-h-72 divide-y overflow-y-auto rounded-lg border">
                {rows.map((row) => {
                  const isCurrent = monthKey(row.due_month) === month;
                  const isPast = monthKey(row.due_month) < month;
                  return (
                    <li
                      key={row.id}
                      className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm ${
                        isCurrent ? "bg-muted/60" : ""
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-muted-foreground tabular-nums">
                          {row.number}/{expense.installments_total}
                        </span>
                        <span className={isPast ? "text-muted-foreground" : ""}>
                          {formatMonth(row.due_month)}
                        </span>
                        {isCurrent && (
                          <Badge variant="secondary">este mês</Badge>
                        )}
                      </span>
                      <span
                        className={`tabular-nums ${isPast ? "text-muted-foreground" : "font-medium"}`}
                      >
                        {formatBRL(row.amount_cents)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="rounded-lg border p-3">
              <p className="text-muted-foreground text-xs">Valor mensal</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">
                {formatBRL(expense.amount_cents)}
              </p>
            </div>
            <p className="text-muted-foreground text-sm">
              Despesa recorrente: entra todo mês, sem data de fim. Para deixar de
              contar, desative-a na edição.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ExpenseFormDialog({
  open,
  onOpenChange,
  editing,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: Expense | null;
  onDone: () => void;
}) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseInput>({
    resolver: zodResolver(expenseSchema),
    mode: "onBlur",
    defaultValues: editing
      ? {
          category: editing.category,
          name: editing.name,
          amount_cents: editing.amount_cents,
          is_installment: editing.is_installment,
          installments_total: editing.installments_total,
          start_month: editing.start_month
            ? monthKey(editing.start_month)
            : null,
          is_estimate: editing.is_estimate,
          active: editing.active,
        }
      : EMPTY,
  });

  const isInstallment = useWatch({ control, name: "is_installment" });

  async function onSubmit(values: ExpenseInput) {
    const result = editing
      ? await updateExpense(editing.id, values)
      : await createExpense(values);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(editing ? "Despesa atualizada." : "Despesa criada.");
    onOpenChange(false);
    onDone();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar despesa" : "Nova despesa"}</DialogTitle>
          <DialogDescription>
            Escolha a categoria e informe se é recorrente ou parcelada.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="category">Categoria</Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="category" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPENSE_CATEGORIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Nome</Label>
              <Input
                id="name"
                placeholder="Aluguel, Netflix, financiamento..."
                aria-invalid={!!errors.name}
                {...register("name")}
              />
              {errors.name && (
                <p className="text-destructive text-sm" role="alert">
                  {errors.name.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
            <div className="min-w-0">
              <Label htmlFor="installment">É parcelada?</Label>
              <p className="text-muted-foreground mt-1 text-xs">
                Empréstimos, financiamentos e compras em X vezes. O sistema gera
                as parcelas e elas somem quando acabam.
              </p>
            </div>
            <Controller
              control={control}
              name="is_installment"
              render={({ field }) => (
                <Switch
                  id="installment"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <div
            className={`grid gap-4 ${isInstallment ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="amount">
                {isInstallment ? "Valor da parcela" : "Valor mensal"}
              </Label>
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

            {isInstallment && (
              <>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="total">Nº de parcelas</Label>
                  <Controller
                    control={control}
                    name="installments_total"
                    render={({ field }) => (
                      <Input
                        id="total"
                        type="number"
                        min={1}
                        step={1}
                        value={field.value || ""}
                        onChange={(e) =>
                          field.onChange(Number(e.target.value || 0))
                        }
                        onBlur={field.onBlur}
                        aria-invalid={!!errors.installments_total}
                      />
                    )}
                  />
                  {errors.installments_total && (
                    <p className="text-destructive text-sm" role="alert">
                      {errors.installments_total.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="start">1ª parcela</Label>
                  <Controller
                    control={control}
                    name="start_month"
                    render={({ field }) => (
                      <Input
                        id="start"
                        type="month"
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(
                            e.target.value === "" ? null : e.target.value,
                          )
                        }
                        onBlur={field.onBlur}
                        aria-invalid={!!errors.start_month}
                      />
                    )}
                  />
                  {errors.start_month && (
                    <p className="text-destructive text-sm" role="alert">
                      {errors.start_month.message}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
              <div className="min-w-0">
                <Label htmlFor="estimate">É estimativa?</Label>
                <p className="text-muted-foreground mt-1 text-xs">
                  Quando você ainda não tem o valor exato.
                </p>
              </div>
              <Controller
                control={control}
                name="is_estimate"
                render={({ field }) => (
                  <Switch
                    id="estimate"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
              <div className="min-w-0">
                <Label htmlFor="active">Ativa</Label>
                <p className="text-muted-foreground mt-1 text-xs">
                  Inativas não entram nos totais.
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
          </div>

          {editing?.is_installment && (
            <p className="text-muted-foreground rounded-lg border p-3 text-xs">
              Salvar regera todas as parcelas a partir dos valores acima.
            </p>
          )}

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
  expense,
  onOpenChange,
  onDone,
}: {
  expense: Expense | null;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const [pending, setPending] = React.useState(false);

  async function handleDelete() {
    if (!expense) return;
    setPending(true);
    const result = await deleteExpense(expense.id);
    setPending(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Despesa excluída.");
    onOpenChange(false);
    onDone();
  }

  return (
    <AlertDialog open={!!expense} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir despesa</AlertDialogTitle>
          <AlertDialogDescription>
            {expense?.name} será removida
            {expense?.is_installment ? ", junto com todas as parcelas dela" : ""}.
            Esta ação não pode ser desfeita.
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
