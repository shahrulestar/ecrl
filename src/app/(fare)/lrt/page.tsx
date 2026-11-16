import type { Metadata } from "next";
import { Suspense } from "react";
import { LrtTab } from "@/components/fare/lrt-tab";
import { pageMetadata } from "@/i18n/seo";

export const metadata: Metadata = pageMetadata("lrt");

export default function LrtPage() {
  return (
    <Suspense>
      <LrtTab />
    </Suspense>
  );
}
