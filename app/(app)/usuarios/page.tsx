import { listUsers } from "@/lib/queries/users";
import { createClient } from "@/lib/supabase/server";
import { UsersManager } from "@/components/finance/users-manager";

export default async function UsuariosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const users = await listUsers();

  return <UsersManager users={users} currentUserId={user?.id ?? ""} />;
}
