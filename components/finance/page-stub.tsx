import { Construction } from "lucide-react";

export function PageStub({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{description}</p>
      </div>

      <div className="border-border/60 bg-muted/30 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
        <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
          <Construction className="size-6" />
        </div>
        <p className="text-sm font-medium">Em construção</p>
        <p className="text-muted-foreground max-w-sm text-sm">
          Esta tela ainda vai ser implementada nos próximos passos.
        </p>
      </div>
    </div>
  );
}
