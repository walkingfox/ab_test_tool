import type { Metadata } from "next";
import { Suspense } from "react";
import SampleSizeCalculator from "@/components/SampleSizeCalculator";

export const metadata: Metadata = { title: "Sample Size 계산기 · Anakin's A/B Test Tool" };

export default function Page() {
  return (
    <>
      <h1 className="mb-1 text-xl font-bold">Sample Size 계산기</h1>
      <p className="mb-6 text-sm text-muted">이 효과를 잡으려면 variation당 몇 명이 필요한가?</p>
      <Suspense>
        <SampleSizeCalculator />
      </Suspense>
    </>
  );
}
