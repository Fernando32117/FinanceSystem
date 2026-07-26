import { listarEntradaValores, listarEntradas } from "@/lib/queries/entradas";
import {
	listarDespesaValores,
	listarDespesas,
	listarParcelas,
} from "@/lib/queries/despesas";
import { listarAportes, listarMetas } from "@/lib/queries/metas";
import { FluxoManager } from "@/components/finance/fluxo-manager";

export default async function FluxoPage() {
	const [
		entradas,
		entradaValores,
		despesas,
		parcelas,
		despesaValores,
		metas,
		aportes,
	] = await Promise.all([
		listarEntradas(),
		listarEntradaValores(),
		listarDespesas(),
		listarParcelas(),
		listarDespesaValores(),
		listarMetas(),
		listarAportes(),
	]);

	return (
		<FluxoManager
			entradas={entradas}
			entradaValores={entradaValores}
			despesas={despesas}
			parcelas={parcelas}
			despesaValores={despesaValores}
			metas={metas}
			aportes={aportes}
		/>
	);
}
