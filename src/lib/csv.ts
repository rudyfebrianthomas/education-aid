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

  // Support comma or semicolon delimiter (common in Indonesian Excel CSV exports)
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
  return ["1", "true", "ya", "yes", "y", "ada"].includes(normalized);
}

export function mapCsvRowToApplicationInput(
  row: Record<string, string>
): Record<string, unknown> {
  return {
    nisn: (row.nisn ?? "").trim(),
    nama: (row.nama ?? row.nama_siswa ?? "").trim(),
    kelas: (row.kelas ?? "").trim(),
    alamat: (row.alamat ?? "").trim(),
    noHp: (row.no_hp ?? row.nohp ?? row.hp ?? "").trim(),
    penghasilanOrtu: row.penghasilan_ortu ?? row.penghasilan ?? "0",
    jumlahTanggungan: row.jumlah_tanggungan ?? row.tanggungan ?? "1",
    statusTempatTinggal: (row.status_tempat_tinggal ?? row.tempat_tinggal ?? "kontrak").trim(),
    kondisiKeluarga: (row.kondisi_keluarga ?? "lengkap").trim(),
    punyaSktm: parseBool(row.punya_sktm ?? row.sktm),
    sktmFileName: (row.sktm_file_name ?? row.file_sktm ?? "").trim() || null,
    sktmFileSize: row.sktm_file_name ? 256_000 : null,
    punyaKip: parseBool(row.punya_kip ?? row.kip),
  };
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
