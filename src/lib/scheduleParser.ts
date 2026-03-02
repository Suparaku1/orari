import * as XLSX from 'xlsx';

// ====== TYPES ======

export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
export type LessonType = 'theory' | 'practice' | 'practice_split';

export interface ParsedEntry {
  className: string;
  classId?: string;
  day: DayOfWeek;
  period: number;
  lesson_type: LessonType;
  teacher_id: number | null;
  teacher_id_2: number | null;
}

export interface ParseResult {
  entries: ParsedEntry[];
  classesFound: string[];
  unmatchedClasses: string[];
  errors: string[];
}

interface ClassInfo {
  id: string;
  name: string;
}

// ====== DEPARTMENT PATTERNS ======

const DEPT_PATTERNS: { pattern: RegExp; key: string }[] = [
  { pattern: /HOTELERI[\s-]*TURIZ[EË]M/i, key: 'HOTELERI_TURIZEM' },
  { pattern: /TERMOHIDRAULIK[EË]/i, key: 'TERMOHIDRAULIKE' },
  { pattern: /ELEKTROTEKNIKE/i, key: 'ELEKTROTEKNIKE' },
  { pattern: /KONFEKSIONE/i, key: 'KONFEKSIONE' },
  { pattern: /EKONOMIK/i, key: 'EKONOMIK' },
  { pattern: /MEKANIKE/i, key: 'MEKANIKE' },
  { pattern: /SHMT/i, key: 'SHMT' },
  { pattern: /TIK/i, key: 'TIK' },
];

const KNOWN_DEPT_KEYWORDS = ['TIK', 'EKONOMIK', 'TERMOHIDRAULIK', 'KONFEKSIONE', 'HOTELERI', 'SHMT', 'MEKANIKE', 'ELEKTROTEKNIKE'];

const CLASS_SUFFIXES = /\s*(ZHV|MULT|MBESH|PR|MULTI|MBESHT|DUAL|KUZH|RECEPSION|RECEP)\s*\.?$/i;

// ====== NORMALIZATION ======

function normalizeText(text: string): string {
  return text
    .toUpperCase()
    .replace(/[ËЁ]/g, 'E')
    .replace(/[Ç]/g, 'C')
    .replace(/\./g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeDeptKey(dept: string): string {
  const d = normalizeText(dept);
  if (d.includes('HOTELERI')) return 'HOTELERI_TURIZEM';
  if (d.includes('TERMOHIDRAULIK')) return 'TERMOHIDRAULIKE';
  if (d.includes('ELEKTROTEKNIKE')) return 'ELEKTROTEKNIKE';
  if (d.includes('KONFEKSIONE')) return 'KONFEKSIONE';
  if (d.includes('EKONOMIK')) return 'EKONOMIK';
  if (d.includes('MEKANIKE')) return 'MEKANIKE';
  if (d.includes('SHMT')) return 'SHMT';
  if (d.includes('TIK')) return 'TIK';
  return d.replace(/[\s-]/g, '');
}

function normalizeBaseForKey(base: string): string {
  return base.replace(/\s+/g, '').toUpperCase();
}

function cleanExcelClassName(name: string): string {
  let clean = normalizeText(name);
  clean = clean.replace(CLASS_SUFFIXES, '').trim();
  // Fix "X I B" -> "XI B" (space between X and I when I is Roman numeral part)
  clean = clean.replace(/^(X)\s+(I\s)/g, '$1$2');
  clean = clean.replace(/^(X)\s+(I)$/g, '$1$2');
  return clean;
}

function extractBaseFromDbName(normalizedName: string): { base: string; deptKey: string } {
  for (const { pattern, key } of DEPT_PATTERNS) {
    const match = normalizedName.match(pattern);
    if (match && match.index !== undefined) {
      const base = normalizedName.substring(0, match.index).trim();
      return { base, deptKey: key };
    }
  }
  return { base: normalizedName, deptKey: '' };
}

function extractClassTokenFromName(name: string): string {
  const normalized = cleanExcelClassName(name);

  // XIIB / XI A / X I B / XA
  const compact = normalized.replace(/\s+/g, '');
  const compactMatch = compact.match(/^(XIII|XII|XI|X)([A-D])?$/i);
  if (compactMatch) {
    const roman = compactMatch[1].toUpperCase();
    const letter = compactMatch[2]?.toUpperCase();
    return letter ? `${roman}${letter}` : roman;
  }

  const tokenMatch = normalized.match(/\b(XIII|XII|XI|X)\s*([A-D])?\b/i);
  if (tokenMatch) {
    const roman = tokenMatch[1].toUpperCase();
    const letter = tokenMatch[2]?.toUpperCase();
    return letter ? `${roman}${letter}` : roman;
  }

  return normalizeBaseForKey(normalized);
}

// ====== CLASS LOOKUP ======

interface ClassLookup {
  strict: Map<string, string>;
  byToken: Map<string, string[]>;
}

function buildClassLookup(classes: ClassInfo[]): ClassLookup {
  const strict = new Map<string, string>();
  const byToken = new Map<string, string[]>();

  for (const cls of classes) {
    const normalized = normalizeText(cls.name);
    const { deptKey } = extractBaseFromDbName(normalized);
    const token = extractClassTokenFromName(normalized);
    const key = `${token}@${deptKey}`;

    strict.set(key, cls.id);

    const existing = byToken.get(token) || [];
    byToken.set(token, [...existing, cls.id]);
  }

  console.log(`Built class lookup with ${strict.size} strict entries and ${byToken.size} token groups`);
  return { strict, byToken };
}

function matchClassToDb(excelClassName: string, department: string, lookup: ClassLookup): string | undefined {
  const token = extractClassTokenFromName(excelClassName);
  const deptKey = normalizeDeptKey(department);

  const strictKey = `${token}@${deptKey}`;
  const strictMatch = lookup.strict.get(strictKey);
  if (strictMatch) return strictMatch;

  // Fallback 1: class name pa drejtim (token@)
  const noDeptMatch = lookup.strict.get(`${token}@`);
  if (noDeptMatch) return noDeptMatch;

  // Fallback 2: vetëm nëse tokeni është unik në databazë
  const tokenMatches = lookup.byToken.get(token) || [];
  if (tokenMatches.length === 1) return tokenMatches[0];

  return undefined;
}

// ====== DAY DETECTION ======

function detectDay(value: string): DayOfWeek | null {
  if (!value) return null;
  const n = normalizeText(value);
  if (n.includes('HENE')) return 'monday';
  if (n.includes('MARTE')) return 'tuesday';
  if (n.includes('MERKURE')) return 'wednesday';
  if (n.includes('ENJTE') || n.includes('ENTE')) return 'thursday';
  if (n.includes('PREMTE')) return 'friday';
  return null;
}

// ====== CELL VALUE PARSING ======

export function parseCellValue(value: string): { lesson_type: LessonType; teacher_id: number | null; teacher_id_2: number | null } | null {
  if (!value) return null;
  const clean = value.toString().trim();
  if (!clean || clean === '-' || clean === '`' || clean === '0') return null;
  if (!/\d/.test(clean)) return null;

  // P + two IDs: P5/11, P10/105
  const pSplit = clean.match(/^P\s*(\d+)\s*\/\s*(\d+)$/i);
  if (pSplit) {
    return { lesson_type: 'practice_split', teacher_id: parseInt(pSplit[1]), teacher_id_2: parseInt(pSplit[2]) };
  }

  // P + single ID: P12
  const pSingle = clean.match(/^P\s*(\d+)$/i);
  if (pSingle) {
    return { lesson_type: 'practice', teacher_id: parseInt(pSingle[1]), teacher_id_2: null };
  }

  // Two+ numbers with slash (no P): 97/108, 71/99/108
  const numSlash = clean.match(/^(\d+)\s*\/\s*(\d+)(?:\s*\/\s*\d+)*$/);
  if (numSlash) {
    return { lesson_type: 'practice_split', teacher_id: parseInt(numSlash[1]), teacher_id_2: parseInt(numSlash[2]) };
  }

  // Single number: 66
  const single = clean.match(/^(\d+)$/);
  if (single) {
    return { lesson_type: 'theory', teacher_id: parseInt(single[1]), teacher_id_2: null };
  }

  // Complex formats like P105/14 - extract all numbers
  const allNums = clean.match(/(\d+)/g);
  if (allNums && allNums.length > 0) {
    const isPractice = clean.toUpperCase().includes('P');
    return {
      lesson_type: isPractice ? (allNums.length > 1 ? 'practice_split' : 'practice') : 'theory',
      teacher_id: parseInt(allNums[0]),
      teacher_id_2: allNums.length > 1 ? parseInt(allNums[1]) : null,
    };
  }

  return null;
}

// ====== HELPERS ======

function isDeptCell(value: string): boolean {
  if (!value || value.length < 2) return false;
  const upper = normalizeText(value);
  if (upper.includes('DREJTIMI') || upper.includes('KLASA')) return false;
  if (/^\d+$/.test(value.trim())) return false;
  return KNOWN_DEPT_KEYWORDS.some(d => upper.includes(d));
}

function isClassNameCell(value: string): boolean {
  const v = String(value || '').trim();
  if (!v || v.length < 1) return false;
  const upper = v.toUpperCase();
  if (upper.includes('KLASA') || upper.includes('DREJTIMI') || upper.includes('NUMRI') || upper.includes('MESUESI')) return false;
  if (/^[ABC]\s*\d+/i.test(v)) return false; // Room numbers
  if (/^\d+$/.test(v.trim())) return false;
  if (/^\d+\/\d+$/.test(v.trim())) return false;
  return /^X/i.test(v);
}

// ====== MAIN PARSER - DIRECT CELL ACCESS ======

export function parseExcelFile(data: ArrayBuffer, classes: ClassInfo[]): ParseResult {
  const errors: string[] = [];

  let workbook: XLSX.WorkBook;
  try {
    const uint8 = new Uint8Array(data);
    workbook = XLSX.read(uint8, { type: 'array' });
  } catch (err) {
    console.error('Failed to read workbook:', err);
    return { entries: [], classesFound: [], unmatchedClasses: [], errors: ['Skedari nuk lexohet si Excel'] };
  }

  const ws = workbook.Sheets[workbook.SheetNames[0]];
  if (!ws || !ws['!ref']) {
    return { entries: [], classesFound: [], unmatchedClasses: [], errors: ['Fleta e Excel-it është bosh'] };
  }

  const range = XLSX.utils.decode_range(ws['!ref']);
  const merges: XLSX.Range[] = ws['!merges'] || [];

  console.log('=== SCHEDULE PARSER ===');
  console.log(`Sheet: "${workbook.SheetNames[0]}", Range: ${ws['!ref']}, Merges: ${merges.length}`);

  // ---- Direct cell reader with merge resolution ----
  function cell(r: number, c: number): string {
    const addr = XLSX.utils.encode_cell({ c, r });
    const cl = ws[addr];
    if (cl && cl.v !== undefined && cl.v !== null && String(cl.v).trim() !== '') {
      return String(cl.v).trim();
    }
    // Resolve merged cells
    for (const m of merges) {
      if (r >= m.s.r && r <= m.e.r && c >= m.s.c && c <= m.e.c) {
        const mAddr = XLSX.utils.encode_cell({ c: m.s.c, r: m.s.r });
        const mCell = ws[mAddr];
        if (mCell && mCell.v !== undefined) return String(mCell.v).trim();
      }
    }
    return '';
  }

  // ---- Step 1: Find DREJTIMI and KLASA rows ----
  let deptRowIdx = -1;
  let classRowIdx = -1;

  for (let r = 0; r <= Math.min(10, range.e.r); r++) {
    for (let c = 0; c <= Math.min(5, range.e.c); c++) {
      const v = cell(r, c).toUpperCase();
      if (v.includes('DREJTIMI') && deptRowIdx < 0) deptRowIdx = r;
      if (v.includes('KLASA') && classRowIdx < 0) classRowIdx = r;
    }
  }

  if (deptRowIdx < 0) {
    // Fallback: find a row with 3+ department keywords
    for (let r = 0; r <= Math.min(10, range.e.r); r++) {
      let count = 0;
      for (let c = 0; c <= range.e.c; c++) {
        if (isDeptCell(cell(r, c))) count++;
      }
      if (count >= 3) { deptRowIdx = r; break; }
    }
  }
  if (deptRowIdx < 0) deptRowIdx = 0;

  if (classRowIdx < 0) {
    // Fallback: find row with many class name patterns after deptRow
    for (let r = deptRowIdx + 1; r <= Math.min(deptRowIdx + 5, range.e.r); r++) {
      let count = 0;
      for (let c = 2; c <= range.e.c; c++) {
        if (isClassNameCell(cell(r, c))) count++;
      }
      if (count >= 10) { classRowIdx = r; break; }
    }
    if (classRowIdx < 0) classRowIdx = deptRowIdx + 2;
  }

  console.log(`DREJTIMI row: ${deptRowIdx}, KLASA row: ${classRowIdx}`);

  // ---- Step 2: Map departments to columns (forward-fill) ----
  let currentDept = '';
  const colDept = new Map<number, string>();

  for (let c = 0; c <= range.e.c; c++) {
    const v = cell(deptRowIdx, c);
    if (v && isDeptCell(v)) {
      currentDept = v;
      console.log(`  Dept "${currentDept}" starts at col ${c} (${XLSX.utils.encode_col(c)})`);
    }
    colDept.set(c, currentDept);
  }

  // ---- Step 3: Map class columns ----
  const lookup = buildClassLookup(classes);
  const columnMap = new Map<number, { className: string; department: string }>();
  const classesFoundSet = new Map<string, boolean>();

  for (let c = 0; c <= range.e.c; c++) {
    const className = cell(classRowIdx, c);
    if (!isClassNameCell(className)) continue;

    const dept = colDept.get(c) || '';
    const classId = matchClassToDb(className, dept, lookup);
    const label = dept ? `${className} (${dept})` : className;

    columnMap.set(c, { className, department: dept });
    classesFoundSet.set(label, !!classId);

    const colLetter = XLSX.utils.encode_col(c);
    console.log(`  Col ${colLetter} (${c}): "${className}" [${dept}] -> ${classId ? 'MATCHED' : 'NO MATCH'}`);
  }

  console.log(`Mapped ${columnMap.size} class columns`);

  if (columnMap.size === 0) {
    errors.push('Nuk u gjetën kolona me emra klasash');
    return { entries: [], classesFound: [], unmatchedClasses: [], errors };
  }

  // ---- Step 4: Parse schedule data ----
  let currentDay: DayOfWeek | null = null;
  const entries: ParsedEntry[] = [];

  // Start scanning after KLASA row (skip room numbers, teacher IDs rows)
  for (let r = classRowIdx + 1; r <= range.e.r; r++) {
    const leftCells: string[] = [];
    const leftColsToScan = Math.min(8, range.e.c);
    for (let c = 0; c <= leftColsToScan; c++) {
      leftCells.push(cell(r, c));
    }

    // Skip non-schedule rows (labels can appear in different left columns)
    const leftText = leftCells.join(' ').toUpperCase();
    if (
      leftText.includes('ORE TOTAL') ||
      leftText.includes('SA ORE') ||
      leftText.includes('DIFERENCA') ||
      leftText.includes('KUJDESTAR') ||
      leftText.includes('NUMRI') ||
      leftText.includes('KLASAT') ||
      leftText.includes('MESUESI')
    ) {
      continue;
    }

    // Detect day and period from flexible left-side columns (Excel templates vary)
    const day = leftCells.map(v => detectDay(v)).find((d): d is DayOfWeek => d !== null);
    if (day) currentDay = day;

    const periodCandidate = leftCells
      .map(v => parseInt(String(v).trim(), 10))
      .find(n => Number.isFinite(n) && n >= 1 && n <= 8);

    const period = periodCandidate || 0;
    if (!currentDay || !period) continue;

    // Read each class column
    for (const [col, { className, department }] of columnMap) {
      const val = cell(r, col);
      if (!val || val === '-' || val === '`' || val === '0') continue;

      const parsed = parseCellValue(val);
      if (parsed) {
        const classId = matchClassToDb(className, department, lookup);
        entries.push({
          className,
          classId,
          day: currentDay,
          period,
          ...parsed,
        });
      }
    }
  }

  // ---- Step 5: Results ----
  const matchedClasses: string[] = [];
  const unmatchedClasses: string[] = [];
  classesFoundSet.forEach((matched, label) => {
    (matched ? matchedClasses : unmatchedClasses).push(label);
  });

  const withId = entries.filter(e => e.classId).length;
  console.log(`=== PARSE COMPLETE ===`);
  console.log(`Entries: ${entries.length} total, ${withId} with class ID`);
  console.log(`Classes: ${matchedClasses.length} matched, ${unmatchedClasses.length} unmatched`);
  if (unmatchedClasses.length > 0) console.log('Unmatched:', unmatchedClasses);

  // Per-day stats
  const dayStats: Record<string, number> = {};
  entries.filter(e => e.classId).forEach(e => {
    dayStats[e.day] = (dayStats[e.day] || 0) + 1;
  });
  console.log('Per-day:', dayStats);

  return { entries, classesFound: matchedClasses, unmatchedClasses, errors };
}
