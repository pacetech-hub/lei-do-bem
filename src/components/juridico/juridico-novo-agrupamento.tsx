import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Sparkles, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useProjectsStore } from "@/lib/store";
import { gerarConsolidacaoAgrupamento, gerarSugestoesAgrupamento } from "@/lib/juridico";
import { JuridicoAgrupamentoForm } from "@/components/juridico/juridico-agrupamento-form";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type Step = "escolha" | "sugestoes" | "form";

// Mesmo modelo de escolha usado em "Nova iniciativa" do Relator (ver
// projetos.novo.tsx: Iniciativa nova / Duplicar iniciativa) — aqui aplicado à
// criação de um agrupamento: manualmente do zero, ou a partir de uma
// sugestão da IA ainda não revisada.
export function JuridicoNovoAgrupamento({ suggestionId }: { suggestionId?: string }) {
  const projects = useProjectsStore((s) => s.projects);
  const agrupamentos = useProjectsStore((s) => s.agrupamentos);

  const [step, setStep] = useState<Step>(suggestionId ? "form" : "escolha");
  const [chosenSuggestionId, setChosenSuggestionId] = useState<string | undefined>(suggestionId);

  const sugestoes = useMemo(
    () => gerarSugestoesAgrupamento(projects, agrupamentos),
    [projects, agrupamentos],
  );
  const sugestoesDetalhadas = useMemo(
    () =>
      sugestoes.map((s) => ({
        ...s,
        consolidacao: gerarConsolidacaoAgrupamento(s.iniciativaIds, projects),
        membros: s.iniciativaIds
          .map((id) => projects.find((p) => p.id === id))
          .filter((p): p is (typeof projects)[number] => !!p),
      })),
    [sugestoes, projects],
  );

  if (step === "form") {
    return <JuridicoAgrupamentoForm suggestionId={chosenSuggestionId} />;
  }

  if (step === "sugestoes") {
    return (
      <main className="mx-auto max-w-2xl px-6 py-8">
        <button
          type="button"
          onClick={() => setStep("escolha")}
          className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Voltar
        </button>
        <header className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Agrupamento com IA
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Selecione uma sugestão de agrupamento identificada pela IA entre as iniciativas ainda
            não agrupadas.
          </p>
        </header>

        <div className="max-h-[32rem] space-y-3 overflow-y-auto">
          {sugestoesDetalhadas.length === 0 ? (
            <p className="rounded-md border border-border p-4 text-sm text-muted-foreground">
              Nenhuma sugestão da IA disponível no momento. Todas as iniciativas recebidas já fazem
              parte de um agrupamento, ou ainda não há relações suficientes entre as iniciativas
              pendentes.
            </p>
          ) : (
            sugestoesDetalhadas.map((s) => (
              <label
                key={s.id}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-4 text-sm hover:border-primary/40 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
              >
                <input
                  type="radio"
                  name="suggestion-source"
                  className="mt-1 size-4 accent-primary"
                  checked={chosenSuggestionId === s.id}
                  onChange={() => setChosenSuggestionId(s.id)}
                />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground">{s.name}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                      <Sparkles className="size-3" /> Sugestão IA
                    </span>
                  </div>
                  <dl className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-muted-foreground">Objetivo comum</dt>
                      <dd className="text-xs text-foreground">{s.consolidacao.objetivoComum}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Relação entre as atividades</dt>
                      <dd className="text-xs text-foreground">
                        {s.consolidacao.relacaoAtividades}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">Justificativa</dt>
                      <dd className="text-xs text-foreground">{s.consolidacao.justificativa}</dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>Valor financeiro total: {brl(s.valorTotal)}</span>
                    <span>Diretorias: {s.diretorias.join(", ")}</span>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">
                      Iniciativas incluídas ({s.membros.length})
                    </div>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-foreground">
                      {s.membros.map((p) => (
                        <li key={p.id}>{p.name}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </label>
            ))
          )}
        </div>

        <div className="mt-8 flex items-center justify-between">
          <Button asChild variant="ghost" type="button">
            <Link to="/juridico/agrupamentos">Cancelar</Link>
          </Button>
          <Button type="button" disabled={!chosenSuggestionId} onClick={() => setStep("form")}>
            Usar esta sugestão
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Novo agrupamento</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Crie um agrupamento manualmente ou utilize uma sugestão da IA como ponto de partida.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            setChosenSuggestionId(undefined);
            setStep("form");
          }}
          className="flex flex-col items-start gap-2 rounded-lg border border-border bg-surface p-4 text-left transition-colors hover:border-primary/40"
        >
          <span className="grid size-9 place-items-center rounded-md bg-surface-muted text-muted-foreground">
            <Users className="size-4.5" />
          </span>
          <span className="text-sm font-semibold text-foreground">Agrupamento manual</span>
          <span className="text-xs text-muted-foreground">
            Selecione as iniciativas e preencha as informações do agrupamento do zero.
          </span>
        </button>
        <button
          type="button"
          onClick={() => setStep("sugestoes")}
          className="flex flex-col items-start gap-2 rounded-lg border border-border bg-surface p-4 text-left transition-colors hover:border-primary/40"
        >
          <span className="grid size-9 place-items-center rounded-md bg-surface-muted text-muted-foreground">
            <Sparkles className="size-4.5" />
          </span>
          <span className="text-sm font-semibold text-foreground">Agrupamento com IA</span>
          <span className="text-xs text-muted-foreground">
            Utilize uma sugestão de agrupamento já identificada pela IA como ponto de partida.
          </span>
        </button>
      </div>

      <div className="mt-8">
        <Button asChild variant="ghost" type="button">
          <Link to="/juridico/agrupamentos">Cancelar</Link>
        </Button>
      </div>
    </main>
  );
}
