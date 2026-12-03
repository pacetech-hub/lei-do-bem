import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpDown, ChevronRight, Clock, ListChecks } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useProjectsStore } from "@/lib/store";
import {
  iniciativaAtualizadaAposAgrupamento,
  iniciativaStatusDashboard,
  iniciativaValor,
  iniciativasRecebidas,
  INICIATIVA_STATUS_DASHBOARD_LABEL,
  INICIATIVA_STATUS_DASHBOARD_ORDER,
  type IniciativaStatusDashboard,
} from "@/lib/juridico";
import { IniciativaStatusBadge } from "@/components/juridico/juridico-status-badge";
import { AREAS } from "@/lib/types";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type SortKey = "status" | "data" | "nome" | "valor";
// Pendente de análise já aparece em destaque no bloco "precisam da sua
// atenção" — não se repete nos filtros nem na tabela principal.
const STATUS_FILTER_OPTIONS = (
  Object.keys(INICIATIVA_STATUS_DASHBOARD_LABEL) as IniciativaStatusDashboard[]
).filter((s) => s !== "pendente_analise");
type StatusFilter = "all" | IniciativaStatusDashboard;

export function JuridicoIniciativasList() {
  const projects = useProjectsStore((s) => s.projects);
  const agrupamentos = useProjectsStore((s) => s.agrupamentos);
  const preProjetos = useProjectsStore((s) => s.preProjetos);
  const juridicoProjetos = useProjectsStore((s) => s.juridicoProjetos);
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("all");
  const [responsavelFilter, setResponsavelFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("status");

  const recebidas = useMemo(() => iniciativasRecebidas(projects), [projects]);
  const statusDashboard = useMemo(
    () =>
      new Map(
        recebidas.map((p) => [
          p.id,
          iniciativaStatusDashboard(p, agrupamentos, preProjetos, juridicoProjetos),
        ]),
      ),
    [recebidas, agrupamentos, preProjetos, juridicoProjetos],
  );
  const atualizacoes = useMemo(
    () =>
      new Map(recebidas.map((p) => [p.id, iniciativaAtualizadaAposAgrupamento(p, agrupamentos)])),
    [recebidas, agrupamentos],
  );

  const pendentesAnalise = useMemo(
    () => recebidas.filter((p) => statusDashboard.get(p.id) === "pendente_analise"),
    [recebidas, statusDashboard],
  );
  const pendentesAnaliseShown = pendentesAnalise.slice(0, 5);

  // Pendente de análise já aparece em destaque acima — a tabela principal só
  // trata do que já avançou no fluxo (ver escopo do dashboard de Iniciativas).
  const naoPendentes = useMemo(
    () => recebidas.filter((p) => statusDashboard.get(p.id) !== "pendente_analise"),
    [recebidas, statusDashboard],
  );

  const responsaveis = useMemo(
    () => Array.from(new Set(naoPendentes.map((p) => p.responsible))).sort(),
    [naoPendentes],
  );
  const years = useMemo(
    () =>
      Array.from(new Set(naoPendentes.map((p) => new Date(p.startDate).getFullYear()))).sort(
        (a, b) => b - a,
      ),
    [naoPendentes],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = naoPendentes.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.answers.inov_3 ?? "").toLowerCase().includes(q);
      const matchesArea = areaFilter === "all" || p.area === areaFilter;
      const matchesResponsavel = responsavelFilter === "all" || p.responsible === responsavelFilter;
      const matchesYear =
        yearFilter === "all" || new Date(p.startDate).getFullYear().toString() === yearFilter;
      const matchesStatus = statusFilter === "all" || statusDashboard.get(p.id) === statusFilter;
      return matchesSearch && matchesArea && matchesResponsavel && matchesYear && matchesStatus;
    });
    return list.sort((a, b) => {
      if (sortKey === "nome") return a.name.localeCompare(b.name, "pt-BR");
      if (sortKey === "valor") return iniciativaValor(b) - iniciativaValor(a);
      if (sortKey === "data") {
        return +new Date(b.reviewedAt ?? b.updatedAt) - +new Date(a.reviewedAt ?? a.updatedAt);
      }
      const ordemA = INICIATIVA_STATUS_DASHBOARD_ORDER[statusDashboard.get(a.id)!];
      const ordemB = INICIATIVA_STATUS_DASHBOARD_ORDER[statusDashboard.get(b.id)!];
      if (ordemA !== ordemB) return ordemA - ordemB;
      return +new Date(b.reviewedAt ?? b.updatedAt) - +new Date(a.reviewedAt ?? a.updatedAt);
    });
  }, [
    naoPendentes,
    search,
    areaFilter,
    responsavelFilter,
    yearFilter,
    statusFilter,
    statusDashboard,
    sortKey,
  ]);

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Iniciativas</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Iniciativas recebidas da Controladoria. Iniciativas marcadas como "Agrupada" já fazem
          parte de um agrupamento — veja e organize os agrupamentos em{" "}
          <Link to="/juridico/agrupamentos" className="text-primary hover:underline">
            Agrupamentos
          </Link>
          .
        </p>
      </div>

      {/* Iniciativas pendentes de análise do Jurídico — some sozinho quando
          não há mais nenhuma pendente (ver escopo do dashboard de Iniciativas). */}
      {pendentesAnalise.length > 0 && (
        <div className="mb-8 rounded-lg border border-primary/20 bg-primary/5 p-4">
          <div className="mb-3 flex items-center gap-2">
            <ListChecks className="size-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">
              Iniciativas que precisam da sua atenção
            </h2>
            <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold tabular-nums text-primary">
              {pendentesAnalise.length}
            </span>
          </div>
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <Table>
              <TableBody>
                {pendentesAnaliseShown.map((p) => (
                  <TableRow
                    key={p.id}
                    className="group cursor-pointer"
                    onClick={() =>
                      navigate({ to: "/juridico/iniciativas/$id", params: { id: p.id } })
                    }
                  >
                    <TableCell className="py-3 font-medium text-foreground">{p.name}</TableCell>
                    <TableCell className="py-3">
                      {statusDashboard.get(p.id) && (
                        <IniciativaStatusBadge
                          status={statusDashboard.get(p.id)!}
                          className="px-2 py-0.5 text-[11px]"
                        />
                      )}
                    </TableCell>
                    <TableCell className="py-3 text-sm text-muted-foreground">{p.area}</TableCell>
                    <TableCell className="py-3 text-sm text-muted-foreground">
                      {p.responsible}
                    </TableCell>
                    <TableCell className="py-3 text-sm text-muted-foreground">
                      <span className="line-clamp-2">{p.answers.inov_3?.trim() || "—"}</span>
                    </TableCell>
                    <TableCell className="py-3 text-right text-sm tabular-nums font-medium">
                      {brl(iniciativaValor(p))}
                    </TableCell>
                    <TableCell className="py-3 text-right">
                      <ChevronRight className="ml-auto size-4 text-muted-foreground/50 transition-colors group-hover:text-primary" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {pendentesAnalise.length > pendentesAnaliseShown.length && (
            <p className="mt-2 text-xs text-muted-foreground">
              Mostrando {pendentesAnaliseShown.length} de {pendentesAnalise.length} iniciativas. Use
              a tabela abaixo para ver as demais.
            </p>
          )}
        </div>
      )}

      {/* Lista de iniciativas */}
      <section>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome ou palavra-chave…"
            className="h-9 w-[260px]"
          />
          <Select value={areaFilter} onValueChange={setAreaFilter}>
            <SelectTrigger className="h-9 w-[200px]">
              <SelectValue placeholder="Diretoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as diretorias</SelectItem>
              {AREAS.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={responsavelFilter} onValueChange={setResponsavelFilter}>
            <SelectTrigger className="h-9 w-[200px]">
              <SelectValue placeholder="Responsável" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os responsáveis</SelectItem>
              {responsaveis.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={yearFilter} onValueChange={setYearFilter}>
            <SelectTrigger className="h-9 w-[120px]">
              <SelectValue placeholder="Ano" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os anos</SelectItem>
              {years.map((y) => (
                <SelectItem key={y} value={y.toString()}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <SelectTrigger className="h-9 w-[200px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              {STATUS_FILTER_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  {INICIATIVA_STATUS_DASHBOARD_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
            <SelectTrigger className="h-9 w-[200px] gap-2">
              <ArrowUpDown className="size-3.5 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="status">Status (prioridade de trabalho)</SelectItem>
              <SelectItem value="data">Data de recebimento</SelectItem>
              <SelectItem value="nome">Nome</SelectItem>
              <SelectItem value="valor">Valor financeiro</SelectItem>
            </SelectContent>
          </Select>
          <div className="ml-auto text-xs text-muted-foreground">
            {filtered.length} de {naoPendentes.length} iniciativas
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <Table>
            <TableHeader>
              <TableRow className="bg-surface-muted hover:bg-surface-muted">
                <TableHead className="w-[20%]">Iniciativa</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Diretoria</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead className="w-[70px]">Ano</TableHead>
                <TableHead className="w-[28%]">Resumo</TableHead>
                <TableHead className="text-right">Valor financeiro</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-sm text-muted-foreground">
                    Nenhuma iniciativa encontrada com os filtros atuais.
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((p) => (
                <TableRow
                  key={p.id}
                  className="group cursor-pointer"
                  onClick={() =>
                    navigate({ to: "/juridico/iniciativas/$id", params: { id: p.id } })
                  }
                >
                  <TableCell className="py-4 font-medium text-foreground">
                    {p.name}
                    {atualizacoes.get(p.id)?.atualizada && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-status-adjust px-2 py-0.5 text-[11px] font-medium text-status-adjust-fg">
                        <Clock className="size-3" /> Atualizada
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="py-4">
                    {statusDashboard.get(p.id) && (
                      <IniciativaStatusBadge
                        status={statusDashboard.get(p.id)!}
                        className="px-2 py-0.5 text-[11px]"
                      />
                    )}
                  </TableCell>
                  <TableCell className="py-4 text-sm text-muted-foreground">{p.area}</TableCell>
                  <TableCell className="py-4 text-sm text-muted-foreground">
                    {p.responsible}
                  </TableCell>
                  <TableCell className="py-4 text-sm tabular-nums text-muted-foreground">
                    {new Date(p.startDate).getFullYear()}
                  </TableCell>
                  <TableCell className="py-4 text-sm text-muted-foreground">
                    <span className="line-clamp-2">{p.answers.inov_3?.trim() || "—"}</span>
                  </TableCell>
                  <TableCell className="py-4 text-right text-sm tabular-nums font-medium">
                    {brl(iniciativaValor(p))}
                  </TableCell>
                  <TableCell className="py-4 text-right">
                    <ChevronRight className="ml-auto size-4 text-muted-foreground/50 transition-colors group-hover:text-primary" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </main>
  );
}
