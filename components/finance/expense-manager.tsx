"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CircleDashed,
  Loader2,
  Pencil,
  Plus,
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
import { formatBRL, sumCents } from "@/lib/money";
import type { Expense, ExpenseCategory } from "@/lib/finance/types";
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

// ordem fixa dos grupos na listagem
const CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: "housing", label: "Moradia" },
  { value: "utilities", label: "Contas (água/luz/internet)" },
  { value: "transport", label: "Transporte" },
  { value: "insurance", label: "Seguro" },
  { value: "variable", label: "Variável" },
  { value: "other", label: "Outros" },
];

const EMPTY: ExpenseInput = {
  name: "",
  amount_cents: 0,
  category: "housing",
  is_estimate: false,
  active: true,
};

export function ExpenseManager({ expenses }: { expenses: Expense[] }) {
  const router = useRouter();
  const [formOpen, setFormOpen] = React.useState(false);
  const [formNonce, setFormNonce] = React.useState(0);
  const [editing, setEditing] = React.useState<Expense | null>(null);
  const [deleting, setDeleting] = React.useState<Expense | null>(null);

  const active = expenses.filter((e) => e.active);
  const totalCents = sumCents(active.map((e) => e.amount_cents));
  const estimates = active.filter((e) => e.is_estimate);
  const estimatedCents = sumCents(estimates.map((e) => e.amount_cents));

  const groups = CATEGORIES.map((category) => {
    const items = expenses.filter((e) => e.category === category.value);
    return {
      ...category,
      items,
      subtotal: sumCents(
        items.filter((e) => e.active).map((e) => e.amount_cents),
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
            Seus gastos fixos e variáveis do mês.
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
              Total mensal
            </div>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
              {formatBRL(totalCents)}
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
            Comece pelo básico: aluguel, contas de casa e transporte. Se ainda
            não souber o valor exato, marque como estimativa.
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
                  <li
                    key={expense.id}
                    className="hover:bg-muted/40 flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium wrap-break-word">
                        {expense.name}
                      </span>
                      {expense.is_estimate && (
                        <Badge
                          variant="outline"
                          className="gap-1 border-amber-500/40 text-amber-600 dark:text-amber-400"
                        >
                          <CircleDashed className="size-3" />
                          Estimativa
                        </Badge>
                      )}
                      {!expense.active && (
                        <Badge variant="outline">Inativa</Badge>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                      <span
                        className={`font-semibold tabular-nums ${
                          expense.active
                            ? expense.is_estimate
                              ? "text-amber-600 dark:text-amber-400"
                              : ""
                            : "text-muted-foreground line-through"
                        }`}
                      >
                        {formatBRL(expense.amount_cents)}
                      </span>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => open(expense)}
                          aria-label={`Editar ${expense.name}`}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleting(expense)}
                          aria-label={`Excluir ${expense.name}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <div className="flex items-baseline justify-between gap-3 rounded-xl border px-4 py-3">
            <span className="font-medium">Total geral</span>
            <span className="text-lg font-semibold tabular-nums text-rose-600 dark:text-rose-400">
              {formatBRL(totalCents)}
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

      <DeleteDialog
        expense={deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        onDone={() => router.refresh()}
      />
    </div>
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
          name: editing.name,
          amount_cents: editing.amount_cents,
          category: editing.category,
          is_estimate: editing.is_estimate,
          active: editing.active,
        }
      : EMPTY,
  });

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
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar despesa" : "Nova despesa"}</DialogTitle>
          <DialogDescription>Um gasto mensal recorrente.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Nome</Label>
            <Input
              id="name"
              placeholder="Aluguel, luz, combustível..."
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
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
            <div className="min-w-0">
              <Label htmlFor="estimate">É estimativa?</Label>
              <p className="text-muted-foreground mt-1 text-xs">
                Para quando você ainda não tem o valor exato.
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
            {expense?.name} será removida. Esta ação não pode ser desfeita.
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
