import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/server";
import { AppSidebar } from "@/components/finance/app-sidebar";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

function getUserDisplayName(user: User) {
  const metadata = user.user_metadata ?? {};
  const fromMetadata = [metadata.full_name, metadata.name, metadata.nome].find(
    (value): value is string =>
      typeof value === "string" && value.trim().length > 0,
  );

  if (fromMetadata) {
    return fromMetadata.trim();
  }

  const emailPrefix = user.email?.split("@")[0]?.trim();
  if (!emailPrefix) {
    return "Usuário";
  }

  return emailPrefix
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getUserInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "US";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const userName = getUserDisplayName(user);
  const userEmail = user.email ?? "sem-email";
  const userInitials = getUserInitials(userName);

  return (
    <SidebarProvider>
      <AppSidebar
        userName={userName}
        userEmail={userEmail}
        userInitials={userInitials}
      />
      <SidebarInset>
        <div className="px-4 pt-4 md:hidden">
          <SidebarTrigger className="-ml-1" />
        </div>
        <div className="flex-1 p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
