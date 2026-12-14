import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api, { cachedGet } from "@/lib/api";
import {
  DEFAULT_ASSESSMENT_WEIGHTS,
  getCurrentYearMonth,
  type AssessmentDepartmentsResponse,
  type AssessmentHeroSummary,
  type AssessmentIndividualsResponse,
  type AssessmentReportRow,
  type AssessmentReportsResponse,
  type AssessmentRow,
  type AssessmentWeights,
  type DepartmentAssessmentRow,
} from "./assessmentTypes";

export type AssessmentTabKey = "department" | "individual" | "report";

const EMPTY_SUMMARY: AssessmentHeroSummary = {
  employees: 0,
  jobs: 0,
  done: 0,
  achievedPoints: 0,
  departments: 0,
};

export function useAssessmentData(activeTab: AssessmentTabKey) {
  const [summary, setSummary] = useState<AssessmentHeroSummary>(EMPTY_SUMMARY);
  const [departmentRows, setDepartmentRows] = useState<DepartmentAssessmentRow[]>([]);
  const [individualRows, setIndividualRows] = useState<AssessmentRow[]>([]);
  const [individualDepartments, setIndividualDepartments] = useState<string[]>([]);
  const [reportRows, setReportRows] = useState<AssessmentReportRow[]>([]);
  const [avicennaCategories, setAvicennaCategories] = useState<string[]>([]);
  const [availableMonthsRaw, setAvailableMonthsRaw] = useState<string[]>([]);
  const [avicennaMonth, setAvicennaMonth] = useState<string>("all");
  const [assessmentWeights, setAssessmentWeights] = useState<AssessmentWeights>(
    DEFAULT_ASSESSMENT_WEIGHTS,
  );
  const [canEdit, setCanEdit] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const noteTimersRef = useRef<Map<string, number>>(new Map());
  const weightTimerRef = useRef<number | null>(null);

  const refreshActiveTab = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    const monthParam = encodeURIComponent(avicennaMonth || "all");

    const load = async () => {
      if (activeTab === "department") {
        const res = await cachedGet<AssessmentDepartmentsResponse>(
          "/assessment/departments",
        );
        if (!active) return;
        setSummary(res.data?.summary || EMPTY_SUMMARY);
        setDepartmentRows(
          Array.isArray(res.data?.departments) ? res.data.departments : [],
        );
        setCanEdit(Boolean(res.data?.canEdit));
        return;
      }

      if (activeTab === "individual") {
        const res = await cachedGet<AssessmentIndividualsResponse>(
          `/assessment/individuals?month=${monthParam}&schema=4`,
        );
        if (!active) return;
        setSummary(res.data?.summary || EMPTY_SUMMARY);
        setIndividualRows(
          Array.isArray(res.data?.individuals) ? res.data.individuals : [],
        );
        setIndividualDepartments(
          Array.isArray(res.data?.departments) ? res.data.departments : [],
        );
        setAvicennaCategories(
          Array.isArray(res.data?.avicennaCategories)
            ? res.data.avicennaCategories
            : [],
        );
        const availableMonths = Array.isArray(res.data?.availableMonths)
          ? res.data.availableMonths
          : [];
        if (
          avicennaMonth !== "all" &&
          availableMonths.length > 0 &&
          !availableMonths.includes(avicennaMonth)
        ) {
          setAvicennaMonth(availableMonths[0]);
        }
        setCanEdit(Boolean(res.data?.canEdit));
        return;
      }

      const res = await cachedGet<AssessmentReportsResponse>(
        `/assessment/reports?month=${monthParam}`,
      );
      if (!active) return;
      setSummary(res.data?.summary || EMPTY_SUMMARY);
      setReportRows(Array.isArray(res.data?.rows) ? res.data.rows : []);
      if (res.data?.weights) {
        setAssessmentWeights(res.data.weights);
      }
      setAvicennaCategories(
        Array.isArray(res.data?.categories) ? res.data.categories : [],
      );
      setAvailableMonthsRaw(
        Array.isArray(res.data?.availableMonths) ? res.data.availableMonths : [],
      );
      const availableMonths = Array.isArray(res.data?.availableMonths)
        ? res.data.availableMonths
        : [];
      if (
        avicennaMonth !== "all" &&
        availableMonths.length > 0 &&
        !availableMonths.includes(avicennaMonth)
      ) {
        setAvicennaMonth(availableMonths[0]);
      }
      setCanEdit(Boolean(res.data?.canEdit));
    };

    load()
      .catch(() => {
        if (active) setError("Data penilaian belum dapat dimuat.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab, avicennaMonth, reloadNonce]);

  useEffect(
    () => () => {
      noteTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      if (weightTimerRef.current !== null) {
        window.clearTimeout(weightTimerRef.current);
      }
    },
    [],
  );

  const availableAvicennaMonths = useMemo(() => {
    const currentMonth = getCurrentYearMonth();
    const set = new Set<string>([currentMonth, ...availableMonthsRaw]);
    if (avicennaMonth && avicennaMonth !== "all") set.add(avicennaMonth);
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [availableMonthsRaw, avicennaMonth]);

  const updateAssessmentNote = useCallback(
    (scope: "department" | "individual", targetId: string, note: string) => {
      if (!canEdit) return;

      if (scope === "department") {
        setDepartmentRows((prev) =>
          prev.map((row) => (row.id === targetId ? { ...row, note } : row)),
        );
      } else {
        setIndividualRows((prev) =>
          prev.map((row) => (row.id === targetId ? { ...row, note } : row)),
        );
      }

      const timerKey = `${scope}:${targetId}`;
      const existingTimer = noteTimersRef.current.get(timerKey);
      if (existingTimer) window.clearTimeout(existingTimer);

      const nextTimer = window.setTimeout(() => {
        noteTimersRef.current.delete(timerKey);
        api
          .put("/assessment/notes", { scope, targetId, note })
          .catch(() => {
            refreshActiveTab();
          });
      }, 450);

      noteTimersRef.current.set(timerKey, nextTimer);
    },
    [canEdit, refreshActiveTab],
  );

  const updateAssessmentWeight = useCallback(
    (key: keyof AssessmentWeights, value: number) => {
      if (!canEdit) return;

      const clamped = Math.min(
        100,
        Math.max(0, Number.isFinite(value) ? Math.round(value) : 0),
      );
      setAssessmentWeights((current) => {
        const next = { ...current, [key]: clamped };

        if (weightTimerRef.current !== null) {
          window.clearTimeout(weightTimerRef.current);
        }

        weightTimerRef.current = window.setTimeout(() => {
          weightTimerRef.current = null;
          api
            .put<AssessmentWeights>("/assessment/weights", next)
            .then(() => refreshActiveTab())
            .catch(() => refreshActiveTab());
        }, 400);

        return next;
      });
    },
    [canEdit, refreshActiveTab],
  );

  const updateBoardAccuracy = useCallback(
    async (boardId: string, stars: number) => {
      if (!canEdit) return;
      await api.put(`/assessment/board-accuracy/${boardId}`, { stars });
      refreshActiveTab();
    },
    [canEdit, refreshActiveTab],
  );

  return {
    summary,
    departmentRows,
    individualRows,
    individualDepartments,
    reportRows,
    avicennaCategories,
    avicennaMonth,
    setAvicennaMonth,
    availableAvicennaMonths,
    assessmentWeights,
    canEdit,
    isLoading,
    error,
    updateAssessmentNote,
    updateAssessmentWeight,
    updateBoardAccuracy,
  };
}
