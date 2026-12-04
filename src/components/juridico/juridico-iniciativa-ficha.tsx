import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileStack,
  Pencil,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useProjectsStore } from "@/lib/store";
import { getFilial } from "@/components/projects-list";
import { despesaRefs, valorConsiderado } from "@/lib/controladoria";
import { gerarNotaFiscal } from "@/lib/nota-fiscal";
import { NotaFiscalDocumento } from "@/components/controladoria/nota-fiscal-view";
import {
  agrupamentoFor,
  gerarConsolidacaoAgrupamento,
  iniciativaAtualizadaAposAgrupamento,
  iniciativaStatusDashboard,
  iniciativaValor,
  trimestreSlots,
} from "@/lib/juridico";
import { IniciativaStatusBadge } from "@/components/juridico/juridico-status-badge";
import { JuridicoHistoryDrawer } from "@/components/juridico/juridico-history-drawer";
import {
  QUESTIONS_BARREIRAS,
  QUESTIONS_INOVADOR,
  QUESTIONS_METODOLOGIA,
  ROLE_USERS,
  type Project,
} from "@/lib/types";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDate = (iso: string) => format(new Date(iso), "dd/MM/yyyy", { locale: ptBR });

// Distribui despesas/recursos entre os 4 trimestres de forma determinística
// (não há um campo de trimestre na despesa/recurso em si — ver escopo do
// Jurídico, "Informações financeiras por trimestre").
function splitRoundRobin<T>(items: T[], buckets: number): T[][] {
  const result: T[][] = Array.from({ length: buckets }, () => []);
  items.forEach((item, i) => result[i % buckets].push(item));
  return result;
}

// Nome da única iniciativa usada para testar um layout alternativo da ficha
// (Detalhes ao lado de Informações básicas, Informações financeiras só com
// dados financeiros, Evolução por trimestre separada, barra de ações em 3
// botões) antes de decidir se vira o padrão para todas as iniciativas.
const INICIATIVA_TESTE_LAYOUT = "INTELLIPROCURE BI NA GESTÃO DE COMPRA INTERNA";

function QAList({
  questions,
  project,
}: {
  questions: { id: string; label: string }[];
  project: Project;
}) {
  return (
    <dl className="space-y-4">
      {questions.map((q, i) => {
        const answer = project.answers[q.id];
        return (
          <div key={q.id}>
            <dt className="text-sm font-semibold text-foreground">
              {i + 1}. {q.label}
            </dt>
            <dd className="mt-1 text-xs text-muted-foreground">
              {answer?.trim() ? <span className="text-foreground">{answer}</span> : "Sem resposta."}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function JuridicoIniciativaFicha({ project }: { project: Project }) {
  const navigate = useNavigate();
  const agrupamentos = useProjectsStore((s) => s.agrupamentos);
  const preProjetos = useProjectsStore((s) => s.preProjetos);
  const juridicoProjetos = useProjectsStore((s) => s.juridicoProjetos);
  const updateProject = useProjectsStore((s) => s.updateProject);
  const registrarTrimestreIniciativa = useProjectsStore((s) => s.registrarTrimestreIniciativa);
  const createAgrupamento = useProjectsStore((s) => s.createAgrupamento);
  const addIniciativaToAgrupamento = useProjectsStore((s) => s.addIniciativaToAgrupamento);
  const agrupamento = agrupamentoFor(agrupamentos, project.id);
  const despesas = despesaRefs(project);
  const resumo = [project.answers.inov_3, project.answers.inov_9].filter(Boolean).join(" ");
  const evidencias = project.attachments._evidencias ?? [];
  const history = [...(project.controladoriaHistory ?? [])].sort(
    (a, b) => +new Date(b.date) - +new Date(a.date),
  );
  const trimestreSlotsAtuais = trimestreSlots(
    project.trimestres ?? [],
    new Date(project.startDate).getFullYear(),
  );
  const atualizacao = iniciativaAtualizadaAposAgrupamento(project, agrupamentos);
  const statusAtual = iniciativaStatusDashboard(
    project,
    agrupamentos,
    preProjetos,
    juridicoProjetos,
  );

  const despesasPorTrimestre = splitRoundRobin(despesas, 4);
  const recursosPorTrimestre = splitRoundRobin(project.resources, 4);
  const testeLayout = project.name === INICIATIVA_TESTE_LAYOUT;

  const agrupamentosDisponiveis = agrupamentos.filter((a) => !a.preProjetoId);

  const [devolverOpen, setDevolverOpen] = useState(false);
  const [motivoDevolucao, setMotivoDevolucao] = useState("");
  const [revisaoOpen, setRevisaoOpen] = useState(false);
  const [motivoRevisao, setMotivoRevisao] = useState("");
  const [descartarOpen, setDescartarOpen] = useState(false);
  const [ajustesOpen, setAjustesOpen] = useState(false);
  const [tipoAjuste, setTipoAjuste] = useState<"financeiro" | "conteudo">("conteudo");
  const [motivoAjuste, setMotivoAjuste] = useState("");
  const [trimestreOpen, setTrimestreOpen] = useState(false);
  const [trimestreAno, setTrimestreAno] = useState(new Date(project.startDate).getFullYear());
  const [trimestreNumero, setTrimestreNumero] = useState<1 | 2 | 3 | 4>(1);
  const [trimestreResumo, setTrimestreResumo] = useState("");
  const [notaFiscalOpen, setNotaFiscalOpen] = useState(false);
  const [notaFiscalDespesaId, setNotaFiscalDespesaId] = useState<string | null>(null);
  const [aprovarOpen, setAprovarOpen] = useState(false);
  const [agrupamentoEscolha, setAgrupamentoEscolha] = useState("nenhum");
  const [novoAgrupamentoNome, setNovoAgrupamentoNome] = useState("");

  const notaFiscalAtual = notaFiscalDespesaId
    ? gerarNotaFiscal(project, notaFiscalDespesaId)
    : undefined;

  const appendHistory = (description: string) => [
    ...(project.controladoriaHistory ?? []),
    {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      actor: ROLE_USERS.juridico.name,
      description,
    },
  ];

  const handleDevolver = () => {
    if (!motivoDevolucao.trim()) {
      toast.error("Descreva o motivo da devolução.");
      return;
    }
    updateProject(project.id, {
      status: "revisao",
      controladoriaStatus: "devolvida_revisor",
      juridicoDecisao: {
        status: "ajuste_solicitado",
        data: new Date().toISOString(),
        responsavel: ROLE_USERS.juridico.name,
        motivo: motivoDevolucao.trim(),
      },
      controladoriaHistory: appendHistory(
        `devolveu a iniciativa ao Revisor solicitando ajustes: ${motivoDevolucao.trim()}`,
      ),
    });
    setDevolverOpen(false);
    setMotivoDevolucao("");
    toast.success("Iniciativa devolvida ao Revisor.");
    navigate({ to: "/juridico/iniciativas" });
  };

  const handleSolicitarRevisaoFinanceira = () => {
    if (!motivoRevisao.trim()) {
      toast.error("Descreva o motivo da solicitação.");
      return;
    }
    const data = new Date().toISOString();
    updateProject(project.id, {
      revisaoFinanceiraSolicitada: {
        data,
        responsavel: ROLE_USERS.juridico.name,
        motivo: motivoRevisao.trim(),
      },
      controladoriaHistory: appendHistory(
        `solicitou revisão do valor financeiro: ${motivoRevisao.trim()}`,
      ),
    });
    setRevisaoOpen(false);
    setMotivoRevisao("");
    toast.success("Revisão de valor financeiro solicitada.");
  };

  const handleDescartar = () => {
    updateProject(project.id, {
      juridicoDecisao: {
        status: "descartada",
        data: new Date().toISOString(),
        responsavel: ROLE_USERS.juridico.name,
      },
      controladoriaHistory: appendHistory("descartou a iniciativa"),
    });
    setDescartarOpen(false);
    toast.success("Iniciativa descartada.");
    navigate({ to: "/juridico/iniciativas" });
  };

  const handleConfirmarAjuste = () => {
    if (!motivoAjuste.trim()) {
      toast.error("Descreva o ajuste solicitado.");
      return;
    }
    const destinoDescricao = tipoAjuste === "financeiro" ? "à Controladoria" : "ao Revisor";
    updateProject(project.id, {
      ...(tipoAjuste === "financeiro"
        ? { controladoriaStatus: "aguardando_analise" as const }
        : { status: "revisao" as const, controladoriaStatus: "devolvida_revisor" as const }),
      juridicoDecisao: {
        status: "ajuste_solicitado",
        data: new Date().toISOString(),
        responsavel: ROLE_USERS.juridico.name,
        motivo: motivoAjuste.trim(),
      },
      controladoriaHistory: appendHistory(
        `solicitou ajuste de ${tipoAjuste === "financeiro" ? "financeiro" : "conteúdo"} e devolveu ${destinoDescricao}: ${motivoAjuste.trim()}`,
      ),
    });
    setAjustesOpen(false);
    setMotivoAjuste("");
    toast.success(`Iniciativa devolvida ${destinoDescricao}.`);
    navigate({ to: "/juridico/iniciativas" });
  };

  const handleAbrirTrimestre = (ano: number, trimestre: 1 | 2 | 3 | 4, resumo?: string) => {
    setTrimestreAno(ano);
    setTrimestreNumero(trimestre);
    setTrimestreResumo(resumo ?? "");
    setTrimestreOpen(true);
  };

  const handleRegistrarTrimestre = () => {
    if (!trimestreResumo.trim()) {
      toast.error("Descreva a evolução da iniciativa neste trimestre.");
      return;
    }
    registrarTrimestreIniciativa(
      project.id,
      { ano: trimestreAno, trimestre: trimestreNumero, resumo: trimestreResumo.trim() },
      ROLE_USERS.juridico.name,
    );
    setTrimestreOpen(false);
    toast.success("Registro de trimestre salvo.");
  };

  const handleAbrirNotaFiscal = (despesaId: string) => {
    setNotaFiscalDespesaId(despesaId);
    setNotaFiscalOpen(true);
  };

  const handleConfirmarAprovacao = () => {
    if (agrupamentoEscolha === "novo" && !novoAgrupamentoNome.trim()) {
      toast.error("Informe um nome para o novo agrupamento.");
      return;
    }
    updateProject(project.id, {
      juridicoDecisao: {
        status: "aprovada",
        data: new Date().toISOString(),
        responsavel: ROLE_USERS.juridico.name,
      },
      controladoriaHistory: appendHistory("aprovou a iniciativa"),
    });
    setAprovarOpen(false);

    if (agrupamentoEscolha === "novo") {
      const consolidado = gerarConsolidacaoAgrupamento([project.id], [project]);
      const id = createAgrupamento({
        name: novoAgrupamentoNome.trim(),
        resumo: consolidado.resumo,
        objetivoComum: consolidado.objetivoComum,
        relacaoAtividades: consolidado.relacaoAtividades,
        justificativa: consolidado.justificativa,
        iniciativaIds: [project.id],
        aiSuggested: false,
      });
      toast.success("Iniciativa aprovada e novo agrupamento criado.");
      navigate({ to: "/juridico/agrupamentos", search: { highlight: id } });
      return;
    }

    if (agrupamentoEscolha !== "nenhum") {
      addIniciativaToAgrupamento(agrupamentoEscolha, project.id);
      toast.success("Iniciativa aprovada e incluída no agrupamento.");
      navigate({ to: "/juridico/agrupamentos", search: { highlight: agrupamentoEscolha } });
      return;
    }

    toast.success("Iniciativa aprovada.");
  };

  const renderDespesasTable = (
    lista: ReturnType<typeof despesaRefs>,
    total: number,
    compact?: boolean,
    labelPrimeiraColuna: string = "Despesa",
    totalDestaque?: boolean,
  ) => (
    <div className="overflow-hidden rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{labelPrimeiraColuna}</TableHead>
            <TableHead>Detalhe</TableHead>
            <TableHead className="text-right">Valor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lista.map((d) => (
            <TableRow
              key={d.id}
              className={
                d.type !== "funcionario" ? "cursor-pointer hover:bg-surface-muted/40" : undefined
              }
              onClick={() => d.type !== "funcionario" && handleAbrirNotaFiscal(d.id)}
            >
              <TableCell className={compact ? "font-medium" : "font-medium"}>{d.title}</TableCell>
              <TableCell
                className={
                  compact ? "text-xs text-muted-foreground" : "text-sm text-muted-foreground"
                }
              >
                {d.detail}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {d.type === "funcionario" ? `${d.value}h` : brl(d.value)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter className={totalDestaque ? "bg-destructive/10" : undefined}>
          <TableRow
            className={totalDestaque ? "bg-destructive/10 hover:bg-destructive/10" : undefined}
          >
            <TableCell colSpan={2} className="text-right">
              Total
            </TableCell>
            <TableCell className="text-right tabular-nums">{brl(total)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );

  return (
    <div className={testeLayout ? "pb-20" : "pb-10"}>
      <main className="mx-auto max-w-[1400px] px-6 py-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
                {project.name}
              </h1>
              <IniciativaStatusBadge status={statusAtual} />
            </div>
            {agrupamento && (
              <Link
                to="/juridico/agrupamentos/$id"
                params={{ id: agrupamento.id }}
                className="mt-2 inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <FileStack className="size-3.5" /> Agrupamento: {agrupamento.name}
              </Link>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end justify-start gap-1 pt-1">
            <JuridicoHistoryDrawer
              events={history}
              title="Histórico da iniciativa"
              description="Trilha de auditoria simples: quem realizou ações na iniciativa e quando."
              triggerLabel="Ver histórico da iniciativa"
            />
          </div>
        </div>

        {atualizacao.atualizada && (
          <div className="mb-6 flex items-center gap-2 rounded-md bg-status-adjust p-3 text-sm text-status-adjust-fg">
            <Clock className="size-4 shrink-0" />
            Esta iniciativa recebeu atualizações em {fmtDate(atualizacao.data!)}, depois de já ter
            sido agrupada — consulte o histórico no topo da página.
          </div>
        )}

        {project.revisaoFinanceiraSolicitada && (
          <div className="mb-6 rounded-md bg-primary/5 p-3 text-sm text-primary">
            Revisão do valor financeiro solicitada em{" "}
            {fmtDate(project.revisaoFinanceiraSolicitada.data)} por{" "}
            {project.revisaoFinanceiraSolicitada.responsavel}:{" "}
            {project.revisaoFinanceiraSolicitada.motivo}
          </div>
        )}

        {/* 1. Informações básicas (30%) + 2. Informações financeiras ou
            Detalhes da iniciativa (70%, teste), lado a lado */}
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-10">
          <section className="rounded-lg border border-border bg-surface p-5 lg:col-span-3">
            <h2 className="mb-4 text-base font-semibold text-foreground">Informações básicas</h2>
            <dl className="grid gap-4">
              <div>
                <dt className="text-xs text-muted-foreground">Diretoria responsável</dt>
                <dd className="text-sm font-medium text-foreground">{project.area}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Responsável</dt>
                <dd className="text-sm font-medium text-foreground">{project.responsible}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Filial</dt>
                <dd className="text-sm font-medium text-foreground">{getFilial(project)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Período de execução</dt>
                <dd className="text-sm font-medium text-foreground">
                  {fmtDate(project.startDate)} a {fmtDate(project.endDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Recebida da Controladoria em</dt>
                <dd className="text-sm font-medium text-foreground">
                  {project.reviewedAt ? fmtDate(project.reviewedAt) : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Valor financeiro considerado</dt>
                <dd className="text-sm font-medium text-foreground">
                  {brl(iniciativaValor(project))}
                </dd>
              </div>
            </dl>

            <div className="mt-4 border-t border-border pt-4">
              <div className="text-xs text-muted-foreground">Objetivo da iniciativa</div>
              <p className="mt-1 text-sm text-foreground">
                {project.answers.inov_3?.trim() || "Não informado."}
              </p>
            </div>

            <div className="mt-4">
              <div className="text-xs text-muted-foreground">Resumo da iniciativa</div>
              <p className="mt-1 text-sm text-foreground">
                {resumo || "Resumo não disponível — consulte as demais informações abaixo."}
              </p>
            </div>

            <div className="mt-4">
              <div className="text-xs text-muted-foreground">Atividades de inovação realizadas</div>
              <p className="mt-1 text-sm text-foreground">
                {project.answers.met_2?.trim() || "Não informado."}
              </p>
            </div>

            <div className="mt-4">
              <div className="text-xs text-muted-foreground">Áreas e profissionais envolvidos</div>
              <p className="mt-1 text-sm text-foreground">
                {project.area}
                {project.resources.filter((r) => r.active).length > 0 &&
                  ` — ${project.resources
                    .filter((r) => r.active)
                    .map((r) => r.name)
                    .join(", ")}`}
              </p>
            </div>
          </section>

          <section
            className={
              testeLayout
                ? "rounded-lg border border-border bg-surface p-5 lg:col-span-7"
                : "rounded-lg border-2 border-primary/20 bg-surface p-5 lg:col-span-7"
            }
          >
            {testeLayout ? (
              <>
                <h2 className="mb-4 text-base font-semibold text-foreground">
                  Detalhes da iniciativa
                </h2>
                <Accordion type="multiple" defaultValue={["inovador"]}>
                  <AccordionItem value="inovador">
                    <AccordionTrigger>Elemento Tecnologicamente Novo ou Inovador</AccordionTrigger>
                    <AccordionContent>
                      <QAList questions={QUESTIONS_INOVADOR} project={project} />
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="barreiras">
                    <AccordionTrigger>Barreiras e Desafios Tecnológicos</AccordionTrigger>
                    <AccordionContent>
                      <QAList questions={QUESTIONS_BARREIRAS} project={project} />
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="metodologia">
                    <AccordionTrigger>Metodologia e Métodos Utilizados</AccordionTrigger>
                    <AccordionContent>
                      <QAList questions={QUESTIONS_METODOLOGIA} project={project} />
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="evidencias">
                    <AccordionTrigger>Evidências</AccordionTrigger>
                    <AccordionContent>
                      {evidencias.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Nenhum documento anexado.</p>
                      ) : (
                        <ul className="space-y-2">
                          {evidencias.map((a) => (
                            <li key={a.id} className="flex items-center justify-between text-sm">
                              <span className="text-foreground">{a.name}</span>
                              <span className="text-xs text-muted-foreground">
                                enviado por {a.uploadedBy} em {fmtDate(a.uploadedAt)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="recursos">
                    <AccordionTrigger>Recursos</AccordionTrigger>
                    <AccordionContent>
                      {project.resources.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Nenhum recurso cadastrado.</p>
                      ) : (
                        <ul className="space-y-1 text-sm text-foreground">
                          {project.resources.map((r) => (
                            <li key={r.id}>
                              {r.name}
                              {r.role ? ` — ${r.role}` : ""} · {r.area}
                              {!r.active && " (inativo)"}
                            </li>
                          ))}
                        </ul>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </>
            ) : (
              <>
                {/* Informações financeiras — organizadas por trimestre, mesma
                    solução usada nos projetos (ver juridico-projeto-elaboracao.tsx):
                    a iniciativa continua sendo um único registro, cada entrada é
                    uma fotografia preservada. */}
                <h2 className="mb-4 text-base font-semibold text-foreground">
                  Informações financeiras
                </h2>
                <div className="space-y-3">
                  {trimestreSlotsAtuais.map((slot, i) => {
                    const despesasDoTrimestre = despesasPorTrimestre[i] ?? [];
                    const recursosDoTrimestre = recursosPorTrimestre[i] ?? [];
                    const subtotalTrimestre = despesasDoTrimestre
                      .filter((d) => d.type !== "funcionario")
                      .reduce((s, d) => s + d.value, 0);

                    return (
                      <div
                        key={slot.trimestre}
                        className={
                          slot.registro
                            ? "rounded-md border border-border p-3 text-sm"
                            : "rounded-md border border-dashed border-border p-3 text-sm"
                        }
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span
                            className={
                              slot.registro
                                ? "font-medium text-foreground"
                                : "font-medium text-muted-foreground"
                            }
                          >
                            {slot.trimestre}º trimestre/{slot.ano}
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs"
                            onClick={() =>
                              handleAbrirTrimestre(slot.ano, slot.trimestre, slot.registro?.resumo)
                            }
                          >
                            {slot.registro ? "Atualizar" : "Registrar"}
                          </Button>
                        </div>
                        {slot.registro ? (
                          <>
                            <p className="text-foreground">{slot.registro.resumo}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Registrado por {slot.registro.createdBy} em{" "}
                              {fmtDate(slot.registro.createdAt)}
                            </p>
                          </>
                        ) : (
                          <p className="text-muted-foreground">
                            Nenhum registro para este trimestre.
                          </p>
                        )}

                        <div className="mt-3 border-t border-border pt-3">
                          <div className="mb-2 text-xs text-muted-foreground">
                            Despesas e recursos do trimestre
                          </div>
                          {despesasDoTrimestre.length === 0 ? (
                            <p className="text-xs text-muted-foreground">
                              Nenhuma despesa neste trimestre.
                            </p>
                          ) : (
                            renderDespesasTable(despesasDoTrimestre, subtotalTrimestre, true)
                          )}

                          <div className="mt-3 text-xs text-muted-foreground">Recursos</div>
                          {recursosDoTrimestre.length === 0 ? (
                            <p className="text-xs text-muted-foreground">
                              Nenhum recurso neste trimestre.
                            </p>
                          ) : (
                            <ul className="mt-1 space-y-0.5 text-xs text-foreground">
                              {recursosDoTrimestre.map((r) => (
                                <li key={r.id}>
                                  {r.name}
                                  {r.role ? ` — ${r.role}` : ""} · {r.area}
                                  {!r.active && " (inativo)"}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center justify-between rounded-md border border-border bg-surface-muted/40 p-3">
                  <span className="text-sm font-medium text-foreground">Total considerado</span>
                  <span className="text-sm font-semibold tabular-nums text-foreground">
                    {brl(valorConsiderado(project))}
                  </span>
                </div>
              </>
            )}
          </section>
        </div>

        {testeLayout && (
          /* Evolução por trimestre — mesmo formato usado em Projetos (ver
              juridico-projeto-elaboracao.tsx), sem o botão de registrar outro
              ano; concentra o texto que antes ficava junto dos dados
              financeiros. */
          <section className="mb-8 rounded-lg border border-border bg-surface p-5">
            <div className="mb-4 flex items-center gap-2">
              <h2 className="text-base font-semibold text-foreground">Evolução por trimestre</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                <Sparkles className="size-3" /> Sugestão de IA
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {trimestreSlotsAtuais.map((slot) => (
                <div
                  key={slot.trimestre}
                  className={
                    slot.registro
                      ? "rounded-md border border-border p-3 text-sm"
                      : "rounded-md border border-dashed border-border p-3 text-sm"
                  }
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span
                      className={
                        slot.registro
                          ? "font-medium text-foreground"
                          : "font-medium text-muted-foreground"
                      }
                    >
                      {slot.trimestre}º trimestre/{slot.ano}
                    </span>
                    {slot.registro ? (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7 text-muted-foreground hover:text-foreground"
                        onClick={() =>
                          handleAbrirTrimestre(slot.ano, slot.trimestre, slot.registro?.resumo)
                        }
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => handleAbrirTrimestre(slot.ano, slot.trimestre)}
                      >
                        Registrar
                      </Button>
                    )}
                  </div>
                  {slot.registro ? (
                    <>
                      <p className="text-foreground">{slot.registro.resumo}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Registrado por {slot.registro.createdBy} em{" "}
                        {fmtDate(slot.registro.createdAt)}
                      </p>
                    </>
                  ) : (
                    <p className="text-muted-foreground">Nenhum registro para este trimestre.</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {testeLayout && (
          /* Informações financeiras — teste: só dados financeiros, sem o
              texto de evolução (que foi para a seção acima) nem a lista de
              recursos humanos (já disponível em Detalhes da iniciativa). */
          <section className="mb-8 rounded-lg border border-border bg-surface p-5">
            <h2 className="mb-4 text-base font-semibold text-foreground">
              Informações financeiras
            </h2>
            <div className="space-y-3">
              {trimestreSlotsAtuais.map((slot, i) => {
                const despesasDoTrimestre = despesasPorTrimestre[i] ?? [];
                const subtotalTrimestre = despesasDoTrimestre
                  .filter((d) => d.type !== "funcionario")
                  .reduce((s, d) => s + d.value, 0);

                return (
                  <div key={slot.trimestre} className="text-sm">
                    <div className="mb-2 font-medium text-foreground">
                      {slot.trimestre}º trimestre/{slot.ano}
                    </div>
                    {despesasDoTrimestre.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        Nenhum recurso neste trimestre.
                      </p>
                    ) : (
                      renderDespesasTable(
                        despesasDoTrimestre,
                        subtotalTrimestre,
                        true,
                        "Recurso",
                        true,
                      )
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-md bg-destructive/10 p-3">
              <span className="text-sm font-medium text-foreground">Total considerado</span>
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {brl(valorConsiderado(project))}
              </span>
            </div>
          </section>
        )}

        {/* Barra fixa de ações */}
        {!testeLayout && (
          <div className="sticky bottom-0 -mx-6 mt-8 border-t border-border bg-background/95 px-6 py-4 backdrop-blur sm:mx-0 sm:rounded-lg sm:border">
            <div className="flex flex-col-reverse items-stretch justify-end gap-2 sm:flex-row sm:items-center">
              <Button variant="outline" className="gap-2" onClick={() => setRevisaoOpen(true)}>
                <AlertTriangle className="size-3.5" /> Solicitar revisão financeira
              </Button>
              <Button
                variant="outline"
                className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
                onClick={() => setDevolverOpen(true)}
              >
                <RotateCcw className="size-3.5" /> Devolver para ajustes
              </Button>
              <Button className="gap-2" onClick={() => setAprovarOpen(true)}>
                <CheckCircle2 className="size-4" /> Aprovar iniciativa
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Barra fixa de ações — teste: 3 botões, mesmo padrão usado em outros
          perfis (ver project-ficha.tsx), ocupando toda a largura da tela. */}
      {testeLayout && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-2 px-6 py-3">
            <Button
              variant="outline"
              className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
              onClick={() => setDescartarOpen(true)}
            >
              <Trash2 className="size-3.5" /> Descartar iniciativa
            </Button>
            <Button variant="outline" className="gap-2" onClick={() => setAjustesOpen(true)}>
              <AlertTriangle className="size-3.5" /> Solicitar ajustes
            </Button>
            <Button
              variant="destructive"
              className="ml-auto gap-2"
              onClick={() => setAprovarOpen(true)}
            >
              <CheckCircle2 className="size-4" /> Aprovar iniciativa
            </Button>
          </div>
        </div>
      )}

      <Dialog open={devolverOpen} onOpenChange={setDevolverOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Devolver iniciativa para ajustes</DialogTitle>
            <DialogDescription>
              A iniciativa retorna ao Revisor para ajustes, mas continua visível aqui com o status
              "Solicitado ajuste" até ser reencaminhada.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Motivo da devolução</Label>
            <Textarea
              value={motivoDevolucao}
              onChange={(e) => setMotivoDevolucao(e.target.value)}
              rows={4}
              placeholder="Descreva o que precisa ser ajustado."
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDevolverOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDevolver}>
              Devolver ao Revisor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={revisaoOpen} onOpenChange={setRevisaoOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Solicitar revisão de valor financeiro</DialogTitle>
            <DialogDescription>
              O Jurídico não edita diretamente valores já aprovados pela Controladoria — esta
              solicitação fica registrada na iniciativa até que a regra de encaminhamento seja
              definida.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Motivo da solicitação</Label>
            <Textarea
              value={motivoRevisao}
              onChange={(e) => setMotivoRevisao(e.target.value)}
              rows={4}
              placeholder="Descreva por que o valor parece excessivo e precisa de revisão."
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRevisaoOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSolicitarRevisaoFinanceira}>Solicitar revisão</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={descartarOpen} onOpenChange={setDescartarOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Descartar iniciativa?</AlertDialogTitle>
            <AlertDialogDescription>
              A iniciativa não é excluída — apenas passa a ter o status "Descartada" e some das
              pendências do Jurídico.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDescartar}>Descartar iniciativa</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={ajustesOpen} onOpenChange={setAjustesOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Solicitar ajustes</DialogTitle>
            <DialogDescription>
              Escolha se o ajuste é de valor financeiro (volta para a Controladoria) ou de conteúdo
              (volta para o Revisor) e descreva o que precisa ser corrigido.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Tipo de ajuste</Label>
              <Select
                value={tipoAjuste}
                onValueChange={(v) => setTipoAjuste(v as "financeiro" | "conteudo")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="financeiro">Financeiro</SelectItem>
                  <SelectItem value="conteudo">Revisão de conteúdo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Descreva o ajuste solicitado</Label>
              <Textarea
                value={motivoAjuste}
                onChange={(e) => setMotivoAjuste(e.target.value)}
                rows={4}
                placeholder="Descreva o que precisa ser ajustado."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAjustesOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmarAjuste}>
              {tipoAjuste === "financeiro"
                ? "Devolver para Controladoria"
                : "Devolver para Revisor"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={trimestreOpen} onOpenChange={setTrimestreOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {trimestreNumero}º trimestre/{trimestreAno}
            </DialogTitle>
            {!testeLayout && (
              <DialogDescription>
                O ano e o trimestre são fixos pela posição — se a iniciativa começou depois do
                início do ano, os trimestres anteriores ficam vazios. Se já existir um registro, ele
                será atualizado e a versão anterior continua disponível no histórico.
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="space-y-2">
            <Label>Evolução da iniciativa neste trimestre</Label>
            <Textarea
              value={trimestreResumo}
              onChange={(e) => setTrimestreResumo(e.target.value)}
              rows={5}
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setTrimestreOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleRegistrarTrimestre}>Salvar registro</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={notaFiscalOpen} onOpenChange={setNotaFiscalOpen}>
        <DialogContent className="max-h-[90vh] max-w-[1000px] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Nota fiscal{notaFiscalAtual ? ` — ${notaFiscalAtual.fornecedorNome}` : ""}
            </DialogTitle>
            <DialogDescription>
              Documento simulado, reproduzindo a apresentação do sistema de origem.
            </DialogDescription>
          </DialogHeader>
          {notaFiscalAtual && <NotaFiscalDocumento nota={notaFiscalAtual} />}
        </DialogContent>
      </Dialog>

      <Dialog open={aprovarOpen} onOpenChange={setAprovarOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aprovar iniciativa</DialogTitle>
            <DialogDescription>
              A iniciativa será marcada como aprovada. Deseja aproveitar para já encaixá-la em um
              agrupamento?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Agrupamento</Label>
              <Select
                value={agrupamentoEscolha}
                onValueChange={(v) => {
                  setAgrupamentoEscolha(v);
                  if (v === "novo" && !novoAgrupamentoNome.trim()) {
                    setNovoAgrupamentoNome(
                      gerarConsolidacaoAgrupamento([project.id], [project]).name,
                    );
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum">Não encaixar agora</SelectItem>
                  <SelectItem value="novo">Criar novo agrupamento</SelectItem>
                  {agrupamentosDisponiveis.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {agrupamentoEscolha === "novo" && (
              <div className="space-y-2">
                <Label>Nome do novo agrupamento</Label>
                <Input
                  value={novoAgrupamentoNome}
                  onChange={(e) => setNovoAgrupamentoNome(e.target.value)}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAprovarOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmarAprovacao}>Confirmar aprovação</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
