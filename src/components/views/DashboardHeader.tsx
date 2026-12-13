"use client";

export function DashboardHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
            EA
          </span>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900">
              EduAid — Student Financial Aid Assessment
            </h1>
            <p className="text-xs text-slate-500">
              Automated application intake, document validation, and pre-survey scoring
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
