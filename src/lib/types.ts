export type ExamMonth = "January" | "June" | "October";

export type DocType = "QP" | "MS" | "ER" | "OTHER";

export type SubjectCategory = "STEM" | "Business & Economics" | "Humanities & Social";

export interface SubjectMeta {
  slug: string;
  pearsonSubject: string;
  pearsonSubjects?: string[]; // e.g., Business + Business-Studies
  nameEn: string;
  nameZh: string;
  code: string;
  currentSpecYear: number;
  category: SubjectCategory;
  accent: string; // Tailwind color token key
  descriptionZh: string;
  units: Record<
    string,
    { unitDisplay: string; nameEn: string; nameZh: string; level: "IAS" | "IA2" | "IAL" }
  >;
}

export interface PaperAsset {
  /** Compact stable ID derived from official filename & spec */
  id: string;
  /** Subject slug (e.g. "mathematics", "physics") */
  subjectSlug: string;
  /** Pearson spec year (e.g. 2018, 2015, 2013) */
  specYear: number;
  /** Normalized paper/unit code (e.g. "WMA11", "WPH12", "WCH14", "6663") */
  unitCode: string;
  /** Optional variant suffix (e.g. "01", "01R", "01A", "1A") */
  variant: string;
  /** Human-readable unit title */
  unitLabel: string;
  /** Exam year (e.g. 2025, 2024, 2023) */
  year: number;
  /** Official exam session month */
  month: ExamMonth;
  /** Numeric month for chronological sorting (1, 6, 10) */
  monthOrder: 1 | 6 | 10;
  /** Document type: Question Paper, Mark Scheme, Examiner Report, Other */
  docType: DocType;
  /** Original Pearson title */
  title: string;
  /** Original Pearson description (if available) */
  description: string;
  /** Formatted file size string from Pearson metadata (e.g. "656.9 KB") */
  sizeText: string;
  /** Official public Pearson path (/content/dam/pdf/...) or empty for user uploads */
  sourcePath: string;
  /** Normalized object key for R2 / S3 / local cache */
  r2Key: string;
  /** Clean download filename */
  filename: string;
  /** Origin source marker */
  source?: "official" | "uploaded";
  /** Upload timestamp ISO string for user-uploaded items */
  uploadedAt?: string;
}

export interface PaperBundle {
  /** Grouping key: subjectSlug|year|month|unitCode|variant */
  bundleKey: string;
  subjectSlug: string;
  specYear: number;
  unitCode: string;
  /** Human-readable Unit display label (e.g. "Unit 1", "Unit P1", "Unit S2") */
  unitDisplay: string;
  variant: string;
  unitLabel: string;
  unitNameZh: string;
  level: "IAS" | "IA2" | "IAL";
  year: number;
  month: ExamMonth;
  monthOrder: 1 | 6 | 10;
  qp?: PaperAsset;
  ms?: PaperAsset;
  er?: PaperAsset;
  others: PaperAsset[];
}

export interface SubjectStats {
  slug: string;
  totalFiles: number;
  qpCount: number;
  msCount: number;
  erCount: number;
  years: number[];
  months: ExamMonth[];
  units: string[];
  latestYear: number | null;
  latestMonth: ExamMonth | null;
}

export interface CatalogIndex {
  generatedAt: string;
  source: string;
  totalPapers: number;
  subjects: SubjectStats[];
  papers: PaperAsset[];
}
