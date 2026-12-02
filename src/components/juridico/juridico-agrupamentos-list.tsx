import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronRight, Plus, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useProjectsStore } from "@/lib/store";
import { diretoriasDoAgrupamento, valorTotalIniciativas } from "@/lib/juridico";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Menu próprio para agrupamentos (ver escopo do Jurídico — separado de
// Iniciativas para que cada tela tenha um foco: lá, as iniciativas recebidas
// e seu status de agrupamento; aqui, a organização dos agrupamentos em si).
// A criação (manual ou a partir de uma sugestão da IA) é tratada no fluxo de
// escolha de "Novo agrupamento" (ver juridico-novo-agrupamento.tsx).
export function JuridicoAgrupamentosList({ highlightId }: { highlightId?: string }) {
  const projects = useProjectsStore((s) => s.projects);
  const agrupamentos = useProjectsStore((s) => s.agrupamentos);
  const navigate = useNavigate();

  // Sinalização breve do agrupamento recém-escolhido ao aprovar uma
  // iniciativa (ver juridico-iniciativa-ficha.tsx) — some sozinha depois de
  // alguns segundos; é só um indício visual, não precisa persistir.
  const [highlighted, setHighlighted] = useState(highlightId);
  useEffect(() => {
    if (!highlightId) return;
    setHighlighted(highlightId);
    const timeout = setTimeout(() => setHighlighted(undefined), 4000);
    return () => clearTimeout(timeout);
  }, [highlightId]);

  const cards = useMemo(
    () =>
      agrupamentos.map((a) => ({
        id: a.id,
        name: a.name,
        iniciativaNomes: a.iniciativaIds
          .map((id) => projects.find((p) => p.id === id)?.name)
          .filter((n): n is string => !!n),
        iniciativaCount: a.iniciativaIds.length,
        diretorias: diretoriasDoAgrupamento(a.iniciativaIds, projects),
        valorTotal: valorTotalIniciativas(a.iniciativaIds, projects),
        aiSuggested: a.aiSuggested,
      })),
    [agrupamentos, projects],
  );

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Agrupamentos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Conjuntos de iniciativas relacionadas, organizados para avaliação conjunta e
            transformação em pré-projeto.
          </p>
        </div>
        <Button className="gap-2" onClick={() => navigate({ to: "/juridico/agrupamentos/novo" })}>
          <Plus className="size-4" /> Novo agrupamento
        </Button>
      </div>

      {cards.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-surface-muted/40 p-6 text-center text-sm text-muted-foreground">
          Nenhum agrupamento criado ainda. Use "Novo agrupamento" para organizar iniciativas
          manualmente ou a partir de uma sugestão da IA.
        </p>
      ) : (
        <div className="space-y-3">
          {cards.map((item) => (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() =>
                navigate({ to: "/juridico/agrupamentos/$id", params: { id: item.id } })
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  navigate({ to: "/juridico/agrupamentos/$id", params: { id: item.id } });
                }
              }}
              className={
                "group flex cursor-pointer items-center gap-4 rounded-lg border bg-surface p-5 transition-colors hover:border-primary/40 hover:bg-surface-muted/40" +
                (highlighted === item.id
                  ? " border-primary ring-2 ring-primary/30"
                  : " border-border")
              }
            >
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">{item.name}</h3>
                  {item.aiSuggested && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                      <Sparkles className="size-3" /> Sugestão de IA
                    </span>
                  )}
                </div>
                <p className="line-clamp-1 text-sm text-muted-foreground">
                  {item.iniciativaNomes.length > 0
                    ? item.iniciativaNomes.join(", ")
                    : "Nenhuma iniciativa incluída ainda."}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs">
                  <span className="text-muted-foreground">
                    Iniciativas relacionadas:{" "}
                    <span className="font-medium text-foreground">{item.iniciativaCount}</span>
                  </span>
                  <span className="text-muted-foreground">
                    Valor financeiro total:{" "}
                    <span className="font-medium text-foreground">{brl(item.valorTotal)}</span>
                  </span>
                  <span className="text-muted-foreground">
                    Diretorias envolvidas:{" "}
                    <span className="font-medium text-foreground">
                      {item.diretorias.join(", ") || "—"}
                    </span>
                  </span>
                </div>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-primary" />
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
