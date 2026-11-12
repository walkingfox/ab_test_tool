import type { Metadata } from "next";
import { Suspense } from "react";
import ChiSquareCalculator from "@/components/ChiSquareCalculator";

export const metadata: Metadata = { title: "Chi-square 검정 · Anakin's A/B Test Tool" };

export default function Page() {
  return (
    <>
      <h1 className="mb-1 text-xl font-bold">Chi-square 검정</h1>
      <p className="mb-6 text-sm text-muted">관측된 전환율 차이가 통계적으로 유의한가?</p>
      <Suspense>
        <ChiSquareCalculator />
      </Suspense>
    </>
  );
}
