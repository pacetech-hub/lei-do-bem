import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Download, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useProjectsStore } from "@/lib/store";
import { gerarSlides, type SlideContent } from "@/lib/apresentacao";
import type { PreProjeto, Project } from "@/lib/types";

export function JuridicoGerarApresentacao({ preProjeto }: { preProjeto: PreProjeto }) {
  const projects = useProjectsStore((s) => s.projects);
  const agrupamentos = useProjectsStore((s) => s.agrupamentos);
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

  const updateSlide = (index: number, patch: Partial<SlideContent>) => {
    setSlides((s) => s.map((slide, i) => (i === index ? { ...slide, ...patch } : slide)));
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

      <div className="flex justify-end">
        <Button className="gap-2" onClick={handleGerarPptx} disabled={gerando}>
          <Download className="size-4" /> {gerando ? "Gerando…" : "Gerar arquivo PPTX"}
        </Button>
      </div>
    </main>
  );
}
