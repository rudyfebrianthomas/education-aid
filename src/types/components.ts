import type { FormEvent, ReactNode } from "react";
import type {
  ApplicationRow,
  DashboardStats,
  DecidedFinalDecision,
  PaginationMeta,
  ReviewAction,
  SortColumn,
  SortDirection,
} from "./application";
import type { ScoreBreakdown } from "./scoring";

export interface BadgeStyle {
  badge: string;
  dot: string;
}

export interface DashboardViewProps {
  initialItems: ApplicationRow[];
  initialPagination: PaginationMeta;
  initialStats: DashboardStats;
}

export interface ApplicationDrawerProps {
  applicationId: number | null;
  onClose: () => void;
  onUpdated: () => void;
}

export interface ApplicationFormProps {
  onSuccess: () => void;
}

export interface ApplicantSummaryCardProps {
  item: ApplicationRow;
  warnings: string[];
}

export interface ApplicationsFilterBarProps {
  searchInput: string;
  onSearchChange: (value: string) => void;
  anomalyOnly: boolean;
  onAnomalyChange: (checked: boolean) => void;
  sortBy: SortColumn;
  sortDir: SortDirection;
  onSortChange: (col: SortColumn, dir: SortDirection) => void;
  recommendation: string;
  onRecommendationChange: (value: string) => void;
  workflowStatus: string;
  onWorkflowStatusChange: (value: string) => void;
  finalDecision: string;
  onFinalDecisionChange: (value: string) => void;
}

export interface ApplicationsTableProps {
  items: ApplicationRow[];
  pagination: PaginationMeta;
  loading: boolean;
  onPageChange: (nextPage: number) => void;
  onSelect: (id: number) => void;
}

export interface PaginationControlsProps {
  pagination: PaginationMeta;
  loading: boolean;
  onPageChange: (nextPage: number) => void;
}

export interface StepCardProps {
  step: number;
  title: string;
  enabled?: boolean;
  statusText?: string;
  lockedText?: string;
  onSubmit: (e: FormEvent) => void;
  children: ReactNode;
}

export interface InitialReviewStepProps {
  reviewedAt: string | null;
  reviewAction: ReviewAction;
  onReviewActionChange: (v: ReviewAction) => void;
  documentsVerified: boolean;
  onDocumentsVerifiedChange: (v: boolean) => void;
  reviewedBy: string;
  onReviewedByChange: (v: string) => void;
  assessorNotes: string;
  onAssessorNotesChange: (v: string) => void;
  savingReview: boolean;
  reviewError: string | null;
  isSystemMismatch: boolean;
  onSaveReview: (e: FormEvent) => void;
}

export interface HomeSurveyStepProps {
  enabled: boolean;
  completed: boolean;
  surveyor: string;
  onSurveyorChange: (v: string) => void;
  surveyScore: string;
  onSurveyScoreChange: (v: string) => void;
  surveyNotes: string;
  onSurveyNotesChange: (v: string) => void;
  savingSurvey: boolean;
  surveyError: string | null;
  onSaveSurvey: (e: FormEvent) => void;
}

export interface FinalDecisionStepProps {
  enabled: boolean;
  surveyScore: number | null;
  finalDecision: DecidedFinalDecision;
  onFinalDecisionChange: (v: DecidedFinalDecision) => void;
  savingDecision: boolean;
  decisionError: string | null;
  onSaveDecision: (e: FormEvent) => void;
}

export interface DrawerStepsProps
  extends Omit<InitialReviewStepProps, "reviewedAt">,
    Omit<HomeSurveyStepProps, "enabled" | "completed">,
    Omit<FinalDecisionStepProps, "enabled" | "surveyScore"> {
  item: ApplicationRow;
}

export interface GradeComboboxProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export interface ScoreBreakdownCardProps {
  totalScore: number;
  breakdown: ScoreBreakdown;
}

export interface FormFieldProps {
  label: string;
  error?: string;
  className?: string;
  labelTone?: "default" | "muted";
  children: ReactNode;
}

export interface AlertBannerProps {
  variant: "error" | "success" | "warning";
  children: ReactNode;
  className?: string;
}
