"use client";

import { useState } from "react";
import { CheckCircle2, FileSpreadsheet, Upload } from "lucide-react";

const SAMPLE_CSV = `student_id,full_name,grade,address,phone_number,parent_income,dependents_count,housing_status,family_condition,has_hardship_letter,hardship_file_name,has_aid_card
0091000001,Nadia Brooks,10-B,"12 Oak Street, Northside",081230001001,750000,5,uninhabitable,orphan_father,yes,SKTM_0091000001.pdf,yes
0091000002,Ryan Carter,11-SCI-1,"45 Maple Avenue, Sunnyvale",081230001002,1600000,3,rented,complete,yes,SKTM_0091000002.pdf,no
0091000003,Chloe Parker,12-SOC-1,"8 Cedar Lane, Riverview",081230001003,1100000,4,staying_with_family,orphan_mother,yes,,no
0091000004,Daniel Foster,10-E,"99 Pine Road, Oakwood",081230001004,4800000,2,owned,complete,no,,no
0091000005,Sarah Jenkins,11-SOC-3,"3 Willow Drive, Greenfield",081230001005,600000,6,uninhabitable,orphan_both,yes,SKTM_0091000005.pdf,yes`;

interface ImportReport {
  totalRows: number;
  insertedCount: number;
  skippedDuplicates: { rowNumber: number; studentId: string }[];
  invalidRows: { rowNumber: number; studentId?: string; reason: string }[];
}

export function CsvImportPanel({ onSuccess }: { onSuccess: () => void }) {
  const [csvText, setCsvText] = useState("");
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setReport(null);
    setErrorMsg(null);
  }

  async function handleImport() {
    setImporting(true);
    setErrorMsg(null);
    setReport(null);
    try {
      const res = await fetch("/api/applications/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to process CSV.");
        return;
      }
      setReport(data);
      if (data.insertedCount > 0) {
        onSuccess();
      }
    } catch {
      setErrorMsg("Connection error while importing CSV.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Batch CSV Student Import
          </h2>
          <p className="text-sm text-slate-500">
            Replaces manual Microsoft Excel entry. Automatically detects duplicate Student IDs, validates fields, and computes initial scores.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCsvText(SAMPLE_CSV);
              setReport(null);
              setErrorMsg(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Load Sample CSV (5 Students)
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100">
            <Upload className="h-3.5 w-3.5" />
            Choose .CSV File
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="text-xs text-slate-500">
        Supported columns:{" "}
        <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
          student_id, full_name, grade, address, phone_number, parent_income, dependents_count, housing_status, family_condition, has_hardship_letter, hardship_file_name, has_aid_card
        </code>
      </div>

      <textarea
        rows={9}
        value={csvText}
        onChange={(e) => setCsvText(e.target.value)}
        placeholder="Paste CSV content here or choose a .csv file..."
        className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
      />

      {errorMsg && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {report && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Saved: {report.insertedCount} of {report.totalRows} rows
            </span>
            <span className="text-amber-700">
              Duplicates skipped: {report.skippedDuplicates.length}
            </span>
            <span className="text-rose-700">
              Invalid rows: {report.invalidRows.length}
            </span>
          </div>

          {report.skippedDuplicates.length > 0 && (
            <div className="text-xs text-amber-800">
              Duplicate Student IDs:{" "}
              {report.skippedDuplicates
                .map((d) => `Row ${d.rowNumber} (${d.studentId})`)
                .join(", ")}
            </div>
          )}

          {report.invalidRows.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-xs text-rose-700">
              {report.invalidRows.map((inv, idx) => (
                <li key={idx}>
                  Row {inv.rowNumber} ({inv.studentId || "-"}): {inv.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleImport}
          disabled={importing || !csvText.trim()}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {importing ? "Processing Import..." : "Import & Auto-Score"}
        </button>
      </div>
    </div>
  );
}
