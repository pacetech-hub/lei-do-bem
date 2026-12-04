import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Pencil, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Link } from "@tanstack/react-router";
import { useProjectsStore } from "@/lib/store";
import { getFilial } from "@/components/projects-list";
import {
  diretoriasDoAgrupamento,
  gerarConsolidacaoAgrupamento,
  gerarPreProjetoConteudo,
  gerarSugestoesAgrupamento,
  iniciativaValor,
  iniciativasNaoAgrupadas,
  resumoFinanceiroTrimestral,
  valorTotalIniciativas,
} from "@/lib/juridico";
import { IniciativaCompactCard } from "@/components/juridico/iniciativa-resumo-card";
import { JuridicoHistoryDrawer } from "@/components/juridico/juridico-history-drawer";
import type { Agrupamento, Project } from "@/lib/types";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Campo "fechado" por padrão — mostra o texto corrido como leitura, só vira
// Textarea editável ao clicar no ícone de editar.
function EditableField({
  label,
  value,
  onChange,
  editing,
  onToggle,
  rows = 6,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  editing: boolean;
  onToggle: () => void;
  rows?: number;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-sm font-semibold text-foreground">{label}</Label>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-7 text-muted-foreground hover:text-foreground"
          onClick={onToggle}
        >
          {editing ? <Check className="size-3.5" /> : <Pencil className="size-3.5" />}
        </Button>
      </div>
      {editing ? (
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={rows}
          className="resize-y"
          autoFocus
        />
      ) : (
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
          {value || "Não preenchido."}
        </p>
      )}
    </div>
  );
}

interface ConsolidacaoFields {
  name: string;
  resumo: string;
  objetivoComum: string;
  relacaoAtividades: string;
  justificativa: string;
}

function computeInitial(
  agrupamento: Agrupamento | undefined,
  suggestionId: string | undefined,
  projects: Project[],
  agrupamentos: Agrupamento[],
): {
  fields: ConsolidacaoFields;
  iniciativaIds: string[];
  aiSuggested: boolean;
  resumoEditado: boolean;
} {
  if (agrupamento) {
    return {
      fields: {
        name: agrupamento.name,
        resumo: agrupamento.resumo,
        objetivoComum: agrupamento.objetivoComum,
        relacaoAtividades: agrupamento.relacaoAtividades,
        justificativa: agrupamento.justificativa,
      },
      iniciativaIds: agrupamento.iniciativaIds,
      aiSuggested: agrupamento.aiSuggested,
      resumoEditado: agrupamento.resumoEditadoManualmente ?? false,
    };
  }
  if (suggestionId) {
    const sugestao = gerarSugestoesAgrupamento(projects, agrupamentos).find(
      (s) => s.id === suggestionId,
    );
    if (sugestao) {
      const consolidacao = gerarConsolidacaoAgrupamento(sugestao.iniciativaIds, projects);
      return {
        fields: { ...consolidacao, name: sugestao.name },
        iniciativaIds: sugestao.iniciativaIds,
        aiSuggested: true,
        resumoEditado: false,
      };
    }
  }
  return {
    fields: { name: "", resumo: "", objetivoComum: "", relacaoAtividades: "", justificativa: "" },
    iniciativaIds: [],
    aiSuggested: false,
    resumoEditado: false,
  };
}

export function JuridicoAgrupamentoForm({
  agrupamentoId,
  suggestionId,
}: {
  agrupamentoId?: string;
  suggestionId?: string;
}) {
  const navigate = useNavigate();
  const projects = useProjectsStore((s) => s.projects);
  const agrupamentos = useProjectsStore((s) => s.agrupamentos);
  const createAgrupamento = useProjectsStore((s) => s.createAgrupamento);
  const updateAgrupamento = useProjectsStore((s) => s.updateAgrupamento);
  const addIniciativaToAgrupamento = useProjectsStore((s) => s.addIniciativaToAgrupamento);
  const removeIniciativaFromAgrupamento = useProjectsStore(
    (s) => s.removeIniciativaFromAgrupamento,
  );
  const transformarAgrupamentoEmPreProjeto = useProjectsStore(
    (s) => s.transformarAgrupamentoEmPreProjeto,
  );

  const agrupamentoExistente = agrupamentoId
    ? agrupamentos.find((a) => a.id === agrupamentoId)
    : undefined;

  const [initial] = useState(() =>
    computeInitial(agrupamentoExistente, suggestionId, projects, agrupamentos),
  );
  const [fields, setFields] = useState<ConsolidacaoFields>(initial.fields);
  const [iniciativaIds, setIniciativaIds] = useState<string[]>(initial.iniciativaIds);
  const [resumoEditado, setResumoEditado] = useState(initial.resumoEditado);
  const [addOpen, setAddOpen] = useState(false);
  const [editingNome, setEditingNome] = useState(false);
  const [editingField, setEditingField] = useState<keyof ConsolidacaoFields | null>(null);
  const [confirmIaOpen, setConfirmIaOpen] = useState(false);
  const [pendingIaFields, setPendingIaFields] = useState<ConsolidacaoFields | null>(null);

  const isEdicao = !!agrupamentoExistente;

  const membros = useMemo(
    () =>
      iniciativaIds.map((id) => projects.find((p) => p.id === id)).filter((p): p is Project => !!p),
    [iniciativaIds, projects],
  );
  const diretorias = useMemo(
    () => diretoriasDoAgrupamento(iniciativaIds, projects),
    [iniciativaIds, projects],
  );
  const valorTotal = useMemo(
    () => valorTotalIniciativas(iniciativaIds, projects),
    [iniciativaIds, projects],
  );
  const financeiro = useMemo(
    () => resumoFinanceiroTrimestral(iniciativaIds, projects),
    [iniciativaIds, projects],
  );
  const candidatas = useMemo(
    () =>
      iniciativasNaoAgrupadas(projects, agrupamentos).filter((p) => !iniciativaIds.includes(p.id)),
    [projects, agrupamentos, iniciativaIds],
  );

  const applyConsolidacao = (c: ConsolidacaoFields) => {
    setFields(c);
    setResumoEditado(false);
  };

  const handleGerarIa = () => {
    if (membros.length === 0) {
      toast.warning("Adicione ao menos uma iniciativa para gerar uma sugestão da IA.");
      return;
    }
    const consolidacao = gerarConsolidacaoAgrupamento(iniciativaIds, projects);
    if (resumoEditado) {
      setPendingIaFields(consolidacao);
      setConfirmIaOpen(true);
      return;
    }
    applyConsolidacao(consolidacao);
    toast.success("Consolidação da IA aplicada.");
  };

  const persist = (): string | undefined => {
    if (!fields.name.trim()) {
      toast.error("Informe um nome para o agrupamento.");
      return undefined;
    }
    if (iniciativaIds.length === 0) {
      toast.error("Inclua ao menos uma iniciativa no agrupamento.");
      return undefined;
    }
    if (isEdicao && agrupamentoExistente) {
      const original = new Set(agrupamentoExistente.iniciativaIds);
      const atual = new Set(iniciativaIds);
      original.forEach((id) => {
        if (!atual.has(id)) removeIniciativaFromAgrupamento(agrupamentoExistente.id, id);
      });
      atual.forEach((id) => {
        if (!original.has(id)) addIniciativaToAgrupamento(agrupamentoExistente.id, id);
      });
      updateAgrupamento(
        agrupamentoExistente.id,
        { ...fields, resumoEditadoManualmente: resumoEditado },
        "atualizou as informações do agrupamento",
      );
      return agrupamentoExistente.id;
    }
    return createAgrupamento({ ...fields, iniciativaIds, aiSuggested: initial.aiSuggested });
  };

  const handleSalvar = () => {
    const id = persist();
    if (!id) return;
    toast.success("Agrupamento salvo.");
    if (!isEdicao) {
      navigate({ to: "/juridico/agrupamentos/$id", params: { id } });
    }
  };

  const handleTransformar = () => {
    const id = persist();
    if (!id) return;
    const ano =
      membros.length > 0
        ? Math.max(...membros.map((p) => new Date(p.startDate).getFullYear()))
        : new Date().getFullYear();
    const conteudo = gerarPreProjetoConteudo(fields, iniciativaIds, projects);
    const preProjetoId = transformarAgrupamentoEmPreProjeto(id, {
      name: `Pré-projeto — ${fields.name}`,
      ano,
      ...conteudo,
    });
    toast.success("Agrupamento transformado em pré-projeto.");
    navigate({ to: "/juridico/pre-projetos/$id", params: { id: preProjetoId } });
  };

  return (
    <>
      <main className="mx-auto max-w-[1440px] px-6 py-8">
        <Link
          to="/juridico/agrupamentos"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Agrupamentos
        </Link>

        <div className="mb-6 rounded-xl border border-border bg-surface p-6">
          {isEdicao && agrupamentoExistente && (
            <div className="mb-3 flex justify-end">
              <JuridicoHistoryDrawer
                events={agrupamentoExistente.history}
                title="Histórico do agrupamento"
                description="Trilha de auditoria simples: quem realizou ações no agrupamento e quando."
                triggerLabel="Ver histórico do agrupamento"
              />
            </div>
          )}
          {initial.aiSuggested && (
            <span className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-primary">
              <Sparkles className="size-3.5" /> Originado de uma sugestão da IA
            </span>
          )}
          <div className="flex items-center gap-2">
            <div className="w-[90%] min-w-0">
              {editingNome ? (
                <Input
                  value={fields.name}
                  onChange={(e) => setFields((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Ex.: Automação e Robótica Industrial"
                  className="h-auto w-full text-2xl font-semibold tracking-tight sm:text-3xl"
                  autoFocus
                  onBlur={() => setEditingNome(false)}
                />
              ) : (
                <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
                  {fields.name || "Novo agrupamento"}
                </h1>
              )}
            </div>
            <div className="flex w-[10%] shrink-0 justify-end">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 text-muted-foreground hover:text-foreground"
                onClick={() => setEditingNome((v) => !v)}
              >
                {editingNome ? <Check className="size-3.5" /> : <Pencil className="size-3.5" />}
              </Button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span>
              Iniciativas:{" "}
              <span className="font-medium text-foreground">{iniciativaIds.length}</span>
            </span>
            <span>
              Valor financeiro total:{" "}
              <span className="font-medium text-foreground">{brl(valorTotal)}</span>
            </span>
            <span>
              Diretorias envolvidas:{" "}
              <span className="font-medium text-foreground">
                {diretorias.length > 0 ? diretorias.join(", ") : "—"}
              </span>
            </span>
          </div>
        </div>

        {/* 1. Iniciativas agrupadas (1/3) + 2. Informações básicas do
            agrupamento (2/3), mesma proporção e estilo usados em Pré-projeto
            (ver juridico-pre-projeto-apresentacao.tsx). */}
        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-10">
          {/* Painel lateral — iniciativas agrupadas */}
          <aside className="space-y-3 rounded-lg border border-border bg-surface p-5 lg:col-span-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Iniciativas agrupadas</h2>
              <Button
                size="sm"
                variant="outline"
                className="gap-1"
                onClick={() => setAddOpen(true)}
              >
                <Plus className="size-3.5" /> Adicionar
              </Button>
            </div>
            {membros.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                Nenhuma iniciativa incluída ainda.
              </p>
            ) : (
              <ul className="space-y-3">
                {membros.map((p) => (
                  <li key={p.id}>
                    <IniciativaCompactCard
                      project={p}
                      onRemove={() => setIniciativaIds((ids) => ids.filter((x) => x !== p.id))}
                    />
                  </li>
                ))}
              </ul>
            )}
          </aside>

          {/* Área principal — informações básicas do agrupamento */}
          <section className="space-y-5 rounded-lg border border-border bg-surface p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-foreground">
                Informações básicas do agrupamento
              </h2>
              <Button variant="outline" size="sm" className="gap-2" onClick={handleGerarIa}>
                <Sparkles className="size-3.5" /> Gerar sugestão da IA
              </Button>
            </div>

            <EditableField
              label="Resumo consolidado"
              value={fields.resumo}
              editing={editingField === "resumo"}
              onToggle={() => setEditingField((f) => (f === "resumo" ? null : "resumo"))}
              onChange={(v) => {
                setResumoEditado(true);
                setFields((f) => ({ ...f, resumo: v }));
              }}
              rows={8}
            />

            <EditableField
              label="Objetivo comum"
              value={fields.objetivoComum}
              editing={editingField === "objetivoComum"}
              onToggle={() =>
                setEditingField((f) => (f === "objetivoComum" ? null : "objetivoComum"))
              }
              onChange={(v) => setFields((f) => ({ ...f, objetivoComum: v }))}
            />

            <EditableField
              label="Relação entre as atividades de inovação"
              value={fields.relacaoAtividades}
              editing={editingField === "relacaoAtividades"}
              onToggle={() =>
                setEditingField((f) => (f === "relacaoAtividades" ? null : "relacaoAtividades"))
              }
              onChange={(v) => setFields((f) => ({ ...f, relacaoAtividades: v }))}
            />

            <EditableField
              label="Justificativa para o agrupamento"
              value={fields.justificativa}
              editing={editingField === "justificativa"}
              onToggle={() =>
                setEditingField((f) => (f === "justificativa" ? null : "justificativa"))
              }
              onChange={(v) => setFields((f) => ({ ...f, justificativa: v }))}
            />
          </section>
        </div>

        {/* Resumo financeiro — mesmo modelo e posição usados em Pré-projeto
            (ver juridico-pre-projeto-apresentacao.tsx), com a evolução por
            trimestre mostrando todos os períodos, não só 1º/2º. */}
        <section className="mb-24 rounded-lg border border-border bg-surface p-5">
          <h2 className="mb-2 text-sm font-semibold text-foreground">Resumo financeiro</h2>
          <div className="mb-4">
            <div className="text-3xl font-semibold tabular-nums text-foreground">
              {brl(financeiro.total)}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              valor financeiro total consolidado de {iniciativaIds.length}{" "}
              {iniciativaIds.length === 1 ? "iniciativa" : "iniciativas"}
            </div>
          </div>

          {financeiro.porIniciativa.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma iniciativa vinculada.</p>
          ) : (
            <Accordion type="multiple" className="w-full">
              <AccordionItem value="por-iniciativa">
                <AccordionTrigger className="text-sm font-medium">
                  Valores por iniciativa
                </AccordionTrigger>
                <AccordionContent>
                  <div className="overflow-hidden rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Iniciativa</TableHead>
                          <TableHead>Trimestre</TableHead>
                          <TableHead className="text-right">Valor financeiro</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {financeiro.porIniciativa.map((r) => (
                          <TableRow key={`${r.iniciativa.id}-${r.trimestre}`}>
                            <TableCell className="font-medium">{r.iniciativa.name}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {r.trimestre}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {brl(r.valor)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="por-trimestre">
                <AccordionTrigger className="text-sm font-medium">
                  Valores por trimestre
                </AccordionTrigger>
                <AccordionContent>
                  <div className="overflow-hidden rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Trimestre</TableHead>
                          <TableHead className="text-right">Valor financeiro</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {financeiro.porTrimestre.map((t) => (
                          <TableRow key={t.trimestre}>
                            <TableCell className="font-medium">{t.trimestre}</TableCell>
                            <TableCell className="text-right tabular-nums">
                              {brl(t.valor)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          )}
        </section>
      </main>

      {/* Barra de ações do agrupamento — modelo igual ao de Iniciativas: fixa,
          sempre visível, rolante com a página, fundo branco. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-6 py-3">
          <div className="ml-auto flex items-center gap-3">
            <Button variant="outline" onClick={handleSalvar}>
              Salvar agrupamento
            </Button>
            <Button onClick={handleTransformar} disabled={iniciativaIds.length === 0}>
              Transformar em pré-projeto
            </Button>
          </div>
        </div>
      </div>

      {/* Adicionar iniciativas */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Adicionar iniciativas</DialogTitle>
            <DialogDescription>
              Iniciativas recebidas da Controladoria que ainda não fazem parte de nenhum
              agrupamento.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {candidatas.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Nenhuma iniciativa disponível para incluir.
              </p>
            ) : (
              candidatas.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-sm"
                >
                  <div>
                    <div className="font-medium text-foreground">{p.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {p.area} · {getFilial(p)} · {brl(iniciativaValor(p))}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0 gap-1"
                    onClick={() => setIniciativaIds((ids) => [...ids, p.id])}
                  >
                    <Plus className="size-3.5" /> Adicionar
                  </Button>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmação de nova consolidação da IA sobre resumo editado manualmente */}
      <AlertDialog open={confirmIaOpen} onOpenChange={setConfirmIaOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Substituir o resumo editado manualmente?</AlertDialogTitle>
            <AlertDialogDescription>
              Você editou o resumo manualmente. A nova consolidação da IA, com base nas iniciativas
              atuais, é:{" "}
              <span className="mt-2 block text-foreground">{pendingIaFields?.resumo}</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter o resumo atual</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingIaFields) applyConsolidacao(pendingIaFields);
                toast.success("Consolidação da IA aplicada.");
              }}
            >
              Substituir pela consolidação da IA
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
