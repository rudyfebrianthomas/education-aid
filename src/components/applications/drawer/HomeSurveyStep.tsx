"use client";

import { SURVEY_SCORE_OPTIONS, SURVEYOR_OPTIONS } from "@/constants/application";
import { COMPACT_INPUT_CLASS, TEXTAREA_CLASS } from "@/constants/ui";
import type { HomeSurveyStepProps } from "@/types/components";
import { AlertBanner } from "../../ui/AlertBanner";
import { FormField } from "../../ui/FormField";
import { StepCard } from "../../ui/StepCard";

export function HomeSurveyStep({
  enabled,
  completed,
  surveyor,
  onSurveyorChange,
  surveyScore,
  onSurveyScoreChange,
  surveyNotes,
  onSurveyNotesChange,
  savingSurvey,
  surveyError,
  onSaveSurvey,
}: HomeSurveyStepProps) {
  return (
    <StepCard
      step={2}
      title="Home Survey"
      enabled={enabled}
      statusText={completed ? "Completed" : undefined}
      lockedText="Locked until approved in Step 1"
      onSubmit={onSaveSurvey}
    >
      <fieldset disabled={!enabled} className="space-y-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Survey Officer" labelTone="muted">
            <select
              value={surveyor}
              onChange={(e) => onSurveyorChange(e.target.value)}
              className={COMPACT_INPUT_CLASS}
            >
              {SURVEYOR_OPTIONS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Field Condition Score (1-5)" labelTone="muted">
            <select
              value={surveyScore}
              onChange={(e) => onSurveyScoreChange(e.target.value)}
              className={COMPACT_INPUT_CLASS}
            >
              {SURVEY_SCORE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField
          label="Home Survey Field Notes * (min 5 characters)"
          labelTone="muted"
        >
          <textarea
            rows={2}
            value={surveyNotes}
            onChange={(e) => onSurveyNotesChange(e.target.value)}
            placeholder="Summary of home visit findings and neighborhood confirmation."
            minLength={5}
            maxLength={600}
            required
            className={TEXTAREA_CLASS}
          />
        </FormField>

        {surveyError && (
          <AlertBanner variant="error" className="px-3 py-2 text-xs">
            {surveyError}
          </AlertBanner>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSurvey}
            className="h-8 cursor-pointer rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            {savingSurvey ? "Saving..." : "Save Home Survey"}
          </button>
        </div>
      </fieldset>
    </StepCard>
  );
}
