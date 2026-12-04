import { describe, expect, it } from "vitest";
import type { ReportCardTerm } from "@/services/report-cards.service";
import { buildTermTables, reportCardFileName } from "./report-card-pdf";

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
      gradingMode: "LEGACY",
      summary: { av1: null, r1: null, av2: null, average: 7.25, rf: [], finalGrade: null, status: null },
      grades: [
        { name: "AV1", value: 5.5, period: 1, date: "2026-04-10", type: null, attempt: 1 },
        { name: "R1", value: 9, period: 1, date: "2026-05-10", type: null, attempt: 1 },
      ],
      attendance: { totalClasses: 8, absences: 1, percentage: 87.5 },
    },
    {
      name: "Ética",
      code: "ETI",
      workload: 40,
      teacherName: null,
      gradingMode: "LEGACY",
      summary: { av1: null, r1: null, av2: null, average: null, rf: [], finalGrade: null, status: null },
      grades: [],
      attendance: { totalClasses: 0, absences: 0, percentage: null },
    },
  ],
};

describe("buildTermTables - modelo antigo", () => {
  const [table] = buildTermTables(term);

  it("tem uma coluna por período e a média, sem situação", () => {
    expect(table.head).toEqual([
      "Disciplina",
      "Professor",
      "CH",
      "1º Semestre",
      "2º Semestre",
      "Média",
      "Aulas",
      "Faltas",
      "Freq.",
    ]);
  });

  it("lista as notas como lançadas, em formato pt-BR", () => {
    expect(table.body[0]).toEqual([
      "Lógica",
      "Ana",
      "60h",
      "AV1: 5,5\nR1: 9,0",
      "-",
      "7,25",
      "8",
      "1",
      "87,5%",
    ]);
  });

  it("preenche com hífen o que não existe", () => {
    expect(table.body[1]).toEqual([
      "Ética",
      "-",
      "40h",
      "-",
      "-",
      "-",
      "0",
      "0",
      "-",
    ]);
  });
});

describe("buildTermTables - regulamento", () => {
  const regulationTerm: ReportCardTerm = {
    ...term,
    subjects: [
      {
        ...term.subjects[0],
        gradingMode: "REGULATION",
        grades: [],
        summary: {
          av1: 4,
          r1: 5,
          av2: 6,
          average: 5.5,
          rf: [
            { attempt: 1, value: 4 },
            { attempt: 2, value: 7 },
          ],
          finalGrade: 7,
          status: "APPROVED",
        },
      },
      term.subjects[1],
    ],
  };

  it("separa as disciplinas do regulamento em tabela própria", () => {
    const tables = buildTermTables(regulationTerm);
    expect(tables.map((t) => t.mode)).toEqual(["REGULATION", "LEGACY"]);
    expect(tables[0].body[0].slice(3, 10)).toEqual([
      "4,0",
      "5,0",
      "6,0",
      "5,50",
      "4,0 / 7,0",
      "7,00",
      "Aprovado",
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
