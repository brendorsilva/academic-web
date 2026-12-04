import { describe, expect, it } from "vitest";
import type { ReportCardTerm } from "@/services/report-cards.service";
import { buildTermTable, reportCardFileName } from "./report-card-pdf";

const term: ReportCardTerm = {
  periodId: "p1",
  periodName: "Ano Letivo 2026",
  classGroupName: "1º Ano",
  courseName: "Filosofia",
  assessmentPeriods: [
    { period: 1, label: "1º Semestre" },
    { period: 2, label: "2º Semestre" },
  ],
  subjects: [
    {
      name: "Lógica",
      code: "LOG",
      workload: 60,
      teacherName: "Ana",
      grades: [
        { name: "AV1", value: 5.5, period: 1, date: "2026-04-10" },
        { name: "R1", value: 9, period: 1, date: "2026-05-10" },
      ],
      attendance: { totalClasses: 8, absences: 1, percentage: 87.5 },
    },
    {
      name: "Ética",
      code: "ETI",
      workload: 40,
      teacherName: null,
      grades: [],
      attendance: { totalClasses: 0, absences: 0, percentage: null },
    },
  ],
};

describe("buildTermTable", () => {
  it("monta uma coluna por período avaliativo, sem média nem situação", () => {
    expect(buildTermTable(term).head).toEqual([
      "Disciplina",
      "Professor",
      "CH",
      "1º Semestre",
      "2º Semestre",
      "Aulas",
      "Faltas",
      "Freq.",
    ]);
  });

  it("lista as notas como lançadas, em formato pt-BR", () => {
    expect(buildTermTable(term).body[0]).toEqual([
      "Lógica",
      "Ana",
      "60h",
      "AV1: 5,5\nR1: 9,0",
      "-",
      "8",
      "1",
      "87,5%",
    ]);
  });

  it("preenche com hífen o que não existe", () => {
    expect(buildTermTable(term).body[1]).toEqual([
      "Ética",
      "-",
      "40h",
      "-",
      "-",
      "0",
      "0",
      "-",
    ]);
  });
});

describe("reportCardFileName", () => {
  it("remove acentos e caracteres especiais", () => {
    expect(reportCardFileName("João D'Ávila", 2026)).toBe(
      "boletim_2026_Joao_D_Avila.pdf",
    );
  });
});
