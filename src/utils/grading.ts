// Tipos e rótulos do regulamento. O cálculo é feito somente na API.
export type GradingMode = "LEGACY" | "REGULATION";
export type GradeType = "AV1" | "AV2" | "R1" | "RF";
export type GradeStatus = "APPROVED" | "RECOVERY" | "IN_PROGRESS";

export interface GradeSummary {
  av1: number | null;
  r1: number | null;
  av2: number | null;
  average: number | null;
  rf: { attempt: number; value: number }[];
  finalGrade: number | null;
  status: GradeStatus | null;
}

export const GRADE_TYPES: { value: GradeType; label: string }[] = [
  { value: "AV1", label: "AV1" },
  { value: "AV2", label: "AV2" },
  { value: "R1", label: "R1 (reavaliação da AV1)" },
  { value: "RF", label: "RF (recuperação final)" },
];

const STATUS_LABELS: Record<GradeStatus, string> = {
  APPROVED: "Aprovado",
  RECOVERY: "Em recuperação",
  IN_PROGRESS: "Em andamento",
};

export const statusLabel = (status: GradeStatus | null): string =>
  status ? STATUS_LABELS[status] : "-";

export const statusClass = (status: GradeStatus | null): string => {
  if (status === "APPROVED") return "bg-green-100 text-green-700";
  if (status === "RECOVERY") return "bg-yellow-100 text-yellow-700";
  return "bg-muted text-muted-foreground";
};

/** Nota lançada: uma ou duas casas. */
export const formatGrade = (value: number | null): string =>
  value === null
    ? "-"
    : value.toLocaleString("pt-BR", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 2,
      });

/** Média e nota final: sempre duas casas. */
export const formatAverage = (value: number | null): string =>
  value === null
    ? "-"
    : value.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

export const gradeLabel = (grade: {
  name: string;
  type?: GradeType | null;
  attempt?: number;
}): string =>
  grade.type === "RF" ? `RF (${grade.attempt ?? 1}ª)` : grade.name;

/** Espelha a elegibilidade da API, apenas para desabilitar campos. */
export function canLaunch(
  summary: GradeSummary,
  type: GradeType,
  attempt: number,
): boolean {
  if (type === "AV1" || type === "AV2") return true;
  if (type === "R1") {
    return summary.r1 !== null || (summary.av1 !== null && summary.av1 <= 6);
  }
  if (summary.rf.some((r) => r.attempt === attempt)) return true;
  return (
    summary.finalGrade !== null &&
    summary.finalGrade < 6 &&
    (attempt === 1 || summary.rf.some((r) => r.attempt === attempt - 1))
  );
}
