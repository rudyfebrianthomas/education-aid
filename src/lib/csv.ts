export interface CsvParseResult {
  headers: string[];
  rows: Record<string, string>[];
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseCsvText(rawText: string): CsvParseResult {
  const clean = rawText.replace(/^\uFEFF/, "").trim();
  if (!clean) {
    return { headers: [], rows: [] };
  }

  const lines = clean
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  // Support comma or semicolon delimiter (common in regional Excel CSV exports)
  const firstLine = lines[0];
  const delimiter =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0)
      ? ";"
      : ",";

  const headers = splitCsvLine(firstLine, delimiter).map((h) =>
    h.toLowerCase().replace(/\s+/g, "_")
  );

  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = splitCsvLine(lines[i], delimiter);
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = values[idx] ?? "";
    });
    rows.push(record);
  }

  return { headers, rows };
}

function parseBool(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return ["1", "true", "yes", "y", "ya"].includes(normalized);
}

export function mapCsvRowToApplicationInput(
  row: Record<string, string>
): Record<string, unknown> {
  const hardshipFileName = (row.hardship_file_name ?? row.sktm_file_name ?? "").trim() || null;

  return {
    studentId: (row.student_id ?? row.nisn ?? "").trim(),
    fullName: (row.full_name ?? row.name ?? "").trim(),
    grade: (row.grade ?? row.class ?? "").trim(),
    address: (row.address ?? "").trim(),
    phoneNumber: (row.phone_number ?? row.phone ?? "").trim(),
    parentIncome: row.parent_income ?? row.income ?? "0",
    dependentsCount: row.dependents_count ?? row.dependents ?? "1",
    housingStatus: (row.housing_status ?? "rented").trim(),
    familyCondition: (row.family_condition ?? "complete").trim(),
    hasHardshipLetter: parseBool(row.has_hardship_letter ?? row.has_sktm),
    hardshipFileName,
    hardshipFileSize: hardshipFileName ? 256_000 : null,
    hasAidCard: parseBool(row.has_aid_card ?? row.has_kip),
  };
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
