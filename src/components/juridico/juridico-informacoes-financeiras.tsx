import { useMemo } from "react";
import { Link } from "@tanstack/react-router";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useProjectsStore } from "@/lib/store";
import { resumoFinanceiroTrimestral } from "@/lib/juridico";
import type { JuridicoProjeto } from "@/lib/types";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// "Nº Tri/AAAA" (ver quarterKey em lib/juridico.ts) — extrai os componentes
// numéricos só para ordenação cronológica entre projetos diferentes.
function parseTrimestre(label: string): { year: number; quarter: number } {
  const match = /^(\d+)º Tri\/(\d+)$/.exec(label);
  return match ? { quarter: Number(match[1]), year: Number(match[2]) } : { quarter: 0, year: 0 };
}

interface LinhaProjeto {
  projeto: JuridicoProjeto;
  valor: number;
}

// Página própria do menu "Ver informações financeiras" (ver escopo do
// Jurídico, item Projetos) — mesmo estilo visual da página Valores da
// Controladoria (ver controladoria-valores.tsx), mas com dados reais: lista
// de trimestres com os valores de todos os projetos já aprovados pelo
// comitê.
export function JuridicoInformacoesFinanceiras() {
  const juridicoProjetos = useProjectsStore((s) => s.juridicoProjetos);
  const projects = useProjectsStore((s) => s.projects);

  const aprovados = useMemo(
    () => juridicoProjetos.filter((p) => p.status === "aprovado"),
    [juridicoProjetos],
  );

  const porTrimestre = useMemo(() => {
    const mapa = new Map<string, LinhaProjeto[]>();
    aprovados.forEach((projeto) => {
      const financeiro = resumoFinanceiroTrimestral(projeto.iniciativaIds, projects);
      financeiro.porTrimestre.forEach((t) => {
        const linhas = mapa.get(t.trimestre) ?? [];
        linhas.push({ projeto, valor: t.valor });
        mapa.set(t.trimestre, linhas);
      });
    });
    return Array.from(mapa.entries())
      .sort(([a], [b]) => {
        const pa = parseTrimestre(a);
        const pb = parseTrimestre(b);
        return pa.year - pb.year || pa.quarter - pb.quarter;
      })
      .map(([trimestre, linhas]) => ({
        trimestre,
        linhas,
        total: linhas.reduce((s, l) => s + l.valor, 0),
      }));
  }, [aprovados, projects]);

  const totalGeral = porTrimestre.reduce((s, t) => s + t.total, 0);

  return (
    <main className="mx-auto max-w-[1200px] px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Informações financeiras</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Créditos da Lei do Bem divididos por projetos e por trimestre.
        </p>
      </div>

      {porTrimestre.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-surface-muted/40 p-6 text-center text-sm text-muted-foreground">
          Nenhum projeto aprovado com valores financeiros consolidados ainda.
        </p>
      ) : (
        <div className="space-y-8">
          {porTrimestre.map((t) => (
            <section key={t.trimestre}>
              <h3 className="mb-3 text-sm font-semibold text-foreground">{t.trimestre}</h3>
              <div className="overflow-hidden rounded-lg border border-border bg-surface">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-surface-muted hover:bg-surface-muted">
                      <TableHead>Projeto</TableHead>
                      <TableHead className="text-right">Valor financeiro</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {t.linhas.map((l) => (
                      <TableRow key={l.projeto.id}>
                        <TableCell className="py-2.5">
                          <Link
                            to="/juridico/projetos/$id"
                            params={{ id: l.projeto.id }}
                            className="text-foreground hover:text-primary hover:underline"
                          >
                            {l.projeto.name}
                          </Link>
                        </TableCell>
                        <TableCell className="py-2.5 text-right tabular-nums">
                          {brl(l.valor)}
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="bg-primary/10 hover:bg-primary/10">
                      <TableCell className="py-2.5 font-semibold">Total do trimestre</TableCell>
                      <TableCell className="py-2.5 text-right font-semibold tabular-nums">
                        {brl(t.total)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </section>
          ))}

          <div className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/50 p-4">
            <span className="text-sm font-semibold text-foreground">Total geral</span>
            <span className="text-sm font-semibold tabular-nums text-foreground">
              {brl(totalGeral)}
            </span>
          </div>
        </div>
      )}
    </main>
  );
}
