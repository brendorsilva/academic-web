import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type {
  ReportCard,
  ReportCardTerm,
} from "@/services/report-cards.service";
import { addInstitutionalHeader } from "./pdf-institutional-header";

const formatGrade = (value: number) =>
  value.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });

export function buildTermTable(term: ReportCardTerm) {
  const head = [
    "Disciplina",
    "Professor",
    "CH",
    ...term.assessmentPeriods.map((p) => p.label),
    "Aulas",
    "Faltas",
    "Freq.",
  ];

  const body = term.subjects.map((subject) => [
    subject.name,
    subject.teacherName ?? "-",
    `${subject.workload}h`,
    ...term.assessmentPeriods.map(
      ({ period }) =>
        subject.grades
          .filter((g) => g.period === period)
          .map((g) => `${g.name}: ${formatGrade(g.value)}`)
          .join("\n") || "-",
    ),
    String(subject.attendance.totalClasses),
    String(subject.attendance.absences),
    subject.attendance.percentage === null
      ? "-"
      : `${subject.attendance.percentage.toLocaleString("pt-BR")}%`,
  ]);

  return { head, body };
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
  const doc = new jsPDF();
  const pageHeight = doc.internal.pageSize.height;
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
    const lines: string[] = doc.splitTextToSize(title, 182);
    doc.text(lines, 14, y);

    const { head, body } = buildTermTable(term);
    autoTable(doc, {
      startY: y + lines.length * 4.5,
      margin: { left: 14, right: 14, bottom: 18 },
      head: [head],
      body,
      theme: "grid",
      rowPageBreak: "avoid",
      styles: { fontSize: 8, cellPadding: 2, valign: "middle" },
      headStyles: { fillColor: [59, 130, 246], fontStyle: "bold" },
      columnStyles: { 0: { cellWidth: 40 } },
    });

    y =
      (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 10;
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(140);
    doc.text(
      `Notas conforme lançadas no sistema. Gerado em ${new Date().toLocaleDateString("pt-BR")}.`,
      14,
      pageHeight - 8,
    );
    doc.text(`Página ${page} de ${pages}`, 196, pageHeight - 8, {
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
