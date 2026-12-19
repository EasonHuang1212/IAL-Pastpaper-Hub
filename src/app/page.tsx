import React from "react";
import { PaperHubApp } from "@/components/PaperHubApp";
import { getCatalogSummary, getSubjectsWithStats, queryCatalog } from "@/lib/catalog";
import { getStorageRuntimeInfo } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const defaultSubject = "mathematics";
  const [summary, subjects, initialResult, storage] = await Promise.all([
    Promise.resolve(getCatalogSummary()),
    Promise.resolve(getSubjectsWithStats()),
    Promise.resolve(
      queryCatalog({
        subject: defaultSubject,
        spec: "current",
        month: "all",
        year: null,
        unit: "all",
        docType: "all",
        q: "",
      })
    ),
    getStorageRuntimeInfo(),
  ]);

  return (
    <PaperHubApp
      initialSummary={{
        generatedAt: summary.generatedAt,
        totalPapers: summary.totalPapers,
      }}
      initialStorage={storage}
      initialSubjects={subjects}
      initialResult={initialResult}
      initialSubjectSlug={defaultSubject}
    />
  );
}
