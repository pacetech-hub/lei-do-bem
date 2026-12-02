import { createFileRoute } from "@tanstack/react-router";
import { JuridicoAgrupamentosList } from "@/components/juridico/juridico-agrupamentos-list";

interface AgrupamentosSearch {
  highlight?: string;
}

export const Route = createFileRoute("/juridico/agrupamentos/")({
  validateSearch: (search: Record<string, unknown>): AgrupamentosSearch => ({
    highlight: typeof search.highlight === "string" ? search.highlight : undefined,
  }),
  head: () => ({
    meta: [{ title: "Agrupamentos — Jurídico | Lei do Bem" }],
  }),
  component: AgrupamentosPage,
});

function AgrupamentosPage() {
  const { highlight } = Route.useSearch();
  return <JuridicoAgrupamentosList highlightId={highlight} />;
}
