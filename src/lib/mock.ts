import {
  AREAS,
  ALL_REQUIRED_QUESTIONS,
  QUESTIONS_INOVADOR,
  QUESTIONS_BARREIRAS,
  QUESTIONS_METODOLOGIA,
  ROLE_USERS,
  type Agrupamento,
  type Attachment,
  type Invoice,
  type JobRole,
  type JuridicoProjeto,
  type PreProjeto,
  type Project,
  type QuestionRecord,
} from "./types";
import { gerarIdentificacaoProjeto, gerarSecoesProjeto } from "./juridico";

export interface MockEmployee {
  code: string;
  name: string;
  role: string;
}

export const MOCK_EMPLOYEES: MockEmployee[] = [
  { code: "10234", name: "Rafael Almeida", role: "Engenheiro de Software Sênior" },
  { code: "10456", name: "Juliana Ferreira", role: "Pesquisadora P&D" },
  { code: "10789", name: "Marcos Silva", role: "Engenheiro Mecânico" },
  { code: "10812", name: "Patrícia Nunes", role: "Cientista de Dados" },
  { code: "10998", name: "Bruno Cardoso", role: "Engenheiro Eletrônico" },
  { code: "11045", name: "Carolina Mendes", role: "Analista de Qualidade" },
  { code: "11122", name: "Fernando Rocha", role: "Coordenador Técnico" },
];

export interface MockSupplier {
  cnpj: string;
  name: string;
}

export const MOCK_SUPPLIERS: MockSupplier[] = [
  { cnpj: "12.345.678/0001-90", name: "InovaTech Consultoria Ltda" },
  { cnpj: "98.765.432/0001-10", name: "LabX Serviços Técnicos" },
  { cnpj: "45.678.912/0001-33", name: "Componentes MicroTec S.A." },
  { cnpj: "33.221.100/0001-77", name: "Materiais Alfa Indústria" },
  { cnpj: "77.888.999/0001-22", name: "SolucionaAI Software" },
];

const today = new Date();
const daysAgo = (n: number) => new Date(today.getTime() - n * 86400000).toISOString();
const daysFromNow = (n: number) => new Date(today.getTime() + n * 86400000).toISOString();

// IDs determinísticos (não crypto.randomUUID()): este módulo é avaliado tanto
// no servidor (SSR) quanto no cliente (hidratação), e um id diferente a cada
// avaliação causa "hydration mismatch" em qualquer valor derivado do id (ex.:
// a coluna Filial do Revisor, que usa um hash de p.id) — o React descarta e
// reconstrói a árvore, o que pode fazer cliques na tabela parecerem não fazer
// nada. Um contador sequencial produz sempre a mesma sequência dos dois lados.
let idSeq = 0;
function nextId(prefix: string): string {
  idSeq += 1;
  return `${prefix}-${String(idSeq).padStart(4, "0")}`;
}

function emptyProject(over: Partial<Project>): Project {
  const base: Project = {
    id: nextId("proj"),
    name: "Projeto sem nome",
    area: "Pesquisa & Desenvolvimento",
    responsible: "Ana Souza",
    startDate: daysAgo(120),
    endDate: daysFromNow(90),
    hasPatent: false,
    natureza: "produto",
    atividade: "experimental",
    status: "rascunho",
    projectType: "independente",
    createdAt: daysAgo(120),
    updatedAt: daysAgo(2),
    answers: {},
    attachments: {},
    employees: [],
    thirdParties: [],
    materials: [],
    resources: [],
  };
  return { ...base, ...over };
}

const RELATOR_FILIAL = "Matriz — São Paulo/SP";
const RELATOR_SETOR = "Pesquisa & Desenvolvimento";

// 12 iniciativas compartilhadas entre Relator e Responsável Financeiro
// (mesma filial e Diretoria).
export const INITIAL_PROJECTS: Project[] = [
  emptyProject({
    name: "Plataforma de Manutenção Preditiva por IA",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    status: "revisao",
    sharedWithArea: true,
    everSharedWithArea: true,
    sharedFilial: "Filial Rio de Janeiro/RJ",
    sharedSetor: "Engenharia de Produto",
    sharedReviewer: "Ricardo Alves",
    sharedStatus: "pendente",
    updatedAt: daysAgo(0),
    startDate: daysAgo(90),
    endDate: daysFromNow(180),
  }),
  emptyProject({
    name: "Novo Compósito de Fibra para Estruturas Leves",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    status: "ajustes",
    updatedAt: daysAgo(3),
    startDate: daysAgo(200),
    endDate: daysFromNow(60),
    adjustmentItems: [
      {
        id: nextId("adj"),
        sectionKey: "inovador",
        fieldId: "inov_4",
        fieldLabel: "Comparativo entre a tecnologia anterior e a nova tecnologia desenvolvida.",
        comment:
          "Detalhar melhor o comparativo tecnológico, incluindo métricas objetivas de desempenho.",
      },
      {
        id: nextId("adj"),
        sectionKey: "despesas",
        fieldLabel: "Despesas",
        comment: "Faltam notas fiscais dos materiais utilizados no ano base.",
      },
    ],
    lastAdjustmentNote:
      "Elemento Tecnologicamente Novo ou Inovador — Comparativo entre a tecnologia anterior e a nova tecnologia desenvolvida.: Detalhar melhor o comparativo tecnológico, incluindo métricas objetivas de desempenho.\nDespesas — Despesas: Faltam notas fiscais dos materiais utilizados no ano base.",
  }),
  emptyProject({
    name: "Otimização de Processo de Injeção Plástica",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    status: "revisao",
    sharedWithArea: true,
    everSharedWithArea: true,
    sharedFilial: "Filial Campinas/SP",
    sharedSetor: "Automação",
    sharedReviewer: "Patrícia Gomes",
    sharedStatus: "pendente",
    updatedAt: daysAgo(5),
    endDate: daysFromNow(30),
  }),
  emptyProject({
    name: "PUR FILIAL 12",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    status: "enviado_controladoria",
    updatedAt: daysAgo(10),
    endDate: daysFromNow(15),
    // Recém-chegada à Controladoria — nenhuma despesa analisada ainda.
    employees: [
      {
        id: nextId("emp"),
        code: MOCK_EMPLOYEES[3].code,
        name: MOCK_EMPLOYEES[3].name,
        role: MOCK_EMPLOYEES[3].role,
        activity: "Treinamento do modelo de visão computacional para inspeção de solda",
        totalHours: 320,
        eligibleHours: 320,
      },
    ],
    thirdParties: [
      {
        id: nextId("tp"),
        company: MOCK_SUPPLIERS[1].name,
        cnpj: MOCK_SUPPLIERS[1].cnpj,
        invoice: "NF-000789",
        invoiceTotal: 35000,
        usedInProject: 35000,
      },
    ],
    materials: [
      {
        id: nextId("mat"),
        supplier: MOCK_SUPPLIERS[2].name,
        cnpj: MOCK_SUPPLIERS[2].cnpj,
        invoice: "NF-000790",
        grossValue: 18000,
        netValue: 18000,
        materialDescription: "Câmeras industriais de alta resolução",
        usageDescription: "Montagem da bancada de inspeção visual",
      },
    ],
  }),
  (() => {
    const empId = nextId("emp");
    const tpId = nextId("tp");
    const matId = nextId("mat");
    return emptyProject({
      name: "PUR FILIAL 18",
      filial: RELATOR_FILIAL,
      area: RELATOR_SETOR,
      status: "enviado_controladoria",
      updatedAt: daysAgo(25),
      endDate: daysAgo(5),
      // Cenário A: existe pendência em aberto — só "Devolver ao Revisor"
      // fica disponível no rodapé da ficha da Controladoria.
      employees: [
        {
          id: empId,
          code: MOCK_EMPLOYEES[1].code,
          name: MOCK_EMPLOYEES[1].name,
          role: MOCK_EMPLOYEES[1].role,
          activity: "Modelagem estatística da curva de demanda horária",
          totalHours: 260,
          eligibleHours: 260,
        },
      ],
      thirdParties: [
        {
          id: tpId,
          company: MOCK_SUPPLIERS[4].name,
          cnpj: MOCK_SUPPLIERS[4].cnpj,
          invoice: "NF-000911",
          invoiceTotal: 42000,
          usedInProject: 42000,
        },
      ],
      materials: [
        {
          id: matId,
          supplier: MOCK_SUPPLIERS[3].name,
          cnpj: MOCK_SUPPLIERS[3].cnpj,
          invoice: "NF-000912",
          grossValue: 9000,
          netValue: 9000,
          materialDescription: "Sensores de consumo energético",
          usageDescription: "Instalação para coleta de dados de treinamento do modelo",
        },
      ],
      despesaDecisions: {
        [empId]: {
          status: "validada",
          decidedAt: daysAgo(20),
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: 260,
        },
        [tpId]: {
          status: "pendencia",
          comment:
            "O valor utilizado não bate com o item da nota fiscal informado — confirmar com o Financeiro.",
          decidedAt: daysAgo(20),
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: 42000,
        },
      },
      controladoriaHistory: [
        {
          id: nextId("ch"),
          date: daysAgo(25),
          actor: "Revisor",
          description: "encaminhou a iniciativa para a Controladoria",
        },
        {
          id: nextId("ch"),
          date: daysAgo(20),
          actor: ROLE_USERS.controladoria.name,
          description: "sinalizou pendência na despesa de serviço de terceiro",
        },
      ],
    });
  })(),
  (() => {
    const empId = nextId("emp");
    const tpId = nextId("tp");
    const matId = nextId("mat");
    return emptyProject({
      name: "MÁQUINA DE CONTAR PEÇAS",
      filial: RELATOR_FILIAL,
      area: RELATOR_SETOR,
      status: "enviado_controladoria",
      updatedAt: daysAgo(60),
      endDate: daysAgo(30),
      hasPatent: true,
      patentNumber: "BR102023000123-4",
      // Cenário B: todas as despesas já têm decisão e nenhuma pendência em
      // aberto — "Enviar para Jurídico" fica disponível no rodapé.
      employees: [
        {
          id: empId,
          code: MOCK_EMPLOYEES[4].code,
          name: MOCK_EMPLOYEES[4].name,
          role: MOCK_EMPLOYEES[4].role,
          activity: "Testes de bancada do catalisador em diferentes temperaturas",
          totalHours: 410,
          eligibleHours: 410,
        },
      ],
      thirdParties: [
        {
          id: tpId,
          company: MOCK_SUPPLIERS[0].name,
          cnpj: MOCK_SUPPLIERS[0].cnpj,
          invoice: "NF-001033",
          invoiceTotal: 28000,
          usedInProject: 28000,
        },
      ],
      materials: [
        {
          id: matId,
          supplier: MOCK_SUPPLIERS[2].name,
          cnpj: MOCK_SUPPLIERS[2].cnpj,
          invoice: "NF-001034",
          grossValue: 15000,
          netValue: 15000,
          materialDescription: "Compostos metálicos para síntese catalítica",
          usageDescription: "Síntese e caracterização do catalisador",
        },
      ],
      despesaDecisions: {
        [empId]: {
          status: "validada",
          decidedAt: daysAgo(50),
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: 410,
        },
        [tpId]: {
          status: "validada",
          decidedAt: daysAgo(50),
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: 28000,
        },
        [matId]: {
          status: "excluida",
          comment: "Nota fiscal referente a outro centro de custo — retirada da composição.",
          decidedAt: daysAgo(49),
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: 15000,
        },
      },
      controladoriaHistory: [
        {
          id: nextId("ch"),
          date: daysAgo(60),
          actor: "Revisor",
          description: "encaminhou a iniciativa para a Controladoria",
        },
        {
          id: nextId("ch"),
          date: daysAgo(49),
          actor: ROLE_USERS.controladoria.name,
          description: "concluiu a análise de todas as despesas",
        },
      ],
    });
  })(),
  (() => {
    const tpId = nextId("tp");
    // Despesa de referência: dados batem exatamente com o print da nota
    // fiscal fornecido como modelo visual (ver lib/nota-fiscal.ts), para que
    // a primeira nota fiscal aberta no protótipo reproduza fielmente o
    // exemplo — inclusive as duas transações contábeis de exemplo do pedido.
    const tpReferenciaId = nextId("tp");
    return emptyProject({
      name: "WMS CONNECT LOCAL 67 GESTÃO DE AMOSTRAS E EXPORTAÇÃO INTELIGENTE",
      filial: RELATOR_FILIAL,
      area: RELATOR_SETOR,
      status: "enviado_controladoria",
      updatedAt: daysAgo(80),
      endDate: daysAgo(45),
      // Análise concluída e já encaminhada ao Jurídico — estado terminal
      // dentro da Controladoria.
      controladoriaStatus: "enviada_juridico",
      thirdParties: [
        {
          id: tpId,
          company: MOCK_SUPPLIERS[1].name,
          cnpj: MOCK_SUPPLIERS[1].cnpj,
          invoice: "NF-000654",
          invoiceTotal: 31000,
          usedInProject: 31000,
        },
        {
          id: tpReferenciaId,
          company: "Felipe Rane M Feliciano Personal",
          cnpj: "22.824.765/0001-89",
          invoice: "1",
          invoiceTotal: 4000,
          usedInProject: 4000,
        },
      ],
      despesaDecisions: {
        [tpId]: {
          status: "validada",
          decidedAt: daysAgo(70),
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: 31000,
        },
        [tpReferenciaId]: {
          status: "validada",
          decidedAt: daysAgo(70),
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: 4000,
        },
      },
      controladoriaHistory: [
        {
          id: nextId("ch"),
          date: daysAgo(80),
          actor: "Revisor",
          description: "encaminhou a iniciativa para a Controladoria",
        },
        {
          id: nextId("ch"),
          date: daysAgo(70),
          actor: ROLE_USERS.controladoria.name,
          description: "concluiu a análise de todas as despesas",
        },
        {
          id: nextId("ch"),
          date: daysAgo(69),
          actor: ROLE_USERS.controladoria.name,
          description: "encaminhou a iniciativa para o Jurídico",
        },
      ],
    });
  })(),
  emptyProject({
    name: "Automação de Linha de Envase com Robótica Colaborativa",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    status: "rascunho",
    updatedAt: daysAgo(2),
    endDate: daysFromNow(120),
  }),
  emptyProject({
    name: "Algoritmo de Roteirização Multi-Objetivo",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    status: "revisao",
    updatedAt: daysAgo(7),
    endDate: daysFromNow(45),
  }),
  emptyProject({
    name: "Revestimento Antimicrobiano para Superfícies Hospitalares",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    status: "rascunho",
    updatedAt: daysAgo(4),
    endDate: daysFromNow(150),
  }),
  (() => {
    const matId = nextId("mat");
    return emptyProject({
      name: "FASTTAG TRANSFORMANDO O PROCESSO DE ETIQUETAGEM DE NOTAS FISCAIS",
      filial: RELATOR_FILIAL,
      area: RELATOR_SETOR,
      // Devolvida pela Controladoria: volta para a fila do Revisor (mesmo
      // status "revisao" usado pelo pedido de ajuste comum), mas o histórico
      // e as decisões já registradas pela Controladoria são preservados.
      status: "revisao",
      updatedAt: daysAgo(12),
      endDate: daysFromNow(20),
      reviewedBy: "Fernanda Ramos",
      reviewedAt: daysAgo(18),
      controladoriaStatus: "devolvida_revisor",
      materials: [
        {
          id: matId,
          supplier: MOCK_SUPPLIERS[3].name,
          cnpj: MOCK_SUPPLIERS[3].cnpj,
          invoice: "NF-000788",
          grossValue: 22000,
          netValue: 22000,
          materialDescription: "Membranas de filtragem para reuso de água",
          usageDescription: "Instalação do sistema piloto de reaproveitamento hídrico",
        },
      ],
      despesaDecisions: {
        [matId]: {
          status: "pendencia",
          comment:
            "Nota fiscal anexada não corresponde ao fornecedor informado — solicitar correção.",
          decidedAt: daysAgo(14),
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: 22000,
        },
      },
      controladoriaHistory: [
        {
          id: nextId("ch"),
          date: daysAgo(18),
          actor: "Fernanda Ramos",
          description: "encaminhou a iniciativa para a Controladoria",
        },
        {
          id: nextId("ch"),
          date: daysAgo(14),
          actor: ROLE_USERS.controladoria.name,
          description: "sinalizou pendência na despesa de material",
        },
        {
          id: nextId("ch"),
          date: daysAgo(12),
          actor: ROLE_USERS.controladoria.name,
          description: "devolveu a iniciativa ao Revisor por pendências identificadas nas despesas",
        },
      ],
    });
  })(),
  emptyProject({
    name: "Sensor Óptico para Detecção de Contaminantes",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    status: "ajustes",
    updatedAt: daysAgo(6),
    endDate: daysFromNow(75),
    adjustmentItems: [
      {
        id: nextId("adj"),
        sectionKey: "barreiras",
        fieldId: "barr_7",
        fieldLabel: "Testes realizados.",
        comment:
          "Descreva os protocolos de teste utilizados e os resultados quantitativos obtidos.",
      },
    ],
    lastAdjustmentNote:
      "Barreiras e Desafios Tecnológicos — Testes realizados.: Descreva os protocolos de teste utilizados e os resultados quantitativos obtidos.",
  }),
  emptyProject({
    name: "Painel de Controle para Linha de Extrusão",
    filial: "Filial Rio de Janeiro/RJ",
    area: "Engenharia de Produto",
    responsible: "João Silva",
    status: "revisao",
    // Origem compartilhada já aceita: sharedWithArea volta a "false" (fluxo de
    // aceite concluído), mas everSharedWithArea permanece — o texto abaixo
    // continua sendo tratado como somente leitura para o Revisor, com uma
    // observação adicional já registrada como exemplo.
    sharedWithArea: false,
    everSharedWithArea: true,
    updatedAt: daysAgo(2),
    startDate: daysAgo(70),
    endDate: daysFromNow(100),
    answers: {
      inov_3:
        "O objetivo do projeto é desenvolver um painel de controle inteligente para a linha de extrusão, reduzindo o tempo de setup entre lotes de produção.",
    },
    sharedAdditionalNotes: {
      inov_3:
        "Revisor: confirmar com a Diretoria de origem se o painel também precisa se integrar ao sistema de supervisório já existente na planta de Engenharia de Produto.",
    },
  }),
];

const masterProjectId = nextId("proj");

INITIAL_PROJECTS.push(
  emptyProject({
    id: masterProjectId,
    name: "Desenvolvimento de Nova Tecnologia",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    projectType: "mestre",
    status: "revisao",
    updatedAt: daysAgo(3),
    startDate: daysAgo(150),
    endDate: daysFromNow(90),
  }),
  emptyProject({
    name: "Projeto A — Novo Sistema de Controle",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    projectType: "dependente",
    masterProjectId,
    status: "revisao",
    updatedAt: daysAgo(3),
    startDate: daysAgo(140),
    endDate: daysFromNow(80),
  }),
  emptyProject({
    name: "Projeto B — Novo Processo de Produção",
    filial: "Filial Porto Alegre/RS",
    area: "Engenharia de Produto",
    responsible: "Carlos Silva",
    projectType: "dependente",
    masterProjectId,
    status: "revisao",
    updatedAt: daysAgo(0),
    startDate: daysAgo(120),
    endDate: daysFromNow(100),
  }),
  emptyProject({
    name: "Projeto C — Nova Solução Tecnológica",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    projectType: "dependente",
    masterProjectId,
    status: "enviado_controladoria",
    updatedAt: daysAgo(8),
    startDate: daysAgo(130),
    endDate: daysFromNow(40),
  }),
);

// Projeto de teste com todos os campos preenchidos, para validar o fluxo de
// "Enviar para Revisão" (as respostas obrigatórias já atendem os 80% mínimos).
const FULL_TEST_ANSWER =
  "Resposta completa preenchida para fins de teste, cobrindo o contexto técnico, os objetivos, a metodologia empregada e os resultados esperados desta pergunta com o nível de detalhe exigido pela Lei do Bem.";

function fullAnswers(): Record<string, string> {
  const map: Record<string, string> = {};
  ALL_REQUIRED_QUESTIONS.forEach((id) => {
    map[id] = FULL_TEST_ANSWER;
  });
  return map;
}

// Textos variados para simular respostas "aleatórias" em iniciativas que já
// deveriam estar com a ficha completa (Enviado para Controladoria). Não usa
// Math.random(): este módulo roda tanto no servidor quanto no cliente, e um
// valor diferente a cada avaliação causaria "hydration mismatch" — o seed
// escolhe determinísticamente dentro do pool.
const RANDOM_ANSWER_POOL = [
  "A iniciativa consolida um conjunto de estudos técnicos conduzidos internamente, com testes de bancada que validaram as hipóteses iniciais e orientaram os ajustes de escopo ao longo do desenvolvimento.",
  "O time avaliou soluções disponíveis no mercado antes de decidir pelo desenvolvimento próprio, já que nenhuma alternativa atendia às restrições operacionais e de integração exigidas pela planta.",
  "Foram realizados ciclos iterativos de prototipagem, com medições comparativas entre a abordagem anterior e a nova solução, documentando ganhos de desempenho e pontos de atenção remanescentes.",
  "A equipe multidisciplinar reuniu competências de engenharia, dados e operação para mapear os requisitos técnicos, priorizando entregas que reduzissem risco tecnológico nas etapas seguintes.",
  "O desenvolvimento exigiu adaptação de processos já existentes, com testes de integração em ambiente controlado antes da validação em escala real junto às Diretorias envolvidas.",
  "Os resultados obtidos até o momento indicam ganhos consistentes frente à linha de base, ainda que alguns parâmetros continuem sendo monitorados para garantir estabilidade em produção.",
  "A metodologia adotada seguiu ciclos curtos de experimentação, com revisões periódicas de escopo e registro sistemático das decisões técnicas tomadas em cada etapa.",
  "Entre as principais dificuldades enfrentadas está a escassez de referências técnicas específicas para o contexto da empresa, o que exigiu validação experimental própria.",
  "O conhecimento gerado ao longo do projeto já vem sendo incorporado a outras iniciativas da Diretoria, servindo como base técnica para desdobramentos futuros.",
  "A avaliação de riscos identificou pontos críticos relacionados à integração com sistemas legados, mitigados por meio de testes incrementais e planos de contingência.",
];

function randomAnswers(seed: number): Record<string, string> {
  const map: Record<string, string> = {};
  ALL_REQUIRED_QUESTIONS.forEach((id, idx) => {
    map[id] = RANDOM_ANSWER_POOL[(seed + idx) % RANDOM_ANSWER_POOL.length];
  });
  return map;
}

// --- Notas fiscais compartilhadas entre projetos (Despesas) ---------------
// Registradas uma vez (leitura da chave de acesso ou busca por CNPJ) e
// reutilizáveis por qualquer iniciativa do Responsável Financeiro. O quanto
// já foi consumido de cada item nunca é armazenado aqui — é sempre somado a
// partir dos lançamentos das próprias iniciativas (ver src/lib/invoices.ts).
const invInovaTechId = nextId("inv");
const invInovaTechItemConsultoriaId = nextId("item");
const invInovaTechItemAutomacaoId = nextId("item");
const invAlfaId = nextId("inv");
const invAlfaItemId = nextId("item");

export const INITIAL_INVOICES: Invoice[] = [
  {
    id: invInovaTechId,
    cnpj: MOCK_SUPPLIERS[0].cnpj,
    companyName: MOCK_SUPPLIERS[0].name,
    invoiceNumber: "NF-000123",
    accessKey: "35240613456789000123550010000001231987654321",
    issueDate: daysAgo(62),
    items: [
      {
        id: invInovaTechItemConsultoriaId,
        description: "Consultoria técnica em IA aplicada",
        totalValue: 80000,
      },
      {
        id: invInovaTechItemAutomacaoId,
        description: "Consultoria em automação de testes",
        totalValue: 20000,
      },
    ],
    createdAt: daysAgo(60),
  },
  {
    id: invAlfaId,
    cnpj: MOCK_SUPPLIERS[3].cnpj,
    companyName: MOCK_SUPPLIERS[3].name,
    invoiceNumber: "NF-000456",
    accessKey: "35240613456789000456550010000004561987654321",
    issueDate: daysAgo(47),
    items: [
      {
        id: invAlfaItemId,
        description: "Componentes eletrônicos para protótipo",
        totalValue: 12000,
      },
    ],
    createdAt: daysAgo(45),
  },
];

const testProjectEvidences: Attachment[] = [
  {
    id: nextId("att"),
    name: "relatorio-tecnico-completo.pdf",
    type: "application/pdf",
    category: "relatorio",
    uploadedAt: daysAgo(1),
    uploadedBy: "Ana Souza",
    size: 850 * 1024,
  },
  {
    id: nextId("att"),
    name: "fotos-bancada-testes.jpg",
    type: "image/jpeg",
    category: "fotos",
    uploadedAt: daysAgo(1),
    uploadedBy: "Ana Souza",
    size: 1200 * 1024,
  },
];

INITIAL_PROJECTS.push(
  emptyProject({
    name: "Projeto de Teste — Pronto para Envio",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    status: "rascunho",
    updatedAt: daysAgo(0),
    startDate: daysAgo(60),
    endDate: daysFromNow(120),
    hasPatent: true,
    patentNumber: "BR102024005555-0",
    answers: fullAnswers(),
    attachments: { _evidencias: testProjectEvidences },
    employees: [
      {
        id: nextId("emp"),
        code: MOCK_EMPLOYEES[0].code,
        name: MOCK_EMPLOYEES[0].name,
        role: MOCK_EMPLOYEES[0].role,
        activity: "Desenvolvimento do algoritmo de controle preditivo",
        totalHours: 480,
        eligibleHours: 400,
      },
    ],
    thirdParties: [
      {
        id: nextId("tp"),
        company: MOCK_SUPPLIERS[0].name,
        cnpj: MOCK_SUPPLIERS[0].cnpj,
        invoice: "NF-000123",
        invoiceTotal: 80000,
        usedInProject: 45000,
        invoiceId: invInovaTechId,
        itemId: invInovaTechItemConsultoriaId,
      },
    ],
    materials: [
      {
        id: nextId("mat"),
        supplier: MOCK_SUPPLIERS[3].name,
        cnpj: MOCK_SUPPLIERS[3].cnpj,
        invoice: "NF-000456",
        grossValue: 12000,
        netValue: 10500,
        materialDescription: "Componentes eletrônicos para protótipo",
        usageDescription: "Montagem do protótipo funcional de validação",
        invoiceId: invAlfaId,
        itemId: invAlfaItemId,
      },
    ],
  }),
);

const EXTRA_NAMES = [
  "Redes Neurais para Detecção de Fraudes",
  "Biopolímero Biodegradável para Embalagens",
  "Gêmeo Digital de Linha de Produção",
  "Célula Solar de Perovskita Flexível",
  "Plataforma IoT para Monitoramento Agrícola",
  "Otimização Genética de Ligas Metálicas",
  "Sistema de Recuperação de Calor Residual",
  "Impressão 3D de Órteses Personalizadas",
  "Blockchain para Rastreabilidade de Insumos",
  "Modelo LLM para Suporte Técnico Interno",
  "Nanoemulsão para Aplicações Farmacêuticas",
  "Filtro Cerâmico para Efluentes Industriais",
  "Robô Autônomo para Inspeção de Dutos",
  "Compilador Especializado para GPU",
  "Sistema de Refrigeração por Absorção Solar",
  "Bateria de Estado Sólido de Alta Densidade",
  "Software de Simulação de Fluidos Multifásicos",
  "Tinta Condutiva para Circuitos Impressos",
  "Realidade Aumentada para Treinamento Fabril",
  "Sensor MEMS para Detecção de Gases",
  "Análise Preditiva de Falhas em Turbinas",
  "Bioplástico a Partir de Resíduos Agrícolas",
  "Sistema de Comunicação por Luz Visível (LiFi)",
  "Algoritmo de Otimização Combinatória Quântica",
  "Membrana Osmótica de Alta Seletividade",
  "Drone Autônomo para Pulverização Precisa",
  "Sistema de Reconhecimento Facial Anti-Spoof",
  "Concreto Autocicatrizante com Bactérias",
  "Plataforma de Federação de Dados Clínicos",
  "Motor Elétrico de Fluxo Axial de Alto Torque",
  "Solvente Verde para Extração de Óleos",
  "PROJETO FLUXO INTELIGENTE DE AMOSTRAS",
  "Reator Contínuo de Micro-ondas",
  "Framework de Machine Learning Federado",
  "Adesivo Estrutural Reversível por Calor",
  "Analisador Espectral em Tempo Real",
  "Cabo Supercondutor para Alta Tensão",
  "Sistema de Purificação de Ar por Fotocatálise",
  "Software de Otimização de Rotas Multimodais",
  "Antena Reconfigurável para 5G/6G",
];

const NATUREZAS: Array<Project["natureza"]> = ["produto", "processo", "servico"];
const ATIVIDADES: Array<Project["atividade"]> = ["basica", "aplicada", "experimental"];
const STATUSES: Array<Project["status"]> = [
  "rascunho",
  "ajustes",
  "revisao",
  "enviado_controladoria",
];
const RELATOR_NAMES = ["Ana Souza", "João Silva", "Carlos Silva", "Mariana Costa", "Beatriz Lima"];
export const REVISOR_NAMES = ["Fernanda Ramos", "Ricardo Alves", "Patrícia Gomes"];

for (let i = 0; i < EXTRA_NAMES.length; i++) {
  const upd = 1 + ((i * 3) % 90);
  INITIAL_PROJECTS.push(
    emptyProject({
      name: EXTRA_NAMES[i],
      area: AREAS[i % AREAS.length],
      responsible: RELATOR_NAMES[i % RELATOR_NAMES.length],
      status: STATUSES[i % STATUSES.length],
      natureza: NATUREZAS[i % NATUREZAS.length],
      atividade: ATIVIDADES[i % ATIVIDADES.length],
      updatedAt: daysAgo(upd),
      startDate: daysAgo(120 + i * 4),
      endDate: daysFromNow(30 + ((i * 7) % 200)),
      hasPatent: i % 5 === 0,
      patentNumber: i % 5 === 0 ? `BR10202400${1000 + i}-${i % 10}` : undefined,
    }),
  );
}

// Iniciativas "Enviado para Controladoria" já concluíram o preenchimento da
// ficha do Relator — completa a resposta de todas as perguntas obrigatórias
// (100% preenchido) sempre que ainda estiverem vazias.
INITIAL_PROJECTS.forEach((p, idx) => {
  if (p.status === "enviado_controladoria" && Object.keys(p.answers).length === 0) {
    p.answers = randomAnswers(idx);
  }
});

// Controladoria — toda iniciativa "Enviado para Controladoria" chega como
// "Aguardando análise", com data/responsável de recebimento (reviewedAt/
// reviewedBy, preenchidos pelo Revisor no momento do encaminhamento).
// Cenários específicos (pendência, tudo decidido, devolvida, enviada ao
// Jurídico) já vêm com esses campos definidos explicitamente acima.
INITIAL_PROJECTS.forEach((p) => {
  if (p.status === "enviado_controladoria") {
    if (!p.controladoriaStatus) p.controladoriaStatus = "aguardando_analise";
    if (!p.reviewedAt) p.reviewedAt = p.updatedAt;
    if (!p.reviewedBy) p.reviewedBy = "Fernanda Ramos";
  }
});

// Preenche a iniciativa que hoje aparece primeiro na lista da Controladoria
// (maior reviewedAt) com despesas variadas e SEM nenhuma decisão registrada
// — serve de "massa de teste" para experimentar validar/sinalizar
// pendência/excluir e devolver ao Revisor.
(() => {
  const target = INITIAL_PROJECTS.find((p) => p.name === "PROJETO FLUXO INTELIGENTE DE AMOSTRAS");
  if (!target) return;
  target.employees = [
    {
      id: nextId("emp"),
      code: MOCK_EMPLOYEES[0].code,
      name: MOCK_EMPLOYEES[0].name,
      role: MOCK_EMPLOYEES[0].role,
      activity: "Validação de sensores anticolisão em bancada",
      totalHours: 220,
      eligibleHours: 180,
    },
    {
      id: nextId("emp"),
      code: MOCK_EMPLOYEES[1].code,
      name: MOCK_EMPLOYEES[1].name,
      role: MOCK_EMPLOYEES[1].role,
      activity: "Pesquisa de algoritmos de frenagem preditiva",
      totalHours: 300,
      eligibleHours: 300,
    },
    {
      id: nextId("emp"),
      code: MOCK_EMPLOYEES[2].code,
      name: MOCK_EMPLOYEES[2].name,
      role: MOCK_EMPLOYEES[2].role,
      activity: "Testes de campo em pista fechada",
      totalHours: 150,
      eligibleHours: 90,
    },
  ];
  target.thirdParties = [
    {
      id: nextId("tp"),
      company: MOCK_SUPPLIERS[0].name,
      cnpj: MOCK_SUPPLIERS[0].cnpj,
      invoice: "NF-002001",
      invoiceTotal: 60000,
      usedInProject: 60000,
    },
    {
      id: nextId("tp"),
      company: MOCK_SUPPLIERS[1].name,
      cnpj: MOCK_SUPPLIERS[1].cnpj,
      invoice: "NF-002002",
      invoiceTotal: 25000,
      usedInProject: 18000,
    },
    {
      id: nextId("tp"),
      company: MOCK_SUPPLIERS[4].name,
      cnpj: MOCK_SUPPLIERS[4].cnpj,
      invoice: "NF-002003",
      invoiceTotal: 40000,
      usedInProject: 40000,
    },
  ];
  target.materials = [
    {
      id: nextId("mat"),
      supplier: MOCK_SUPPLIERS[2].name,
      cnpj: MOCK_SUPPLIERS[2].cnpj,
      invoice: "NF-002004",
      grossValue: 15000,
      netValue: 13500,
      materialDescription: "Sensores LiDAR de curto alcance",
      usageDescription: "Montagem do protótipo de teste",
    },
    {
      id: nextId("mat"),
      supplier: MOCK_SUPPLIERS[3].name,
      cnpj: MOCK_SUPPLIERS[3].cnpj,
      invoice: "NF-002005",
      grossValue: 9000,
      netValue: 9000,
      materialDescription: "Estrutura de fixação para sensores",
      usageDescription: "Instalação no veículo de testes",
    },
  ];
  target.controladoriaHistory = [
    {
      id: nextId("ch"),
      date: target.reviewedAt ?? target.updatedAt,
      actor: target.reviewedBy ?? "Revisor",
      description: "encaminhou a iniciativa para a Controladoria",
    },
  ];
})();

// Iniciativas concluídas em 2025 — já fora da responsabilidade do Revisor.
// Datas fixas em ISO (não daysAgo/daysFromNow, que são relativas a "hoje")
// para que o ano de 2025 apareça de forma estável no filtro de Ano.
INITIAL_PROJECTS.push(
  emptyProject({
    name: "Sistema de Empacotamento Automatizado com Visão 3D",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    responsible: "Beatriz Lima",
    status: "enviado_controladoria",
    natureza: "produto",
    atividade: "experimental",
    hasPatent: true,
    patentNumber: "BR102025000456-1",
    createdAt: "2025-01-20T09:00:00.000Z",
    startDate: "2025-01-20T09:00:00.000Z",
    endDate: "2025-06-30T18:00:00.000Z",
    updatedAt: "2025-07-08T14:30:00.000Z",
    answers: randomAnswers(101),
  }),
  emptyProject({
    name: "Liga Metálica de Baixo Custo para Componentes Estruturais",
    filial: "Filial Campinas/SP",
    area: "Automação",
    responsible: "Carlos Silva",
    status: "enviado_controladoria",
    natureza: "processo",
    atividade: "aplicada",
    createdAt: "2025-03-05T09:00:00.000Z",
    startDate: "2025-03-05T09:00:00.000Z",
    endDate: "2025-09-15T18:00:00.000Z",
    updatedAt: "2025-10-02T11:00:00.000Z",
    answers: randomAnswers(102),
  }),
  emptyProject({
    name: "Sistema de Climatização Inteligente por Zonas",
    filial: RELATOR_FILIAL,
    area: RELATOR_SETOR,
    responsible: "Mariana Costa",
    status: "enviado_controladoria",
    natureza: "servico",
    atividade: "basica",
    createdAt: "2025-02-10T09:00:00.000Z",
    startDate: "2025-02-10T09:00:00.000Z",
    endDate: "2025-05-30T18:00:00.000Z",
    updatedAt: "2025-06-18T16:00:00.000Z",
    answers: randomAnswers(103),
  }),
  emptyProject({
    name: "Plataforma de Recomendação para Manutenção de Frota",
    filial: "Filial Porto Alegre/RS",
    area: "Engenharia de Produto",
    responsible: "João Silva",
    status: "enviado_controladoria",
    natureza: "produto",
    atividade: "experimental",
    createdAt: "2025-08-01T09:00:00.000Z",
    startDate: "2025-08-01T09:00:00.000Z",
    endDate: "2025-11-20T18:00:00.000Z",
    updatedAt: "2025-12-05T10:00:00.000Z",
    answers: randomAnswers(104),
  }),
);

// Retorno à Controladoria após devolução ao Revisor: demonstra o cenário de
// "Retorno de uma iniciativa" — histórico da primeira análise preservado,
// decisões antigas mantidas, e uma despesa já corrigida pelo Financeiro cujo
// valor diverge do snapshot registrado na decisão anterior (precisa de nova
// conferência).
(() => {
  const empId = nextId("emp");
  const tpOkId = nextId("tp");
  const tpFixedId = nextId("tp");
  INITIAL_PROJECTS.push(
    emptyProject({
      name: "OTIMIZAÇÃO WMS COM METODOLOGIA PQR",
      filial: RELATOR_FILIAL,
      area: RELATOR_SETOR,
      responsible: "Beatriz Lima",
      status: "enviado_controladoria",
      updatedAt: daysAgo(5),
      createdAt: daysAgo(150),
      startDate: daysAgo(150),
      endDate: daysAgo(10),
      answers: randomAnswers(105),
      reviewedBy: "Ricardo Alves",
      reviewedAt: daysAgo(5),
      controladoriaStatus: "aguardando_analise",
      employees: [
        {
          id: empId,
          code: MOCK_EMPLOYEES[2].code,
          name: MOCK_EMPLOYEES[2].name,
          role: MOCK_EMPLOYEES[2].role,
          activity: "Ajuste do controle adaptativo de temperatura da linha",
          totalHours: 300,
          eligibleHours: 300,
        },
      ],
      thirdParties: [
        {
          id: tpOkId,
          company: MOCK_SUPPLIERS[0].name,
          cnpj: MOCK_SUPPLIERS[0].cnpj,
          invoice: "NF-000501",
          invoiceTotal: 26000,
          usedInProject: 26000,
        },
        {
          id: tpFixedId,
          company: MOCK_SUPPLIERS[4].name,
          cnpj: MOCK_SUPPLIERS[4].cnpj,
          invoice: "NF-000502",
          // Valor corrigido pelo Financeiro após a devolução — diverge do
          // snapshot registrado na decisão de pendência abaixo.
          invoiceTotal: 17500,
          usedInProject: 17500,
        },
      ],
      despesaDecisions: {
        [empId]: {
          status: "validada",
          decidedAt: daysAgo(30),
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: 300,
        },
        [tpOkId]: {
          status: "validada",
          decidedAt: daysAgo(30),
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: 26000,
        },
        [tpFixedId]: {
          status: "pendencia",
          comment: "Valor utilizado divergia do item da nota fiscal — corrigir com o Financeiro.",
          decidedAt: daysAgo(29),
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: 21000,
        },
      },
      controladoriaHistory: [
        {
          id: nextId("ch"),
          date: daysAgo(30),
          actor: "Ricardo Alves",
          description: "encaminhou a iniciativa para a Controladoria",
        },
        {
          id: nextId("ch"),
          date: daysAgo(29),
          actor: ROLE_USERS.controladoria.name,
          description: "sinalizou pendência na despesa de serviço de terceiro",
        },
        {
          id: nextId("ch"),
          date: daysAgo(28),
          actor: ROLE_USERS.controladoria.name,
          description: "devolveu a iniciativa ao Revisor por pendências identificadas nas despesas",
        },
        {
          id: nextId("ch"),
          date: daysAgo(5),
          actor: "Ricardo Alves",
          description: "reencaminhou a iniciativa à Controladoria após o ajuste do Financeiro",
        },
      ],
    }),
  );
})();

// --- Jurídico — iniciativas recebidas, agrupamentos, pré-projetos e ------
// projetos (dados fictícios cobrindo o fluxo completo: sugestão de
// agrupamento pela IA, transformação em pré-projeto, decisão do comitê nos
// três sentidos, elaboração do projeto e as etapas de submissão/devolutiva
// do MCTI, incluindo o cenário de segunda submissão).

// Datas explícitas (não crypto.randomUUID()/new Date() soltos) pelo mesmo
// motivo do nextId: este módulo roda em SSR e CSR, e um valor diferente a
// cada avaliação causaria hydration mismatch.
function seedHistory(actor: string, description: string, date: string) {
  return { id: nextId("jh"), date, actor, description };
}

interface JuridicoSeedIniciativa {
  name: string;
  area: string;
  responsible: string;
  objetivo: string;
  problema: string;
  atividades: string;
  resultados: string;
  descricao: string;
  valorTerceiro: number;
  valorMaterial: number;
  ano: number;
}

const JURIDICO_SEED_INICIATIVAS: JuridicoSeedIniciativa[] = [
  // Cluster A — Automação e Robótica Industrial
  {
    name: "INTELLIPROCURE BI NA GESTÃO DE COMPRA INTERNA",
    area: "Automação",
    responsible: "Carlos Silva",
    objetivo:
      "Desenvolver uma célula de automação industrial com solda robotizada para a linha de montagem principal.",
    problema: "Alto índice de retrabalho e variabilidade na solda manual da linha de montagem.",
    atividades:
      "Projeto e integração de braço robótico, programação de trajetórias de solda e testes de automação industrial em bancada.",
    resultados: "Redução do retrabalho e aumento de produtividade na linha de montagem.",
    descricao:
      "Célula robotizada para solda automatizada, reduzindo a variabilidade do processo manual.",
    valorTerceiro: 42000,
    valorMaterial: 18000,
    ano: 2026,
  },
  {
    name: "EXPORTVISION BI DE INTELIGÊNCIA PARA GESTÃO DE AMOSTRAS",
    area: "Engenharia de Produto",
    responsible: "João Silva",
    objetivo:
      "Avaliar a aplicação de robótica colaborativa em operações de picking para automação industrial do centro de distribuição.",
    problema: "Baixa produtividade e riscos ergonômicos na separação manual de pedidos.",
    atividades:
      "Testes com braço robótico colaborativo, calibração de garras e integração com o sistema de gestão de armazém.",
    resultados:
      "Ganhos de produtividade e redução de riscos ergonômicos nas operações de separação.",
    descricao:
      "Avaliação de robô colaborativo aplicado à separação de pedidos no centro de distribuição.",
    valorTerceiro: 35000,
    valorMaterial: 12000,
    ano: 2026,
  },
  {
    name: "AGILIDADE NA CONFERÊNCIA DE CORRUGADOS",
    area: "Processos Industriais",
    responsible: "Mariana Costa",
    objetivo:
      "Implementar visão computacional para controle de qualidade em uma célula de automação industrial.",
    problema: "Falta de rastreabilidade visual nos pontos críticos da linha automatizada.",
    atividades:
      "Desenvolvimento de algoritmos de visão, integração com controladores da célula de automação industrial e testes de campo.",
    resultados: "Maior rastreabilidade e redução de falhas não detectadas na linha.",
    descricao: "Sistema de visão computacional integrado à automação industrial da linha.",
    valorTerceiro: 50000,
    valorMaterial: 9000,
    ano: 2025,
  },
  // Cluster B — Eficiência Energética e Sustentabilidade
  {
    name: "R.O.B.O. CR – Robótica Operacional para Benefícios e Organização no Compra Rápida",
    area: "Processos Industriais",
    responsible: "Beatriz Lima",
    objetivo:
      "Desenvolver um sistema de recuperação de calor para aumentar a eficiência energética dos compressores industriais.",
    problema: "Alto desperdício de energia térmica no processo de compressão.",
    atividades:
      "Modelagem térmica, testes de eficiência energética e validação do sistema de recuperação em escala piloto.",
    resultados:
      "Redução do consumo energético e melhoria da sustentabilidade do processo produtivo.",
    descricao:
      "Recuperação de calor residual dos compressores para ganhos de eficiência energética.",
    valorTerceiro: 38000,
    valorMaterial: 21000,
    ano: 2026,
  },
  {
    name: "PADRONIZAÇÃO E REGISTRO SISTÊMICO DA COMPRA INTERNA – DEVOLUÇÕES DE COLABORADORES",
    area: "Automação",
    responsible: "Ana Souza",
    objetivo:
      "Desenvolver um painel solar modular voltado à energia renovável para autoconsumo em unidades industriais.",
    problema: "Dependência de fontes de energia não renováveis em unidades remotas.",
    atividades:
      "Testes de módulos fotovoltaicos, integração com o sistema elétrico e avaliação de sustentabilidade do autoconsumo.",
    resultados: "Maior participação de energia renovável na matriz da unidade.",
    descricao: "Solução modular de energia renovável para autoconsumo industrial.",
    valorTerceiro: 46000,
    valorMaterial: 15000,
    ano: 2025,
  },
  {
    name: "IMPLEMENTAÇÃO DE RFID NO PROCESSO DE RECEBIMENTO DE MERCADORIAS",
    area: "Qualidade e Inovação",
    responsible: "Carlos Silva",
    objetivo:
      "Reduzir emissões de compostos orgânicos voláteis na linha de pintura, com foco em sustentabilidade.",
    problema:
      "Emissões acima do desejável na etapa de pintura, impactando a sustentabilidade da operação.",
    atividades:
      "Testes com tintas de menor impacto, ajuste de parâmetros de cura e monitoramento da redução de emissões.",
    resultados: "Redução de emissões e avanço nas metas de sustentabilidade ambiental.",
    descricao: "Programa técnico de redução de emissões na linha de pintura.",
    valorTerceiro: 29000,
    valorMaterial: 11000,
    ano: 2026,
  },
  // Cluster C — Plataformas de Dados e Inteligência Artificial
  {
    name: "SISTEMA DE CONTROLE DE MANUTENÇÃO PREVENTIVA COM ALERTAS AUTOMATIZADOS",
    area: "Tecnologia da Informação",
    responsible: "Mariana Costa",
    objetivo:
      "Desenvolver uma plataforma de inteligência artificial para previsão de demanda de produtos acabados.",
    problema: "Baixa acurácia nas previsões atuais, gerando excesso ou falta de estoque.",
    atividades:
      "Treinamento de modelos de machine learning, validação estatística e testes de análise preditiva de dados históricos de vendas.",
    resultados: "Maior acurácia na previsão de demanda e redução de rupturas de estoque.",
    descricao: "Plataforma de IA para previsão de demanda com base em dados históricos.",
    valorTerceiro: 55000,
    valorMaterial: 6000,
    ano: 2026,
  },
  {
    name: "AUTOMATIZAÇÃO DA IMPRESSÃO DE ETIQUETA MERCADORIA COM DEFEITO NA TELA WMS3002",
    area: "Qualidade e Inovação",
    responsible: "João Silva",
    objetivo:
      "Aplicar machine learning para detecção automática de defeitos em imagens de inspeção de qualidade.",
    problema: "Inspeção visual manual sujeita a falhas e baixa padronização.",
    atividades:
      "Rotulagem de imagens, treinamento de modelo de machine learning e testes de análise preditiva de dados de inspeção.",
    resultados: "Maior padronização e redução de defeitos não detectados.",
    descricao: "Modelo de inteligência artificial para inspeção visual automatizada.",
    valorTerceiro: 48000,
    valorMaterial: 4000,
    ano: 2025,
  },
  {
    name: "OTIMIZAÇÃO DA DISTRIBUIÇÃO DE SEPARAÇÃO NO WMS (ARMAZÉM 100)",
    area: "Pesquisa & Desenvolvimento",
    responsible: "Ana Souza",
    objetivo:
      "Criar um motor de análise preditiva de dados de sensores para antecipar falhas em equipamentos críticos.",
    problema: "Paradas não programadas por falhas não antecipadas em equipamentos críticos.",
    atividades:
      "Coleta de dados de sensores, testes de inteligência artificial para manutenção preditiva e validação em campo.",
    resultados: "Redução de paradas não programadas e aumento da disponibilidade dos equipamentos.",
    descricao:
      "Motor preditivo baseado em inteligência artificial para manutenção de equipamentos.",
    valorTerceiro: 33000,
    valorMaterial: 8000,
    ano: 2026,
  },
  // Sem tema compartilhado — ficam disponíveis para agrupamento manual ou
  // para os cenários individuais de Pré-projetos/Projetos abaixo.
  {
    name: "AUTOMAÇÃO DO PROCESSO DE ENVIO DE PALETES PARA FILIAIS",
    area: "Engenharia de Produto",
    responsible: "Beatriz Lima",
    objetivo:
      "Desenvolver um sistema modular de embalagem retornável para redução de descarte logístico.",
    problema: "Alto volume de descarte de embalagens descartáveis no transporte entre unidades.",
    atividades:
      "Prototipagem de módulos de embalagem, testes de resistência e ciclos de reutilização.",
    resultados: "Redução do descarte de embalagens e menor custo logístico recorrente.",
    descricao: "Embalagem modular retornável para uso recorrente entre unidades.",
    valorTerceiro: 21000,
    valorMaterial: 17000,
    ano: 2025,
  },
  {
    name: "APLICATIVO PARA CONFERÊNCIA NAS EXPEDIÇÕES",
    area: "Processos Industriais",
    responsible: "Carlos Silva",
    objetivo:
      "Implementar rastreamento por RFID dos lotes na expedição para reduzir erros de separação.",
    problema: "Erros recorrentes de expedição por identificação manual de lotes.",
    atividades:
      "Testes de antenas RFID, integração com o sistema de gestão de armazém e validação de leitura em docas de carregamento.",
    resultados: "Redução de erros de expedição e maior rastreabilidade de lotes.",
    descricao: "Solução de rastreamento por radiofrequência aplicada à expedição.",
    valorTerceiro: 31000,
    valorMaterial: 14000,
    ano: 2026,
  },
  {
    name: "AUTOMAÇÃO NA LIBERAÇÃO DE PEDIDOS PARA FATURAMENTO",
    area: "Qualidade e Inovação",
    responsible: "Mariana Costa",
    objetivo:
      "Desenvolver uma câmara de testes climáticos acelerados para validação de componentes críticos.",
    problema:
      "Falta de estrutura própria para simular condições climáticas extremas em componentes.",
    atividades: "Projeto da câmara climática, calibração de sensores e ciclos de teste acelerado.",
    resultados: "Maior confiabilidade dos componentes validados antes do uso em campo.",
    descricao: "Câmara própria de testes climáticos acelerados para componentes críticos.",
    valorTerceiro: 27000,
    valorMaterial: 19000,
    ano: 2025,
  },
  {
    name: "AUTOMATIZAÇÃO DA GERAÇÃO DE RÓTULOS PARA AMOSTRAS DE EXPORTAÇÃO COM INTEGRAÇÃO DE DADOS E VALIDAÇÃO RFID",
    area: "Automação",
    responsible: "João Silva",
    objetivo:
      "Construir um reator modular para testes de corrosão acelerada de revestimentos industriais.",
    problema:
      "Dependência de laboratórios externos para ensaios de corrosão, com alto custo e prazo.",
    atividades:
      "Montagem do reator modular, calibração de parâmetros de ensaio e testes comparativos de revestimentos.",
    resultados: "Redução de custo e prazo nos ensaios de corrosão acelerada.",
    descricao: "Reator próprio para ensaios acelerados de corrosão em revestimentos.",
    valorTerceiro: 24000,
    valorMaterial: 10000,
    ano: 2026,
  },
  // Iniciativas adicionais — compõem o agrupamento manual multi-iniciativa
  // "aguardando_comite" e o cenário de pré-projeto "recusado" (ver escopo do
  // Jurídico, Parte B).
  {
    name: "SISTEMA DE RASTREAMENTO RFID PARA CONTROLE DE PALETES EM TRÂNSITO ENTRE FILIAIS",
    area: "Automação",
    responsible: "Carlos Silva",
    objetivo:
      "Desenvolver um sistema de rastreamento por RFID para controle de paletes em trânsito entre as filiais da empresa.",
    problema:
      "Falta de visibilidade em tempo real da localização dos paletes retornáveis durante o transporte entre filiais, gerando perdas e atrasos na reutilização.",
    atividades:
      "Integração de leitores RFID aos pontos de expedição e recebimento, testes de leitura em diferentes condições de empilhamento e validação da acurácia de rastreamento.",
    resultados:
      "Maior controle sobre o ciclo de reutilização dos paletes e redução de perdas por extravio.",
    descricao: "Sistema de rastreamento RFID integrado ao fluxo logístico entre filiais.",
    valorTerceiro: 31000,
    valorMaterial: 14000,
    ano: 2026,
  },
  {
    name: "OTIMIZAÇÃO DE ROTAS DE TRANSPORTE ENTRE FILIAIS COM ALGORITMOS DE ROTEIRIZAÇÃO",
    area: "Processos Industriais",
    responsible: "Ana Souza",
    objetivo:
      "Desenvolver um algoritmo de roteirização para otimizar as rotas de transporte de paletes e mercadorias entre filiais.",
    problema:
      "Definição manual de rotas de transporte entre filiais, resultando em deslocamentos redundantes e maior custo logístico.",
    atividades:
      "Modelagem do problema de roteirização, testes de algoritmos de otimização combinatória e validação das rotas geradas frente ao histórico de transporte.",
    resultados: "Redução de deslocamentos redundantes e do custo logístico entre filiais.",
    descricao: "Algoritmo de roteirização aplicado à otimização do transporte entre filiais.",
    valorTerceiro: 36000,
    valorMaterial: 7000,
    ano: 2026,
  },
  {
    name: "APLICATIVO DE REALIDADE AUMENTADA PARA TREINAMENTO DE OPERADORES DE MÁQUINAS",
    area: "Tecnologia da Informação",
    responsible: "João Silva",
    objetivo:
      "Desenvolver um aplicativo de realidade aumentada para treinamento de operadores de máquinas industriais.",
    problema:
      "Treinamento de novos operadores depende de acompanhamento presencial prolongado, com baixa padronização entre turmas.",
    atividades:
      "Desenvolvimento de módulos de realidade aumentada, testes de usabilidade com operadores e comparação de desempenho entre turmas treinadas com e sem o aplicativo.",
    resultados: "Redução do tempo de treinamento e maior padronização entre operadores.",
    descricao: "Aplicativo de realidade aumentada para apoio ao treinamento de operadores.",
    valorTerceiro: 22000,
    valorMaterial: 5000,
    ano: 2026,
  },
];

JURIDICO_SEED_INICIATIVAS.forEach((seed, idx) => {
  const tpId = nextId("tp");
  const matId = nextId("mat");
  const reviewedAt = daysAgo(20 + idx * 3);
  INITIAL_PROJECTS.push(
    emptyProject({
      name: seed.name,
      filial: RELATOR_FILIAL,
      area: seed.area,
      responsible: seed.responsible,
      status: "enviado_controladoria",
      natureza: "produto",
      atividade: "aplicada",
      createdAt: `${seed.ano}-02-10T09:00:00.000Z`,
      startDate: `${seed.ano}-02-10T09:00:00.000Z`,
      endDate: `${seed.ano}-08-20T18:00:00.000Z`,
      updatedAt: reviewedAt,
      answers: {
        inov_3: seed.objetivo,
        inov_8: seed.problema,
        inov_9: seed.descricao,
        inov_6: seed.resultados,
        met_2: seed.atividades,
      },
      reviewedBy: "Ricardo Alves",
      reviewedAt,
      controladoriaStatus: "enviada_juridico",
      thirdParties: [
        {
          id: tpId,
          company: MOCK_SUPPLIERS[idx % MOCK_SUPPLIERS.length].name,
          cnpj: MOCK_SUPPLIERS[idx % MOCK_SUPPLIERS.length].cnpj,
          invoice: `NF-003${String(100 + idx).padStart(3, "0")}`,
          invoiceTotal: seed.valorTerceiro,
          usedInProject: seed.valorTerceiro,
        },
      ],
      materials: [
        {
          id: matId,
          supplier: MOCK_SUPPLIERS[(idx + 1) % MOCK_SUPPLIERS.length].name,
          cnpj: MOCK_SUPPLIERS[(idx + 1) % MOCK_SUPPLIERS.length].cnpj,
          invoice: `NF-004${String(100 + idx).padStart(3, "0")}`,
          grossValue: seed.valorMaterial,
          netValue: seed.valorMaterial,
          materialDescription: `Insumos técnicos — ${seed.name}`,
          usageDescription: "Aplicação direta na iniciativa.",
        },
      ],
      despesaDecisions: {
        [tpId]: {
          status: "validada",
          decidedAt: reviewedAt,
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: seed.valorTerceiro,
        },
        [matId]: {
          status: "validada",
          decidedAt: reviewedAt,
          decidedBy: ROLE_USERS.controladoria.name,
          snapshotValue: seed.valorMaterial,
        },
      },
      controladoriaHistory: [
        {
          id: nextId("ch"),
          date: reviewedAt,
          actor: "Ricardo Alves",
          description: "encaminhou a iniciativa para a Controladoria",
        },
        {
          id: nextId("ch"),
          date: reviewedAt,
          actor: ROLE_USERS.controladoria.name,
          description: "concluiu a análise de todas as despesas",
        },
        {
          id: nextId("ch"),
          date: reviewedAt,
          actor: ROLE_USERS.controladoria.name,
          description: "encaminhou a iniciativa para o Jurídico",
        },
      ],
    }),
  );
});

export const INITIAL_AGRUPAMENTOS: Agrupamento[] = [];
export const INITIAL_PRE_PROJETOS: PreProjeto[] = [];
export const INITIAL_JURIDICO_PROJETOS: JuridicoProjeto[] = [];

(() => {
  const byName = (name: string) => INITIAL_PROJECTS.find((p) => p.name === name)!;

  // Evolução por trimestre — mesma solução dos projetos (ver
  // ProjetoTrimestreRegistro/TrimestreRegistro), aplicada a todas as
  // iniciativas já recebidas pelo Jurídico, com quantidades variadas (1 a 4)
  // para demonstrar iniciativas em estágios diferentes de maturidade.
  const TRIMESTRE_ETAPAS = [
    (base: string) => `Início das atividades: ${base}`,
    () =>
      "Atividades em andamento, com os primeiros resultados preliminares sendo avaliados pela equipe técnica.",
    () =>
      "Ajustes realizados a partir dos resultados parciais obtidos, com adequações no cronograma e nos recursos alocados.",
    () => "Consolidação dos resultados da iniciativa no período, com fechamento das atividades.",
  ];
  INITIAL_PROJECTS.filter((p) => p.controladoriaStatus === "enviada_juridico").forEach((p, idx) => {
    const count = (idx % 4) + 1;
    const ano = new Date(p.startDate).getFullYear();
    const base = p.answers.met_2?.trim() || p.answers.inov_3?.trim() || "atividades da iniciativa";
    p.trimestres = Array.from({ length: count }, (_, i) => ({
      id: nextId("tri"),
      ano,
      trimestre: (i + 1) as 1 | 2 | 3 | 4,
      resumo: TRIMESTRE_ETAPAS[i](base),
      createdAt: daysAgo(90 - i * 20),
      createdBy: p.responsible,
    }));
  });

  // Teste: versão da Evolução por trimestre com despesas e recursos dentro
  // de cada trimestre (em vez da seção "Despesas e Recursos" em separado) —
  // só nesta iniciativa, para avaliação antes de decidir se vira o padrão
  // (ver escopo do Jurídico). Acrescenta mais despesas e preenche os 4
  // trimestres para que o teste tenha o que mostrar em cada período.
  const iniciativaTesteTrimestre = byName("INTELLIPROCURE BI NA GESTÃO DE COMPRA INTERNA");
  const tpExtraId = nextId("tp");
  const matExtraId = nextId("mat");
  const tpExtra2Id = nextId("tp");
  const tpExtra3Id = nextId("tp");
  const matExtra2Id = nextId("mat");
  const matExtra3Id = nextId("mat");
  const func1Id = nextId("fn");
  const func2Id = nextId("fn");
  const func3Id = nextId("fn");
  const func4Id = nextId("fn");
  iniciativaTesteTrimestre.thirdParties = [
    ...iniciativaTesteTrimestre.thirdParties,
    {
      id: tpExtraId,
      company: MOCK_SUPPLIERS[4].name,
      cnpj: MOCK_SUPPLIERS[4].cnpj,
      invoice: "NF-003900",
      invoiceTotal: 27000,
      usedInProject: 27000,
    },
    {
      id: tpExtra2Id,
      company: MOCK_SUPPLIERS[1].name,
      cnpj: MOCK_SUPPLIERS[1].cnpj,
      invoice: "NF-004210",
      invoiceTotal: 14800,
      usedInProject: 14800,
    },
    {
      id: tpExtra3Id,
      company: MOCK_SUPPLIERS[0].name,
      cnpj: MOCK_SUPPLIERS[0].cnpj,
      invoice: "NF-004377",
      invoiceTotal: 6200,
      usedInProject: 6200,
    },
  ];
  iniciativaTesteTrimestre.materials = [
    ...iniciativaTesteTrimestre.materials,
    {
      id: matExtraId,
      supplier: MOCK_SUPPLIERS[3].name,
      cnpj: MOCK_SUPPLIERS[3].cnpj,
      invoice: "NF-004900",
      grossValue: 9500,
      netValue: 9500,
      materialDescription: "Insumos técnicos — INTELLIPROCURE BI NA GESTÃO DE COMPRA INTERNA",
      usageDescription: "Aplicação direta na iniciativa.",
    },
    {
      id: matExtra2Id,
      supplier: MOCK_SUPPLIERS[2].name,
      cnpj: MOCK_SUPPLIERS[2].cnpj,
      invoice: "NF-005120",
      grossValue: 3400,
      netValue: 3400,
      materialDescription: "Sensores e componentes eletrônicos para prototipagem.",
      usageDescription: "Montagem do protótipo de integração de dados.",
    },
    {
      id: matExtra3Id,
      supplier: MOCK_SUPPLIERS[4].name,
      cnpj: MOCK_SUPPLIERS[4].cnpj,
      invoice: "NF-005488",
      grossValue: 12800,
      netValue: 12800,
      materialDescription: "Compra de produtos — licenças e módulos de BI para o ambiente de testes.",
      usageDescription: "Ambiente de homologação do BI de compras.",
    },
  ];
  iniciativaTesteTrimestre.employees = [
    ...iniciativaTesteTrimestre.employees,
    {
      id: func1Id,
      code: "F-2201",
      name: "Juliana Prado",
      role: "Analista de Dados Sênior",
      activity: "Modelagem do BI de compras e integração com o ERP.",
      totalHours: 220,
      eligibleHours: 180,
    },
    {
      id: func2Id,
      code: "F-2202",
      name: "Rodrigo Tanaka",
      role: "Engenheiro de Software",
      activity: "Desenvolvimento das integrações de dados de compra interna.",
      totalHours: 200,
      eligibleHours: 160,
    },
    {
      id: func3Id,
      code: "F-2203",
      name: "Camila Duarte",
      role: "Especialista em Compras",
      activity: "Levantamento de requisitos e validação funcional do BI.",
      totalHours: 140,
      eligibleHours: 110,
    },
    {
      id: func4Id,
      code: "F-2204",
      name: "Felipe Nogueira",
      role: "Cientista de Dados",
      activity: "Construção dos modelos preditivos de gestão de compra interna.",
      totalHours: 180,
      eligibleHours: 150,
    },
  ];
  // Teste: preenche todas as perguntas de Detalhes da iniciativa com texto
  // extenso, para avaliar a leitura do bloco quando totalmente respondido.
  iniciativaTesteTrimestre.answers = {
    ...iniciativaTesteTrimestre.answers,
    inov_1:
      "Sim. Não existe, hoje, nenhuma célula de solda robotizada em operação na empresa, e o levantamento de mercado indicou que a maioria das linhas de montagem do setor ainda opera com solda manual ou semiautomática, o que torna este desenvolvimento novo tanto para a empresa quanto para o segmento em que ela atua.",
    inov_2:
      "A automação da solda foi escolhida por concentrar o maior índice histórico de retrabalho da linha de montagem, por exigir um nível de repetibilidade que a solda manual não consegue garantir de forma consistente turno após turno, e por representar o gargalo que mais limita o aumento de produtividade da célula.",
    inov_3:
      "Desenvolver uma célula de automação industrial com solda robotizada para a linha de montagem principal, capaz de executar trajetórias de solda com repetibilidade superior à do processo manual e de se integrar aos sistemas de supervisão já existentes na planta.",
    inov_4:
      "Na tecnologia anterior, a solda era realizada manualmente por operadores treinados, com parâmetros ajustados visualmente a cada peça, o que gerava variação de qualidade entre turnos e entre operadores. Na nova tecnologia, um braço robótico executa a solda a partir de trajetórias programadas e parâmetros validados em bancada, com sensores de acompanhamento em tempo real, reduzindo a variabilidade do processo.",
    inov_5:
      "Sim. Foi realizado um levantamento com fornecedores de células robotizadas e visitas técnicas a duas plantas do grupo que já avaliam automação parcial, além de um benchmark com publicações do setor sobre taxas de retrabalho em linhas de solda manual versus robotizada.",
    inov_6:
      "Espera-se redução do índice de retrabalho na linha de montagem, aumento de produtividade pela maior velocidade e repetibilidade da solda, padronização da qualidade entre turnos e geração de dados de processo que hoje não existem, por não haver instrumentação na solda manual.",
    inov_7:
      "O cenário que motivou o desenvolvimento foi o aumento sustentado do índice de retrabalho na linha de montagem principal nos últimos dois anos, aliado à dificuldade de reter mão de obra qualificada para solda manual e à necessidade de rastreabilidade de processo exigida pelos clientes.",
    inov_8:
      "Alto índice de retrabalho e variabilidade na solda manual da linha de montagem, com impacto direto em custo, prazo de entrega e necessidade de retrabalho posterior em estações seguintes da linha.",
    inov_9:
      "Célula robotizada para solda automatizada, composta por um braço robótico de seis eixos, sistema de fixação específico para as peças da linha, sensores de acompanhamento de trajetória e integração com o sistema supervisório da planta, reduzindo a variabilidade do processo manual e permitindo o registro histórico dos parâmetros de solda utilizados em cada peça.",
    inov_10:
      "Redução do retrabalho e do consumo de material associado a ele, aumento de produtividade da linha de montagem, melhoria da ergonomia ao remover a tarefa de solda manual dos operadores e geração de dados de processo para futuras iniciativas de manutenção preditiva.",
    inov_11:
      "O desenvolvimento gerou conhecimento interno sobre programação de trajetórias de solda robotizada, integração de braços robóticos a linhas de montagem já existentes e definição de parâmetros de solda por tipo de peça, conhecimento que não existia previamente na equipe de engenharia.",
    barr_1:
      "A principal dificuldade foi adaptar a célula robotizada às peças existentes na linha, que não foram originalmente projetadas para fixação automatizada, exigindo o desenvolvimento de dispositivos de fixação específicos e diversas rodadas de ajuste fino de trajetória.",
    barr_2:
      "Entre as possíveis falhas identificadas estão a perda de repetibilidade por desgaste dos dispositivos de fixação ao longo do tempo e a necessidade de recalibração da trajetória sempre que houver alteração relevante no lote de peças recebido.",
    barr_3:
      "Foram necessárias competências de programação de robótica industrial, soldagem e metalurgia (para validação dos parâmetros de solda) e integração de sistemas supervisórios, com apoio pontual de um fornecedor especializado em integração de células robotizadas.",
    barr_4:
      "A equipe desenvolveu conhecimento próprio sobre a relação entre velocidade de trajetória, corrente de solda e qualidade do cordão de solda para as ligas metálicas utilizadas na linha, conhecimento que passa a ser aplicável a outras células futuras.",
    barr_5:
      "O espaço físico disponível ao redor da linha de montagem limitou o raio de alcance do braço robótico escolhido, exigindo um layout compacto da célula e restringindo a quantidade de pontos de solda executáveis sem reposicionamento da peça.",
    barr_6:
      "Para superar os desafios, a equipe adotou um ciclo iterativo de testes em bancada antes de qualquer alteração na linha real, validando cada ajuste de trajetória e parâmetro de solda isoladamente antes de integrá-lo ao processo completo.",
    barr_7:
      "Foram realizados testes de trajetória em bancada com peças de descarte, testes de resistência mecânica do cordão de solda resultante e testes de integração com o sistema supervisório antes da entrada em operação da célula na linha.",
    barr_8:
      "Foi adotado um procedimento formal de validação em três etapas — bancada, piloto controlado na linha e operação plena — com critérios de aceite documentados para cada etapa antes de avançar para a seguinte.",
    barr_9:
      "Os principais riscos identificados foram a parada da linha durante a integração da célula, a necessidade de retrabalho de peças fora de especificação dimensional e a curva de aprendizado da equipe de manutenção para o novo equipamento.",
    met_1:
      "A empresa utiliza uma metodologia de desenvolvimento por fases, com validação técnica em bancada antes de qualquer intervenção na linha de produção, seguida de piloto controlado e só então operação plena, sempre com registro documentado de cada etapa.",
    met_2:
      "Projeto e integração de braço robótico, programação de trajetórias de solda, validação dos parâmetros de solda em bancada, testes de automação industrial em bancada, piloto controlado na linha real e, por fim, operação plena da célula na linha de montagem principal.",
    met_3:
      "Espera-se reduzir o índice de retrabalho da linha de montagem em patamar relevante, aumentar a produtividade pela maior velocidade de execução da solda e padronizar a qualidade do cordão de solda entre os diferentes turnos de operação.",
    met_4:
      "Os primeiros resultados obtidos em bancada confirmaram a viabilidade técnica da trajetória programada, com redução já observada no índice de retrabalho durante os testes piloto realizados na linha real.",
    met_5:
      "Foram necessárias competências de programação de robótica industrial, soldagem, metrologia para validação dimensional das peças e integração de sistemas supervisórios de chão de fábrica.",
    met_6:
      "No ano base, foram concluídas a especificação técnica da célula, a integração do braço robótico à linha, os testes de trajetória em bancada e o início da operação piloto controlada na linha de montagem.",
    met_7:
      "Os resultados alcançados até o momento incluem a redução mensurável do índice de retrabalho nos lotes já processados pela célula robotizada e a consolidação dos parâmetros de solda validados para os principais tipos de peça da linha.",
  };
  iniciativaTesteTrimestre.despesaDecisions = {
    ...iniciativaTesteTrimestre.despesaDecisions,
    [tpExtraId]: {
      status: "validada",
      decidedAt: daysAgo(30),
      decidedBy: ROLE_USERS.controladoria.name,
      snapshotValue: 27000,
    },
    [tpExtra2Id]: {
      status: "validada",
      decidedAt: daysAgo(45),
      decidedBy: ROLE_USERS.controladoria.name,
      snapshotValue: 14800,
    },
    [tpExtra3Id]: {
      status: "validada",
      decidedAt: daysAgo(15),
      decidedBy: ROLE_USERS.controladoria.name,
      snapshotValue: 6200,
    },
    [matExtraId]: {
      status: "validada",
      decidedAt: daysAgo(30),
      decidedBy: ROLE_USERS.controladoria.name,
      snapshotValue: 9500,
    },
    [matExtra2Id]: {
      status: "validada",
      decidedAt: daysAgo(20),
      decidedBy: ROLE_USERS.controladoria.name,
      snapshotValue: 3400,
    },
    [matExtra3Id]: {
      status: "validada",
      decidedAt: daysAgo(10),
      decidedBy: ROLE_USERS.controladoria.name,
      snapshotValue: 12800,
    },
    [func1Id]: {
      status: "validada",
      decidedAt: daysAgo(30),
      decidedBy: ROLE_USERS.controladoria.name,
      snapshotValue: 180,
    },
    [func2Id]: {
      status: "validada",
      decidedAt: daysAgo(30),
      decidedBy: ROLE_USERS.controladoria.name,
      snapshotValue: 160,
    },
    [func3Id]: {
      status: "validada",
      decidedAt: daysAgo(20),
      decidedBy: ROLE_USERS.controladoria.name,
      snapshotValue: 110,
    },
    [func4Id]: {
      status: "validada",
      decidedAt: daysAgo(10),
      decidedBy: ROLE_USERS.controladoria.name,
      snapshotValue: 150,
    },
  };
  iniciativaTesteTrimestre.trimestres = [
    {
      id: nextId("tri"),
      ano: 2026,
      trimestre: 1,
      resumo:
        "Início do desenvolvimento da célula de automação industrial, com especificação do braço robótico e dos parâmetros de solda necessários.",
      createdAt: daysAgo(80),
      createdBy: "Carlos Silva",
    },
    {
      id: nextId("tri"),
      ano: 2026,
      trimestre: 2,
      resumo:
        "Integração do braço robótico à linha de montagem concluída; início dos testes de trajetória de solda em bancada.",
      createdAt: daysAgo(55),
      createdBy: "Carlos Silva",
    },
    {
      id: nextId("tri"),
      ano: 2026,
      trimestre: 3,
      resumo:
        "Ajustes nos parâmetros de solda a partir dos primeiros testes, com redução identificada no índice de retrabalho.",
      createdAt: daysAgo(30),
      createdBy: "Carlos Silva",
    },
    {
      id: nextId("tri"),
      ano: 2026,
      trimestre: 4,
      resumo:
        "Consolidação dos resultados do ano: redução do retrabalho e aumento de produtividade confirmados na linha de montagem.",
      createdAt: daysAgo(5),
      createdBy: "Carlos Silva",
    },
  ];

  // Histórico demonstrativo mais rico, numa iniciativa do primeiro
  // agrupamento (cluster C) — mostra o trâmite completo com o Revisor e a
  // Controladoria antes de chegar ao Jurídico, incluindo as alterações de
  // campo a campo feitas a cada reenvio (ver CampoAlterado em lib/types.ts).
  const iniciativaComHistorico = byName(
    "SISTEMA DE CONTROLE DE MANUTENÇÃO PREVENTIVA COM ALERTAS AUTOMATIZADOS",
  );
  iniciativaComHistorico.controladoriaHistory = [
    {
      id: nextId("ch"),
      date: daysAgo(72),
      actor: "Mariana Costa",
      description: "criou a iniciativa",
    },
    {
      id: nextId("ch"),
      date: daysAgo(71),
      actor: "Mariana Costa",
      description: "enviou a iniciativa para análise do Revisor",
    },
    {
      id: nextId("ch"),
      date: daysAgo(67),
      actor: "Ricardo Alves",
      description:
        "devolveu a iniciativa para ajustes, apontando que a descrição e os objetivos estavam genéricos demais para caracterizar o elemento tecnologicamente inovador",
    },
    {
      id: nextId("ch"),
      date: daysAgo(63),
      actor: "Mariana Costa",
      description: "reenviou a iniciativa ao Revisor após os ajustes solicitados",
      alteracoes: [
        {
          campo: "Descrição do projeto",
          valorAnterior: "Sistema para acompanhar a demanda de produtos.",
          novoValor: "Plataforma de IA para previsão de demanda com base em dados históricos.",
        },
        {
          campo: "Objetivos",
          valorAnterior: "Melhorar a previsão de estoque da empresa.",
          novoValor:
            "Desenvolver uma plataforma de inteligência artificial para previsão de demanda de produtos acabados.",
        },
      ],
    },
    {
      id: nextId("ch"),
      date: daysAgo(58),
      actor: "Ricardo Alves",
      description:
        "devolveu novamente a iniciativa, solicitando mais detalhamento das informações técnicas sobre a metodologia aplicada",
    },
    {
      id: nextId("ch"),
      date: daysAgo(53),
      actor: "Mariana Costa",
      description: "reenviou a iniciativa ao Revisor com as informações técnicas complementares",
      alteracoes: [
        {
          campo: "Informações técnicas sobre a metodologia",
          valorAnterior: "Uso de inteligência artificial para analisar dados de vendas.",
          novoValor:
            "Treinamento de modelos de machine learning, validação estatística e testes de análise preditiva de dados históricos de vendas.",
        },
      ],
    },
    {
      id: nextId("ch"),
      date: daysAgo(48),
      actor: "Ricardo Alves",
      description: "aprovou a iniciativa e encaminhou para a Controladoria",
    },
    {
      id: nextId("ch"),
      date: daysAgo(44),
      actor: ROLE_USERS.controladoria.name,
      description:
        "solicitou ajustes na despesa de material antes de concluir a análise, por divergência no valor informado",
      alteracoes: [
        {
          campo: "Valor líquido do material",
          valorAnterior: "R$ 4.800,00",
          novoValor: "R$ 6.000,00",
        },
      ],
    },
    {
      id: nextId("ch"),
      date: daysAgo(42),
      actor: "Ricardo Alves",
      description: "retornou ao Revisor para confirmar o ajuste solicitado pela Controladoria",
    },
    {
      id: nextId("ch"),
      date: daysAgo(40),
      actor: "Mariana Costa",
      description: "confirmou o ajuste e reencaminhou a iniciativa para a Controladoria",
    },
    {
      id: nextId("ch"),
      date: daysAgo(38),
      actor: "Ricardo Alves",
      description: "encaminhou a iniciativa para a Controladoria",
    },
    {
      id: nextId("ch"),
      date: daysAgo(38),
      actor: ROLE_USERS.controladoria.name,
      description: "concluiu a análise de todas as despesas",
    },
    {
      id: nextId("ch"),
      date: daysAgo(38),
      actor: ROLE_USERS.controladoria.name,
      description: "encaminhou a iniciativa para o Jurídico",
    },
    // Atualização recebida bem depois do agrupamento (ver agrupamentoC.createdAt
    // = daysAgo(60), mais abaixo) — demonstra o cenário de "iniciativa
    // agrupada que recebe novas informações" (ver escopo do Jurídico, "Novas
    // informações e alterações").
    {
      id: nextId("ch"),
      date: daysAgo(5),
      actor: "Mariana Costa",
      description: "atualizou a descrição técnica da iniciativa, já agrupada, a pedido do Jurídico",
      alteracoes: [
        {
          campo: "Descrição do projeto",
          valorAnterior: "Plataforma de IA para previsão de demanda com base em dados históricos.",
          novoValor:
            "Plataforma de IA para previsão de demanda com base em dados históricos, agora incluindo integração com o sistema de gestão de estoque para ajuste automático dos parâmetros do modelo.",
        },
      ],
    },
  ];
  iniciativaComHistorico.updatedAt = daysAgo(5);

  // Clusters A (Automação e Robótica Industrial) e B (Eficiência Energética e
  // Sustentabilidade) ficam deliberadamente SEM agrupamento — são a massa de
  // teste para as sugestões de agrupamento da IA na tela de Iniciativas (ver
  // gerarSugestoesAgrupamento em lib/juridico.ts). Só o cluster C já vem
  // agrupado, para demonstrar as etapas seguintes do fluxo.
  const clusterC = [
    "SISTEMA DE CONTROLE DE MANUTENÇÃO PREVENTIVA COM ALERTAS AUTOMATIZADOS",
    "AUTOMATIZAÇÃO DA IMPRESSÃO DE ETIQUETA MERCADORIA COM DEFEITO NA TELA WMS3002",
    "OTIMIZAÇÃO DA DISTRIBUIÇÃO DE SEPARAÇÃO NO WMS (ARMAZÉM 100)",
  ].map((n) => byName(n).id);

  const rfidId = byName("APLICATIVO PARA CONFERÊNCIA NAS EXPEDIÇÕES").id;
  const climaticosId = byName("AUTOMAÇÃO NA LIBERAÇÃO DE PEDIDOS PARA FATURAMENTO").id;
  const reatorId = byName(
    "AUTOMATIZAÇÃO DA GERAÇÃO DE RÓTULOS PARA AMOSTRAS DE EXPORTAÇÃO COM INTEGRAÇÃO DE DADOS E VALIDAÇÃO RFID",
  ).id;
  const protocoloId = byName("WMS CONNECT LOCAL 67 GESTÃO DE AMOSTRAS E EXPORTAÇÃO INTELIGENTE").id;

  // Agrupamento — aprovado pelo comitê, já virou Projeto em elaboração.
  const agrupamentoC: Agrupamento = {
    id: nextId("agr"),
    name: "Plataformas de Dados e Inteligência Artificial",
    resumo:
      "Agrupamento de 3 iniciativas das Diretorias Tecnologia da Informação, Qualidade e Inovação e Pesquisa & Desenvolvimento, relacionadas por inteligência artificial aplicada a dados industriais. As três frentes partiram de necessidades distintas — manutenção preventiva de equipamentos, controle de qualidade na impressão de etiquetas e otimização da separação de pedidos no armazém — mas convergiram para o mesmo núcleo técnico: modelos de aprendizado de máquina treinados sobre dados operacionais coletados em tempo real pelos sistemas de WMS e MES da companhia. Ao tratá-las como um único desenvolvimento, a empresa reaproveita a mesma infraestrutura de processamento de dados, a mesma equipe de ciência de dados e o mesmo pipeline de validação estatística dos modelos, em vez de reconstruir essa base três vezes de forma isolada. O agrupamento também facilita a avaliação do comitê, que passa a analisar uma proposta coerente de maturidade em inteligência artificial aplicada à operação industrial, com resultados mensuráveis em redução de retrabalho, de paradas não programadas e de tempo de ciclo logístico, em vez de três iniciativas pontuais e aparentemente desconexas.",
    objetivoComum:
      "Consolidar iniciativas de inteligência artificial para previsão, detecção e manutenção preditiva.",
    relacaoAtividades:
      "As iniciativas envolvem treinamento de modelos de machine learning e análise preditiva de dados.",
    justificativa:
      "Agrupadas por tratarem de tecnologias convergentes de inteligência artificial aplicada a dados industriais.",
    iniciativaIds: clusterC,
    aiSuggested: true,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(20),
    history: [
      seedHistory(
        ROLE_USERS.juridico.name,
        "criou o agrupamento a partir de uma sugestão da IA",
        daysAgo(60),
      ),
      seedHistory(
        ROLE_USERS.juridico.name,
        "transformou o agrupamento em pré-projeto",
        daysAgo(55),
      ),
    ],
  };
  const preProjetoC: PreProjeto = {
    id: nextId("prep"),
    agrupamentoId: agrupamentoC.id,
    name: "Pré-projeto — Plataformas de Dados e Inteligência Artificial",
    ano: 2025,
    resumoExecutivo: agrupamentoC.resumo,
    problema:
      "As decisões de previsão de demanda, inspeção de qualidade e manutenção de equipamentos ainda dependem fortemente de análise manual de dados históricos e de inspeção visual, o que limita a velocidade de resposta e introduz variabilidade nos resultados. Não há, hoje, um elemento tecnologicamente inovador que integre esses dados em modelos preditivos unificados — o principal desafio tecnológico é desenvolver algoritmos de inteligência artificial capazes de aprender padrões em bases heterogêneas (vendas, imagens de inspeção, leituras de sensores) com confiabilidade suficiente para apoiar decisões operacionais.",
    oportunidade:
      "A oportunidade identificada é consolidar, num único avanço tecnológico, três aplicações de inteligência artificial que hoje seriam desenvolvidas isoladamente: previsão de demanda, detecção automática de defeitos e manutenção preditiva. O avanço pretendido em relação ao estado da técnica atual da empresa é sair de processos reativos e baseados em inspeção manual para uma camada de decisão apoiada por modelos preditivos, reduzindo a incerteza tecnológica de cada aplicação ao compartilhar infraestrutura de dados e aprendizado entre elas.",
    objetivoPrincipal: agrupamentoC.objetivoComum,
    propostaInovacao: agrupamentoC.justificativa,
    elementoInovador:
      "O elemento tecnologicamente inovador é a camada de decisão preditiva compartilhada entre as três aplicações — modelos de machine learning treinados sobre bases heterogêneas (histórico de vendas, imagens de inspeção e leituras de sensores), substituindo três soluções isoladas por uma única infraestrutura de aprendizado reaproveitável.",
    barreiras:
      "A principal barreira tecnológica é garantir confiabilidade suficiente dos modelos preditivos para apoiar decisões operacionais críticas, considerando a heterogeneidade das bases de dados e a necessidade de validação estatística rigorosa antes da adoção em produção.",
    atividadesInovacao: agrupamentoC.relacaoAtividades,
    resultadosEsperados:
      "Maior acurácia preditiva na previsão de demanda, redução de defeitos não detectados na inspeção de qualidade e aumento da disponibilidade dos equipamentos por manutenção preditiva — resultados que, em conjunto, demonstram o avanço tecnológico obtido com a aplicação integrada de inteligência artificial às três frentes.",
    status: "aprovado",
    createdAt: daysAgo(55),
    updatedAt: daysAgo(20),
    decisoes: [
      {
        id: nextId("dec"),
        decisao: "aprovar",
        data: daysAgo(20),
        responsavel: ROLE_USERS.juridico.name,
        observacoes:
          "Comitê aprovou por unanimidade, considerando o potencial de ganho operacional.",
      },
    ],
    history: [
      seedHistory(
        ROLE_USERS.juridico.name,
        "criou o pré-projeto a partir do agrupamento",
        daysAgo(55),
      ),
      seedHistory(ROLE_USERS.juridico.name, "apresentou o pré-projeto ao comitê", daysAgo(21)),
      seedHistory(ROLE_USERS.juridico.name, "o comitê aprovou o pré-projeto", daysAgo(20)),
    ],
  };
  const projetoC: JuridicoProjeto = {
    id: nextId("pj"),
    preProjetoId: preProjetoC.id,
    agrupamentoId: agrupamentoC.id,
    iniciativaIds: clusterC,
    name: "Projeto — Plataformas de Dados e Inteligência Artificial",
    identificacao: gerarIdentificacaoProjeto(2025, INITIAL_JURIDICO_PROJETOS),
    ano: 2025,
    objetivos: preProjetoC.objetivoPrincipal,
    sections: gerarSecoesProjeto(
      preProjetoC,
      clusterC.map((id) => INITIAL_PROJECTS.find((p) => p.id === id)!),
    ),
    documents: [],
    status: "em_elaboracao",
    createdAt: daysAgo(20),
    updatedAt: daysAgo(20),
    submissions: [],
    // Evolução por trimestre — exemplo demonstrativo (ver escopo do Jurídico,
    // "Organização trimestral dos projetos"): descrição inicial no 1º
    // trimestre, atividades avançando no 2º, preservando ambos os registros.
    trimestres: [
      {
        id: nextId("tri"),
        ano: 2025,
        trimestre: 1,
        resumo:
          "Início do desenvolvimento dos três modelos de inteligência artificial (previsão de demanda, inspeção visual e manutenção preditiva). Recursos previstos: equipe de ciência de dados das três Diretorias e infraestrutura de processamento compartilhada.",
        createdAt: daysAgo(90),
        createdBy: ROLE_USERS.juridico.name,
      },
      {
        id: nextId("tri"),
        ano: 2025,
        trimestre: 2,
        resumo:
          "Modelos de previsão de demanda e inspeção visual em fase de validação estatística com dados reais. O modelo de manutenção preditiva iniciou a coleta de dados de sensores em campo. Recursos ajustados para incluir um especialista adicional em validação de modelos.",
        createdAt: daysAgo(20),
        createdBy: ROLE_USERS.juridico.name,
      },
    ],
    history: [
      seedHistory(
        ROLE_USERS.juridico.name,
        "criou o projeto a partir do pré-projeto aprovado pelo comitê",
        daysAgo(20),
      ),
    ],
  };
  preProjetoC.projetoId = projetoC.id;
  agrupamentoC.preProjetoId = preProjetoC.id;

  INITIAL_AGRUPAMENTOS.push(agrupamentoC);
  INITIAL_PRE_PROJETOS.push(preProjetoC);
  INITIAL_JURIDICO_PROJETOS.push(projetoC);

  // --- Projetos individuais, em diferentes estágios do fluxo com o MCTI ----

  function soloAgrupamentoEPreProjeto(
    nomeBase: string,
    iniciativaId: string,
    ano: number,
    diasAtras: number,
  ): { agrupamento: Agrupamento; preProjeto: PreProjeto } {
    const criadoEm = daysAgo(diasAtras + 10);
    const aprovadoEm = daysAgo(diasAtras + 5);
    const agrupamento: Agrupamento = {
      id: nextId("agr"),
      name: nomeBase,
      resumo: `Agrupamento individual criado manualmente a partir da iniciativa "${nomeBase}".`,
      objetivoComum: "Objetivo detalhado na ficha da iniciativa de origem.",
      relacaoAtividades: "Agrupamento de uma única iniciativa, sem relação com outras nesta etapa.",
      justificativa:
        "Iniciativa com escopo suficientemente consolidado para avaliação individual pelo comitê.",
      iniciativaIds: [iniciativaId],
      aiSuggested: false,
      createdAt: criadoEm,
      updatedAt: aprovadoEm,
      history: [
        seedHistory(ROLE_USERS.juridico.name, "criou o agrupamento manualmente", criadoEm),
        seedHistory(ROLE_USERS.juridico.name, "transformou o agrupamento em pré-projeto", criadoEm),
      ],
    };
    const preProjeto: PreProjeto = {
      id: nextId("prep"),
      agrupamentoId: agrupamento.id,
      name: `Pré-projeto — ${nomeBase}`,
      ano,
      resumoExecutivo: agrupamento.resumo,
      problema: "Detalhado a partir da ficha original encaminhada pela Controladoria.",
      oportunidade: "Detalhada a partir da ficha original encaminhada pela Controladoria.",
      objetivoPrincipal: agrupamento.objetivoComum,
      propostaInovacao: agrupamento.justificativa,
      elementoInovador: "Detalhado a partir da ficha original encaminhada pela Controladoria.",
      barreiras: "Detalhadas a partir da ficha original encaminhada pela Controladoria.",
      atividadesInovacao: agrupamento.relacaoAtividades,
      resultadosEsperados: "Detalhados a partir da ficha original encaminhada pela Controladoria.",
      status: "aprovado",
      createdAt: criadoEm,
      updatedAt: aprovadoEm,
      decisoes: [
        {
          id: nextId("dec"),
          decisao: "aprovar",
          data: aprovadoEm,
          responsavel: ROLE_USERS.juridico.name,
        },
      ],
      history: [
        seedHistory(
          ROLE_USERS.juridico.name,
          "criou o pré-projeto a partir do agrupamento",
          criadoEm,
        ),
        seedHistory(ROLE_USERS.juridico.name, "o comitê aprovou o pré-projeto", aprovadoEm),
      ],
    };
    agrupamento.preProjetoId = preProjeto.id;
    INITIAL_AGRUPAMENTOS.push(agrupamento);
    INITIAL_PRE_PROJETOS.push(preProjeto);
    return { agrupamento, preProjeto };
  }

  // Projeto X — finalizado, aguardando submissão ao MCTI.
  {
    const { agrupamento, preProjeto } = soloAgrupamentoEPreProjeto(
      "WMS CONNECT LOCAL 67 GESTÃO DE AMOSTRAS E EXPORTAÇÃO INTELIGENTE",
      protocoloId,
      2025,
      30,
    );
    const finalizadoEm = daysAgo(18);
    const projeto: JuridicoProjeto = {
      id: nextId("pj"),
      preProjetoId: preProjeto.id,
      agrupamentoId: agrupamento.id,
      iniciativaIds: [protocoloId],
      name: "Projeto — WMS CONNECT LOCAL 67 GESTÃO DE AMOSTRAS E EXPORTAÇÃO INTELIGENTE",
      identificacao: gerarIdentificacaoProjeto(2025, INITIAL_JURIDICO_PROJETOS),
      ano: 2025,
      objetivos: preProjeto.objetivoPrincipal,
      sections: gerarSecoesProjeto(preProjeto, [
        INITIAL_PROJECTS.find((p) => p.id === protocoloId)!,
      ]),
      documents: [
        {
          id: nextId("att"),
          name: "memorial-descritivo-protocolo.pdf",
          type: "pdf",
          uploadedAt: finalizadoEm,
          uploadedBy: ROLE_USERS.juridico.name,
          size: 820000,
        },
      ],
      status: "aguardando_submissao",
      createdAt: daysAgo(25),
      updatedAt: finalizadoEm,
      finalizadoEm,
      finalizadoPor: ROLE_USERS.juridico.name,
      submissions: [],
      trimestres: [
        {
          id: nextId("tri"),
          ano: 2025,
          trimestre: 4,
          resumo:
            "Protocolo de geração de rótulos e validação RFID finalizado tecnicamente; projeto aguardando submissão ao MCTI.",
          createdAt: daysAgo(20),
          createdBy: ROLE_USERS.juridico.name,
        },
      ],
      history: [
        seedHistory(
          ROLE_USERS.juridico.name,
          "criou o projeto a partir do pré-projeto aprovado pelo comitê",
          daysAgo(25),
        ),
        seedHistory(
          ROLE_USERS.juridico.name,
          'anexou o documento "memorial-descritivo-protocolo.pdf"',
          finalizadoEm,
        ),
        seedHistory(ROLE_USERS.juridico.name, "finalizou o projeto", finalizadoEm),
      ],
    };
    preProjeto.projetoId = projeto.id;
    INITIAL_JURIDICO_PROJETOS.push(projeto);
  }

  // Projeto Y — submetido ao MCTI, aguardando devolutiva (sem resultado).
  {
    const { agrupamento, preProjeto } = soloAgrupamentoEPreProjeto(
      "AUTOMATIZAÇÃO DA GERAÇÃO DE RÓTULOS PARA AMOSTRAS DE EXPORTAÇÃO COM INTEGRAÇÃO DE DADOS E VALIDAÇÃO RFID",
      reatorId,
      2026,
      45,
    );
    const finalizadoEm = daysAgo(16);
    const submissionDate = daysAgo(14);
    const projeto: JuridicoProjeto = {
      id: nextId("pj"),
      preProjetoId: preProjeto.id,
      agrupamentoId: agrupamento.id,
      iniciativaIds: [reatorId],
      name: "Projeto — AUTOMATIZAÇÃO DA GERAÇÃO DE RÓTULOS PARA AMOSTRAS DE EXPORTAÇÃO COM INTEGRAÇÃO DE DADOS E VALIDAÇÃO RFID",
      identificacao: gerarIdentificacaoProjeto(2026, INITIAL_JURIDICO_PROJETOS),
      ano: 2026,
      objetivos: preProjeto.objetivoPrincipal,
      sections: gerarSecoesProjeto(preProjeto, [INITIAL_PROJECTS.find((p) => p.id === reatorId)!]),
      documents: [],
      status: "submetido_mcti",
      createdAt: daysAgo(40),
      updatedAt: submissionDate,
      finalizadoEm,
      finalizadoPor: ROLE_USERS.juridico.name,
      submissions: [
        { numero: 1, submittedAt: submissionDate, submittedBy: ROLE_USERS.juridico.name },
      ],
      trimestres: [
        {
          id: nextId("tri"),
          ano: 2026,
          trimestre: 1,
          resumo:
            "Início dos ensaios comparativos entre o processo anterior e a solução em desenvolvimento, com definição dos recursos técnicos necessários.",
          createdAt: daysAgo(35),
          createdBy: ROLE_USERS.juridico.name,
        },
        {
          id: nextId("tri"),
          ano: 2026,
          trimestre: 2,
          resumo:
            "Avanço nos testes de validação de dados e ajustes no protocolo de integração RFID a partir dos primeiros resultados obtidos.",
          createdAt: daysAgo(25),
          createdBy: ROLE_USERS.juridico.name,
        },
        {
          id: nextId("tri"),
          ano: 2026,
          trimestre: 3,
          resumo: "Projeto finalizado tecnicamente e submetido ao MCTI; aguardando devolutiva.",
          createdAt: daysAgo(14),
          createdBy: ROLE_USERS.juridico.name,
        },
      ],
      history: [
        seedHistory(
          ROLE_USERS.juridico.name,
          "criou o projeto a partir do pré-projeto aprovado pelo comitê",
          daysAgo(40),
        ),
        seedHistory(ROLE_USERS.juridico.name, "finalizou o projeto", finalizadoEm),
        seedHistory(
          ROLE_USERS.juridico.name,
          "registrou a submissão do projeto ao MCTI",
          submissionDate,
        ),
      ],
    };
    preProjeto.projetoId = projeto.id;
    INITIAL_JURIDICO_PROJETOS.push(projeto);
  }

  // Projeto W — devolutiva negativa já registrada, pronto para reabrir e
  // preparar a segunda (e última) submissão.
  {
    const { agrupamento, preProjeto } = soloAgrupamentoEPreProjeto(
      "AUTOMAÇÃO NA LIBERAÇÃO DE PEDIDOS PARA FATURAMENTO",
      climaticosId,
      2025,
      70,
    );
    const finalizadoEm = daysAgo(52);
    const submissionDate = daysAgo(50);
    const resultDate = daysAgo(22);
    const devolutivaDocId = nextId("att");
    const projeto: JuridicoProjeto = {
      id: nextId("pj"),
      preProjetoId: preProjeto.id,
      agrupamentoId: agrupamento.id,
      iniciativaIds: [climaticosId],
      name: "Projeto — AUTOMAÇÃO NA LIBERAÇÃO DE PEDIDOS PARA FATURAMENTO",
      identificacao: gerarIdentificacaoProjeto(2025, INITIAL_JURIDICO_PROJETOS),
      ano: 2025,
      objetivos: preProjeto.objetivoPrincipal,
      sections: gerarSecoesProjeto(preProjeto, [
        INITIAL_PROJECTS.find((p) => p.id === climaticosId)!,
      ]),
      documents: [
        {
          id: devolutivaDocId,
          name: "devolutiva-mcti-camara-climatica.pdf",
          type: "pdf",
          uploadedAt: resultDate,
          uploadedBy: ROLE_USERS.juridico.name,
          size: 540000,
        },
      ],
      status: "nao_aprovado",
      createdAt: daysAgo(65),
      updatedAt: resultDate,
      finalizadoEm,
      finalizadoPor: ROLE_USERS.juridico.name,
      submissions: [
        {
          numero: 1,
          submittedAt: submissionDate,
          submittedBy: ROLE_USERS.juridico.name,
          resultado: "nao_aprovado",
          resultadoData: resultDate,
          devolutivaDocumentoId: devolutivaDocId,
          devolutivaResumo:
            "O MCTI considerou insuficiente a comprovação do caráter inovador da câmara de testes frente ao estado da técnica apresentado.",
        },
      ],
      trimestres: [
        {
          id: nextId("tri"),
          ano: 2025,
          trimestre: 2,
          resumo:
            "Desenvolvimento da câmara de testes climáticos acelerados, com definição dos parâmetros de ensaio e da equipe responsável.",
          createdAt: daysAgo(60),
          createdBy: ROLE_USERS.juridico.name,
        },
        {
          id: nextId("tri"),
          ano: 2025,
          trimestre: 3,
          resumo:
            "Projeto finalizado e submetido ao MCTI; devolutiva recebida apontando necessidade de melhor comprovação do caráter inovador frente ao estado da técnica.",
          createdAt: daysAgo(53),
          createdBy: ROLE_USERS.juridico.name,
        },
      ],
      history: [
        seedHistory(
          ROLE_USERS.juridico.name,
          "criou o projeto a partir do pré-projeto aprovado pelo comitê",
          daysAgo(65),
        ),
        seedHistory(ROLE_USERS.juridico.name, "finalizou o projeto", finalizadoEm),
        seedHistory(
          ROLE_USERS.juridico.name,
          "registrou a submissão do projeto ao MCTI",
          submissionDate,
        ),
        seedHistory(
          ROLE_USERS.juridico.name,
          "registrou a devolutiva do MCTI: projeto não aprovado",
          resultDate,
        ),
      ],
    };
    preProjeto.projetoId = projeto.id;
    INITIAL_JURIDICO_PROJETOS.push(projeto);
  }

  // Projeto Z — aprovado pelo MCTI no exercício atual, disponibilizando
  // automaticamente os dados financeiros para a Controladoria (ver aba
  // "Consolidação por projeto" em controladoria-valores.tsx).
  {
    const anoAtual = new Date().getFullYear();
    const { agrupamento, preProjeto } = soloAgrupamentoEPreProjeto(
      "APLICATIVO PARA CONFERÊNCIA NAS EXPEDIÇÕES",
      rfidId,
      anoAtual,
      90,
    );
    const finalizadoEm = daysAgo(78);
    const submissionDate = daysAgo(75);
    const resultDate = daysAgo(6);
    const devolutivaDocId = nextId("att");
    const projeto: JuridicoProjeto = {
      id: nextId("pj"),
      preProjetoId: preProjeto.id,
      agrupamentoId: agrupamento.id,
      iniciativaIds: [rfidId],
      name: "Projeto — APLICATIVO PARA CONFERÊNCIA NAS EXPEDIÇÕES",
      identificacao: gerarIdentificacaoProjeto(anoAtual, INITIAL_JURIDICO_PROJETOS),
      ano: anoAtual,
      objetivos: preProjeto.objetivoPrincipal,
      sections: gerarSecoesProjeto(preProjeto, [INITIAL_PROJECTS.find((p) => p.id === rfidId)!]),
      documents: [
        {
          id: devolutivaDocId,
          name: "devolutiva-mcti-rfid-expedicao.pdf",
          type: "pdf",
          uploadedAt: resultDate,
          uploadedBy: ROLE_USERS.juridico.name,
          size: 610000,
        },
      ],
      status: "aprovado",
      createdAt: daysAgo(85),
      updatedAt: resultDate,
      finalizadoEm,
      finalizadoPor: ROLE_USERS.juridico.name,
      submissions: [
        {
          numero: 1,
          submittedAt: submissionDate,
          submittedBy: ROLE_USERS.juridico.name,
          resultado: "aprovado",
          resultadoData: resultDate,
          devolutivaDocumentoId: devolutivaDocId,
          devolutivaResumo:
            "O MCTI aprovou integralmente o projeto, reconhecendo o caráter inovador das atividades apresentadas.",
        },
      ],
      trimestres: [
        {
          id: nextId("tri"),
          ano: anoAtual,
          trimestre: 1,
          resumo:
            "Início da avaliação de robótica colaborativa aplicada ao picking, com definição da equipe e dos recursos de automação necessários.",
          createdAt: daysAgo(80),
          createdBy: ROLE_USERS.juridico.name,
        },
        {
          id: nextId("tri"),
          ano: anoAtual,
          trimestre: 2,
          resumo:
            "Testes com o braço robótico colaborativo avançaram, com calibração das garras e integração inicial ao sistema de gestão de armazém.",
          createdAt: daysAgo(60),
          createdBy: ROLE_USERS.juridico.name,
        },
        {
          id: nextId("tri"),
          ano: anoAtual,
          trimestre: 3,
          resumo:
            "Projeto finalizado tecnicamente e submetido ao MCTI, consolidando os resultados obtidos nos testes de campo.",
          createdAt: daysAgo(40),
          createdBy: ROLE_USERS.juridico.name,
        },
        {
          id: nextId("tri"),
          ano: anoAtual,
          trimestre: 4,
          resumo:
            "Devolutiva do MCTI recebida com aprovação integral do projeto; consolidação final das informações técnicas e financeiras do período.",
          createdAt: daysAgo(5),
          createdBy: ROLE_USERS.juridico.name,
        },
      ],
      history: [
        seedHistory(
          ROLE_USERS.juridico.name,
          "criou o projeto a partir do pré-projeto aprovado pelo comitê",
          daysAgo(85),
        ),
        seedHistory(ROLE_USERS.juridico.name, "finalizou o projeto", finalizadoEm),
        seedHistory(
          ROLE_USERS.juridico.name,
          "registrou a submissão do projeto ao MCTI",
          submissionDate,
        ),
        seedHistory(
          ROLE_USERS.juridico.name,
          "registrou a devolutiva do MCTI: projeto aprovado",
          resultDate,
        ),
      ],
    };
    preProjeto.projetoId = projeto.id;
    INITIAL_JURIDICO_PROJETOS.push(projeto);
  }

  // Agrupamento manual com várias iniciativas — pré-projeto aguardando a
  // decisão do comitê (demonstra a situação "Aguardando aprovação" e o fluxo
  // de aprovar/recusar ao vivo — ver escopo do Jurídico, itens 13/14).
  {
    const paletesId = byName("AUTOMAÇÃO DO PROCESSO DE ENVIO DE PALETES PARA FILIAIS").id;
    const rastreamentoId = byName(
      "SISTEMA DE RASTREAMENTO RFID PARA CONTROLE DE PALETES EM TRÂNSITO ENTRE FILIAIS",
    ).id;
    const roteirizacaoId = byName(
      "OTIMIZAÇÃO DE ROTAS DE TRANSPORTE ENTRE FILIAIS COM ALGORITMOS DE ROTEIRIZAÇÃO",
    ).id;
    const criadoEm = daysAgo(16);
    const apresentadoEm = daysAgo(5);
    const agrupamentoLogistica: Agrupamento = {
      id: nextId("agr"),
      name: "Logística de Paletes entre Filiais",
      resumo:
        "Agrupamento de 3 iniciativas das Diretorias Engenharia de Produto, Automação e Processos Industriais, relacionadas pela modernização do ciclo logístico de paletes entre as filiais da empresa.",
      objetivoComum:
        "Consolidar, numa única frente, a redução de descarte, o rastreamento e a otimização de rotas no transporte de paletes entre filiais.",
      relacaoAtividades:
        "As iniciativas envolvem prototipagem de embalagem retornável, integração de leitores RFID e modelagem de algoritmos de roteirização — etapas complementares do mesmo ciclo logístico.",
      justificativa:
        "Agrupadas por tratarem, em conjunto, do mesmo problema de base: o alto custo e a baixa rastreabilidade do transporte de paletes entre filiais.",
      iniciativaIds: [paletesId, rastreamentoId, roteirizacaoId],
      aiSuggested: false,
      createdAt: criadoEm,
      updatedAt: apresentadoEm,
      history: [
        seedHistory(ROLE_USERS.juridico.name, "criou o agrupamento manualmente", criadoEm),
        seedHistory(ROLE_USERS.juridico.name, "transformou o agrupamento em pré-projeto", criadoEm),
      ],
    };
    const preProjetoLogistica: PreProjeto = {
      id: nextId("prep"),
      agrupamentoId: agrupamentoLogistica.id,
      name: "Pré-projeto — Logística de Paletes entre Filiais",
      ano: new Date().getFullYear(),
      resumoExecutivo:
        "Este pré-projeto consolida 3 iniciativas das Diretorias Engenharia de Produto, Automação e Processos Industriais, nascidas de forma independente mas relacionadas por um mesmo problema de fundo: o alto custo e a baixa rastreabilidade do ciclo logístico de paletes entre as filiais da empresa. A primeira iniciativa desenvolve uma embalagem retornável modular para reduzir o descarte de paletes descartáveis; a segunda instrumenta esses paletes com rastreamento RFID, dando visibilidade em tempo real da sua localização durante o transporte; e a terceira aplica algoritmos de roteirização para otimizar as rotas entre filiais, hoje definidas manualmente. Tratadas em conjunto, as três iniciativas deixam de ser melhorias pontuais e passam a compor um único avanço tecnológico: um ciclo logístico instrumentado, rastreável e otimizado algoritmicamente, o que justifica sua avaliação consolidada pelo comitê em vez do tratamento isolado de cada uma.",
      problema:
        "O transporte de paletes entre filiais hoje depende de embalagens descartáveis, rotas definidas manualmente e nenhum rastreamento da localização das unidades retornáveis em trânsito — não há, atualmente, um elemento tecnologicamente inovador que integre esses três aspectos do ciclo logístico. O desafio tecnológico está em conciliar, numa única solução, a durabilidade física da embalagem, a leitura confiável de RFID em condições de empilhamento variável e a geração automática de rotas eficientes.",
      oportunidade:
        "A oportunidade identificada é tratar o transporte de paletes entre filiais como um sistema único — embalagem retornável, rastreamento e roteirização — em vez de três iniciativas isoladas. O avanço pretendido em relação ao processo atual, inteiramente manual, é alcançar um ciclo logístico instrumentado, com paletes rastreáveis e rotas geradas algoritmicamente, reduzindo tanto o descarte quanto o custo de transporte.",
      objetivoPrincipal: agrupamentoLogistica.objetivoComum,
      propostaInovacao:
        "A proposta de desenvolvimento consolida as três frentes tecnológicas — prototipagem de embalagem modular, instrumentação por RFID e algoritmos de roteirização — como etapas de um mesmo avanço tecnológico aplicado à logística entre filiais, compartilhando aprendizados e infraestrutura entre si.",
      elementoInovador:
        "O elemento tecnologicamente inovador é o próprio palete instrumentado: uma unidade física modular e retornável, equipada com identificação RFID e cujo deslocamento alimenta, em tempo real, um algoritmo de roteirização — substituindo três soluções pontuais (embalagem, rastreamento e rotas) por um único ativo logístico inteligente.",
      barreiras:
        "As principais barreiras tecnológicas são garantir a leitura confiável das tags RFID sob diferentes condições de empilhamento e manuseio, e validar se as rotas geradas algoritmicamente se sustentam frente a variações reais de demanda entre as filiais — exigindo testes de campo antes da adoção em escala.",
      atividadesInovacao: agrupamentoLogistica.relacaoAtividades,
      resultadosEsperados:
        "Redução do descarte de embalagens, maior rastreabilidade dos paletes em trânsito e diminuição de deslocamentos redundantes — resultados que, em conjunto, demonstram o avanço tecnológico obtido com a integração das três iniciativas.",
      status: "aguardando_comite",
      createdAt: criadoEm,
      updatedAt: apresentadoEm,
      decisoes: [],
      history: [
        seedHistory(
          ROLE_USERS.juridico.name,
          "criou o pré-projeto a partir do agrupamento",
          criadoEm,
        ),
        seedHistory(ROLE_USERS.juridico.name, "apresentou o pré-projeto ao comitê", apresentadoEm),
      ],
    };
    agrupamentoLogistica.preProjetoId = preProjetoLogistica.id;
    INITIAL_AGRUPAMENTOS.push(agrupamentoLogistica);
    INITIAL_PRE_PROJETOS.push(preProjetoLogistica);
  }

  // Agrupamento individual recusado pelo comitê — demonstra a situação
  // "Recusado" com a justificativa registrada (ver escopo do Jurídico, itens
  // 13/14).
  {
    const arId = byName(
      "APLICATIVO DE REALIDADE AUMENTADA PARA TREINAMENTO DE OPERADORES DE MÁQUINAS",
    ).id;
    const criadoEm = daysAgo(40);
    const recusadoEm = daysAgo(22);
    const agrupamentoAr: Agrupamento = {
      id: nextId("agr"),
      name: "APLICATIVO DE REALIDADE AUMENTADA PARA TREINAMENTO DE OPERADORES DE MÁQUINAS",
      resumo:
        'Agrupamento individual criado manualmente a partir da iniciativa "APLICATIVO DE REALIDADE AUMENTADA PARA TREINAMENTO DE OPERADORES DE MÁQUINAS".',
      objetivoComum: "Objetivo detalhado na ficha da iniciativa de origem.",
      relacaoAtividades: "Agrupamento de uma única iniciativa, sem relação com outras nesta etapa.",
      justificativa:
        "Iniciativa com escopo suficientemente consolidado para avaliação individual pelo comitê.",
      iniciativaIds: [arId],
      aiSuggested: false,
      createdAt: criadoEm,
      updatedAt: recusadoEm,
      history: [
        seedHistory(ROLE_USERS.juridico.name, "criou o agrupamento manualmente", criadoEm),
        seedHistory(ROLE_USERS.juridico.name, "transformou o agrupamento em pré-projeto", criadoEm),
      ],
    };
    const preProjetoAr: PreProjeto = {
      id: nextId("prep"),
      agrupamentoId: agrupamentoAr.id,
      name: "Pré-projeto — Aplicativo de Realidade Aumentada para Treinamento de Operadores",
      ano: 2026,
      resumoExecutivo: agrupamentoAr.resumo,
      problema: "Detalhado a partir da ficha original encaminhada pela Controladoria.",
      oportunidade: "Detalhada a partir da ficha original encaminhada pela Controladoria.",
      objetivoPrincipal: agrupamentoAr.objetivoComum,
      propostaInovacao: agrupamentoAr.justificativa,
      elementoInovador: "Detalhado a partir da ficha original encaminhada pela Controladoria.",
      barreiras: "Detalhadas a partir da ficha original encaminhada pela Controladoria.",
      atividadesInovacao: agrupamentoAr.relacaoAtividades,
      resultadosEsperados: "Detalhados a partir da ficha original encaminhada pela Controladoria.",
      status: "recusado",
      createdAt: criadoEm,
      updatedAt: recusadoEm,
      decisoes: [
        {
          id: nextId("dec"),
          decisao: "recusar",
          data: recusadoEm,
          responsavel: ROLE_USERS.juridico.name,
          observacoes:
            "O comitê entendeu que a iniciativa, como descrita, não caracteriza um desafio tecnológico ou incerteza tecnológica compatíveis com os critérios da Lei do Bem — trata-se da aplicação de uma tecnologia de prateleira (realidade aumentada) a um processo de treinamento, sem evidências de um elemento tecnologicamente inovador a ser desenvolvido. Recomendou-se reencaminhar a iniciativa ao Jurídico para melhor caracterização antes de uma nova submissão.",
          comite: "Comitê de Inovação — 2ª sessão de 2026",
        },
      ],
      history: [
        seedHistory(
          ROLE_USERS.juridico.name,
          "criou o pré-projeto a partir do agrupamento",
          criadoEm,
        ),
        seedHistory(ROLE_USERS.juridico.name, "apresentou o pré-projeto ao comitê", daysAgo(25)),
        seedHistory(ROLE_USERS.juridico.name, "o comitê recusou o pré-projeto", recusadoEm),
      ],
    };
    agrupamentoAr.preProjetoId = preProjetoAr.id;
    INITIAL_AGRUPAMENTOS.push(agrupamentoAr);
    INITIAL_PRE_PROJETOS.push(preProjetoAr);
  }
})();

// --- Configuração Geral — cadastros básicos ------------------------------

// Semeado a partir das perguntas que já existem no sistema (QUESTIONS_*), só
// para que o cadastro já nasça com o conteúdo atual. Ver comentário em
// types.ts: ainda não integra com a ficha.
export const INITIAL_QUESTIONS: QuestionRecord[] = [
  ...QUESTIONS_INOVADOR.map((q) => ({ ...q, sectionKey: "inovador" as const })),
  ...QUESTIONS_BARREIRAS.map((q) => ({ ...q, sectionKey: "barreiras" as const })),
  ...QUESTIONS_METODOLOGIA.map((q) => ({ ...q, sectionKey: "metodologia" as const })),
];

export const INITIAL_JOB_ROLES: JobRole[] = [
  { id: nextId("cargo"), name: "Pesquisador", eligibleHoursPercent: 100 },
  { id: nextId("cargo"), name: "Industriário", eligibleHoursPercent: 30 },
  { id: nextId("cargo"), name: "Engenheiro", eligibleHoursPercent: 50 },
  { id: nextId("cargo"), name: "Analista", eligibleHoursPercent: 30 },
];
