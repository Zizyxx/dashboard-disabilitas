import { classifyComplaintFallback, detectUrgency } from "./classify";
import { computeClustersFallback, computeTrends } from "./trends-clusters";
import {
  computeRecommendations,
  computeRiskScores,
  RISK_METHODOLOGY,
} from "./risk-recommendations";
import type { AnalyzePayload, AnalyzeResult } from "./types";

export * from "./types";
export { detectUrgency };
export { classifyComplaintFallback as classifyComplaint };
export { computeTrends };
export {
  computeRecommendations,
  computeRiskScores,
  RISK_METHODOLOGY,
  riskLevelFromScore,
} from "./risk-recommendations";

export function analyzeInclusiveData(payload: AnalyzePayload): AnalyzeResult {
  const refDate = new Date(payload.referenceDate);
  const riskScores = computeRiskScores(payload);
  const trends = computeTrends(payload.complaints, refDate);
  const clusters = computeClustersFallback(payload.complaints);
  const recommendations = computeRecommendations(payload, trends);

  return {
    engine: "builtin-ts",
    generatedAt: new Date().toISOString(),
    riskScores,
    clusters,
    trends,
    recommendations,
    methodology: RISK_METHODOLOGY,
  };
}
