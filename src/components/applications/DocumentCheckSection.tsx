"use client";

import { FileText } from "lucide-react";

interface DocumentCheckSectionProps {
  hasHardshipLetter: boolean;
  onHasHardshipLetterChange: (checked: boolean) => void;
  hasSimulatedSktmFile: boolean;
  onHasSimulatedSktmFileChange: (checked: boolean) => void;
  hasAidCard: boolean;
  onHasAidCardChange: (checked: boolean) => void;
  simulatedFileName: string | null;
}

export function DocumentCheckSection({
  hasHardshipLetter,
  onHasHardshipLetterChange,
  hasSimulatedSktmFile,
  onHasSimulatedSktmFileChange,
  hasAidCard,
  onHasAidCardChange,
  simulatedFileName,
}: DocumentCheckSectionProps) {
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center gap-6">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
          <input
            type="checkbox"
            checked={hasHardshipLetter}
            onChange={(e) => {
              onHasHardshipLetterChange(e.target.checked);
              onHasSimulatedSktmFileChange(e.target.checked);
            }}
            className="size-4 rounded-sm border-slate-300 text-blue-600"
          />
          Has Financial Hardship Certificate (SKTM)
        </label>

        <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
          <input
            type="checkbox"
            checked={hasAidCard}
            onChange={(e) => onHasAidCardChange(e.target.checked)}
            className="size-4 rounded-sm border-slate-300 text-blue-600"
          />
          Has Government Aid Card (KIP / PKH)
        </label>
      </div>

      {hasHardshipLetter && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={hasSimulatedSktmFile}
              onChange={(e) => onHasSimulatedSktmFileChange(e.target.checked)}
              className="size-4 rounded-sm border-slate-300 text-blue-600"
            />
            SKTM Document Attached (Simulated)
          </label>

          {simulatedFileName ? (
            <div className="flex items-center gap-1.5 text-xs text-emerald-700">
              <FileText className="size-3.5" />
              <span className="font-mono">{simulatedFileName}</span>
            </div>
          ) : (
            <span className="text-xs text-amber-700">
              No document attached (will be flagged as anomaly)
            </span>
          )}
        </div>
      )}
    </div>
  );
}
