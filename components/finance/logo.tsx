// Marca do sistema: barras ascendentes douradas sobre selo navy (cores fixas da marca).
export function LogoMark({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 48 48"
			role="img"
			aria-label="Finances"
			className={className}
		>
			<defs>
				<linearGradient id="logo-bg" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stopColor="#22407f" />
					<stop offset="55%" stopColor="#16295c" />
					<stop offset="100%" stopColor="#0d1630" />
				</linearGradient>
				<linearGradient id="logo-gold" x1="0" y1="1" x2="1" y2="0">
					<stop offset="0%" stopColor="#b98426" />
					<stop offset="100%" stopColor="#e8bc63" />
				</linearGradient>
			</defs>
			<rect width="48" height="48" rx="12" fill="url(#logo-bg)" />
			<rect
				x="0.75"
				y="0.75"
				width="46.5"
				height="46.5"
				rx="11.25"
				fill="none"
				stroke="#ffffff"
				strokeOpacity="0.09"
				strokeWidth="1.5"
			/>
			<rect x="11" y="26" width="6" height="10" rx="3" fill="url(#logo-gold)" opacity="0.45" />
			<rect x="21" y="20" width="6" height="16" rx="3" fill="url(#logo-gold)" opacity="0.7" />
			<rect x="31" y="13" width="6" height="23" rx="3" fill="url(#logo-gold)" />
		</svg>
	);
}

export function LogoWordmark({ className }: { className?: string }) {
	return (
		<span className={className}>
			Finances<span className="text-gold">.</span>
		</span>
	);
}
