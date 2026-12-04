import { api } from "./api";

export interface ReportCardGrade {
  name: string;
  value: number;
  period: number | null;
  date: string;
}

export interface ReportCardSubject {
  name: string;
  code: string;
  workload: number;
  teacherName: string | null;
  grades: ReportCardGrade[];
  attendance: {
    totalClasses: number;
    absences: number;
    percentage: number | null;
  };
}

export interface ReportCardTerm {
  periodId: string;
  periodName: string;
  classGroupName: string;
  courseName: string;
  assessmentPeriods: { period: number | null; label: string }[];
  subjects: ReportCardSubject[];
}

export interface ReportCard {
  student: { id: string; fullName: string; enrollmentNumber: string | null };
  year: number | null;
  availableYears: number[];
  terms: ReportCardTerm[];
}

export const ReportCardsService = {
  getByStudent: async (studentId: string, year?: number): Promise<ReportCard> => {
    const response = await api.get<ReportCard>(
      `/report-cards/students/${studentId}`,
      { params: { year } },
    );
    return response.data;
  },
};
