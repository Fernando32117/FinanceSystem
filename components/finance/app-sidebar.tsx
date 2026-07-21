"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
	LayoutDashboard,
	LineChart,
	LogOut,
	Target,
	TrendingDown,
	TrendingUp,
	Users,
	Wallet,
} from "lucide-react";

import { signOut } from "@/app/actions/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
} from "@/components/ui/sidebar";

const NAV_ITEMS = [
	{ title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
	{ title: "Entradas", href: "/entradas", icon: TrendingUp },
	{ title: "Despesas", href: "/despesas", icon: TrendingDown },
	{ title: "Metas", href: "/metas", icon: Target },
	{ title: "Fluxo", href: "/fluxo", icon: LineChart },
	{ title: "Usuários", href: "/usuarios", icon: Users },
] as const;

type AppSidebarProps = {
	userName: string;
	userEmail: string;
	userInitials: string;
};

export function AppSidebar({
	userName,
	userEmail,
	userInitials,
}: AppSidebarProps) {
	const pathname = usePathname();

	return (
		<Sidebar collapsible="icon" variant="sidebar">
			<SidebarHeader className="items-center py-5">
				<Link className="flex items-center gap-2" href={NAV_ITEMS[0].href}>
					<div className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
						<Wallet className="size-4" />
					</div>
					<span className="text-lg font-semibold group-data-[collapsible=icon]:hidden">
						Finances
					</span>
				</Link>
			</SidebarHeader>

			<SidebarContent>
				<SidebarGroup>
					<SidebarGroupContent>
						<SidebarMenu className="mt-3 gap-4">
							{NAV_ITEMS.map((item) => {
								const active =
									pathname === item.href ||
									pathname.startsWith(`${item.href}/`);
								return (
									<SidebarMenuItem key={item.href}>
										<SidebarMenuButton
											asChild
											isActive={active}
											tooltip={item.title}
										>
											<Link href={item.href}>
												<item.icon className="size-4" />
												<span>{item.title}</span>
											</Link>
										</SidebarMenuButton>
									</SidebarMenuItem>
								);
							})}
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>

			<SidebarFooter>
				<div className="border-sidebar-border/50 bg-sidebar-accent/30 mb-0 flex items-center gap-3 rounded-lg border px-3 py-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
					<Avatar className="border-sidebar-border/60 size-10 border">
						<AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
							{userInitials}
						</AvatarFallback>
					</Avatar>
					<div className="min-w-0 group-data-[collapsible=icon]:hidden">
						<p className="text-sidebar-foreground truncate text-sm font-medium">
							{userName}
						</p>
						<p className="text-sidebar-foreground/70 truncate text-xs">
							{userEmail}
						</p>
					</div>
				</div>
				<div className="flex items-center gap-2 group-data-[collapsible=icon]:flex-col">
					<form action={signOut} className="flex-1">
						<SidebarMenu>
							<SidebarMenuItem>
								<SidebarMenuButton asChild>
									<button
										type="submit"
										className="bg-primary text-primary-foreground inline-flex items-center gap-2 rounded px-4 py-2 font-medium hover:bg-gray-500"
									>
										<LogOut className="size-4" />
										<span className="group-data-[collapsible=icon]:hidden">
											Sair
										</span>
									</button>
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</form>
					<ThemeToggle />
				</div>
			</SidebarFooter>

			<SidebarRail />
		</Sidebar>
	);
}
