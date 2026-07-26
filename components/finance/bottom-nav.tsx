"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
	LayoutDashboard,
	Menu,
	Target,
	TrendingDown,
	TrendingUp,
} from "lucide-react";

import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const LATERAIS_ESQUERDA = [
	{ title: "Entradas", href: "/entradas", icon: TrendingUp },
	{ title: "Despesas", href: "/despesas", icon: TrendingDown },
] as const;

const LATERAIS_DIREITA = [
	{ title: "Metas", href: "/metas", icon: Target },
] as const;

function ItemLateral({
	title,
	href,
	icon: Icon,
	ativo,
}: {
	title: string;
	href: string;
	icon: React.ComponentType<{ className?: string }>;
	ativo: boolean;
}) {
	return (
		<Link
			href={href}
			aria-current={ativo ? "page" : undefined}
			className={cn(
				"flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 transition-colors",
				ativo ? "text-primary" : "text-muted-foreground",
			)}
		>
			<Icon className="size-5" />
			<span className={cn("text-[11px]", ativo && "font-semibold")}>
				{title}
			</span>
			<span
				className={cn(
					"bg-gold size-1 rounded-full transition-opacity",
					ativo ? "opacity-100" : "opacity-0",
				)}
			/>
		</Link>
	);
}

// Barra fixa de navegação no mobile
export function BottomNav() {
	const pathname = usePathname();
	const { setOpenMobile } = useSidebar();

	const dashboardAtivo =
		pathname === "/dashboard" || pathname.startsWith("/dashboard/");

	return (
		<nav
			aria-label="Navegação principal"
			className="bg-card/95 border-border fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.25)] backdrop-blur md:hidden"
		>
			<div className="mx-auto flex max-w-md items-end justify-between px-2">
				{LATERAIS_ESQUERDA.map((item) => (
					<ItemLateral
						key={item.href}
						{...item}
						ativo={
							pathname === item.href || pathname.startsWith(`${item.href}/`)
						}
					/>
				))}

				<div className="flex flex-1 flex-col items-center">
					<Link
						href="/dashboard"
						aria-label="Dashboard"
						aria-current={dashboardAtivo ? "page" : undefined}
						className={cn(
							"bg-primary text-primary-foreground -mt-6 mb-0.5 flex size-14 items-center justify-center rounded-full shadow-lg transition-all",
							dashboardAtivo
								? "ring-gold/40 ring-4"
								: "opacity-90 hover:opacity-100",
						)}
					>
						<LayoutDashboard className="size-6" />
					</Link>
					<span
						className={cn(
							"pb-1.5 text-[11px]",
							dashboardAtivo
								? "text-primary font-semibold"
								: "text-muted-foreground",
						)}
					>
						Dashboard
					</span>
				</div>

				{LATERAIS_DIREITA.map((item) => (
					<ItemLateral
						key={item.href}
						{...item}
						ativo={
							pathname === item.href || pathname.startsWith(`${item.href}/`)
						}
					/>
				))}

				<button
					type="button"
					onClick={() => setOpenMobile(true)}
					className="text-muted-foreground flex min-h-14 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 transition-colors"
				>
					<Menu className="size-5" />
					<span className="text-[11px]">Menu</span>
					<span className="size-1 opacity-0" />
				</button>
			</div>
		</nav>
	);
}
