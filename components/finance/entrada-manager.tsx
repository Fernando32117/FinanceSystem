"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarDays,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

import {
  atualizarEntrada,
  criarEntrada,
  excluirEntrada,
  excluirValorEntrada,
} from "@/app/actions/entradas";
import { entradaSchema, type EntradaInput } from "@/lib/schemas";
import { TIPOS_ENTRADA, TIPO_ENTRADA_LABEL } from "@/lib/finance/labels";
import {
  totalEntradasNoMes,
  valorEntradaNoMes,
  valoresDaEntrada,
  vigenciaNoMes,
} from "@/lib/finance/entradas";
import { chaveMes, formatarMes, mesAtual } from "@/lib/finance/meses";
import type { Entrada, EntradaValor } from "@/lib/finance/types";
import { formatBRL } from "@/lib/money";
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

export function EntradaManager({
  entradas,
  valores,
}: {
  entradas: Entrada[];
  valores: EntradaValor[];
}) {
  const router = useRouter();
  const [formOpen, setFormOpen] = React.useState(false);
  const [formNonce, setFormNonce] = React.useState(0);
  const [editando, setEditando] = React.useState<Entrada | null>(null);
  const [excluindo, setExcluindo] = React.useState<Entrada | null>(null);
  const [vendo, setVendo] = React.useState<Entrada | null>(null);

  const mes = mesAtual();
  const total = totalEntradasNoMes(entradas, valores, mes);
  const ativas = entradas.filter((e) => e.ativo);

  function abrir(entrada: Entrada | null) {
    setEditando(entrada);
    setFormNonce((n) => n + 1);
    setFormOpen(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Entradas</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            O que entra em {formatarMes(mes)} — recorrentes e pontuais do mês.
          </p>
        </div>
        <Button onClick={() => abrir(null)}>
          <Plus className="size-4" />
          Nova entrada
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="text-muted-foreground flex items-center gap-1.5 text-sm">
            <TrendingUp className="size-4" />
            Renda de {formatarMes(mes)}
          </div>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatBRL(total)}
          </p>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {ativas.length}{" "}
            {ativas.length === 1 ? "fonte ativa" : "fontes ativas"}
          </p>
        </CardContent>
      </Card>

      {entradas.length === 0 ? (
        <div className="border-border/60 bg-muted/30 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
          <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
            <TrendingUp className="size-6" />
          </div>
          <p className="text-sm font-medium">Nenhuma entrada cadastrada</p>
          <p className="text-muted-foreground max-w-sm text-sm">
            Cadastre o salário como recorrente. Freela, 13º e bônus entram como
            pontuais, no mês em que caem.
          </p>
          <Button variant="outline" size="sm" onClick={() => abrir(null)}>
            <Plus className="size-4" />
            Adicionar a primeira
          </Button>
        </div>
      ) : (
        <ul className="divide-border divide-y rounded-xl border">
          {entradas.map((entrada) => (
            <LinhaEntrada
              key={entrada.id}
              entrada={entrada}
              valores={valores}
              mes={mes}
              onVer={() => setVendo(entrada)}
              onEditar={() => abrir(entrada)}
              onExcluir={() => setExcluindo(entrada)}
            />
          ))}
        </ul>
      )}

      <FormDialog
        key={formNonce}
        open={formOpen}
        onOpenChange={setFormOpen}
        editando={editando}
        valores={valores}
        mesAtualChave={mes}
        onDone={() => router.refresh()}
      />

      <HistoricoDialog
        entrada={vendo}
        valores={valores}
        mes={mes}
        onOpenChange={(o) => !o && setVendo(null)}
        onDone={() => router.refresh()}
      />

      <ExcluirDialog
        entrada={excluindo}
        onOpenChange={(o) => !o && setExcluindo(null)}
        onDone={() => router.refresh()}
      />
    </div>
  );
}

function LinhaEntrada({
  entrada,
  valores,
  mes,
  onVer,
  onEditar,
  onExcluir,
}: {
  entrada: Entrada;
  valores: EntradaValor[];
  mes: string;
  onVer: () => void;
  onEditar: () => void;
  onExcluir: () => void;
}) {
  const valor = valorEntradaNoMes(entrada, valores, mes);
  const vigencia = entrada.recorrente
    ? vigenciaNoMes(entrada.id, valores, mes)
    : null;
  const lista = valoresDaEntrada(entrada.id, valores);

  return (
    <li className="hover:bg-muted/40 flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium wrap-break-word">{entrada.nome}</span>
          {!entrada.ativo && <Badge variant="outline">Inativa</Badge>}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{TIPO_ENTRADA_LABEL[entrada.tipo]}</Badge>
          {entrada.recorrente ? (
            <Badge variant="outline" className="gap-1">
              <Repeat className="size-3" />
              Recorrente
            </Badge>
          ) : (
            <Badge variant="outline" className="gap-1">
              <CalendarDays className="size-3" />
              {lista[0] ? formatarMes(lista[0].mes) : "Pontual"}
            </Badge>
          )}
          {entrada.recorrente && vigencia && (
            <span className="text-muted-foreground text-xs">
              desde {formatarMes(vigencia.mes)}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <span
          className={`font-semibold tabular-nums ${
            valor === 0
              ? "text-muted-foreground"
              : "text-emerald-600 dark:text-emerald-400"
          }`}
        >
          {formatBRL(valor)}
        </span>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={onVer}
            aria-label={`Ver histórico de ${entrada.nome}`}
          >
            <Eye className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onEditar}
            aria-label={`Editar ${entrada.nome}`}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onExcluir}
            aria-label={`Excluir ${entrada.nome}`}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </li>
  );
}

function HistoricoDialog({
  entrada,
  valores,
  mes,
  onOpenChange,
  onDone,
}: {
  entrada: Entrada | null;
  valores: EntradaValor[];
  mes: string;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const [excluindoId, setExcluindoId] = React.useState<string | null>(null);

  if (!entrada) return null;

  const lista = valoresDaEntrada(entrada.id, valores);
  const vigente = entrada.recorrente
    ? vigenciaNoMes(entrada.id, valores, mes)
    : null;

  async function remover(id: string) {
    setExcluindoId(id);
    const result = await excluirValorEntrada(id);
    setExcluindoId(null);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Valor removido.");
    onDone();
  }

  return (
    <Dialog open={!!entrada} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{entrada.nome}</DialogTitle>
          <DialogDescription>
            {TIPO_ENTRADA_LABEL[entrada.tipo]} ·{" "}
            {entrada.recorrente
              ? "recorrente — cada valor vale do mês dele em diante"
              : "pontual — vale só no mês lançado"}
          </DialogDescription>
        </DialogHeader>

        {lista.length === 0 ? (
          <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
            Nenhum valor cadastrado.
          </p>
        ) : (
          <ul className="divide-border divide-y rounded-lg border">
            {lista.map((valor) => {
              const atual = vigente?.id === valor.id;
              const futuro = chaveMes(valor.mes) > mes;
              return (
                <li
                  key={valor.id}
                  className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm ${
                    atual ? "bg-muted/60" : ""
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={futuro ? "text-muted-foreground" : ""}>
                      {entrada.recorrente ? "a partir de " : ""}
                      {formatarMes(valor.mes)}
                    </span>
                    {atual && <Badge variant="secondary">vigente</Badge>}
                    {futuro && <Badge variant="outline">futuro</Badge>}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="font-medium tabular-nums">
                      {formatBRL(valor.valor_centavos)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => remover(valor.id)}
                      disabled={excluindoId === valor.id}
                      aria-label={`Remover valor de ${formatarMes(valor.mes)}`}
                    >
                      {excluindoId === valor.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                    </Button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {entrada.recorrente && (
          <p className="text-muted-foreground text-xs">
            Para registrar um aumento, edite a entrada informando o mês em que o
            novo valor passa a valer. O valor anterior continua valendo para os
            meses passados.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function FormDialog({
  open,
  onOpenChange,
  editando,
  valores,
  mesAtualChave,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editando: Entrada | null;
  valores: EntradaValor[];
  mesAtualChave: string;
  onDone: () => void;
}) {
  const vigenteAgora = editando
    ? vigenciaNoMes(editando.id, valores, mesAtualChave)
    : null;
  const unicoValor = editando ? valoresDaEntrada(editando.id, valores)[0] : null;

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EntradaInput>({
    resolver: zodResolver(entradaSchema),
    mode: "onBlur",
    defaultValues: editando
      ? {
          nome: editando.nome,
          tipo: editando.tipo,
          recorrente: editando.recorrente,
          ativo: editando.ativo,
          valor_centavos: editando.recorrente
            ? (vigenteAgora?.valor_centavos ?? 0)
            : (unicoValor?.valor_centavos ?? 0),
          mes: editando.recorrente
            ? mesAtualChave
            : unicoValor
              ? chaveMes(unicoValor.mes)
              : mesAtualChave,
        }
      : {
          nome: "",
          tipo: "clt",
          recorrente: true,
          ativo: true,
          valor_centavos: 0,
          mes: mesAtualChave,
        },
  });

  const recorrente = useWatch({ control, name: "recorrente" });

  async function onSubmit(values: EntradaInput) {
    const result = editando
      ? await atualizarEntrada(editando.id, values)
      : await criarEntrada(values);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(editando ? "Entrada atualizada." : "Entrada criada.");
    onOpenChange(false);
    onDone();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editando ? "Editar entrada" : "Nova entrada"}
          </DialogTitle>
          <DialogDescription>
            Recorrente vale mês a mês; pontual cai num mês só.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="tipo">Tipo</Label>
              <Controller
                control={control}
                name="tipo"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="tipo" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIPOS_ENTRADA.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="nome">Nome</Label>
              <Input
                id="nome"
                placeholder="Salário, freela, 13º..."
                aria-invalid={!!errors.nome}
                {...register("nome")}
              />
              {errors.nome && (
                <p className="text-destructive text-sm" role="alert">
                  {errors.nome.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
            <div className="min-w-0">
              <Label htmlFor="recorrente">É recorrente?</Label>
              <p className="text-muted-foreground mt-1 text-xs">
                Recorrente entra todo mês (salário). Desligado, vale só no mês
                escolhido — freela, 13º, bônus.
              </p>
            </div>
            <Controller
              control={control}
              name="recorrente"
              render={({ field }) => (
                <Switch
                  id="recorrente"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="valor">
                {recorrente ? "Valor mensal (líquido)" : "Valor recebido"}
              </Label>
              <Controller
                control={control}
                name="valor_centavos"
                render={({ field }) => (
                  <MoneyInput
                    id="valor"
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    aria-invalid={!!errors.valor_centavos}
                  />
                )}
              />
              {errors.valor_centavos ? (
                <p className="text-destructive text-sm" role="alert">
                  {errors.valor_centavos.message}
                </p>
              ) : (
                recorrente && (
                  <p className="text-muted-foreground text-xs">
                    O que cai na conta, já com os descontos.
                  </p>
                )
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="mes">
                {recorrente ? "Vale a partir de" : "Mês do recebimento"}
              </Label>
              <Controller
                control={control}
                name="mes"
                render={({ field }) => (
                  <Input
                    id="mes"
                    type="month"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    onBlur={field.onBlur}
                    aria-invalid={!!errors.mes}
                  />
                )}
              />
              {errors.mes ? (
                <p className="text-destructive text-sm" role="alert">
                  {errors.mes.message}
                </p>
              ) : (
                recorrente && (
                  <p className="text-muted-foreground text-xs">
                    Meses anteriores mantêm o valor antigo.
                  </p>
                )
              )}
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
            <div className="min-w-0">
              <Label htmlFor="ativo">Ativa</Label>
              <p className="text-muted-foreground mt-1 text-xs">
                Inativas não entram nos totais nem na projeção.
              </p>
            </div>
            <Controller
              control={control}
              name="ativo"
              render={({ field }) => (
                <Switch
                  id="ativo"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {editando ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ExcluirDialog({
  entrada,
  onOpenChange,
  onDone,
}: {
  entrada: Entrada | null;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const [pending, setPending] = React.useState(false);

  async function handleDelete() {
    if (!entrada) return;
    setPending(true);
    const result = await excluirEntrada(entrada.id);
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
    <AlertDialog open={!!entrada} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir entrada</AlertDialogTitle>
          <AlertDialogDescription>
            {entrada?.nome} será removida, junto com todo o histórico de valores.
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
