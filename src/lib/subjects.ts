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
    descriptionZh: "涵盖 Pure (P1-P4)、Statistics (S1-S3)、Mechanics (M1-M3)、Further Pure (FP1-FP3) 与 Decision (D1)",
    units: {
      WMA11: { nameEn: "Pure Mathematics 1 (P1)", nameZh: "纯数 1 (P1)", level: "IAS" },
      WMA12: { nameEn: "Pure Mathematics 2 (P2)", nameZh: "纯数 2 (P2)", level: "IAS" },
      WMA13: { nameEn: "Pure Mathematics 3 (P3)", nameZh: "纯数 3 (P3)", level: "IA2" },
      WMA14: { nameEn: "Pure Mathematics 4 (P4)", nameZh: "纯数 4 (P4)", level: "IA2" },
      WST01: { nameEn: "Statistics 1 (S1)", nameZh: "统计 1 (S1)", level: "IAS" },
      WST02: { nameEn: "Statistics 2 (S2)", nameZh: "统计 2 (S2)", level: "IA2" },
      WST03: { nameEn: "Statistics 3 (S3)", nameZh: "统计 3 (S3)", level: "IA2" },
      WME01: { nameEn: "Mechanics 1 (M1)", nameZh: "力学 1 (M1)", level: "IAS" },
      WME02: { nameEn: "Mechanics 2 (M2)", nameZh: "力学 2 (M2)", level: "IA2" },
      WME03: { nameEn: "Mechanics 3 (M3)", nameZh: "力学 3 (M3)", level: "IA2" },
      WFM01: { nameEn: "Further Pure Mathematics 1 (FP1)", nameZh: "进阶纯数 1 (FP1)", level: "IAS" },
      WFM02: { nameEn: "Further Pure Mathematics 2 (FP2)", nameZh: "进阶纯数 2 (FP2)", level: "IA2" },
      WFM03: { nameEn: "Further Pure Mathematics 3 (FP3)", nameZh: "进阶纯数 3 (FP3)", level: "IA2" },
      WDM11: { nameEn: "Decision Mathematics 1 (D1)", nameZh: "决策数学 1 (D1)", level: "IAS" },
      WMA01: { nameEn: "Core Mathematics C12 (Legacy)", nameZh: "核心数学 C12 (旧考纲)", level: "IAS" },
      WMA02: { nameEn: "Core Mathematics C34 (Legacy)", nameZh: "核心数学 C34 (旧考纲)", level: "IA2" },
      WDM01: { nameEn: "Decision Mathematics D1 (Legacy)", nameZh: "决策数学 D1 (旧考纲)", level: "IAS" },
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
      WPH11: { nameEn: "Unit 1: Mechanics and Materials", nameZh: "Unit 1 力学与材料", level: "IAS" },
      WPH12: { nameEn: "Unit 2: Waves and Electricity", nameZh: "Unit 2 波动与电学", level: "IAS" },
      WPH13: { nameEn: "Unit 3: Practical Skills in Physics I", nameZh: "Unit 3 物理实验 I", level: "IAS" },
      WPH14: { nameEn: "Unit 4: Further Mechanics, Fields and Particles", nameZh: "Unit 4 进阶力学、场与粒子", level: "IA2" },
      WPH15: { nameEn: "Unit 5: Thermodynamics, Radiation, Oscillations & Cosmology", nameZh: "Unit 5 热力学、核物理与宇宙学", level: "IA2" },
      WPH16: { nameEn: "Unit 6: Practical Skills in Physics II", nameZh: "Unit 6 物理实验 II", level: "IA2" },
      WPH01: { nameEn: "Unit 1: Physics on the Go (Legacy)", nameZh: "Unit 1 (2013旧考纲)", level: "IAS" },
      WPH02: { nameEn: "Unit 2: Physics at Work (Legacy)", nameZh: "Unit 2 (2013旧考纲)", level: "IAS" },
      WPH03: { nameEn: "Unit 3: Exploring Physics (Legacy)", nameZh: "Unit 3 实验 (旧考纲)", level: "IAS" },
      WPH04: { nameEn: "Unit 4: Physics on the Move (Legacy)", nameZh: "Unit 4 (2013旧考纲)", level: "IA2" },
      WPH05: { nameEn: "Unit 5: Physics from Creation to Collapse (Legacy)", nameZh: "Unit 5 (2013旧考纲)", level: "IA2" },
      WPH06: { nameEn: "Unit 6: Experimental Physics (Legacy)", nameZh: "Unit 6 实验 (旧考纲)", level: "IA2" },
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
      WCH11: { nameEn: "Unit 1: Structure, Bonding and Intro to Organic Chemistry", nameZh: "Unit 1 结构成键与有机基础", level: "IAS" },
      WCH12: { nameEn: "Unit 2: Energetics, Group Chemistry, Halogenoalkanes & Alcohols", nameZh: "Unit 2 能量学、元素周期与醇卤代烃", level: "IAS" },
      WCH13: { nameEn: "Unit 3: Practical Skills in Chemistry I", nameZh: "Unit 3 化学实验 I", level: "IAS" },
      WCH14: { nameEn: "Unit 4: Rates, Equilibria and Further Organic Chemistry", nameZh: "Unit 4 速率平衡与进阶有机", level: "IA2" },
      WCH15: { nameEn: "Unit 5: Transition Metals and Organic Nitrogen Chemistry", nameZh: "Unit 5 过渡金属与含氮有机", level: "IA2" },
      WCH16: { nameEn: "Unit 6: Practical Skills in Chemistry II", nameZh: "Unit 6 化学实验 II", level: "IA2" },
      WCH01: { nameEn: "Unit 1: Core Principles of Chemistry (Legacy)", nameZh: "Unit 1 (2013旧考纲)", level: "IAS" },
      WCH02: { nameEn: "Unit 2: Application of Core Principles (Legacy)", nameZh: "Unit 2 (2013旧考纲)", level: "IAS" },
      WCH03: { nameEn: "Unit 3: Chemistry Laboratory Skills I (Legacy)", nameZh: "Unit 3 实验 (旧考纲)", level: "IAS" },
      WCH04: { nameEn: "Unit 4: General Principles I (Legacy)", nameZh: "Unit 4 (2013旧考纲)", level: "IA2" },
      WCH05: { nameEn: "Unit 5: General Principles II (Legacy)", nameZh: "Unit 5 (2013旧考纲)", level: "IA2" },
      WCH06: { nameEn: "Unit 6: Chemistry Laboratory Skills II (Legacy)", nameZh: "Unit 6 实验 (旧考纲)", level: "IA2" },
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
      WBI11: { nameEn: "Unit 1: Molecules, Diet, Transport and Health", nameZh: "Unit 1 生物分子、运输与健康", level: "IAS" },
      WBI12: { nameEn: "Unit 2: Cells, Development, Biodiversity and Conservation", nameZh: "Unit 2 细胞发育与生物多样性", level: "IAS" },
      WBI13: { nameEn: "Unit 3: Practical Skills in Biology I", nameZh: "Unit 3 生物实验 I", level: "IAS" },
      WBI14: { nameEn: "Unit 4: Energy, Environment, Microbiology and Immunity", nameZh: "Unit 4 能量生态、微生物与免疫", level: "IA2" },
      WBI15: { nameEn: "Unit 5: Respiration, Internal Environment, Coordination & Gene Tech", nameZh: "Unit 5 呼吸、内环境协调与基因技术", level: "IA2" },
      WBI16: { nameEn: "Unit 6: Practical Skills in Biology II", nameZh: "Unit 6 生物实验 II", level: "IA2" },
      WBI01: { nameEn: "Unit 1: Lifestyle, Transport, Genes & Health (Legacy)", nameZh: "Unit 1 (2013旧考纲)", level: "IAS" },
      WBI02: { nameEn: "Unit 2: Development, Plants & Environment (Legacy)", nameZh: "Unit 2 (2013旧考纲)", level: "IAS" },
      WBI03: { nameEn: "Unit 3: Practical Biology & Research Skills (Legacy)", nameZh: "Unit 3 实验 (旧考纲)", level: "IAS" },
      WBI04: { nameEn: "Unit 4: The Natural Environment & Species Survival (Legacy)", nameZh: "Unit 4 (2013旧考纲)", level: "IA2" },
      WBI05: { nameEn: "Unit 5: Energy, Exercise & Coordination (Legacy)", nameZh: "Unit 5 (2013旧考纲)", level: "IA2" },
      WBI06: { nameEn: "Unit 6: Practical Biology & Investigative Skills (Legacy)", nameZh: "Unit 6 实验 (旧考纲)", level: "IA2" },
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
      WEC11: { nameEn: "Unit 1: Markets in Action", nameZh: "Unit 1 市场机制 (微观)", level: "IAS" },
      WEC12: { nameEn: "Unit 2: Macroeconomic Performance and Policy", nameZh: "Unit 2 宏观经济表现与政策", level: "IAS" },
      WEC13: { nameEn: "Unit 3: Business Behaviour", nameZh: "Unit 3 企业行为与市场结构", level: "IA2" },
      WEC14: { nameEn: "Unit 4: Developments in the Global Economy", nameZh: "Unit 4 全球经济发展", level: "IA2" },
      WEC01: { nameEn: "Unit 1: Markets in Action (Legacy)", nameZh: "Unit 1 (2013旧考纲)", level: "IAS" },
      WEC02: { nameEn: "Unit 2: Macroeconomic Performance (Legacy)", nameZh: "Unit 2 (2013旧考纲)", level: "IAS" },
      WEC03: { nameEn: "Unit 3: Business Behaviour (Legacy)", nameZh: "Unit 3 (2013旧考纲)", level: "IA2" },
      WEC04: { nameEn: "Unit 4: Global Economy (Legacy)", nameZh: "Unit 4 (2013旧考纲)", level: "IA2" },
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
      WBS11: { nameEn: "Unit 1: Marketing and People", nameZh: "Unit 1 市场营销与人力", level: "IAS" },
      WBS12: { nameEn: "Unit 2: Managing Business Activities", nameZh: "Unit 2 商业运营与财务", level: "IAS" },
      WBS13: { nameEn: "Unit 3: Business Decisions and Strategy", nameZh: "Unit 3 商业决策与战略", level: "IA2" },
      WBS14: { nameEn: "Unit 4: Global Business", nameZh: "Unit 4 全球商业", level: "IA2" },
      WBS01: { nameEn: "Unit 1: Developing New Business Ideas (Legacy)", nameZh: "Unit 1 (旧考纲)", level: "IAS" },
      WBS02: { nameEn: "Unit 2: Managing the Business (Legacy)", nameZh: "Unit 2 (旧考纲)", level: "IAS" },
      WBS03: { nameEn: "Unit 3: International Business (Legacy)", nameZh: "Unit 3 (旧考纲)", level: "IA2" },
      WBS04: { nameEn: "Unit 4: Making Business Decisions (Legacy)", nameZh: "Unit 4 (旧考纲)", level: "IA2" },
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
      WAC11: { nameEn: "Unit 1: The Accounting System and Costing", nameZh: "Unit 1 会计体系与成本核算", level: "IAS" },
      WAC12: { nameEn: "Unit 2: Corporate and Management Accounting", nameZh: "Unit 2 公司与管理会计", level: "IA2" },
      WAC01: { nameEn: "Unit 1: The Accounting System & Costing (Legacy)", nameZh: "Unit 1 (旧考纲)", level: "IAS" },
      WAC02: { nameEn: "Unit 2: Corporate & Management Accounting (Legacy)", nameZh: "Unit 2 (旧考纲)", level: "IA2" },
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
      WPS01: { nameEn: "Unit 1: Social and Cognitive Psychology", nameZh: "Unit 1 社会与认知心理学", level: "IAS" },
      WPS02: { nameEn: "Unit 2: Biological Psychology, Learning Theories & Development", nameZh: "Unit 2 生物、学习与发展心理学", level: "IAS" },
      WPS03: { nameEn: "Unit 3: Applications of Psychology", nameZh: "Unit 3 应用心理学", level: "IA2" },
      WPS04: { nameEn: "Unit 4: Clinical Psychology and Psychological Skills", nameZh: "Unit 4 临床心理学与研究技能", level: "IA2" },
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
      WIT11: { nameEn: "Unit 1: Information Technology Systems", nameZh: "Unit 1 信息技术系统", level: "IAS" },
      WIT12: { nameEn: "Unit 2: Web Development (Practical)", nameZh: "Unit 2 网页开发实操", level: "IAS" },
      WIT13: { nameEn: "Unit 3: IT Systems & Digital Solutions", nameZh: "Unit 3 IT 系统与数字方案", level: "IA2" },
      WIT14: { nameEn: "Unit 4: Relational Databases (Practical)", nameZh: "Unit 4 关系型数据库实操", level: "IA2" },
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
      WHI01: { nameEn: "Unit 1: Depth Study with Interpretations", nameZh: "Unit 1 深度史学诠释", level: "IAS" },
      WHI02: { nameEn: "Unit 2: Breadth Study with Source Evaluation", nameZh: "Unit 2 广度史料评估", level: "IAS" },
      WHI03: { nameEn: "Unit 3: Thematic Study with Source Evaluation", nameZh: "Unit 3 主题史料研究", level: "IA2" },
      WHI04: { nameEn: "Unit 4: International Study with Historical Interpretations", nameZh: "Unit 4 国际史专题研究", level: "IA2" },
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
      WGE01: { nameEn: "Unit 1: Global Challenges", nameZh: "Unit 1 全球自然与气候挑战", level: "IAS" },
      WGE02: { nameEn: "Unit 2: Geographical Investigations", nameZh: "Unit 2 地理实地调查", level: "IAS" },
      WGE03: { nameEn: "Unit 3: Contested Planet", nameZh: "Unit 3 资源地缘与可持续发展", level: "IA2" },
      WGE04: { nameEn: "Unit 4: Researching Geography", nameZh: "Unit 4 地理专题研究", level: "IA2" },
    },
  },
];

export const SUBJECT_MAP: Record<string, SubjectMeta> = Object.fromEntries(
  SUBJECTS.map((s) => [s.slug, s])
);

export function getMonthMeta(month: ExamMonth) {
  return EXAM_MONTHS.find((m) => m.value === month) ?? EXAM_MONTHS[1];
}

export function getUnitMeta(subjectSlug: string, unitCode: string) {
  const subject = SUBJECT_MAP[subjectSlug];
  if (!subject) return null;
  // Exact match or 5-char prefix match (e.g. WHI01A -> WHI01)
  if (subject.units[unitCode]) return subject.units[unitCode];
  const prefix5 = unitCode.slice(0, 5).toUpperCase();
  if (subject.units[prefix5]) return subject.units[prefix5];
  return null;
}
