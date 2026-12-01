import type {
  ComplaintCategoryKey,
  ComplaintStatusKey,
  DisabilityKey,
  FacilityComponentKey,
  UnitTypeKey,
  UrgencyKey,
} from "../labels";

export type RiskLevel = "Tinggi" | "Sedang" | "Rendah";

export interface UnitInput {
  code: string;
  name: string;
  shortName: string;
  type: UnitTypeKey;
  studentCount: number;
  disabilityCounts: Record<DisabilityKey, number>;
}

export interface ComplaintInput {
  ticketCode: string;
  summary: string;
  description: string;
  category: ComplaintCategoryKey;
  urgency: UrgencyKey;
  status: ComplaintStatusKey;
  unitCode: string;
  disabilityType?: DisabilityKey | null;
  createdAt: string;
  resolvedAt?: string | null;
}

export interface PhysicalAuditInput {
  unitCode: string;
  building: string;
  component: FacilityComponentKey;
  score: number;
  finding: string;
  auditedAt: string;
}

export interface DigitalAuditInput {
  system: string;
  category: string;
  unitCode?: string | null;
  screenReader: number;
  keyboard: number;
  headingStructure: number;
  altText: number;
  colorContrast: number;
  overall: number;
  findings: string;
  auditedAt: string;
}

export interface SurveyInput {
  unitCode: string;
  fisik: number;
  digital: number;
  petugas: number;
  akademik: number;
  overall: number;
  submittedAt: string;
}

export interface AnalyzePayload {
  referenceDate: string;
  units: UnitInput[];
  complaints: ComplaintInput[];
  physicalAudits: PhysicalAuditInput[];
  digitalAudits: DigitalAuditInput[];
  surveys: SurveyInput[];
}

export interface ClassificationResult {
  category: ComplaintCategoryKey;
  confidence: number;
  urgency: UrgencyKey;
  urgencyReasons: string[];
  matchedKeywords: string[];
}

export interface UnitRiskScore {
  unitCode: string;
  unitName: string;
  shortName: string;
  score: number;
  level: RiskLevel;
  topDriver: string;
  components: {
    density: number;
    aging: number;
    physicalGap: number;
    digitalGap: number;
    satisfactionGap: number;
  };
  rawMetrics: {
    activeTickets: number;
    avgActiveAgeDays: number;
    physicalAvg: number;
    digitalAvg: number;
    satisfactionAvg: number;
  };
}

export interface ComplaintCluster {
  id: string;
  label: string;
  terms: string[];
  count: number;
  dominantCategory: ComplaintCategoryKey;
  sampleTickets: {
    ticketCode: string;
    summary: string;
    unitCode: string;
  }[];
}

export interface CategoryTrend {
  category: ComplaintCategoryKey;
  label: string;
  recentTwoMonths: number;
  previousTwoMonths: number;
  changePct: number;
  slope: number;
  rising: boolean;
  monthlyCounts: { month: string; count: number }[];
  narrative: string;
}

export interface RecommendationEvidence {
  metric: string;
  value: string;
  threshold: string;
  source: string;
}

export interface ExplainableRecommendation {
  id: string;
  title: string;
  unitCode?: string;
  unitName?: string;
  action: string;
  priorityScore: number;
  priorityLevel: RiskLevel;
  dimension: string;
  affectedStudents: number;
  evidence: RecommendationEvidence[];
}

export interface MethodologyInfo {
  weights: Record<string, number>;
  thresholds: Record<string, number>;
  formulaText: string;
  dataSources: string[];
  limitations: string[];
}

export interface AnalyzeResult {
  engine: "builtin-ts";
  generatedAt: string;
  riskScores: UnitRiskScore[];
  clusters: ComplaintCluster[];
  trends: CategoryTrend[];
  recommendations: ExplainableRecommendation[];
  methodology: MethodologyInfo;
}
