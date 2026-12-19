import type { ExamMonth, SubjectMeta } from "./types";

export const EXAM_MONTHS: {
  value: ExamMonth;
  shortEn: string;
  labelZh: string;
  seasonZh: string;
  order: 1 | 6 | 10;
}[] = [
  { value: "January", shortEn: "Jan", labelZh: "1月考季", seasonZh: "冬季 (Jan)", order: 1 },
  { value: "June", shortEn: "May/Jun", labelZh: "5/6月考季", seasonZh: "夏季 (Jun)", order: 6 },
  { value: "October", shortEn: "Oct", labelZh: "10月考季", seasonZh: "秋季 (Oct)", order: 10 },
];

export const SUBJECTS: SubjectMeta[] = [
  {
    slug: "mathematics",
    pearsonSubject: "Mathematics",
    nameEn: "Mathematics & Further Maths",
    nameZh: "数学与进阶数学",
    code: "YMA01 / YFM01",
    currentSpecYear: 2018,
    category: "STEM",
    accent: "sky",
    descriptionZh:
      "涵盖 Pure (P1-P4)、Statistics (S1-S3)、Mechanics (M1-M3)、Further Pure (FP1-FP3) 与 Decision (D1)",
    units: {
      WMA11: { unitDisplay: "Unit P1", nameEn: "Pure Mathematics 1", nameZh: "纯数 1", level: "IAS" },
      WMA12: { unitDisplay: "Unit P2", nameEn: "Pure Mathematics 2", nameZh: "纯数 2", level: "IAS" },
      WMA13: { unitDisplay: "Unit P3", nameEn: "Pure Mathematics 3", nameZh: "纯数 3", level: "IA2" },
      WMA14: { unitDisplay: "Unit P4", nameEn: "Pure Mathematics 4", nameZh: "纯数 4", level: "IA2" },
      WST01: { unitDisplay: "Unit S1", nameEn: "Statistics 1", nameZh: "统计 1", level: "IAS" },
      WST02: { unitDisplay: "Unit S2", nameEn: "Statistics 2", nameZh: "统计 2", level: "IA2" },
      WST03: { unitDisplay: "Unit S3", nameEn: "Statistics 3", nameZh: "统计 3", level: "IA2" },
      WME01: { unitDisplay: "Unit M1", nameEn: "Mechanics 1", nameZh: "力学 1", level: "IAS" },
      WME02: { unitDisplay: "Unit M2", nameEn: "Mechanics 2", nameZh: "力学 2", level: "IA2" },
      WME03: { unitDisplay: "Unit M3", nameEn: "Mechanics 3", nameZh: "力学 3", level: "IA2" },
      WFM01: { unitDisplay: "Unit FP1", nameEn: "Further Pure Mathematics 1", nameZh: "进阶纯数 1", level: "IAS" },
      WFM02: { unitDisplay: "Unit FP2", nameEn: "Further Pure Mathematics 2", nameZh: "进阶纯数 2", level: "IA2" },
      WFM03: { unitDisplay: "Unit FP3", nameEn: "Further Pure Mathematics 3", nameZh: "进阶纯数 3", level: "IA2" },
      WDM11: { unitDisplay: "Unit D1", nameEn: "Decision Mathematics 1", nameZh: "决策数学 1", level: "IAS" },
      WMD11: { unitDisplay: "Unit D1", nameEn: "Decision Mathematics 1", nameZh: "决策数学 1", level: "IAS" },
      WMA01: { unitDisplay: "Unit C12", nameEn: "Core Mathematics C12 (Legacy)", nameZh: "核心数学 C12", level: "IAS" },
      WMA02: { unitDisplay: "Unit C34", nameEn: "Core Mathematics C34 (Legacy)", nameZh: "核心数学 C34", level: "IA2" },
      WDM01: { unitDisplay: "Unit D1 (旧)", nameEn: "Decision Mathematics D1 (Legacy)", nameZh: "决策数学 D1", level: "IAS" },
    },
  },
  {
    slug: "physics",
    pearsonSubject: "Physics",
    nameEn: "Physics",
    nameZh: "物理",
    code: "YPH11",
    currentSpecYear: 2018,
    category: "STEM",
    accent: "indigo",
    descriptionZh: "覆盖力学材料、波与电学、进阶力学电磁粒子、热力学天体及实验评估 Unit 1–6",
    units: {
      WPH11: { unitDisplay: "Unit 1", nameEn: "Mechanics and Materials", nameZh: "力学与材料", level: "IAS" },
      WPH12: { unitDisplay: "Unit 2", nameEn: "Waves and Electricity", nameZh: "波动与电学", level: "IAS" },
      WPH13: { unitDisplay: "Unit 3", nameEn: "Practical Skills in Physics I", nameZh: "物理实验 I", level: "IAS" },
      WPH14: { unitDisplay: "Unit 4", nameEn: "Further Mechanics, Fields and Particles", nameZh: "进阶力学、场与粒子", level: "IA2" },
      WPH15: { unitDisplay: "Unit 5", nameEn: "Thermodynamics, Radiation, Oscillations & Cosmology", nameZh: "热力学、核物理与宇宙学", level: "IA2" },
      WPH16: { unitDisplay: "Unit 6", nameEn: "Practical Skills in Physics II", nameZh: "物理实验 II", level: "IA2" },
      WPH01: { unitDisplay: "Unit 1", nameEn: "Physics on the Go (Legacy)", nameZh: "力学与运动 (旧考纲)", level: "IAS" },
      WPH02: { unitDisplay: "Unit 2", nameEn: "Physics at Work (Legacy)", nameZh: "波动与电学 (旧考纲)", level: "IAS" },
      WPH03: { unitDisplay: "Unit 3", nameEn: "Exploring Physics (Legacy)", nameZh: "物理实验 I (旧考纲)", level: "IAS" },
      WPH04: { unitDisplay: "Unit 4", nameEn: "Physics on the Move (Legacy)", nameZh: "电磁与粒子 (旧考纲)", level: "IA2" },
      WPH05: { unitDisplay: "Unit 5", nameEn: "Physics from Creation to Collapse (Legacy)", nameZh: "热力学与宇宙 (旧考纲)", level: "IA2" },
      WPH06: { unitDisplay: "Unit 6", nameEn: "Experimental Physics (Legacy)", nameZh: "物理实验 II (旧考纲)", level: "IA2" },
    },
  },
  {
    slug: "chemistry",
    pearsonSubject: "Chemistry",
    nameEn: "Chemistry",
    nameZh: "化学",
    code: "YCH11",
    currentSpecYear: 2018,
    category: "STEM",
    accent: "emerald",
    descriptionZh: "覆盖原子结构成键、热力学与无机、速率平衡与有机合成、过渡金属及实验 Unit 1–6",
    units: {
      WCH11: { unitDisplay: "Unit 1", nameEn: "Structure, Bonding and Intro to Organic Chemistry", nameZh: "结构成键与有机基础", level: "IAS" },
      WCH12: { unitDisplay: "Unit 2", nameEn: "Energetics, Group Chemistry, Halogenoalkanes & Alcohols", nameZh: "能量学、元素周期与醇卤代烃", level: "IAS" },
      WCH13: { unitDisplay: "Unit 3", nameEn: "Practical Skills in Chemistry I", nameZh: "化学实验 I", level: "IAS" },
      WCH14: { unitDisplay: "Unit 4", nameEn: "Rates, Equilibria and Further Organic Chemistry", nameZh: "速率平衡与进阶有机", level: "IA2" },
      WCH15: { unitDisplay: "Unit 5", nameEn: "Transition Metals and Organic Nitrogen Chemistry", nameZh: "过渡金属与含氮有机", level: "IA2" },
      WCH16: { unitDisplay: "Unit 6", nameEn: "Practical Skills in Chemistry II", nameZh: "化学实验 II", level: "IA2" },
      WCH01: { unitDisplay: "Unit 1", nameEn: "Core Principles of Chemistry (Legacy)", nameZh: "化学核心原理 (旧考纲)", level: "IAS" },
      WCH02: { unitDisplay: "Unit 2", nameEn: "Application of Core Principles (Legacy)", nameZh: "核心原理应用 (旧考纲)", level: "IAS" },
      WCH03: { unitDisplay: "Unit 3", nameEn: "Chemistry Laboratory Skills I (Legacy)", nameZh: "化学实验 I (旧考纲)", level: "IAS" },
      WCH04: { unitDisplay: "Unit 4", nameEn: "General Principles I (Legacy)", nameZh: "化学综合原理 I (旧考纲)", level: "IA2" },
      WCH05: { unitDisplay: "Unit 5", nameEn: "General Principles II (Legacy)", nameZh: "化学综合原理 II (旧考纲)", level: "IA2" },
      WCH06: { unitDisplay: "Unit 6", nameEn: "Chemistry Laboratory Skills II (Legacy)", nameZh: "化学实验 II (旧考纲)", level: "IA2" },
    },
  },
  {
    slug: "biology",
    pearsonSubject: "Biology",
    nameEn: "Biology",
    nameZh: "生物",
    code: "YBI11",
    currentSpecYear: 2018,
    category: "STEM",
    accent: "teal",
    descriptionZh: "覆盖分子细胞、遗传免疫、能量生态、呼吸神经协调及生物实验 Unit 1–6",
    units: {
      WBI11: { unitDisplay: "Unit 1", nameEn: "Molecules, Diet, Transport and Health", nameZh: "生物分子、运输与健康", level: "IAS" },
      WBI12: { unitDisplay: "Unit 2", nameEn: "Cells, Development, Biodiversity and Conservation", nameZh: "细胞发育与生物多样性", level: "IAS" },
      WBI13: { unitDisplay: "Unit 3", nameEn: "Practical Skills in Biology I", nameZh: "生物实验 I", level: "IAS" },
      WBI14: { unitDisplay: "Unit 4", nameEn: "Energy, Environment, Microbiology and Immunity", nameZh: "能量生态、微生物与免疫", level: "IA2" },
      WBI15: { unitDisplay: "Unit 5", nameEn: "Respiration, Internal Environment, Coordination & Gene Tech", nameZh: "呼吸、内环境协调与基因技术", level: "IA2" },
      WBI16: { unitDisplay: "Unit 6", nameEn: "Practical Skills in Biology II", nameZh: "生物实验 II", level: "IA2" },
      WBI01: { unitDisplay: "Unit 1", nameEn: "Lifestyle, Transport, Genes & Health (Legacy)", nameZh: "生活方式与基因健康 (旧考纲)", level: "IAS" },
      WBI02: { unitDisplay: "Unit 2", nameEn: "Development, Plants & Environment (Legacy)", nameZh: "发育、植物与环境 (旧考纲)", level: "IAS" },
      WBI03: { unitDisplay: "Unit 3", nameEn: "Practical Biology & Research Skills (Legacy)", nameZh: "生物实验 I (旧考纲)", level: "IAS" },
      WBI04: { unitDisplay: "Unit 4", nameEn: "The Natural Environment & Species Survival (Legacy)", nameZh: "自然环境与物种生存 (旧考纲)", level: "IA2" },
      WBI05: { unitDisplay: "Unit 5", nameEn: "Energy, Exercise & Coordination (Legacy)", nameZh: "能量、运动与协调 (旧考纲)", level: "IA2" },
      WBI06: { unitDisplay: "Unit 6", nameEn: "Practical Biology & Investigative Skills (Legacy)", nameZh: "生物实验 II (旧考纲)", level: "IA2" },
    },
  },
  {
    slug: "economics",
    pearsonSubject: "Economics",
    nameEn: "Economics",
    nameZh: "经济学",
    code: "YEC11",
    currentSpecYear: 2018,
    category: "Business & Economics",
    accent: "amber",
    descriptionZh: "微观市场机制、宏观经济政策、企业行为与全球经济发展 Unit 1–4",
    units: {
      WEC11: { unitDisplay: "Unit 1", nameEn: "Markets in Action", nameZh: "市场机制 (微观)", level: "IAS" },
      WEC12: { unitDisplay: "Unit 2", nameEn: "Macroeconomic Performance and Policy", nameZh: "宏观经济表现与政策", level: "IAS" },
      WEC13: { unitDisplay: "Unit 3", nameEn: "Business Behaviour", nameZh: "企业行为与市场结构", level: "IA2" },
      WEC14: { unitDisplay: "Unit 4", nameEn: "Developments in the Global Economy", nameZh: "全球经济发展", level: "IA2" },
      WEC01: { unitDisplay: "Unit 1", nameEn: "Markets in Action (Legacy)", nameZh: "市场机制 (旧考纲)", level: "IAS" },
      WEC02: { unitDisplay: "Unit 2", nameEn: "Macroeconomic Performance (Legacy)", nameZh: "宏观经济 (旧考纲)", level: "IAS" },
      WEC03: { unitDisplay: "Unit 3", nameEn: "Business Behaviour (Legacy)", nameZh: "企业行为 (旧考纲)", level: "IA2" },
      WEC04: { unitDisplay: "Unit 4", nameEn: "Global Economy (Legacy)", nameZh: "全球经济 (旧考纲)", level: "IA2" },
    },
  },
  {
    slug: "business",
    pearsonSubject: "Business",
    pearsonSubjects: ["Business", "Business-Studies"],
    nameEn: "Business",
    nameZh: "商科",
    code: "YBS11",
    currentSpecYear: 2018,
    category: "Business & Economics",
    accent: "orange",
    descriptionZh: "市场营销与人力资源、运营财务管理、战略决策与全球商业 Unit 1–4",
    units: {
      WBS11: { unitDisplay: "Unit 1", nameEn: "Marketing and People", nameZh: "市场营销与人力", level: "IAS" },
      WBS12: { unitDisplay: "Unit 2", nameEn: "Managing Business Activities", nameZh: "商业运营与财务", level: "IAS" },
      WBS13: { unitDisplay: "Unit 3", nameEn: "Business Decisions and Strategy", nameZh: "商业决策与战略", level: "IA2" },
      WBS14: { unitDisplay: "Unit 4", nameEn: "Global Business", nameZh: "全球商业", level: "IA2" },
      WBS01: { unitDisplay: "Unit 1", nameEn: "Developing New Business Ideas (Legacy)", nameZh: "商业创意 (旧考纲)", level: "IAS" },
      WBS02: { unitDisplay: "Unit 2", nameEn: "Managing the Business (Legacy)", nameZh: "企业管理 (旧考纲)", level: "IAS" },
      WBS03: { unitDisplay: "Unit 3", nameEn: "International Business (Legacy)", nameZh: "国际商业 (旧考纲)", level: "IA2" },
      WBS04: { unitDisplay: "Unit 4", nameEn: "Making Business Decisions (Legacy)", nameZh: "商业决策 (旧考纲)", level: "IA2" },
    },
  },
  {
    slug: "accounting",
    pearsonSubject: "Accounting",
    nameEn: "Accounting",
    nameZh: "会计",
    code: "YAC11",
    currentSpecYear: 2015,
    category: "Business & Economics",
    accent: "cyan",
    descriptionZh: "会计体系与成本核算、公司会计与管理会计 Unit 1–2",
    units: {
      WAC11: { unitDisplay: "Unit 1", nameEn: "The Accounting System and Costing", nameZh: "会计体系与成本核算", level: "IAS" },
      WAC12: { unitDisplay: "Unit 2", nameEn: "Corporate and Management Accounting", nameZh: "公司与管理会计", level: "IA2" },
      WAC01: { unitDisplay: "Unit 1", nameEn: "The Accounting System & Costing (Legacy)", nameZh: "会计体系 (旧考纲)", level: "IAS" },
      WAC02: { unitDisplay: "Unit 2", nameEn: "Corporate & Management Accounting (Legacy)", nameZh: "公司会计 (旧考纲)", level: "IA2" },
    },
  },
  {
    slug: "psychology",
    pearsonSubject: "Psychology",
    nameEn: "Psychology",
    nameZh: "心理学",
    code: "YPS01",
    currentSpecYear: 2015,
    category: "Humanities & Social",
    accent: "violet",
    descriptionZh: "社会与认知心理学、生物与发展心理学、应用心理学及临床研究方法 Unit 1–4",
    units: {
      WPS01: { unitDisplay: "Unit 1", nameEn: "Social and Cognitive Psychology", nameZh: "社会与认知心理学", level: "IAS" },
      WPS02: { unitDisplay: "Unit 2", nameEn: "Biological Psychology, Learning Theories & Development", nameZh: "生物、学习与发展心理学", level: "IAS" },
      WPS03: { unitDisplay: "Unit 3", nameEn: "Applications of Psychology", nameZh: "应用心理学", level: "IA2" },
      WPS04: { unitDisplay: "Unit 4", nameEn: "Clinical Psychology and Psychological Skills", nameZh: "临床心理学与研究技能", level: "IA2" },
    },
  },
  {
    slug: "information-technology",
    pearsonSubject: "Information-Technology",
    nameEn: "Information Technology (IT)",
    nameZh: "信息技术 (IT)",
    code: "YIT11",
    currentSpecYear: 2018,
    category: "STEM",
    accent: "blue",
    descriptionZh: "IT 系统架构、网页前端开发、数据库建模与数字化解决方案 Unit 1–4",
    units: {
      WIT11: { unitDisplay: "Unit 1", nameEn: "Information Technology Systems", nameZh: "信息技术系统", level: "IAS" },
      WIT12: { unitDisplay: "Unit 2", nameEn: "Web Development (Practical)", nameZh: "网页开发实操", level: "IAS" },
      WIT13: { unitDisplay: "Unit 3", nameEn: "IT Systems & Digital Solutions", nameZh: "IT 系统与数字方案", level: "IA2" },
      WIT14: { unitDisplay: "Unit 4", nameEn: "Relational Databases (Practical)", nameZh: "关系型数据库实操", level: "IA2" },
    },
  },
  {
    slug: "history",
    pearsonSubject: "History",
    nameEn: "History",
    nameZh: "历史",
    code: "YHI01",
    currentSpecYear: 2015,
    category: "Humanities & Social",
    accent: "rose",
    descriptionZh: "深度专题研究、广度史料分析、主题研究与国际关系史 Unit 1–4",
    units: {
      WHI01: { unitDisplay: "Unit 1", nameEn: "Depth Study with Interpretations", nameZh: "深度史学诠释", level: "IAS" },
      WHI02: { unitDisplay: "Unit 2", nameEn: "Breadth Study with Source Evaluation", nameZh: "广度史料评估", level: "IAS" },
      WHI03: { unitDisplay: "Unit 3", nameEn: "Thematic Study with Source Evaluation", nameZh: "主题史料研究", level: "IA2" },
      WHI04: { unitDisplay: "Unit 4", nameEn: "International Study with Historical Interpretations", nameZh: "国际史专题研究", level: "IA2" },
    },
  },
  {
    slug: "geography",
    pearsonSubject: "Geography",
    nameEn: "Geography",
    nameZh: "地理",
    code: "YGE01",
    currentSpecYear: 2016,
    category: "Humanities & Social",
    accent: "lime",
    descriptionZh: "全球自然地理灾害、人文全球化与城市、竞争地球与地理研究 Unit 1–4",
    units: {
      WGE01: { unitDisplay: "Unit 1", nameEn: "Global Challenges", nameZh: "全球自然与气候挑战", level: "IAS" },
      WGE02: { unitDisplay: "Unit 2", nameEn: "Geographical Investigations", nameZh: "地理实地调查", level: "IAS" },
      WGE03: { unitDisplay: "Unit 3", nameEn: "Contested Planet", nameZh: "资源地缘与可持续发展", level: "IA2" },
      WGE04: { unitDisplay: "Unit 4", nameEn: "Researching Geography", nameZh: "地理专题研究", level: "IA2" },
    },
  },
];

export const SUBJECT_MAP: Record<string, SubjectMeta> = Object.fromEntries(
  SUBJECTS.map((s) => [s.slug, s])
);

const LEGACY_MATH_UNIT_DISPLAY: Record<string, { unitDisplay: string; nameZh: string }> = {
  "6663": { unitDisplay: "Unit C1", nameZh: "核心数学 C1 (旧考纲)" },
  "6664": { unitDisplay: "Unit C2", nameZh: "核心数学 C2 (旧考纲)" },
  "6665": { unitDisplay: "Unit C3", nameZh: "核心数学 C3 (旧考纲)" },
  "6666": { unitDisplay: "Unit C4", nameZh: "核心数学 C4 (旧考纲)" },
  "6667": { unitDisplay: "Unit FP1", nameZh: "进阶纯数 FP1 (旧考纲)" },
  "6668": { unitDisplay: "Unit FP2", nameZh: "进阶纯数 FP2 (旧考纲)" },
  "6669": { unitDisplay: "Unit FP3", nameZh: "进阶纯数 FP3 (旧考纲)" },
  "6677": { unitDisplay: "Unit M1", nameZh: "力学 M1 (旧考纲)" },
  "6678": { unitDisplay: "Unit M2", nameZh: "力学 M2 (旧考纲)" },
  "6679": { unitDisplay: "Unit M3", nameZh: "力学 M3 (旧考纲)" },
  "6680": { unitDisplay: "Unit M4", nameZh: "力学 M4 (旧考纲)" },
  "6681": { unitDisplay: "Unit M5", nameZh: "力学 M5 (旧考纲)" },
  "6683": { unitDisplay: "Unit S1", nameZh: "统计 S1 (旧考纲)" },
  "6684": { unitDisplay: "Unit S2", nameZh: "统计 S2 (旧考纲)" },
  "6691": { unitDisplay: "Unit S3", nameZh: "统计 S3 (旧考纲)" },
  "6686": { unitDisplay: "Unit S4", nameZh: "统计 S4 (旧考纲)" },
  "6689": { unitDisplay: "Unit D1", nameZh: "决策数学 D1 (旧考纲)" },
  "6690": { unitDisplay: "Unit D2", nameZh: "决策数学 D2 (旧考纲)" },
};

export function getMonthMeta(month: ExamMonth) {
  return EXAM_MONTHS.find((m) => m.value === month) ?? EXAM_MONTHS[1];
}

export function getUnitMeta(subjectSlug: string, unitCode: string) {
  const code = unitCode.toUpperCase();
  const subject = SUBJECT_MAP[subjectSlug];
  if (subject) {
    if (subject.units[code]) return subject.units[code];
    const prefix5 = code.slice(0, 5);
    if (subject.units[prefix5]) return subject.units[prefix5];
  }
  if (LEGACY_MATH_UNIT_DISPLAY[code]) {
    const leg = LEGACY_MATH_UNIT_DISPLAY[code];
    return {
      unitDisplay: leg.unitDisplay,
      nameEn: leg.unitDisplay,
      nameZh: leg.nameZh,
      level: "IAL" as const,
    };
  }
  return null;
}

/**
 * Converts any official unit code (WPH12, WMA11, 6CH04, WHI01, UNIT2...) into
 * a human-friendly Unit display label (e.g., "Unit 2", "Unit P1", "Unit 4") without exposing raw exam codes.
 */
export function getUnitDisplayLabel(subjectSlug: string, unitCode: string, fallbackTitle = ""): string {
  const meta = getUnitMeta(subjectSlug, unitCode);
  if (meta?.unitDisplay) return meta.unitDisplay;

  const code = unitCode.toUpperCase();
  // Match standard IAL/GCE codes ending in unit number: e.g. WPH12 -> Unit 2, 6BI04 -> Unit 4, WIT13 -> Unit 3
  const stdUnit = code.match(/^(?:W|6)[A-Z]{2}[01]([1-6])$/);
  if (stdUnit) return `Unit ${stdUnit[1]}`;

  // Match "Unit X" inside fallback title
  const titleUnit = fallbackTitle.match(/\bUnit\s+([1-6][A-Z]?)\b/i);
  if (titleUnit) return `Unit ${titleUnit[1].toUpperCase()}`;

  // Match UNIT1..UNIT6
  const customUnit = code.match(/^UNIT\s*([1-6][A-Z]?)$/);
  if (customUnit) return `Unit ${customUnit[1]}`;

  return "Unit 综合";
}
