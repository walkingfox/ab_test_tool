import type { Metadata } from "next";
import { Suspense } from "react";
import PowerCalculator from "@/components/PowerCalculator";

export const metadata: Metadata = { title: "Power 역계산 · Anakin's A/B Test Tool" };

export default function Page() {
  return (
    <>
      <h1 className="mb-1 text-xl font-bold">Power 역계산</h1>
      <p className="mb-6 text-sm text-muted">이 표본으로 얼마의 검정력·유의수준을 보장할 수 있는가?</p>
      <Suspense>
        <PowerCalculator />
      </Suspense>
    </>
  );
}
