import { valorConsiderado } from "./controladoria";
import type {
  Agrupamento,
  JuridicoHistoryEvent,
  JuridicoProjeto,
  PreProjeto,
  Project,
  ProjetoSection,
  TrimestreRegistro,
} from "./types";
import { PROJETO_SECTION_LABELS } from "./types";

export type IniciativaStatusDashboard =
  | "pendente_analise"
  | "agrupada"
  | "em_pre_projeto"
  | "projeto"
  | "descartada"
  | "ajuste_solicitado"
  | "aprovada";

export const INICIATIVA_STATUS_DASHBOARD_LABEL: Record<IniciativaStatusDashboard, string> = {
  pendente_analise: "Pendente de análise",
  agrupada: "Agrupada",
  em_pre_projeto: "Em pré-projeto",
  projeto: "Projeto",
  descartada: "Descartada",
  ajuste_solicitado: "Solicitado ajuste",
  aprovada: "Aprovada",
};

// Ordem de prioridade de trabalho no dashboard de Iniciativas: o Jurídico
// trata primeiro o que está pendente de análise, depois o que já foi
// aprovado/solicitado ajuste, depois segue o fluxo agrupada → em pré-projeto
// → projeto; descartada fica por último (arquivada).
export const INICIATIVA_STATUS_DASHBOARD_ORDER: Record<IniciativaStatusDashboard, number> = {
  pendente_analise: 0,
  ajuste_solicitado: 1,
  aprovada: 2,
  agrupada: 3,
  em_pre_projeto: 4,
  projeto: 5,
  descartada: 6,
};

// Status único da iniciativa no dashboard do Jurídico — deriva da posição no
// fluxo (agrupada/em pré-projeto/projeto) sempre que possível, e só recorre
// à decisão registrada pelo Jurídico (juridicoDecisao) quando a iniciativa
// ainda não avançou no fluxo.
export function iniciativaStatusDashboard(
  project: Project,
  agrupamentos: Agrupamento[],
  preProjetos: PreProjeto[],
  juridicoProjetos: JuridicoProjeto[],
): IniciativaStatusDashboard {
  if (juridicoProjetos.some((p) => p.iniciativaIds.includes(project.id))) return "projeto";
  const agrupamento = agrupamentoFor(agrupamentos, project.id);
  if (agrupamento) {
    const temPreProjeto = preProjetos.some((pp) => pp.agrupamentoId === agrupamento.id);
    if (temPreProjeto) return "em_pre_projeto";
    return "agrupada";
  }
  if (project.juridicoDecisao?.status === "descartada") return "descartada";
  if (project.juridicoDecisao?.status === "ajuste_solicitado") return "ajuste_solicitado";
  if (project.juridicoDecisao?.status === "aprovada") return "aprovada";
  return "pendente_analise";
}

// Sempre devolve os 4 trimestres (1º a 4º) do ano de referência — o mais
// recente entre os registros existentes, ou o ano informado quando ainda não
// há nenhum — mesmo que alguns ainda não tenham registro (ver escopo do
// Jurídico, "Organização trimestral"). Usado tanto em projetos quanto em
// iniciativas.
export function trimestreSlots(
  registros: TrimestreRegistro[],
  anoPadrao: number,
): { ano: number; trimestre: 1 | 2 | 3 | 4; registro?: TrimestreRegistro }[] {
  const ano = registros.length > 0 ? Math.max(...registros.map((r) => r.ano)) : anoPadrao;
  const trimestres: (1 | 2 | 3 | 4)[] = [1, 2, 3, 4];
  return trimestres.map((trimestre) => ({
    ano,
    trimestre,
    registro: registros.find((r) => r.ano === ano && r.trimestre === trimestre),
  }));
}

// Iniciativas que já concluíram a análise da Controladoria e chegaram ao
// Jurídico — chegam continuamente, nunca separadas por trimestre/ciclo (ver
// regra importante nº 1/2 do escopo do Jurídico). Uma iniciativa devolvida
// pelo próprio Jurídico (juridicoDecisao "ajuste_solicitado") continua
// aparecendo aqui, mesmo com controladoriaStatus "devolvida_revisor" — ela só
// deve sumir se a devolução tiver partido da Controladoria.
export function iniciativasRecebidas(projects: Project[]): Project[] {
  return projects.filter(
    (p) =>
      p.controladoriaStatus === "enviada_juridico" ||
      p.juridicoDecisao?.status === "ajuste_solicitado",
  );
}

// Valor financeiro de uma iniciativa do ponto de vista do Jurídico: o mesmo
// valor considerado na composição financeira pela Controladoria (exclui
// despesas marcadas como excluídas).
export function iniciativaValor(p: Project): number {
  return valorConsiderado(p);
}

export function agrupamentoIniciativaIds(agrupamentos: Agrupamento[]): Set<string> {
  const ids = new Set<string>();
  agrupamentos.forEach((a) => a.iniciativaIds.forEach((id) => ids.add(id)));
  return ids;
}

// Iniciativas recebidas que ainda não fazem parte de nenhum agrupamento —
// base tanto do indicador quanto das sugestões de agrupamento da IA.
export function iniciativasNaoAgrupadas(
  projects: Project[],
  agrupamentos: Agrupamento[],
): Project[] {
  const agrupadas = agrupamentoIniciativaIds(agrupamentos);
  return iniciativasRecebidas(projects).filter((p) => !agrupadas.has(p.id));
}

export function agrupamentoFor(
  agrupamentos: Agrupamento[],
  iniciativaId: string,
): Agrupamento | undefined {
  return agrupamentos.find((a) => a.iniciativaIds.includes(iniciativaId));
}

// Sinaliza iniciativas que receberam alterações de conteúdo (campo a campo,
// não apenas mudança de status/etapa) depois de já terem sido agrupadas — ver
// escopo do Jurídico, "Novas informações e alterações". Só considera eventos
// com `alteracoes` registradas (edições de dado real), não os eventos
// genéricos de tramitação, para não sinalizar toda e qualquer iniciativa
// agrupada.
export function iniciativaAtualizadaAposAgrupamento(
  project: Project,
  agrupamentos: Agrupamento[],
): { atualizada: boolean; data?: string } {
  const agrupamento = agrupamentoFor(agrupamentos, project.id);
  if (!agrupamento) return { atualizada: false };

  const eventosPosteriores = (project.controladoriaHistory ?? [])
    .filter((ev) => ev.alteracoes && ev.alteracoes.length > 0)
    .filter((ev) => +new Date(ev.date) > +new Date(agrupamento.createdAt))
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));

  if (eventosPosteriores.length === 0) return { atualizada: false };
  return { atualizada: true, data: eventosPosteriores[0].date };
}

export function diretoriasDoAgrupamento(iniciativaIds: string[], projects: Project[]): string[] {
  const areas = new Set<string>();
  iniciativaIds.forEach((id) => {
    const p = projects.find((x) => x.id === id);
    if (p) areas.add(p.area);
  });
  return Array.from(areas);
}

export function valorTotalIniciativas(iniciativaIds: string[], projects: Project[]): number {
  return iniciativaIds.reduce((sum, id) => {
    const p = projects.find((x) => x.id === id);
    return p ? sum + iniciativaValor(p) : sum;
  }, 0);
}

function quarterKey(date: Date): { year: number; quarter: number; label: string } {
  const quarter = Math.floor(date.getMonth() / 3) + 1;
  const year = date.getFullYear();
  return { year, quarter, label: `${quarter}º Tri/${year}` };
}

// Resumo financeiro do pré-projeto por trimestre — cada iniciativa contribui
// com seu valor financeiro integral no trimestre em que foi avaliada pela
// Controladoria (reviewedAt), nos mesmos moldes da organização trimestral
// usada em Controladoria > Valores (ver controladoria-valores.tsx).
export function resumoFinanceiroTrimestral(
  iniciativaIds: string[],
  projects: Project[],
): {
  porIniciativa: { iniciativa: Project; trimestre: string; valor: number }[];
  porTrimestre: { trimestre: string; valor: number }[];
  total: number;
} {
  const membros = iniciativaIds
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is Project => !!p);

  const porIniciativa = membros.map((p) => ({
    iniciativa: p,
    trimestre: quarterKey(new Date(p.reviewedAt ?? p.updatedAt)).label,
    valor: iniciativaValor(p),
  }));

  const agregados = new Map<string, { year: number; quarter: number; valor: number }>();
  membros.forEach((p) => {
    const { year, quarter, label } = quarterKey(new Date(p.reviewedAt ?? p.updatedAt));
    const atual = agregados.get(label) ?? { year, quarter, valor: 0 };
    atual.valor += iniciativaValor(p);
    agregados.set(label, atual);
  });

  const porTrimestre = Array.from(agregados.entries())
    .sort((a, b) => a[1].year - b[1].year || a[1].quarter - b[1].quarter)
    .map(([trimestre, { valor }]) => ({ trimestre, valor }));

  return { porIniciativa, porTrimestre, total: porIniciativa.reduce((s, r) => s + r.valor, 0) };
}

// --- Sugestões de agrupamento pela IA --------------------------------------
// Heurística determinística (não há modelo de IA real neste protótipo): cada
// tema tem um pequeno vocabulário de palavras-chave, buscado no nome e nas
// respostas de objetivo/descrição/atividades da iniciativa. Dois ou mais
// candidatos não agrupados com o mesmo tema viram uma sugestão. Processado em
// ordem, cada iniciativa só entra na primeira sugestão em que se encaixa.
export interface AiSuggestion {
  id: string;
  name: string;
  resumo: string;
  iniciativaIds: string[];
  diretorias: string[];
  valorTotal: number;
}

interface ThemeDef {
  key: string;
  label: string;
  keywords: string[];
}

const THEMES: ThemeDef[] = [
  {
    key: "automacao",
    label: "Automação e Robótica Industrial",
    keywords: ["automação industrial", "robótica", "robô autônomo", "braço robótico"],
  },
  {
    key: "energia",
    label: "Eficiência Energética e Sustentabilidade",
    keywords: [
      "eficiência energética",
      "energia renovável",
      "redução de emissões",
      "sustentabilidade",
    ],
  },
  {
    key: "dados",
    label: "Plataformas de Dados e Inteligência Artificial",
    keywords: [
      "inteligência artificial",
      "machine learning",
      "aprendizado de máquina",
      "análise preditiva de dados",
    ],
  },
];

function textoBusca(p: Project): string {
  return [p.name, p.answers.inov_3, p.answers.inov_9, p.answers.met_2, p.answers.inov_6]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function gerarSugestoesAgrupamento(
  projects: Project[],
  agrupamentos: Agrupamento[],
): AiSuggestion[] {
  const candidatos = iniciativasNaoAgrupadas(projects, agrupamentos);
  const usados = new Set<string>();
  const sugestoes: AiSuggestion[] = [];

  THEMES.forEach((theme) => {
    const membros = candidatos.filter(
      (p) => !usados.has(p.id) && theme.keywords.some((k) => textoBusca(p).includes(k)),
    );
    if (membros.length < 2) return;
    membros.forEach((p) => usados.add(p.id));
    sugestoes.push({
      id: `ia-${theme.key}`,
      name: theme.label,
      resumo: `A IA identificou ${membros.length} iniciativas com objetivos, atividades de inovação e tecnologias relacionadas a ${theme.label.toLowerCase()}.`,
      iniciativaIds: membros.map((p) => p.id),
      diretorias: Array.from(new Set(membros.map((p) => p.area))),
      valorTotal: membros.reduce((sum, p) => sum + iniciativaValor(p), 0),
    });
  });

  return sugestoes;
}

// Consolidação (nome/resumo/objetivo/relação/justificativa) sugerida pela IA
// para um conjunto de iniciativas — usada tanto ao abrir uma sugestão quanto
// quando o usuário pede uma nova consolidação manualmente. Nunca sobrescreve
// o resumo sozinha: a tela de revisão decide se aplica o resultado.
export function gerarConsolidacaoAgrupamento(
  iniciativaIds: string[],
  projects: Project[],
): {
  name: string;
  resumo: string;
  objetivoComum: string;
  relacaoAtividades: string;
  justificativa: string;
} {
  const membros = iniciativaIds
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is Project => !!p);
  const nomes = membros.map((p) => p.name);
  const diretorias = Array.from(new Set(membros.map((p) => p.area)));
  const objetivos = membros.map((p) => p.answers.inov_3).filter(Boolean);
  const atividades = membros.map((p) => p.answers.met_2).filter(Boolean);

  return {
    name: nomes.length > 0 ? `Agrupamento — ${nomes[0]} e correlatas` : "Novo agrupamento",
    resumo:
      membros.length > 0
        ? `Agrupamento de ${membros.length} iniciativas das Diretorias ${diretorias.join(", ")}, relacionadas por objetivos e atividades de inovação em comum: ${nomes.join("; ")}. ${
            objetivos.length > 0
              ? `Em conjunto, essas iniciativas avançam em frentes como ${objetivos
                  .slice(0, 3)
                  .map((o) => o.toLowerCase())
                  .join(
                    "; ",
                  )}, o que justifica sua avaliação conjunta pelo comitê em vez do tratamento isolado de cada uma. `
              : ""
          }${
            atividades.length > 0
              ? `Do ponto de vista técnico, compartilham atividades de inovação como ${atividades
                  .slice(0, 3)
                  .map((a) => a.toLowerCase())
                  .join(
                    "; ",
                  )}, o que permite reaproveitar conhecimento, equipe e infraestrutura entre os desenvolvimentos. `
              : ""
          }O agrupamento consolida essas frentes num único desenvolvimento, com valor financeiro total de ${valorTotalIniciativas(iniciativaIds, projects).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}, mantendo a rastreabilidade de cada iniciativa de origem ao longo de todo o processo — da análise do Jurídico à submissão ao MCTI.`
        : "Selecione iniciativas para gerar um resumo consolidado.",
    objetivoComum: objetivos[0] ?? "Objetivo comum a ser definido pelo Jurídico.",
    relacaoAtividades:
      atividades.length > 0
        ? `As iniciativas compartilham atividades de inovação relacionadas: ${atividades.slice(0, 3).join(" | ")}`
        : "Relação entre as atividades de inovação a ser definida pelo Jurídico.",
    justificativa:
      membros.length > 0
        ? `A proposta de inovação consiste em consolidar, num único desenvolvimento, as tecnologias e atividades de inovação já em curso nestas iniciativas — ${atividades.length > 0 ? atividades[0].toLowerCase() : "avanços técnicos convergentes"} — permitindo uma avaliação conjunta pelo comitê e um desenvolvimento mais eficiente do que o tratamento isolado de cada iniciativa.`
        : "Justificativa a ser definida pelo Jurídico.",
  };
}

// Conteúdo inicial do pré-projeto, a partir do agrupamento consolidado e das
// respostas originais das iniciativas de origem (sempre consultáveis). O
// resumo executivo conecta problema → oportunidade → objetivo → proposta de
// inovação numa narrativa única, nos moldes do preenchimento do Relator.
export function gerarPreProjetoConteudo(
  agrupamento: Pick<
    Agrupamento,
    "resumo" | "justificativa" | "objetivoComum" | "relacaoAtividades"
  >,
  iniciativaIds: string[],
  projects: Project[],
): {
  resumoExecutivo: string;
  problema: string;
  oportunidade: string;
  objetivoPrincipal: string;
  propostaInovacao: string;
  elementoInovador: string;
  barreiras: string;
  atividadesInovacao: string;
  resultadosEsperados: string;
} {
  const membros = iniciativaIds
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is Project => !!p);
  const problemas = membros.map((p) => p.answers.inov_8).filter(Boolean);
  const descricoes = membros.map((p) => p.answers.inov_9).filter(Boolean);
  const resultados = membros.map((p) => p.answers.inov_6 || p.answers.inov_10).filter(Boolean);
  const comparativos = membros.map((p) => p.answers.inov_4).filter(Boolean);
  const dificuldades = membros.map((p) => p.answers.barr_1).filter(Boolean);
  const restricoes = membros.map((p) => p.answers.barr_5).filter(Boolean);

  const problema =
    problemas.length > 0
      ? `${problemas[0]}${descricoes[0] ? ` ${descricoes[0]}` : ""}`
      : "Problema ou oportunidade a ser detalhado pelo Jurídico.";

  const oportunidade =
    resultados.length > 0
      ? `A partir desse cenário, identificou-se a oportunidade de avançar tecnologicamente nesta frente: ${resultados[0].toLowerCase()} Essa oportunidade está alinhada às atividades de inovação já em curso nas iniciativas que compõem este agrupamento.`
      : "Oportunidade a ser detalhada pelo Jurídico a partir das iniciativas de origem.";

  const elementoInovador =
    comparativos.length > 0
      ? comparativos.join(" ")
      : "Elemento tecnologicamente inovador a ser detalhado pelo Jurídico.";

  const barreiras =
    dificuldades.length > 0 || restricoes.length > 0
      ? [dificuldades[0], restricoes[0]].filter(Boolean).join(" ")
      : "Barreiras e desafios tecnológicos a serem detalhados pelo Jurídico.";

  return {
    resumoExecutivo: agrupamento.resumo,
    problema,
    oportunidade,
    objetivoPrincipal: agrupamento.objetivoComum,
    propostaInovacao: agrupamento.justificativa,
    elementoInovador,
    barreiras,
    atividadesInovacao: agrupamento.relacaoAtividades,
    resultadosEsperados: resultados[0] ?? "Resultados esperados a serem detalhados pelo Jurídico.",
  };
}

// Seções iniciais do conteúdo do projeto, geradas a partir do pré-projeto
// aprovado — o Jurídico edita, complementa e pode incluir novas seções.
const brlSecoes = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Gera o conteúdo inicial por etapa — as mesmas etapas usadas no
// preenchimento pelos demais usuários (ver SECTIONS em types.ts), para que o
// conteúdo final do projeto fique organizado na mesma linguagem. O Jurídico
// pode editar qualquer etapa ou pedir uma nova sugestão da IA para ela (ver
// "Melhorar com IA" em juridico-projeto-elaboracao.tsx).
export function gerarSecoesProjeto(preProjeto: PreProjeto, membros: Project[]): ProjetoSection[] {
  const diretorias = Array.from(new Set(membros.map((p) => p.area)));
  const valorTotal = membros.reduce((sum, p) => sum + iniciativaValor(p), 0);
  const evidencias = membros.flatMap((p) => p.attachments._evidencias ?? []);
  const recursosAtivos = membros.flatMap((p) => p.resources.filter((r) => r.active));

  return [
    { key: "gerais", label: PROJETO_SECTION_LABELS.gerais, content: preProjeto.resumoExecutivo },
    {
      key: "inovador",
      label: PROJETO_SECTION_LABELS.inovador,
      content: [preProjeto.elementoInovador, preProjeto.propostaInovacao].filter(Boolean).join(" "),
    },
    { key: "barreiras", label: PROJETO_SECTION_LABELS.barreiras, content: preProjeto.barreiras },
    {
      key: "metodologia",
      label: PROJETO_SECTION_LABELS.metodologia,
      content: preProjeto.atividadesInovacao,
    },
    {
      key: "evidencias",
      label: PROJETO_SECTION_LABELS.evidencias,
      content:
        evidencias.length > 0
          ? `${evidencias.length} documento(s) anexado(s) pelas iniciativas de origem: ${evidencias
              .map((a) => a.name)
              .join(", ")}.`
          : "Nenhum documento anexado pelas iniciativas de origem até o momento.",
    },
    {
      key: "recursos",
      label: PROJETO_SECTION_LABELS.recursos,
      content:
        recursosAtivos.length > 0
          ? `Equipe envolvida: ${recursosAtivos
              .map((r) => `${r.name}${r.role ? ` (${r.role})` : ""}`)
              .join(", ")}.`
          : "Nenhum recurso ativo informado pelas iniciativas de origem.",
    },
    {
      key: "despesas",
      label: PROJETO_SECTION_LABELS.despesas,
      content: `Valor financeiro total consolidado de ${brlSecoes(valorTotal)}, referente a ${membros.length} ${membros.length === 1 ? "iniciativa" : "iniciativas"} das Diretorias ${diretorias.join(", ") || "não informadas"}.`,
    },
    { key: "revisao", label: PROJETO_SECTION_LABELS.revisao, content: "" },
  ];
}

// Código de identificação do projeto — sequencial por ano (ex.: LB-2026-0003).
export function gerarIdentificacaoProjeto(
  ano: number,
  existentes: { identificacao: string }[],
): string {
  const prefix = `LB-${ano}-`;
  const seq = existentes.filter((p) => p.identificacao.startsWith(prefix)).length + 1;
  return `${prefix}${String(seq).padStart(4, "0")}`;
}

export function juridicoHistoryEvent(actor: string, description: string): JuridicoHistoryEvent {
  return { id: crypto.randomUUID(), date: new Date().toISOString(), actor, description };
}
