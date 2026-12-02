import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  AlertTriangle,
  CalendarRange,
  CheckCircle2,
  Clock,
  FileStack,
  History,
  RotateCcw,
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
  iniciativaValor,
  trimestreSlots,
} from "@/lib/juridico";
import {
  QUESTIONS_BARREIRAS,
  QUESTIONS_INOVADOR,
  QUESTIONS_METODOLOGIA,
  ROLE_USERS,
  type Project,
} from "@/lib/types";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDate = (iso: string) => format(new Date(iso), "dd/MM/yyyy", { locale: ptBR });

// Teste: distribui itens entre os 4 trimestres de forma determinística (não
// há um campo de trimestre na despesa/recurso em si — ver escopo do
// Jurídico, "Evolução por trimestre com despesas e recursos").
function splitRoundRobin<T>(items: T[], buckets: number): T[][] {
  const result: T[][] = Array.from({ length: buckets }, () => []);
  items.forEach((item, i) => result[i % buckets].push(item));
  return result;
}

// Nome da única iniciativa usada para testar a variante de "Evolução por
// trimestre" com despesas e recursos dentro de cada período, antes de
// decidir se vira o padrão para todas as iniciativas.
const INICIATIVA_TESTE_TRIMESTRE = "INTELLIPROCURE BI NA GESTÃO DE COMPRA INTERNA";

function QAList({
  questions,
  project,
}: {
  questions: { id: string; label: string }[];
  project: Project;
}) {
  return (
    <dl className="space-y-3">
      {questions.map((q) => {
        const answer = project.answers[q.id];
        return (
          <div key={q.id}>
            <dt className="text-xs text-muted-foreground">{q.label}</dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {answer?.trim() ? (
                answer
              ) : (
                <span className="text-muted-foreground">Sem resposta.</span>
              )}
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

  const testeTrimestreComFinanceiro = project.name === INICIATIVA_TESTE_TRIMESTRE;
  const despesasPorTrimestre = testeTrimestreComFinanceiro ? splitRoundRobin(despesas, 4) : [];
  const recursosPorTrimestre = testeTrimestreComFinanceiro
    ? splitRoundRobin(project.resources, 4)
    : [];

  const agrupamentosDisponiveis = agrupamentos.filter((a) => !a.preProjetoId);

  const [devolverOpen, setDevolverOpen] = useState(false);
  const [motivoDevolucao, setMotivoDevolucao] = useState("");
  const [revisaoOpen, setRevisaoOpen] = useState(false);
  const [motivoRevisao, setMotivoRevisao] = useState("");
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
  ) => (
    <div className="overflow-hidden rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Despesa</TableHead>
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
        <TableFooter>
          <TableRow>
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
    <div className="pb-10">
      <main className="mx-auto max-w-[1400px] px-6 py-8">
        <Link
          to="/juridico/iniciativas"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          Iniciativas
        </Link>

        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
              {project.name}
            </h1>
          </div>
          {agrupamento && (
            <Link
              to="/juridico/agrupamentos/$id"
              params={{ id: agrupamento.id }}
              className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <FileStack className="size-3.5" /> Agrupamento: {agrupamento.name}
            </Link>
          )}
        </div>

        {atualizacao.atualizada && (
          <div className="mb-6 flex items-center gap-2 rounded-md bg-status-adjust p-3 text-sm text-status-adjust-fg">
            <Clock className="size-4 shrink-0" />
            Esta iniciativa recebeu atualizações em {fmtDate(atualizacao.data!)}, depois de já ter
            sido agrupada —{" "}
            <a href="#historico" className="font-medium underline underline-offset-2">
              ver no histórico
            </a>
            .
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

        {/* 1. Informações básicas (30%) + 2. Evolução por trimestre (70%), lado a lado */}
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-10">
          <section className="rounded-lg border border-border bg-surface p-5 lg:col-span-3">
            <h2 className="mb-4 text-sm font-semibold text-foreground">Informações básicas</h2>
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

          {/* Evolução por trimestre — mesma solução usada nos projetos (ver
              juridico-projeto-elaboracao.tsx): a iniciativa continua sendo um
              único registro, cada entrada é uma fotografia preservada. */}
          <section className="rounded-lg border-2 border-primary/20 bg-surface p-5 lg:col-span-7">
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-foreground">
              <CalendarRange className="size-4 text-muted-foreground" /> Evolução por trimestre
            </h2>
            {testeTrimestreComFinanceiro && (
              <div className="mb-3 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                Modelo em teste — despesas e recursos dentro de cada trimestre
              </div>
            )}
            <div
              className={testeTrimestreComFinanceiro ? "space-y-3" : "grid gap-3 sm:grid-cols-2"}
            >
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
                      <p className="text-muted-foreground">Nenhum registro para este trimestre.</p>
                    )}

                    {testeTrimestreComFinanceiro && (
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
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* 3. Demais informações do preenchimento */}
        <section className="mb-8 rounded-lg border border-border bg-surface p-5">
          <h2 className="mb-4 text-sm font-semibold text-foreground">
            Demais informações do preenchimento
          </h2>
          <Accordion type="multiple" defaultValue={["inovador"]}>
            <AccordionItem value="inovador">
              <AccordionTrigger>Elemento Inovador</AccordionTrigger>
              <AccordionContent>
                <QAList questions={QUESTIONS_INOVADOR} project={project} />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="barreiras">
              <AccordionTrigger>Barreiras</AccordionTrigger>
              <AccordionContent>
                <QAList questions={QUESTIONS_BARREIRAS} project={project} />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="metodologia">
              <AccordionTrigger>Metodologia</AccordionTrigger>
              <AccordionContent>
                <QAList questions={QUESTIONS_METODOLOGIA} project={project} />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="evidencias">
              <AccordionTrigger>Documentos anexados</AccordionTrigger>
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

            <AccordionItem value="despesas">
              <AccordionTrigger>Despesas e Recursos</AccordionTrigger>
              <AccordionContent>
                {despesas.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma despesa lançada.</p>
                ) : (
                  renderDespesasTable(despesas, valorConsiderado(project))
                )}

                <div className="mt-5 border-t border-border pt-4">
                  <div className="mb-2 text-xs text-muted-foreground">Recursos</div>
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
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>

        {/* 4. Histórico */}
        <section id="historico">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
            <History className="size-4 text-muted-foreground" /> Histórico
          </h2>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum evento registrado ainda.</p>
          ) : (
            <div className="space-y-2">
              {history.map((ev) => (
                <div key={ev.id} className="rounded-lg border border-border bg-surface p-3 text-sm">
                  <div>
                    <span className="font-medium text-foreground">{ev.actor}</span>{" "}
                    <span className="text-foreground">{ev.description}</span>{" "}
                    <span className="text-muted-foreground">em {fmtDate(ev.date)}.</span>
                  </div>
                  {ev.alteracoes && ev.alteracoes.length > 0 && (
                    <div className="mt-2 space-y-2 border-t border-border pt-2">
                      {ev.alteracoes.map((alt, i) => (
                        <div key={i}>
                          <div className="mb-1 text-xs font-medium text-foreground">
                            {alt.campo}
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div className="rounded-md border border-destructive/20 bg-destructive/5 p-2">
                              <div className="mb-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                                Anterior
                              </div>
                              <div className="text-xs text-foreground line-through decoration-destructive/50">
                                {alt.valorAnterior}
                              </div>
                            </div>
                            <div className="rounded-md border border-status-ready/30 bg-status-ready/10 p-2">
                              <div className="mb-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                                Novo
                              </div>
                              <div className="text-xs text-foreground">{alt.novoValor}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Barra fixa de ações */}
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
      </main>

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

      <Dialog open={trimestreOpen} onOpenChange={setTrimestreOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {trimestreNumero}º trimestre/{trimestreAno}
            </DialogTitle>
            <DialogDescription>
              O ano e o trimestre são fixos pela posição — se a iniciativa começou depois do início
              do ano, os trimestres anteriores ficam vazios. Se já existir um registro, ele será
              atualizado e a versão anterior continua disponível no histórico.
            </DialogDescription>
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
