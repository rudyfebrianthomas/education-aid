"use client";

import { CheckCircle2 } from "lucide-react";
import { FINAL_DECISION_OPTIONS } from "@/constants/application";
import { COMPACT_INPUT_CLASS } from "@/constants/ui";
import type { DecidedFinalDecision } from "@/types/application";
import type { FinalDecisionStepProps } from "@/types/components";
import { AlertBanner } from "../../ui/AlertBanner";
import { FormField } from "../../ui/FormField";
import { StepCard } from "../../ui/StepCard";

export function FinalDecisionStep({
  enabled,
  surveyScore,
  finalDecision,
  onFinalDecisionChange,
  savingDecision,
  decisionError,
  onSaveDecision,
}: FinalDecisionStepProps) {
  const isLowSurveyScore = (surveyScore ?? 0) <= 2;

  return (
    <StepCard
      step={3}
      title="Final Eligibility Decision"
      enabled={enabled}
      lockedText="Locked until Step 2 saved"
      onSubmit={onSaveDecision}
    >
      <fieldset disabled={!enabled} className="space-y-3.5">
        {enabled && (
          <div
            className={`rounded-lg px-3 py-2 text-xs ${
              isLowSurveyScore
                ? "border border-amber-200 bg-amber-50/80 text-amber-900"
                : "border border-slate-200 bg-slate-50/70 text-slate-700"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-medium">
              <span>Survey Result: Score {surveyScore ?? "-"}/5</span>
              <span
                className={
                  isLowSurveyScore ? "text-amber-800" : "text-emerald-700"
                }
              >
                {isLowSurveyScore
                  ? "Low Need / Mismatch"
                  : "Meets Survey Threshold"}
              </span>
            </div>
            {isLowSurveyScore && (
              <p className="mt-1 text-[11px] text-amber-800">
                Survey score is 2 or below. Recommended: Not Eligible.
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-3">
          <FormField
            label="Final School Decision"
            labelTone="muted"
            className="min-w-50 flex-1"
          >
            <select
              value={finalDecision}
              onChange={(e) =>
                onFinalDecisionChange(e.target.value as DecidedFinalDecision)
              }
              className={COMPACT_INPUT_CLASS}
            >
              {FINAL_DECISION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>

          <button
            type="submit"
            disabled={savingDecision}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            <CheckCircle2 className="size-3.5" />
            {savingDecision ? "Saving..." : "Save Final Decision"}
          </button>
        </div>

        {decisionError && (
          <AlertBanner variant="error" className="px-3 py-2 text-xs">
            {decisionError}
          </AlertBanner>
        )}
      </fieldset>
    </StepCard>
  );
}
