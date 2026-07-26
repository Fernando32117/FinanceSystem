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
} from "lucide-react";

import { signOut } from "@/app/actions/auth";
import { LogoMark, LogoWordmark } from "@/components/finance/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
	useSidebar,
} from "@/components/ui/sidebar";

const NAV_GROUPS = [
	{
		label: null,
		items: [{ title: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
	},
	{
		label: "Movimentação",
		items: [
			{ title: "Entradas", href: "/entradas", icon: TrendingUp },
			{ title: "Despesas", href: "/despesas", icon: TrendingDown },
		],
	},
	{
		label: "Planejamento",
		items: [
			{ title: "Metas", href: "/metas", icon: Target },
			{ title: "Fluxo", href: "/fluxo", icon: LineChart },
		],
	},
	{
		label: "Administração",
		items: [{ title: "Usuários", href: "/usuarios", icon: Users }],
	},
] as const;

const ITEM_ATIVO =
	"data-[active=true]:bg-transparent data-[active=true]:bg-linear-to-r data-[active=true]:from-sidebar-primary/20 data-[active=true]:to-sidebar-primary/0 data-[active=true]:font-semibold data-[active=true]:text-sidebar-foreground data-[active=true]:ring-1 data-[active=true]:ring-inset data-[active=true]:ring-sidebar-primary/25";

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
	const { setOpenMobile } = useSidebar();

	function fechar() {
		setOpenMobile(false);
	}

	return (
		<Sidebar collapsible="icon" variant="sidebar">
			<SidebarHeader className="py-4">
				<Link
					className="flex items-center justify-center gap-2 px-1 group-data-[collapsible=icon]:px-0"
					href="/dashboard"
					onClick={fechar}
				>
					<LogoMark className="size-8 shrink-0" />
					<LogoWordmark className="text-lg font-semibold tracking-tight group-data-[collapsible=icon]:hidden" />
				</Link>
			</SidebarHeader>

			<SidebarContent>
				{NAV_GROUPS.map((grupo, i) => (
					<SidebarGroup key={grupo.label ?? `g-${i}`}>
						{grupo.label && (
							<SidebarGroupLabel className="text-[10px] font-semibold tracking-wider uppercase">
								{grupo.label}
							</SidebarGroupLabel>
						)}
						<SidebarGroupContent>
							<SidebarMenu className="gap-1">
								{grupo.items.map((item) => {
									const active =
										pathname === item.href ||
										pathname.startsWith(`${item.href}/`);
									return (
										<SidebarMenuItem key={item.href}>
											<SidebarMenuButton
												asChild
												isActive={active}
												tooltip={item.title}
												className={ITEM_ATIVO}
											>
												<Link href={item.href} onClick={fechar}>
													<item.icon className="size-4" />
													<span className="truncate">{item.title}</span>
													{active && (
														<span className="bg-sidebar-primary ml-auto size-2 shrink-0 rounded-full group-data-[collapsible=icon]:hidden" />
													)}
												</Link>
											</SidebarMenuButton>
										</SidebarMenuItem>
									);
								})}
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				))}
			</SidebarContent>

			<SidebarFooter>
				<div className="border-sidebar-border/60 bg-sidebar-accent/40 flex items-center gap-2 rounded-lg border p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
					<Avatar className="border-sidebar-border/60 size-9 shrink-0 border">
						<AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
							{userInitials}
						</AvatarFallback>
					</Avatar>
					<div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
						<p className="text-sidebar-foreground truncate text-sm font-medium">
							{userName}
						</p>
						<p className="text-sidebar-foreground/70 truncate text-xs">
							{userEmail}
						</p>
					</div>
					<div className="flex items-center gap-0.5 group-data-[collapsible=icon]:hidden">
						<ThemeToggle />
						<form action={signOut}>
							<button
								type="submit"
								aria-label="Sair"
								className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground flex size-8 items-center justify-center rounded-md transition-colors"
							>
								<LogOut className="size-4" />
							</button>
						</form>
					</div>
				</div>
			</SidebarFooter>

			<SidebarRail />
		</Sidebar>
	);
}
