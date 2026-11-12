"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTabQuery } from "@/lib/url-state";

const TABS = [
  { href: "/sample-size", label: "Sample Size", sub: "필요 표본 수" },
  { href: "/power", label: "Power 역계산", sub: "검정력·유의수준" },
  { href: "/chi-square", label: "Chi-square 검정", sub: "결과 판정" },
  { href: "/information", label: "Information", sub: "만든이" },
] as const;

function TabLink({ href, label, sub, active }: { href: string; label: string; sub: string; active: boolean }) {
  const q = useTabQuery(href);
  return (
    <Link
      href={q ? `${href}?${q}` : href}
      aria-current={active ? "page" : undefined}
      className={`flex flex-col border-b-2 px-3 pb-2.5 pt-1 text-sm transition-colors sm:px-4 ${
        active ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg"
      }`}
    >
      <span className="font-semibold">{label}</span>
      <span className="hidden text-xs text-muted sm:block">{sub}</span>
    </Link>
  );
}

export default function TabNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="계산기" className="flex overflow-x-auto">
      {TABS.map((t) => (
        <TabLink key={t.href} {...t} active={pathname.startsWith(t.href)} />
      ))}
    </nav>
  );
}
