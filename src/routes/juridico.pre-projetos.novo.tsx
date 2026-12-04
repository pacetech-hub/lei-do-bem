import { createFileRoute } from "@tanstack/react-router";
import { JuridicoNovoPreProjeto } from "@/components/juridico/juridico-novo-pre-projeto";

export const Route = createFileRoute("/juridico/pre-projetos/novo")({
  head: () => ({
    meta: [{ title: "Novo pré-projeto — Jurídico | Lei do Bem" }],
  }),
  component: JuridicoNovoPreProjeto,
});
