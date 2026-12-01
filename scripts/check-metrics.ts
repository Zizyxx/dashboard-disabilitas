import { parseFilters } from "../src/lib/filters";
import { getOverviewData } from "../src/lib/data/overview";
import { buildAnalyzePayload } from "../src/lib/data/insights-payload";
import { analyzeInclusiveData } from "../src/lib/analytics";
import { prisma } from "../src/lib/prisma";

async function main() {
  const studentsByType = await prisma.student.groupBy({
    by: ["disabilityType"],
    _count: true,
  });
  const totalStudents = await prisma.student.count();
  const activeComplaints = await prisma.complaint.count({
    where: { status: { not: "SELESAI" } },
  });

  const filters = parseFilters({ period: "6m" });
  const ov = await getOverviewData(filters);
  const payload = await buildAnalyzePayload(filters);
  const insights = analyzeInclusiveData(payload);

  console.log("Total students:", totalStudents);
  console.log("Distribution:", studentsByType);
  console.log("Active complaints:", activeComplaints);
  console.log("KPIs:", ov.kpis);
  console.log("Alerts:", ov.alerts);
  console.log(
    "Risk scores:",
    insights.riskScores.map((r) => ({ unit: r.unitCode, score: r.score, level: r.level }))
  );
  console.log(
    "Trends:",
    insights.trends.map((t) => ({ cat: t.category, prev: t.previousTwoMonths, recent: t.recentTwoMonths, pct: t.changePct, rising: t.rising }))
  );
  await prisma.$disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
