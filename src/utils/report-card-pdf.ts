import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type {
  ReportCard,
  ReportCardSubject,
  ReportCardTerm,
} from "@/services/report-cards.service";
import { formatAverage, formatGrade, statusLabel } from "./grading";
import { addInstitutionalHeader } from "./pdf-institutional-header";

const attendanceCells = ({ attendance }: ReportCardSubject) => [
  String(attendance.totalClasses),
  String(attendance.absences),
  attendance.percentage === null
    ? "-"
    : `${attendance.percentage.toLocaleString("pt-BR")}%`,
];

const subjectCells = (subject: ReportCardSubject) => [
  subject.name,
  subject.teacherName ?? "-",
  `${subject.workload}h`,
];

const ATTENDANCE_HEAD = ["Aulas", "Faltas", "Freq."];

function legacyTable(term: ReportCardTerm, subjects: ReportCardSubject[]) {
  return {
    mode: "LEGACY" as const,
    head: [
      "Disciplina",
      "Professor",
      "CH",
      ...term.assessmentPeriods.map((p) => p.label),
      "Média",
      ...ATTENDANCE_HEAD,
    ],
    body: subjects.map((subject) => [
      ...subjectCells(subject),
      ...term.assessmentPeriods.map(
        ({ period }) =>
          subject.grades
            .filter((g) => g.period === period)
            .map((g) => `${g.name}: ${formatGrade(g.value)}`)
            .join("\n") || "-",
      ),
      formatAverage(subject.summary.average),
      ...attendanceCells(subject),
    ]),
  };
}

function regulationTable(subjects: ReportCardSubject[]) {
  return {
    mode: "REGULATION" as const,
    head: [
      "Disciplina",
      "Professor",
      "CH",
      "AV1",
      "R1",
      "AV2",
      "Média",
      "RF",
      "Nota final",
      "Situação",
      ...ATTENDANCE_HEAD,
    ],
    body: subjects.map((subject) => {
      const { summary } = subject;
      return [
        ...subjectCells(subject),
        formatGrade(summary.av1),
        formatGrade(summary.r1),
        formatGrade(summary.av2),
        formatAverage(summary.average),
        summary.rf.map((r) => formatGrade(r.value)).join(" / ") || "-",
        formatAverage(summary.finalGrade),
        statusLabel(summary.status),
        ...attendanceCells(subject),
      ];
    }),
  };
}

/** Uma tabela por modelo de avaliação presente no período letivo. */
export function buildTermTables(term: ReportCardTerm) {
  const regulation = term.subjects.filter((s) => s.gradingMode === "REGULATION");
  const legacy = term.subjects.filter((s) => s.gradingMode !== "REGULATION");

  return [
    ...(regulation.length > 0 ? [regulationTable(regulation)] : []),
    ...(legacy.length > 0 ? [legacyTable(term, legacy)] : []),
  ];
}

export function reportCardFileName(studentName: string, year: number): string {
  const slug = studentName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return `boletim_${year}_${slug}.pdf`;
}

export function createReportCardPdf(card: ReportCard): jsPDF {
  const doc = new jsPDF({ orientation: "landscape" });
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = addInstitutionalHeader(doc);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(`Boletim Escolar - Ano Letivo ${card.year}`, 14, y + 2);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Aluno(a): ${card.student.fullName}`, 14, y + 10);
  doc.text(`Matrícula: ${card.student.enrollmentNumber ?? "-"}`, 14, y + 15);
  y += 23;

  for (const term of card.terms) {
    // Evita título de período órfão no rodapé da página.
    if (y > pageHeight - 50) {
      doc.addPage();
      y = 18;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    const title = `${term.periodName}  |  ${term.courseName}  |  Turma: ${term.classGroupName}`;
    const lines: string[] = doc.splitTextToSize(title, pageWidth - 28);
    doc.text(lines, 14, y);

    y += lines.length * 4.5;

    for (const { head, body } of buildTermTables(term)) {
      autoTable(doc, {
        startY: y,
        margin: { left: 14, right: 14, bottom: 18 },
        head: [head],
        body,
        theme: "grid",
        rowPageBreak: "avoid",
        styles: { fontSize: 8, cellPadding: 2, valign: "middle" },
        headStyles: { fillColor: [59, 130, 246], fontStyle: "bold" },
        columnStyles: { 0: { cellWidth: 50 } },
      });
      y =
        (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable
          .finalY + 6;
    }
    y += 4;
  }

  // Linha de assinatura ao final do documento.
  if (y > pageHeight - 30) {
    doc.addPage();
    y = 18;
  }
  const lineY = y + 12;
  doc.setDrawColor(60);
  doc.line(pageWidth / 2 - 45, lineY, pageWidth / 2 + 45, lineY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(0);
  doc.text("Diretor de Estudos", pageWidth / 2, lineY + 5, {
    align: "center",
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(140);
    doc.text(
      `Notas conforme lançadas no sistema. Médias sem arredondamento. Gerado em ${new Date().toLocaleDateString("pt-BR")}.`,
      14,
      pageHeight - 8,
    );
    doc.text(`Página ${page} de ${pages}`, pageWidth - 14, pageHeight - 8, {
      align: "right",
    });
  }

  return doc;
}

export function exportReportCardPdf(card: ReportCard): void {
  if (card.year === null) return;
  createReportCardPdf(card).save(
    reportCardFileName(card.student.fullName, card.year),
  );
}
