import { createFileRoute } from "@tanstack/react-router";
import { JuridicoInformacoesFinanceiras } from "@/components/juridico/juridico-informacoes-financeiras";

export const Route = createFileRoute("/juridico/projetos/informacoes-financeiras")({
  head: () => ({
    meta: [{ title: "Informações financeiras — Jurídico | Lei do Bem" }],
  }),
  component: JuridicoInformacoesFinanceiras,
});
