import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Presentation,
  Send,
  X,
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
import { useProjectsStore } from "@/lib/store";
import { gerarSlides, type SlideContent } from "@/lib/apresentacao";
import { ROLE_USERS, type PreProjeto, type Project } from "@/lib/types";

export function JuridicoGerarApresentacao({ preProjeto }: { preProjeto: PreProjeto }) {
  const navigate = useNavigate();
  const projects = useProjectsStore((s) => s.projects);
  const agrupamentos = useProjectsStore((s) => s.agrupamentos);
  const registrarDecisaoComite = useProjectsStore((s) => s.registrarDecisaoComite);
  const agrupamento = agrupamentos.find((a) => a.id === preProjeto.agrupamentoId);
  const iniciativaIds = useMemo(() => agrupamento?.iniciativaIds ?? [], [agrupamento]);
  const membros = useMemo(
    () =>
      iniciativaIds.map((id) => projects.find((p) => p.id === id)).filter((p): p is Project => !!p),
    [iniciativaIds, projects],
  );
  // Estado local editável — parte da sugestão gerada pela IA, mas o usuário
  // pode ajustar pontos antes de gerar o arquivo (ver escopo do Jurídico,
  // "Gerar apresentação"). Os campos ficam fechados por padrão, só viram
  // editáveis ao clicar no ícone de editar do slide.
  const [slides, setSlides] = useState<SlideContent[]>(() =>
    gerarSlides(preProjeto, agrupamento, membros),
  );
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [gerando, setGerando] = useState(false);
  const [apresentando, setApresentando] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [recusarOpen, setRecusarOpen] = useState(false);
  const [motivoRecusa, setMotivoRecusa] = useState("");

  const updateSlide = (index: number, patch: Partial<SlideContent>) => {
    setSlides((s) => s.map((slide, i) => (i === index ? { ...slide, ...patch } : slide)));
  };

  const handleAprovar = () => {
    const projetoId = registrarDecisaoComite(
      preProjeto.id,
      "aprovar",
      ROLE_USERS.juridico.name,
      new Date().toISOString(),
    );
    setApresentando(false);
    if (projetoId) {
      toast.success("Pré-projeto aprovado — projeto criado.");
      navigate({ to: "/juridico/projetos/$id", params: { id: projetoId } });
      return;
    }
    toast.success("Decisão do comitê registrada.");
  };

  const handleConfirmarRecusa = () => {
    if (!motivoRecusa.trim()) {
      toast.error("Descreva o motivo da recusa.");
      return;
    }
    registrarDecisaoComite(
      preProjeto.id,
      "recusar",
      ROLE_USERS.juridico.name,
      new Date().toISOString(),
      motivoRecusa.trim(),
    );
    setRecusarOpen(false);
    setMotivoRecusa("");
    setApresentando(false);
    toast.success("Decisão do comitê registrada.");
    navigate({ to: "/juridico/pre-projetos/$id", params: { id: preProjeto.id } });
  };

  const handleGerarPptx = async () => {
    setGerando(true);
    try {
      // Import dinâmico — a biblioteca só é necessária quando o usuário pede
      // o arquivo, e nunca deve ser carregada durante SSR.
      const mod = await import("pptxgenjs");
      const PptxGenJS = mod.default ?? mod;
      const pptx = new PptxGenJS();
      slides.forEach((slide) => {
        const s = pptx.addSlide();
        s.addText(slide.title, { x: 0.5, y: 0.4, w: 9, h: 0.8, fontSize: 24, bold: true });
        if (slide.subtitle) {
          s.addText(slide.subtitle, {
            x: 0.5,
            y: 1.1,
            w: 9,
            h: 0.4,
            fontSize: 14,
            color: "666666",
          });
        }
        s.addText(
          slide.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
          { x: 0.5, y: slide.subtitle ? 1.7 : 1.3, w: 9, h: 4.6, fontSize: 14, valign: "top" },
        );
      });
      await pptx.writeFile({ fileName: `${preProjeto.name.slice(0, 60)}.pptx` });
      toast.success("Apresentação gerada.");
    } catch {
      toast.error("Não foi possível gerar o arquivo PPTX.");
    } finally {
      setGerando(false);
    }
  };

  return (
    <>
      <main className="mx-auto max-w-[1100px] px-6 py-8">
        <Link
          to="/juridico/pre-projetos/$id"
          params={{ id: preProjeto.id }}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> {preProjeto.name}
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Gerar apresentação</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pré-visualização dos slides gerados a partir dos dados do pré-projeto e das iniciativas
            que o compõem. A estrutura é flexível e reflete apenas as informações disponíveis no
            protótipo — revise o conteúdo abaixo antes de gerar o arquivo.
          </p>
        </div>

        <div className="mb-6 space-y-3">
          {slides.map((slide, i) => {
            const editing = editingIndex === i;
            return (
              <div key={i} className="rounded-lg border border-border bg-surface p-4">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                      {i + 1}
                    </span>
                    <h2 className="text-sm font-semibold text-foreground">
                      {editing ? "Editando slide" : slide.title}
                    </h2>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
                    onClick={() => setEditingIndex(editing ? null : i)}
                  >
                    {editing ? <Check className="size-3.5" /> : <Pencil className="size-3.5" />}
                  </Button>
                </div>

                {editing ? (
                  <div className="space-y-3 pl-8">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Título</Label>
                      <Input
                        value={slide.title}
                        onChange={(e) => updateSlide(i, { title: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Subtítulo</Label>
                      <Input
                        value={slide.subtitle ?? ""}
                        onChange={(e) => updateSlide(i, { subtitle: e.target.value || undefined })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Pontos (um por linha)</Label>
                      <Textarea
                        value={slide.bullets.join("\n")}
                        onChange={(e) =>
                          updateSlide(i, {
                            bullets: e.target.value.split("\n").filter((b) => b.trim() !== ""),
                          })
                        }
                        rows={Math.max(4, slide.bullets.length)}
                        className="resize-y"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    {slide.subtitle && (
                      <p className="mb-2 pl-8 text-xs text-muted-foreground">{slide.subtitle}</p>
                    )}
                    <ul className="list-disc space-y-1 pl-9 text-sm leading-relaxed text-foreground">
                      {slide.bullets.map((b, j) => (
                        <li key={j}>{b}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" className="gap-2" onClick={handleGerarPptx} disabled={gerando}>
            <Download className="size-4" /> {gerando ? "Gerando…" : "Gerar PPTX"}
          </Button>
          <Button
            className="gap-2"
            onClick={() => {
              setSlideIndex(0);
              setApresentando(true);
            }}
          >
            <Presentation className="size-4" /> APRESENTAR
          </Button>
        </div>
      </main>

      {apresentando && (
        <div className="fixed inset-0 z-40 flex flex-col bg-black/90 text-white">
          <div className="flex items-center justify-between gap-3 px-6 py-4">
            <div className="flex items-center gap-2">
              {preProjeto.status === "aguardando_comite" && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-2 border-white/30 bg-transparent text-white hover:bg-white/10"
                    onClick={() => setRecusarOpen(true)}
                  >
                    Recusar
                  </Button>
                  <Button size="sm" className="gap-2" onClick={handleAprovar}>
                    <Send className="size-4" /> Aprovar
                  </Button>
                </>
              )}
            </div>
            <Button
              size="icon"
              variant="ghost"
              className="text-white hover:bg-white/10"
              onClick={() => setApresentando(false)}
            >
              <X className="size-5" />
            </Button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-16">
            <Button
              size="icon"
              variant="ghost"
              className="absolute left-4 text-white hover:bg-white/10 disabled:opacity-30"
              disabled={slideIndex === 0}
              onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft className="size-8" />
            </Button>

            <div className="max-w-2xl text-center">
              <div className="mb-2 text-xs uppercase tracking-wider text-white/50">
                Slide {slideIndex + 1} de {slides.length}
              </div>
              <h2 className="text-3xl font-semibold">{slides[slideIndex].title}</h2>
              {slides[slideIndex].subtitle && (
                <p className="mt-2 text-white/70">{slides[slideIndex].subtitle}</p>
              )}
              <ul className="mt-6 list-disc space-y-2 pl-5 text-left text-lg leading-relaxed">
                {slides[slideIndex].bullets.map((b, j) => (
                  <li key={j}>{b}</li>
                ))}
              </ul>
            </div>

            <Button
              size="icon"
              variant="ghost"
              className="absolute right-4 text-white hover:bg-white/10 disabled:opacity-30"
              disabled={slideIndex === slides.length - 1}
              onClick={() => setSlideIndex((i) => Math.min(slides.length - 1, i + 1))}
            >
              <ChevronRight className="size-8" />
            </Button>
          </div>
        </div>
      )}

      <Dialog open={recusarOpen} onOpenChange={setRecusarOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Recusar pré-projeto</DialogTitle>
            <DialogDescription>
              Descreva o motivo da recusa para registrar a decisão do comitê.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Motivo da recusa</Label>
            <Textarea
              value={motivoRecusa}
              onChange={(e) => setMotivoRecusa(e.target.value)}
              rows={4}
              placeholder="Descreva o motivo da recusa."
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRecusarOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleConfirmarRecusa}>
              Confirmar recusa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
