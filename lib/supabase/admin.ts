import "server-only";
import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";

// Client com service_role: ignora RLS. NUNCA importar no browser.
export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
