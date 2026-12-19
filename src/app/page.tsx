import React from "react";
import { PaperHubApp } from "@/components/PaperHubApp";
import { getCatalogSummary, getSubjectsWithStats, queryCatalog } from "@/lib/catalog";
import { loadCustomPapers } from "@/lib/custom-catalog";
import { getStorageRuntimeInfo } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const defaultSubject = "mathematics";
  const [customPapers, storage] = await Promise.all([
    loadCustomPapers(),
    getStorageRuntimeInfo(),
  ]);

  const summary = getCatalogSummary(customPapers);
  const subjects = getSubjectsWithStats(customPapers);
  const initialResult = queryCatalog(
    {
      subject: defaultSubject,
      spec: "current",
      month: "all",
      year: null,
      unit: "all",
      docType: "all",
      q: "",
    },
    customPapers
  );

  return (
    <PaperHubApp
      initialSummary={{
        generatedAt: summary.generatedAt,
        totalPapers: summary.totalPapers,
        uploadedPapers: summary.uploadedPapers,
      }}
      initialStorage={storage}
      initialSubjects={subjects}
      initialResult={initialResult}
      initialSubjectSlug={defaultSubject}
    />
  );
}
