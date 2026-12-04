import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowLeft,
  CalendarRange,
  CheckCircle2,
  Eye,
  FileStack,
  FileText,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Upload,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useProjectsStore } from "@/lib/store";
import {
  diretoriasDoAgrupamento,
  gerarSecoesProjeto,
  trimestreSlots,
  valorTotalIniciativas,
} from "@/lib/juridico";
import { ProjetoStatusBadge } from "@/components/juridico/juridico-status-badge";
import { JuridicoHistoryDrawer } from "@/components/juridico/juridico-history-drawer";
import { IniciativaDetailSheet } from "@/components/juridico/iniciativa-detail-sheet";
import {
  ROLE_USERS,
  type JuridicoProjeto,
  type Project,
  type TrimestreRegistro,
} from "@/lib/types";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDate = (iso: string) => format(new Date(iso), "dd/MM/yyyy", { locale: ptBR });
const todayInputValue = () => new Date().toISOString().slice(0, 10);

export function JuridicoProjetoElaboracao({ projeto }: { projeto: JuridicoProjeto }) {
  const navigate = useNavigate();
  const projects = useProjectsStore((s) => s.projects);
  const preProjetos = useProjectsStore((s) => s.preProjetos);
  const agrupamentos = useProjectsStore((s) => s.agrupamentos);
  const updateProjetoSection = useProjectsStore((s) => s.updateProjetoSection);
  const registrarTrimestreProjeto = useProjectsStore((s) => s.registrarTrimestreProjeto);
  const addProjetoDocument = useProjectsStore((s) => s.addProjetoDocument);
  const removeProjetoDocument = useProjectsStore((s) => s.removeProjetoDocument);
  const finalizarProjeto = useProjectsStore((s) => s.finalizarProjeto);
  const registrarSubmissaoMcti = useProjectsStore((s) => s.registrarSubmissaoMcti);
  const reabrirProjetoParaAjustes = useProjectsStore((s) => s.reabrirProjetoParaAjustes);

  const preProjeto = preProjetos.find((p) => p.id === projeto.preProjetoId);
  const agrupamento = agrupamentos.find((a) => a.id === projeto.agrupamentoId);
  const membros = useMemo(
    () =>
      projeto.iniciativaIds
        .map((id) => projects.find((p) => p.id === id))
        .filter((p): p is Project => !!p),
    [projeto.iniciativaIds, projects],
  );
  const diretorias = diretoriasDoAgrupamento(projeto.iniciativaIds, projects);
  const valorTotal = valorTotalIniciativas(projeto.iniciativaIds, projects);

  const [detailProject, setDetailProject] = useState<Project | null>(null);
  const [sectionValues, setSectionValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(projeto.sections.map((sec) => [sec.key, sec.content])),
  );
  const [docName, setDocName] = useState("");
  const [finalizarOpen, setFinalizarOpen] = useState(false);
  const [verVersaoOpen, setVerVersaoOpen] = useState(false);
  const [submissaoOpen, setSubmissaoOpen] = useState(false);
  const [dataSubmissao, setDataSubmissao] = useState(todayInputValue());
  const [confirmoEnvio, setConfirmoEnvio] = useState(false);
  const [ajustesRealizados, setAjustesRealizados] = useState("");
  const [trimestreOpen, setTrimestreOpen] = useState(false);
  const [trimestreAno, setTrimestreAno] = useState(projeto.ano);
  const [trimestreNumero, setTrimestreNumero] = useState<1 | 2 | 3 | 4>(1);
  const [trimestreResumo, setTrimestreResumo] = useState("");

  const trimestreSlotsAtuais = useMemo(
    () => trimestreSlots(projeto.trimestres, projeto.ano),
    [projeto.trimestres, projeto.ano],
  );
  const proximaSubmissaoNumero = (projeto.submissions.length + 1) as 1 | 2;
  const podeRegistrarSubmissao =
    projeto.status === "aguardando_submissao" && projeto.submissions.length < 2;
  const podeReabrir = projeto.status === "nao_aprovado" && projeto.submissions.length < 2;

  const handleSalvarSection = (key: string, content: string) => {
    updateProjetoSection(projeto.id, key, content);
  };

  const handleMelhorarComIa = (key: string) => {
    if (!preProjeto) {
      toast.error("Pré-projeto de origem não encontrado.");
      return;
    }
    const sugestao = gerarSecoesProjeto(preProjeto, membros).find((sec) => sec.key === key);
    if (!sugestao) return;
    setSectionValues((v) => ({ ...v, [key]: sugestao.content }));
    updateProjetoSection(projeto.id, key, sugestao.content);
    toast.success("Sugestão da IA aplicada.");
  };

  const versaoFinalTexto = projeto.sections
    .map((sec) => sectionValues[sec.key] ?? sec.content)
    .filter((c) => c.trim() !== "")
    .join("\n\n");

  const handleUpload = () => {
    if (!docName.trim()) {
      toast.warning("Informe o nome do documento.");
      return;
    }
    addProjetoDocument(projeto.id, {
      id: crypto.randomUUID(),
      name: docName.trim(),
      type: docName.includes(".") ? docName.split(".").pop()! : "pdf",
      uploadedAt: new Date().toISOString(),
      uploadedBy: ROLE_USERS.juridico.name,
      size: Math.floor(Math.random() * 2000 + 200) * 1024,
    });
    setDocName("");
    toast.success("Documento anexado.");
  };

  const handleFinalizar = () => {
    finalizarProjeto(projeto.id, ROLE_USERS.juridico.name);
    setFinalizarOpen(false);
    toast.success("Projeto finalizado — aguardando submissão ao MCTI.");
  };

  const handleRegistrarSubmissao = () => {
    if (!confirmoEnvio) {
      toast.error("Confirme que o envio foi realizado externamente.");
      return;
    }
    if (proximaSubmissaoNumero === 2 && !ajustesRealizados.trim()) {
      toast.error("Descreva os ajustes realizados desde a primeira submissão.");
      return;
    }
    registrarSubmissaoMcti(
      projeto.id,
      ROLE_USERS.juridico.name,
      new Date(dataSubmissao).toISOString(),
      proximaSubmissaoNumero === 2 ? ajustesRealizados.trim() : undefined,
    );
    setSubmissaoOpen(false);
    setConfirmoEnvio(false);
    setAjustesRealizados("");
    toast.success("Submissão ao MCTI registrada.");
  };

  const handleReabrir = () => {
    reabrirProjetoParaAjustes(projeto.id);
    toast.success("Projeto reaberto para ajustes.");
  };

  const handleAbrirTrimestre = (
    ano: number,
    trimestre: 1 | 2 | 3 | 4,
    registro?: TrimestreRegistro,
  ) => {
    setTrimestreAno(ano);
    setTrimestreNumero(trimestre);
    setTrimestreResumo(registro?.resumo ?? "");
    setTrimestreOpen(true);
  };

  const handleRegistrarTrimestre = () => {
    if (!trimestreResumo.trim()) {
      toast.error("Descreva a evolução do projeto neste trimestre.");
      return;
    }
    registrarTrimestreProjeto(
      projeto.id,
      { ano: trimestreAno, trimestre: trimestreNumero, resumo: trimestreResumo.trim() },
      ROLE_USERS.juridico.name,
    );
    setTrimestreOpen(false);
    toast.success("Registro de trimestre salvo.");
  };

  return (
    <div className="pb-10">
      <main className="mx-auto max-w-[1200px] px-6 py-8">
        <Link
          to="/juridico/projetos"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Projetos
        </Link>

        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <ProjetoStatusBadge status={projeto.status} />
            <h1 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
              {projeto.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{projeto.identificacao}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {projeto.status === "em_elaboracao" && (
              <Button variant="outline" className="gap-2" onClick={() => setVerVersaoOpen(true)}>
                <FileText className="size-4" /> Ver versão final
              </Button>
            )}
            {podeRegistrarSubmissao && (
              <Button className="gap-2" onClick={() => setSubmissaoOpen(true)}>
                <Send className="size-4" /> Registrar submissão ao MCTI
              </Button>
            )}
            {podeReabrir && (
              <Button variant="outline" className="gap-2" onClick={handleReabrir}>
                <RotateCcw className="size-4" /> Reabrir projeto para ajustes
              </Button>
            )}
          </div>
        </div>

        {(projeto.status === "submetido_mcti" || projeto.status === "nao_aprovado") && (
          <div className="mb-6 rounded-md bg-primary/5 p-3 text-sm text-primary">
            Acompanhe o retorno do MCTI em{" "}
            <Link
              to="/juridico/projetos/devolutivas"
              className="font-medium underline underline-offset-2"
            >
              Devolutivas do MCTI
            </Link>
            .
          </div>
        )}

        {/* 1. Informações básicas do projeto (1/3) + 2. Conteúdo do projeto
            (2/3), mesma proporção e estilo usados em Agrupamento e
            Pré-projeto (ver juridico-agrupamento-form.tsx). */}
        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-10">
          <aside className="rounded-lg border border-border bg-surface p-5 lg:col-span-3">
            <h2 className="mb-4 text-sm font-semibold text-foreground">
              Informações básicas do projeto
            </h2>
            <dl className="grid gap-4">
              <div>
                <dt className="text-xs text-muted-foreground">Ano de referência</dt>
                <dd className="text-sm font-medium text-foreground">{projeto.ano}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Diretorias envolvidas</dt>
                <dd className="text-sm font-medium text-foreground">
                  {diretorias.join(", ") || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Valor financeiro total</dt>
                <dd className="text-sm font-medium text-foreground">{brl(valorTotal)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Data de criação</dt>
                <dd className="text-sm font-medium text-foreground">
                  {fmtDate(projeto.createdAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 space-y-2 border-t border-border pt-5">
              <Label>Objetivos</Label>
              <p className="text-sm leading-relaxed text-foreground">{projeto.objetivos}</p>
            </div>
          </aside>

          <section className="rounded-lg border border-border bg-surface p-5 lg:col-span-7">
            <h2 className="mb-3 text-sm font-semibold text-foreground">Conteúdo do projeto</h2>
            <div className="space-y-5">
              {projeto.sections.map((sec) =>
                projeto.status === "aprovado" ? (
                  <div key={sec.key} className="space-y-1.5">
                    <Label className="text-sm font-semibold text-foreground">{sec.label}</Label>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {sectionValues[sec.key]?.trim() || "Não preenchido."}
                    </p>
                  </div>
                ) : (
                  <div key={sec.key} className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label>{sec.label}</Label>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => handleMelhorarComIa(sec.key)}
                      >
                        <Sparkles className="size-3.5" /> Melhorar com IA
                      </Button>
                    </div>
                    <Textarea
                      value={sectionValues[sec.key] ?? ""}
                      onChange={(e) =>
                        setSectionValues((v) => ({ ...v, [sec.key]: e.target.value }))
                      }
                      rows={4}
                      onBlur={(e) => handleSalvarSection(sec.key, e.target.value)}
                    />
                  </div>
                ),
              )}
            </div>
          </section>
        </div>

        {/* Origem do projeto */}
        <section className="mb-6 rounded-lg border border-border bg-surface p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
            <FileStack className="size-4 text-muted-foreground" /> Origem do projeto
          </h2>
          <div className="flex flex-wrap gap-3 text-sm">
            {preProjeto && (
              <Link
                to="/juridico/pre-projetos/$id"
                params={{ id: preProjeto.id }}
                className="rounded-md border border-border px-3 py-1.5 text-muted-foreground hover:text-foreground"
              >
                Pré-projeto aprovado: {preProjeto.name}
              </Link>
            )}
            {agrupamento && (
              <Link
                to="/juridico/agrupamentos/$id"
                params={{ id: agrupamento.id }}
                className="rounded-md border border-border px-3 py-1.5 text-muted-foreground hover:text-foreground"
              >
                Agrupamento de origem: {agrupamento.name}
              </Link>
            )}
          </div>
          <ul className="mt-4 divide-y divide-border">
            {membros.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div>
                  <div className="font-medium text-foreground">{p.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {p.area} · {p.responsible}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="gap-1 text-xs"
                  onClick={() => setDetailProject(p)}
                >
                  <Eye className="size-3.5" /> Consultar fonte
                </Button>
              </li>
            ))}
          </ul>
        </section>

        {/* Evolução por trimestre — o projeto é um só registro; cada entrada
            é uma fotografia do conteúdo naquele trimestre, preservada mesmo
            depois de um trimestre mais recente ser registrado. */}
        <section className="mb-6 rounded-lg border border-border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <CalendarRange className="size-4 text-muted-foreground" /> Evolução por trimestre
            </h2>
            <Button
              size="sm"
              variant="outline"
              className="gap-2"
              onClick={() => handleAbrirTrimestre(trimestreSlotsAtuais[0].ano + 1, 1)}
            >
              <Plus className="size-3.5" /> Registrar outro ano
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {trimestreSlotsAtuais.map((slot) =>
              slot.registro ? (
                <div key={slot.trimestre} className="rounded-md border border-border p-3 text-sm">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground">
                      {slot.trimestre}º trimestre/{slot.ano}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() => handleAbrirTrimestre(slot.ano, slot.trimestre, slot.registro)}
                    >
                      Atualizar
                    </Button>
                  </div>
                  <p className="text-foreground">{slot.registro.resumo}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Registrado por {slot.registro.createdBy} em {fmtDate(slot.registro.createdAt)}
                  </p>
                </div>
              ) : (
                <div
                  key={slot.trimestre}
                  className="rounded-md border border-dashed border-border p-3 text-sm"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-medium text-muted-foreground">
                      {slot.trimestre}º trimestre/{slot.ano}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() => handleAbrirTrimestre(slot.ano, slot.trimestre)}
                    >
                      Registrar
                    </Button>
                  </div>
                  <p className="text-muted-foreground">Nenhum registro para este trimestre.</p>
                </div>
              ),
            )}
          </div>
        </section>

        {/* Documentos e evidências */}
        <section className="mb-6 rounded-lg border border-border bg-surface p-5">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Documentos e evidências</h2>
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-border p-4">
            <Input
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="Nome do documento (ex.: memorial-descritivo.pdf)"
              className="flex-1"
            />
            <Button onClick={handleUpload} className="gap-2">
              <Upload className="size-4" /> Anexar
            </Button>
          </div>
          {projeto.documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum documento anexado.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Enviado em</TableHead>
                  <TableHead>Enviado por</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {projeto.documents.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {fmtDate(d.uploadedAt)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{d.uploadedBy}</TableCell>
                    <TableCell>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8 text-muted-foreground hover:text-destructive"
                        onClick={() => removeProjetoDocument(projeto.id, d.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>

        {/* Submissões ao MCTI */}
        {projeto.submissions.length > 0 && (
          <section className="mb-6 rounded-lg border border-border bg-surface p-5">
            <h2 className="mb-3 text-sm font-semibold text-foreground">Submissões ao MCTI</h2>
            <div className="space-y-3">
              {projeto.submissions.map((s) => (
                <div key={s.numero} className="rounded-md border border-border p-3 text-sm">
                  <div className="flex items-center gap-2 font-medium text-foreground">
                    {s.numero === 2 && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] text-primary">
                        2ª submissão
                      </span>
                    )}
                    Submetido em {fmtDate(s.submittedAt)} por {s.submittedBy}
                  </div>
                  {s.ajustesRealizados && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Ajustes desde a 1ª submissão: {s.ajustesRealizados}
                    </p>
                  )}
                  {s.resultado ? (
                    <p className="mt-1 text-foreground">
                      Resultado: {s.resultado === "aprovado" ? "Aprovado" : "Não aprovado"} em{" "}
                      {s.resultadoData && fmtDate(s.resultadoData)}. {s.devolutivaResumo}
                    </p>
                  ) : (
                    <p className="mt-1 text-muted-foreground">Aguardando devolutiva do MCTI.</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Histórico */}
        <section>
          <h2 className="mb-3 text-sm font-semibold text-foreground">Histórico</h2>
          <JuridicoHistoryDrawer
            events={projeto.history}
            title="Histórico do projeto"
            description="Trilha de auditoria simples: quem realizou ações no projeto e quando."
            triggerLabel="Ver histórico do projeto"
          />
        </section>
      </main>

      <Dialog open={verVersaoOpen} onOpenChange={setVerVersaoOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Versão final do projeto</DialogTitle>
            <DialogDescription>
              Revise o conteúdo completo, em texto corrido, antes de finalizar o projeto.
            </DialogDescription>
          </DialogHeader>
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {versaoFinalTexto || "Nenhum conteúdo preenchido ainda."}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setVerVersaoOpen(false)}>
              Fechar
            </Button>
            <Button
              className="gap-2"
              onClick={() => {
                setVerVersaoOpen(false);
                setFinalizarOpen(true);
              }}
            >
              <CheckCircle2 className="size-4" /> Finalizar projeto
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={finalizarOpen} onOpenChange={setFinalizarOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Finalizar projeto?</AlertDialogTitle>
            <AlertDialogDescription>
              O conteúdo atual ficará identificado como versão finalizada e o projeto passará para
              "Aguardando submissão". Continue editando antes de finalizar, se necessário.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleFinalizar}>Finalizar projeto</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={submissaoOpen} onOpenChange={setSubmissaoOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar submissão ao MCTI</DialogTitle>
            <DialogDescription>
              A submissão é realizada externamente pelo usuário — registre aqui a confirmação do
              envio.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Data da submissão</Label>
              <Input
                type="date"
                value={dataSubmissao}
                onChange={(e) => setDataSubmissao(e.target.value)}
              />
            </div>
            {proximaSubmissaoNumero === 2 && (
              <div className="space-y-2">
                <Label>Ajustes realizados desde a primeira submissão</Label>
                <Textarea
                  value={ajustesRealizados}
                  onChange={(e) => setAjustesRealizados(e.target.value)}
                  rows={3}
                />
              </div>
            )}
            <label className="flex items-start gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                className="mt-1"
                checked={confirmoEnvio}
                onChange={(e) => setConfirmoEnvio(e.target.checked)}
              />
              Confirmo que o envio ao MCTI foi realizado externamente.
            </label>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSubmissaoOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleRegistrarSubmissao}>Registrar submissão</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={trimestreOpen} onOpenChange={setTrimestreOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar evolução do trimestre</DialogTitle>
            <DialogDescription>
              Se já existir um registro para o mesmo ano e trimestre, ele será atualizado — a versão
              anterior continua disponível no histórico.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Ano</Label>
                <Input
                  type="number"
                  value={trimestreAno}
                  onChange={(e) => setTrimestreAno(Number(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label>Trimestre</Label>
                <Select
                  value={String(trimestreNumero)}
                  onValueChange={(v) => setTrimestreNumero(Number(v) as 1 | 2 | 3 | 4)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1º trimestre</SelectItem>
                    <SelectItem value="2">2º trimestre</SelectItem>
                    <SelectItem value="3">3º trimestre</SelectItem>
                    <SelectItem value="4">4º trimestre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Evolução do projeto neste trimestre</Label>
              <Textarea
                value={trimestreResumo}
                onChange={(e) => setTrimestreResumo(e.target.value)}
                rows={5}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setTrimestreOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleRegistrarTrimestre}>Salvar registro</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <IniciativaDetailSheet
        project={detailProject}
        open={detailProject !== null}
        onOpenChange={(open) => !open && setDetailProject(null)}
      />
    </div>
  );
}
