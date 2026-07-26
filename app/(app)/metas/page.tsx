import { listarEntradaValores, listarEntradas } from "@/lib/queries/entradas";
import { listarAportes, listarMetas } from "@/lib/queries/metas";
import { MetaManager } from "@/components/finance/meta-manager";

export default async function MetasPage() {
	const [metas, aportes, entradas, entradaValores] = await Promise.all([
		listarMetas(),
		listarAportes(),
		listarEntradas(),
		listarEntradaValores(),
	]);

	return (
		<MetaManager
			metas={metas}
			aportes={aportes}
			entradas={entradas}
			entradaValores={entradaValores}
		/>
	);
}
