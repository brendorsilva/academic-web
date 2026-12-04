import { describe, expect, it } from "vitest";
import { canLaunch, formatAverage, type GradeSummary } from "./grading";

const summary = (over: Partial<GradeSummary> = {}): GradeSummary => ({
  av1: null,
  r1: null,
  av2: null,
  average: null,
  rf: [],
  finalGrade: null,
  status: "IN_PROGRESS",
  ...over,
});

describe("canLaunch", () => {
  it("libera R1 somente com AV1 até 6,0", () => {
    expect(canLaunch(summary(), "R1", 1)).toBe(false);
    expect(canLaunch(summary({ av1: 6 }), "R1", 1)).toBe(true);
    expect(canLaunch(summary({ av1: 6.01 }), "R1", 1)).toBe(false);
  });

  it("libera RF em sequência e só abaixo de 6,0", () => {
    const low = summary({ finalGrade: 4 });
    expect(canLaunch(low, "RF", 1)).toBe(true);
    expect(canLaunch(low, "RF", 2)).toBe(false);
    expect(canLaunch(summary({ finalGrade: 6 }), "RF", 1)).toBe(false);
  });

  it("permite corrigir o que já foi lançado", () => {
    const done = summary({ finalGrade: 7, rf: [{ attempt: 1, value: 7 }] });
    expect(canLaunch(done, "RF", 1)).toBe(true);
  });
});

describe("formatAverage", () => {
  it("usa duas casas em pt-BR", () => {
    expect(formatAverage(6)).toBe("6,00");
    expect(formatAverage(null)).toBe("-");
  });
});
