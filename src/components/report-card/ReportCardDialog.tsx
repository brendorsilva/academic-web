import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ReportCard,
  ReportCardsService,
} from "@/services/report-cards.service";
import { exportReportCardPdf } from "@/utils/report-card-pdf";

interface ReportCardDialogProps {
  /** Aluno selecionado; `null` mantém o diálogo fechado. */
  studentId: string | null;
  studentName?: string;
  onClose: () => void;
}

export function ReportCardDialog({
  studentId,
  studentName,
  onClose,
}: ReportCardDialogProps) {
  const [year, setYear] = useState<number>();
  const [card, setCard] = useState<ReportCard | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setYear(undefined);
    setCard(null);
  }, [studentId]);

  useEffect(() => {
    if (!studentId) return;
    let cancelled = false;
    setIsLoading(true);

    ReportCardsService.getByStudent(studentId, year)
      .then((data) => {
        if (!cancelled) setCard(data);
      })
      .catch(() => {
        if (cancelled) return;
        setCard(null);
        toast.error("Erro ao carregar o boletim.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [studentId, year]);

  const hasContent = !!card && card.terms.length > 0;

  return (
    <Dialog open={!!studentId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Boletim anual</DialogTitle>
          <DialogDescription>
            {card?.student.fullName ?? studentName ?? "Aluno"}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center p-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : !card ? (
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar o boletim.
          </p>
        ) : card.availableYears.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Este aluno não possui matrículas para emitir boletim.
          </p>
        ) : (
          <div className="space-y-3">
            <label className="block text-sm font-medium">
              Ano letivo
              <select
                className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={card.year ?? ""}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {card.availableYears.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {card.terms.map((term) => (
                <li key={`${term.periodId}-${term.classGroupName}-${term.courseName}`}>
                  {term.periodName} - {term.classGroupName}:{" "}
                  {term.subjects.length} disciplina(s)
                </li>
              ))}
            </ul>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <Button
            disabled={isLoading || !hasContent}
            onClick={() => card && exportReportCardPdf(card)}
          >
            <Download className="mr-2 h-4 w-4" />
            Baixar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
