import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, FileStack, Users } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getFilial } from "@/components/projects-list";
import { useProjectsStore } from "@/lib/store";
import {
  diretoriasDoAgrupamento,
  gerarPreProjetoConteudo,
  iniciativaValor,
  iniciativasNaoAgrupadas,
  valorTotalIniciativas,
} from "@/lib/juridico";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type Step = "escolha" | "agrupamentos" | "iniciativas";

// Mesmo modelo de escolha usado em "Novo agrupamento" (ver
// juridico-novo-agrupamento.tsx) — aqui aplicado à criação de um
// pré-projeto: a partir de um agrupamento já consolidado, ou diretamente a
// partir de uma iniciativa avulsa (que recebe um agrupamento individual).
export function JuridicoNovoPreProjeto() {
  const navigate = useNavigate();
  const projects = useProjectsStore((s) => s.projects);
  const agrupamentos = useProjectsStore((s) => s.agrupamentos);
  const createAgrupamento = useProjectsStore((s) => s.createAgrupamento);
  const transformarAgrupamentoEmPreProjeto = useProjectsStore(
    (s) => s.transformarAgrupamentoEmPreProjeto,
  );

  const [step, setStep] = useState<Step>("escolha");

  const agrupamentosDisponiveis = useMemo(
    () =>
      agrupamentos
        .filter((a) => !a.preProjetoId)
        .map((a) => ({
          agrupamento: a,
          diretorias: diretoriasDoAgrupamento(a.iniciativaIds, projects),
          valorTotal: valorTotalIniciativas(a.iniciativaIds, projects),
        })),
    [agrupamentos, projects],
  );

  const iniciativasDisponiveis = useMemo(
    () => iniciativasNaoAgrupadas(projects, agrupamentos),
    [projects, agrupamentos],
  );

  const criarAPartirDoAgrupamento = (agrupamentoId: string) => {
    const agrupamento = agrupamentos.find((a) => a.id === agrupamentoId);
    if (!agrupamento) return;
    const ano =
      agrupamento.iniciativaIds.length > 0
        ? Math.max(
            ...agrupamento.iniciativaIds
              .map((id) => projects.find((p) => p.id === id))
              .filter((p): p is NonNullable<typeof p> => !!p)
              .map((p) => new Date(p.startDate).getFullYear()),
          )
        : new Date().getFullYear();
    const conteudo = gerarPreProjetoConteudo(agrupamento, agrupamento.iniciativaIds, projects);
    const preProjetoId = transformarAgrupamentoEmPreProjeto(agrupamentoId, {
      name: agrupamento.name,
      ano,
      ...conteudo,
    });
    toast.success("Pré-projeto criado a partir do agrupamento.");
    navigate({ to: "/juridico/pre-projetos/$id", params: { id: preProjetoId } });
  };

  const criarAPartirDaIniciativa = (iniciativaId: string) => {
    const iniciativa = projects.find((p) => p.id === iniciativaId);
    if (!iniciativa) return;
    const resumo = `Agrupamento individual criado a partir da iniciativa "${iniciativa.name}".`;
    const campos = {
      name: iniciativa.name,
      resumo,
      objetivoComum: iniciativa.answers.inov_3?.trim() || "Não informado.",
      relacaoAtividades: "Agrupamento de uma única iniciativa, sem relação com outras nesta etapa.",
      justificativa:
        "Iniciativa com escopo suficientemente consolidado para avaliação individual pelo comitê.",
    };
    const agrupamentoId = createAgrupamento({
      ...campos,
      iniciativaIds: [iniciativaId],
      aiSuggested: false,
    });
    const conteudo = gerarPreProjetoConteudo(campos, [iniciativaId], projects);
    const preProjetoId = transformarAgrupamentoEmPreProjeto(agrupamentoId, {
      name: iniciativa.name,
      ano: new Date(iniciativa.startDate).getFullYear(),
      ...conteudo,
    });
    toast.success("Pré-projeto criado a partir da iniciativa.");
    navigate({ to: "/juridico/pre-projetos/$id", params: { id: preProjetoId } });
  };

  if (step === "agrupamentos") {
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
            Pré-projeto a partir de um agrupamento
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Selecione um agrupamento consolidado para transformar em pré-projeto.
          </p>
        </header>

        <div className="max-h-[32rem] space-y-3 overflow-y-auto">
          {agrupamentosDisponiveis.length === 0 ? (
            <p className="rounded-md border border-border p-4 text-sm text-muted-foreground">
              Nenhum agrupamento disponível. Todos os agrupamentos já viraram pré-projeto, ou ainda
              não há nenhum criado.
            </p>
          ) : (
            agrupamentosDisponiveis.map(({ agrupamento, diretorias, valorTotal }) => (
              <button
                key={agrupamento.id}
                type="button"
                onClick={() => criarAPartirDoAgrupamento(agrupamento.id)}
                className="flex w-full items-start justify-between gap-3 rounded-lg border border-border p-4 text-left text-sm transition-colors hover:border-primary/40"
              >
                <div className="space-y-1">
                  <div className="font-medium text-foreground">{agrupamento.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {agrupamento.iniciativaIds.length} iniciativas · {diretorias.join(", ") || "—"}
                  </div>
                </div>
                <div className="shrink-0 text-right text-xs font-medium tabular-nums text-foreground">
                  {brl(valorTotal)}
                </div>
              </button>
            ))
          )}
        </div>
      </main>
    );
  }

  if (step === "iniciativas") {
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
            Pré-projeto a partir de uma iniciativa
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Selecione uma iniciativa avulsa — ela recebe um agrupamento individual, já transformado
            em pré-projeto.
          </p>
        </header>

        <div className="max-h-[32rem] space-y-3 overflow-y-auto">
          {iniciativasDisponiveis.length === 0 ? (
            <p className="rounded-md border border-border p-4 text-sm text-muted-foreground">
              Nenhuma iniciativa disponível para criar um pré-projeto individual.
            </p>
          ) : (
            iniciativasDisponiveis.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => criarAPartirDaIniciativa(p.id)}
                className="flex w-full items-start justify-between gap-3 rounded-lg border border-border p-4 text-left text-sm transition-colors hover:border-primary/40"
              >
                <div className="space-y-1">
                  <div className="font-medium text-foreground">{p.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {p.area} · {getFilial(p)}
                  </div>
                </div>
                <div className="shrink-0 text-right text-xs font-medium tabular-nums text-foreground">
                  {brl(iniciativaValor(p))}
                </div>
              </button>
            ))
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Novo pré-projeto</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Crie um pré-projeto a partir de um agrupamento já consolidado, ou diretamente a partir de
          uma iniciativa avulsa.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setStep("agrupamentos")}
          className="flex flex-col items-start gap-2 rounded-lg border border-border bg-surface p-4 text-left transition-colors hover:border-primary/40"
        >
          <span className="grid size-9 place-items-center rounded-md bg-surface-muted text-muted-foreground">
            <Users className="size-4.5" />
          </span>
          <span className="text-sm font-semibold text-foreground">A partir de um agrupamento</span>
          <span className="text-xs text-muted-foreground">
            Transforme um agrupamento de iniciativas já consolidado em pré-projeto.
          </span>
        </button>
        <button
          type="button"
          onClick={() => setStep("iniciativas")}
          className="flex flex-col items-start gap-2 rounded-lg border border-border bg-surface p-4 text-left transition-colors hover:border-primary/40"
        >
          <span className="grid size-9 place-items-center rounded-md bg-surface-muted text-muted-foreground">
            <FileStack className="size-4.5" />
          </span>
          <span className="text-sm font-semibold text-foreground">A partir de uma iniciativa</span>
          <span className="text-xs text-muted-foreground">
            Selecione uma iniciativa avulsa, que recebe um agrupamento individual.
          </span>
        </button>
      </div>

      <div className="mt-8">
        <Button asChild variant="ghost" type="button">
          <Link to="/juridico/pre-projetos">Cancelar</Link>
        </Button>
      </div>
    </main>
  );
}
