"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ApplicationRow } from "@/db/schema";
import type { DashboardStats } from "@/lib/applications-service";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export type SortColumn =
  | "totalScore"
  | "createdAt"
  | "incomePerCapita"
  | "fullName";

export function useApplications(
  initialItems: ApplicationRow[],
  initialPagination: PaginationMeta,
  initialStats: DashboardStats
) {
  const [items, setItems] = useState<ApplicationRow[]>(initialItems);
  const [pagination, setPagination] =
    useState<PaginationMeta>(initialPagination);
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [workflowStatus, setWorkflowStatus] = useState("ALL");
  const [recommendation, setRecommendation] = useState("ALL");
  const [finalDecision, setFinalDecision] = useState("ALL");
  const [anomalyOnly, setAnomalyOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortColumn>("totalScore");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const isFirstRender = useRef(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "20",
      sortBy,
      sortDir,
    });
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    if (workflowStatus !== "ALL") params.set("workflowStatus", workflowStatus);
    if (recommendation !== "ALL") params.set("recommendation", recommendation);
    if (finalDecision !== "ALL") params.set("finalDecision", finalDecision);
    if (anomalyOnly) params.set("anomalyOnly", "true");
    return params.toString();
  }, [
    page,
    sortBy,
    sortDir,
    debouncedQuery,
    workflowStatus,
    recommendation,
    finalDecision,
    anomalyOnly,
  ]);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/applications?${buildQueryString()}`);
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items ?? []);
      if (data.pagination) setPagination(data.pagination);
      if (data.stats) setStats(data.stats);
    } finally {
      setLoading(false);
    }
  }, [buildQueryString]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    void fetchApplications();
  }, [fetchApplications]);

  return {
    items,
    pagination,
    stats,
    loading,
    searchInput,
    setSearchInput,
    workflowStatus,
    setWorkflowStatus,
    recommendation,
    setRecommendation,
    finalDecision,
    setFinalDecision,
    anomalyOnly,
    setAnomalyOnly,
    sortBy,
    setSortBy,
    sortDir,
    setSortDir,
    page,
    setPage,
    fetchApplications,
  };
}
