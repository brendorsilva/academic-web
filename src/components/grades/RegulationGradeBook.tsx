import { useState } from "react";
import { format } from "date-fns";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Grade,
  GradeBook,
  GradeBookStudent,
  GradesService,
} from "@/services/grades.service";
import {
  GRADE_TYPES,
  GradeType,
  canLaunch,
  formatAverage,
  formatGrade,
  statusClass,
  statusLabel,
} from "@/utils/grading";

interface Props {
  gradeBook: GradeBook;
  onEdit: (student: GradeBookStudent, grade: Grade) => void;
  onSaved: () => void;
}

export function RegulationGradeBook({ gradeBook, onEdit, onSaved }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState<GradeType>("AV1");
  const [attempt, setAttempt] = useState(1);
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [values, setValues] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const currentAttempt = type === "RF" ? attempt : 1;
  const existingGrade = (student: GradeBookStudent) =>
    student.grades.find(
      (g) => g.type === type && g.attempt === currentAttempt,
    );
  // Próxima aplicação possível da RF na turma.
  const lastAttempt =
    Math.max(
      0,
      ...gradeBook.students.flatMap((s) => s.summary.rf.map((r) => r.attempt)),
    ) + 1;

  function open() {
    setType("AV1");
    setAttempt(1);
    setDate(format(new Date(), "yyyy-MM-dd"));
    setValues({});
    setIsOpen(true);
  }

  async function save() {
    // Só vai o que foi digitado e continua habilitado.
    const grades = gradeBook.students
      .filter(
        (s) =>
          (values[s.enrollmentSubjectId] ?? "") !== "" &&
          canLaunch(s.summary, type, currentAttempt),
      )
      .map((s) => ({
        enrollmentSubjectId: s.enrollmentSubjectId,
        value: Number(values[s.enrollmentSubjectId]),
      }));

    if (grades.length === 0) {
      toast.warning("Preencha ao menos uma nota antes de salvar.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await GradesService.batchUpsert({
        classSubjectId: gradeBook.classSubject.id,
        type,
        attempt: currentAttempt,
        date,
        grades,
      });
      toast.success(result.message || "Notas salvas com sucesso!");
      setIsOpen(false);
      onSaved();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Erro ao salvar as notas.");
    } finally {
      setIsSaving(false);
    }
  }

  const gradeButton = (student: GradeBookStudent, grade?: Grade) =>
    grade ? (
      <button
        key={grade.id}
        onClick={() => onEdit(student, grade)}
        className="inline-flex items-center gap-1 rounded-md bg-blue-100 text-blue-700 px-2 py-1 text-xs font-semibold hover:bg-blue-200"
        title="Clique para editar"
      >
        {formatGrade(grade.value)}
        <Pencil className="h-2.5 w-2.5 opacity-60" />
      </button>
    ) : (
      <span className="text-muted-foreground text-xs">—</span>
    );

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={open} className="gap-2">
          <Plus className="h-4 w-4" />
          Lançar Avaliação
        </Button>
      </div>

      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="h-11 px-4 text-left font-medium min-w-[200px]">
                Aluno
              </th>
              {["AV1", "R1", "AV2", "Média", "RF", "Nota final", "Situação"].map(
                (label) => (
                  <th key={label} className="h-11 px-3 text-center font-medium">
                    {label}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {gradeBook.students.map((student) => {
              const byType = (t: GradeType) =>
                student.grades.find((g) => g.type === t);
              const rf = student.grades
                .filter((g) => g.type === "RF")
                .sort((a, b) => (a.attempt ?? 1) - (b.attempt ?? 1));

              return (
                <tr key={student.enrollmentSubjectId} className="border-b">
                  <td className="p-3 font-medium">{student.studentName}</td>
                  <td className="p-3 text-center">
                    {gradeButton(student, byType("AV1"))}
                  </td>
                  <td className="p-3 text-center">
                    {gradeButton(student, byType("R1"))}
                  </td>
                  <td className="p-3 text-center">
                    {gradeButton(student, byType("AV2"))}
                  </td>
                  <td className="p-3 text-center">
                    {formatAverage(student.summary.average)}
                  </td>
                  <td className="p-3 text-center whitespace-nowrap space-x-1">
                    {rf.length > 0
                      ? rf.map((g) => gradeButton(student, g))
                      : gradeButton(student)}
                  </td>
                  <td className="p-3 text-center font-bold">
                    {formatAverage(student.summary.finalGrade)}
                  </td>
                  <td className="p-3 text-center">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold whitespace-nowrap ${statusClass(student.summary.status)}`}
                    >
                      {statusLabel(student.summary.status)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Lançar Avaliação</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <label className="space-y-1.5 text-sm font-medium">
              Tipo
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal"
                value={type}
                onChange={(e) => {
                  setType(e.target.value as GradeType);
                  setValues({});
                }}
              >
                {GRADE_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            {type === "RF" && (
              <label className="space-y-1.5 text-sm font-medium">
                Aplicação
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal"
                  value={attempt}
                  onChange={(e) => {
                    setAttempt(Number(e.target.value));
                    setValues({});
                  }}
                >
                  {Array.from({ length: lastAttempt }, (_, i) => i + 1).map(
                    (n) => (
                      <option key={n} value={n}>
                        {n}ª aplicação
                      </option>
                    ),
                  )}
                </select>
              </label>
            )}
            <label className="space-y-1.5 text-sm font-medium">
              Data
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
          </div>

          <p className="text-xs text-muted-foreground">
            Deixe em branco quem não realizou a avaliação. Alunos sem direito
            ficam desabilitados.
          </p>

          <table className="w-full text-sm">
            <tbody>
              {gradeBook.students.map((student) => {
                const existing = existingGrade(student);
                const allowed = canLaunch(
                  student.summary,
                  type,
                  currentAttempt,
                );

                return (
                  <tr key={student.enrollmentSubjectId} className="border-b">
                    <td className="px-3 py-2">
                      <span className="font-medium">{student.studentName}</span>
                      {existing && (
                        <span className="block text-xs text-amber-600">
                          Já lançada: {formatGrade(existing.value)} (será
                          substituída)
                        </span>
                      )}
                      {!allowed && (
                        <span className="block text-xs text-muted-foreground">
                          Sem direito a {type}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 w-32">
                      <Input
                        type="number"
                        min="0"
                        max={type === "R1" ? "9" : "10"}
                        step="0.01"
                        placeholder="—"
                        aria-label={`Nota de ${student.studentName}`}
                        className="h-8 text-center"
                        disabled={!allowed}
                        value={values[student.enrollmentSubjectId] ?? ""}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            [student.enrollmentSubjectId]: e.target.value,
                          }))
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button onClick={save} disabled={isSaving}>
              {isSaving ? "Salvando..." : "Salvar Notas"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
