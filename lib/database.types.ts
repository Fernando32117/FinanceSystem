// PLACEHOLDER — tabelas sem tipagem até você gerar o schema real:
// npx supabase gen types typescript --project-id <REF> --schema public > lib/database.types.ts
// Os tipos de domínio ficam em lib/finance/types.ts.

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyRow = Record<string, any>;

export type Database = {
  public: {
    Tables: {
      [table: string]: {
        Row: AnyRow;
        Insert: AnyRow;
        Update: AnyRow;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
