import type { Metadata } from "next";

export const metadata: Metadata = { title: "Information · Anakin's A/B Test Tool" };

const ITEMS = [
  { label: "만든이", value: "iagentfox@gmail.com", href: "mailto:iagentfox@gmail.com" },
  {
    label: "링크드인",
    value: "linkedin.com/in/walkingfox",
    href: "https://www.linkedin.com/in/walkingfox/",
  },
];

export default function Page() {
  return (
    <>
      <h1 className="mb-6 text-xl font-bold">Information</h1>
      <section className="max-w-xl rounded-xl border border-line bg-surface p-5 shadow-sm">
        <dl className="divide-y divide-line">
          {ITEMS.map((item) => (
            <div key={item.label} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:gap-6">
              <dt className="w-20 shrink-0 text-sm text-muted">{item.label}</dt>
              <dd className="text-sm">
                <a
                  href={item.href}
                  className="font-medium text-accent hover:underline"
                  {...(item.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {item.value}
                </a>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
