"use client";

import type { DrawerStepsProps } from "@/types/components";
import { FinalDecisionStep } from "./drawer/FinalDecisionStep";
import { HomeSurveyStep } from "./drawer/HomeSurveyStep";
import { InitialReviewStep } from "./drawer/InitialReviewStep";

export function DrawerSteps(props: DrawerStepsProps) {
  const { item } = props;
  const isSurveyEnabled =
    item.workflowStatus === "PROCEED_TO_SURVEY" ||
    item.workflowStatus === "SURVEY_COMPLETED";
  const isDecisionEnabled = item.workflowStatus === "SURVEY_COMPLETED";

  return (
    <>
      <InitialReviewStep
        reviewedAt={item.reviewedAt}
        reviewAction={props.reviewAction}
        onReviewActionChange={props.onReviewActionChange}
        documentsVerified={props.documentsVerified}
        onDocumentsVerifiedChange={props.onDocumentsVerifiedChange}
        reviewedBy={props.reviewedBy}
        onReviewedByChange={props.onReviewedByChange}
        assessorNotes={props.assessorNotes}
        onAssessorNotesChange={props.onAssessorNotesChange}
        savingReview={props.savingReview}
        reviewError={props.reviewError}
        isSystemMismatch={props.isSystemMismatch}
        onSaveReview={props.onSaveReview}
      />

      <HomeSurveyStep
        enabled={isSurveyEnabled}
        completed={item.workflowStatus === "SURVEY_COMPLETED"}
        surveyor={props.surveyor}
        onSurveyorChange={props.onSurveyorChange}
        surveyScore={props.surveyScore}
        onSurveyScoreChange={props.onSurveyScoreChange}
        surveyNotes={props.surveyNotes}
        onSurveyNotesChange={props.onSurveyNotesChange}
        savingSurvey={props.savingSurvey}
        surveyError={props.surveyError}
        onSaveSurvey={props.onSaveSurvey}
      />

      <FinalDecisionStep
        enabled={isDecisionEnabled}
        surveyScore={item.surveyScore}
        finalDecision={props.finalDecision}
        onFinalDecisionChange={props.onFinalDecisionChange}
        savingDecision={props.savingDecision}
        decisionError={props.decisionError}
        onSaveDecision={props.onSaveDecision}
      />
    </>
  );
}
